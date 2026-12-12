import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { stripTypeScriptTypes } from 'node:module'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const cache = new Map()
let moduleId = 0
async function loadUts(relativePath, sourceOverride) {
	const absolutePath = path.resolve(ROOT, relativePath)
	if (sourceOverride == null && cache.has(absolutePath)) return cache.get(absolutePath)
	const raw = sourceOverride ?? fs.readFileSync(absolutePath, 'utf8')
	const imports = [...raw.matchAll(/^import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"]\r?$/gm)]
	for (const match of imports) {
		if (!match[2].startsWith('.')) continue
		const dependencyPath = path.resolve(path.dirname(absolutePath), match[2])
		Object.assign(globalThis, await loadUts(path.relative(ROOT, dependencyPath)))
	}
	const source = raw.replace(/^import .* from ['"][^'"]+['"]\r?$/gm, '')
	const javascript = stripTypeScriptTypes(source, { mode: 'strip' })
	const loaded = import('data:text/javascript;base64,' + Buffer.from(javascript).toString('base64') + '#' + moduleId++)
	if (sourceOverride == null) cache.set(absolutePath, loaded)
	return loaded
}

const appSource = fs.readFileSync(path.join(ROOT, 'config/app.uts'), 'utf8')
const variantImport = /^import \{ (\w+) \} from '(\.\/[\w-]+\.uts)'\r?$/m
const app = await loadUts('config/app.uts')

function mountVariant(variantFile, binding) {
	const mounted = appSource
		.replace(variantImport, `import { ${binding} } from './${variantFile}'`)
		.replace(/export const appConfig: AppConfig = \w+/, `export const appConfig: AppConfig = ${binding}`)
	assert.ok(mounted.includes(`import { ${binding} } from './${variantFile}'`), `${variantFile} 导入未改写`)
	assert.ok(mounted.includes(`export const appConfig: AppConfig = ${binding}`), `${variantFile} 导出绑定未改写`)
	return mounted
}

test('当前配置：入口装配变体与导出身份一致且启动校验通过', async () => {
	const assembly = appSource.match(variantImport)
	assert.ok(assembly, '入口缺少配置变体导入')
	const [, binding, importPath] = assembly
	const variant = await loadUts(path.relative(ROOT, path.resolve(ROOT, 'config', importPath)))
	assert.ok(Object.hasOwn(variant, binding), '变体未导出入口引用的绑定')
	assert.equal(app.appConfig, variant[binding], '入口装配与变体导出身份不一致')
	assert.equal(app.getAppConfig(), app.appConfig, 'getter 未返回装配的同一配置')
	assert.deepEqual(app.validateCurrentConfig(), [], '装配配置未通过启动校验')
})

test('当前配置：账户变体装配保留 Bearer 与受保护页', async () => {
	const mountedApp = await loadUts('config/app.uts', mountVariant('account.uts', 'accountConfig'))
	const { accountConfig } = await loadUts('config/account.uts')
	assert.equal(mountedApp.appConfig, accountConfig, '入口装配与账户变体身份不一致')
	assert.equal(mountedApp.getAppConfig(), mountedApp.appConfig, 'getter 未返回装配的同一配置')
	assert.deepEqual(mountedApp.validateCurrentConfig(), [], '账户配置未通过启动校验')
	assert.equal(mountedApp.appConfig.project.id, 'account-starter')
	assert.equal(mountedApp.appConfig.auth.mode, 'bearer')
	assert.deepEqual(mountedApp.appConfig.router.protectedPages, ['pages/account/index'])
})

test('当前配置：匿名内容变体装配保留免登录与空保护页', async () => {
	const mountedApp = await loadUts('config/app.uts', mountVariant('content.uts', 'contentConfig'))
	const { contentConfig } = await loadUts('config/content.uts')
	assert.equal(mountedApp.appConfig, contentConfig, '入口装配与内容变体身份不一致')
	assert.equal(mountedApp.getAppConfig(), mountedApp.appConfig, 'getter 未返回装配的同一配置')
	assert.deepEqual(mountedApp.validateCurrentConfig(), [], '内容配置未通过启动校验')
	assert.equal(mountedApp.appConfig.project.id, 'content-starter')
	assert.equal(mountedApp.appConfig.auth.mode, 'anonymous')
	assert.deepEqual(mountedApp.appConfig.router.protectedPages, [])
})

test('当前配置：真实导入路径错误会被拒绝', async () => {
	const broken = appSource.replace(variantImport, "import { $1 } from './missing.uts'")
	assert.notEqual(broken, appSource, '故障注入未替换当前有效的变体导入')
	assert.equal(broken.match(variantImport)?.[2], './missing.uts', '故障注入未写入坏路径')
	await assert.rejects(() => loadUts('config/app.uts', broken), {
		code: 'ENOENT',
		path: path.join(ROOT, 'config', 'missing.uts'),
	})
})
