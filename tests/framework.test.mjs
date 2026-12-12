// ColorJS-X 框架自检用例（T3-0）。
// 边界：这些是静态结构断言，不是真机行为验证；uni 全局替身不适用于本文件，禁止把本用例当运行时联调证据。
import { test } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { stripTypeScriptTypes } from 'node:module'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const walk = (dir, exts) => {
	const out = []
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		if (['unpackage', 'node_modules', '.git'].includes(entry.name)) continue
		const full = path.join(dir, entry.name)
		if (entry.isDirectory()) out.push(...walk(full, exts))
		else if (exts.some((e) => entry.name.endsWith(e))) out.push(full)
	}
	return out
}

test('专业版登录：只接受包含有效期的实际令牌', async () => {
	const file = path.join(ROOT, 'api/pro-login-token.uts')
	assert.ok(fs.existsSync(file), '缺少专业版令牌适配')
	const loadDependency = async (relativePath) => {
		const code = read(relativePath).replace(/^import .* from ['"][^'"]+['"]\r?$/gm, '')
		const js = stripTypeScriptTypes(code)
		return import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'))
	}
	Object.assign(globalThis, await loadDependency('config/pro.uts'), await loadDependency('services/password-auth.uts'))
	const code = read('api/pro-login-token.uts').replace(/^import .* from ['"][^'"]+['"]\r?$/gm, '')
	const js = stripTypeScriptTypes(code)
	const { readProToken } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'))
	assert.deepEqual(readProToken({ token: { token: 'opaque-value', expires_in: 300 } }), {
		accessToken: 'opaque-value', expiresIn: 300
	})
	assert.equal(readProToken({ token: { token: '', expires_in: 300 } }), null)
	assert.equal(readProToken({ token: { token: 'opaque-value' } }), null)
	assert.equal(readProToken({}), null)
})

test('专业版登录：保留地址门禁并复用通用登录核心', () => {
	const auth = read('api/pro-auth.uts')
	const token = read('api/pro-login-token.uts')
	assert.ok(auth.includes('isProDemoEnabled()'))
	assert.ok(auth.includes('submitPasswordLogin(proPasswordAuth'))
	assert.ok(token.includes('readPasswordTokens(data, proPasswordAuth)'))
	assert.ok(!auth.includes("url: '/api/Login/GetJwtToken'"))
})

test('类型契约：字段只在允许清单内且类型别名唯一', () => {
	const api = read('types/api.uts')
	const auth = read('types/auth.uts')
	const fields = [...api.matchAll(/^\t(\w+):/gm)].map((m) => m[1])
	const authFields = [...auth.matchAll(/^\t(\w+):/gm)].map((m) => m[1])
	const allowedApi = ['code', 'message', 'data', 'traceId', 'list', 'total', 'page', 'pageSize', 'hasMore', 'url', 'method', 'data', 'header', 'timeout', 'auth']
	const allowedAuth = ['accessToken', 'expiresIn']
	assert.deepEqual(fields, allowedApi)
	assert.deepEqual(authFields, allowedAuth)
	const aliases = [...(api + auth).matchAll(/export type (\w+)/g)].map((m) => m[1])
	assert.equal(new Set(aliases).size, aliases.length)
	const app = read('config/app.uts')
	const assembly = app.match(/^import \{ (\w+) \} from '(\.\/[\w-]+\.uts)'\r?$/m)
	assert.ok(assembly, '入口缺少配置变体导入')
	assert.ok(app.includes(`export const appConfig: AppConfig = ${assembly[1]}`), '入口导出未装配导入的变体绑定')
	assert.ok(read(`config/${assembly[2].replace(/^\.\//, '')}`).includes(`export const ${assembly[1]}: AppConfig`), '变体未导出入口引用的绑定')
	assert.ok(/"vapor"\s*:\s*true/.test(read('manifest.json')))
})

test('静态扫描：uni.request 唯一出口，业务层零命中', () => {
	const hits = walk(ROOT, ['.uts', '.uvue']).filter((f) => read(path.relative(ROOT, f)).includes('uni.request'))
	assert.equal(hits.length, 1)
	assert.equal(path.relative(ROOT, hits[0]).replace(/\\/g, '/'), 'utils/request.uts')
	for (const dir of ['pages', 'api', 'router', 'stores']) {
		const dirHits = walk(path.join(ROOT, dir), ['.uts', '.uvue']).filter((f) => read(path.relative(ROOT, f)).includes('uni.request'))
		assert.equal(dirHits.length, 0, `${dir} 不应出现 uni.request`)
	}
})

test('静态扫描：契约字段无第二份定义', () => {
	const files = walk(ROOT, ['.uts']).map((f) => path.relative(ROOT, f)).filter((f) => !f.startsWith('uni_modules/'))
	const defs = files.flatMap((f) => [...read(f).matchAll(/export type (\w+)/g)].map((m) => m[1]))
	assert.equal(new Set(defs).size, defs.length)
})

test('健康：装配点、守卫、登录态导出齐全', () => {
	const main = read('main.uts')
	assert.equal((main.match(/createSSRApp\(App\)/g) || []).length, 1)
	assert.ok(!/initTheme|initLocale/.test(main))
	assert.ok(main.includes('installRouterGuard()'))
	assert.ok(main.includes('validateCurrentConfig()'))
	const app = read('App.uvue')
	assert.equal((app.match(/initTheme/g) || []).length, 2)
	assert.equal((app.match(/initLocale/g) || []).length, 2)
	const auth = read('stores/auth.uts')
	for (const name of ['login', 'logout', 'isLogin', 'token']) {
		assert.ok(auth.includes(`export function ${name}`), `缺少 ${name}`)
	}
	const guard = read('router/guard.uts')
	const access = read('router/access.uts')
	assert.ok(access.includes('export function needAuth'))
	assert.ok(guard.includes('export function beforeEach'))
	const pages = read('pages.json')
	for (const node of ['"easycom"', '"globalStyle"', '"uniIdRouter"']) {
		assert.ok(pages.includes(node), `缺少 ${node}`)
	}
})

test('令牌注入：beforeRequest 写入 Authorization', () => {
	const code = read('utils/interceptors.uts')
	assert.ok(code.includes('options.auth'))
	assert.ok(code.includes('Authorization'))
	assert.ok(code.includes('Bearer '))
})

test('401 直接退出：唯一请求且不声称刷新能力', () => {
	const code = read('utils/request.uts')
	assert.equal((code.match(/uni\.request\(/g) || []).length, 1)
	assert.ok(code.includes('logout()'))
	assert.ok(!/REFRESH_URL|refreshToken|refreshing|pending|replay|retry/i.test(code))
})

test('路由边界：显式受保护页面由应用配置决定', () => {
	const guard = read('router/guard.uts')
	const access = read('router/access.uts')
	assert.ok(guard.includes('installRouterGuard'))
	assert.ok(guard.includes('getAppConfig()'))
	assert.ok(access.includes('config.router.protectedPages'))
	assert.ok(read('config/account.uts').includes('pages/account/index'))
	assert.ok(read('config/content.uts').includes('protectedPages: []'))
})
