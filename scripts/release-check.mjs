import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { stripTypeScriptTypes } from 'node:module'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const cache = new Map()
let moduleId = 0

async function loadUts(relativePath) {
	const absolutePath = path.resolve(ROOT, relativePath)
	if (cache.has(absolutePath)) return cache.get(absolutePath)
	const source = fs.readFileSync(absolutePath, 'utf8')
	const imports = [...source.matchAll(/^import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"]\r?$/gm)]
	for (const match of imports) {
		if (!match[2].startsWith('.')) continue
		const dependencyPath = path.resolve(path.dirname(absolutePath), match[2])
		Object.assign(globalThis, await loadUts(path.relative(ROOT, dependencyPath)))
	}
	const javascript = stripTypeScriptTypes(source.replace(/^import .* from ['"][^'"]+['"]\r?$/gm, ''), { mode: 'strip' })
	const loaded = import('data:text/javascript;base64,' + Buffer.from(javascript).toString('base64') + '#' + moduleId++)
	cache.set(absolutePath, loaded)
	return loaded
}

const rules = await loadUts('services/config-rules.uts')
const { appConfig } = await loadUts('config/app.uts')
const errors = rules.validateReleaseConfig(appConfig)
if (errors.length > 0) {
	console.error('发布配置检查未通过：')
	for (const error of errors) console.error('- ' + error)
	process.exitCode = 1
} else {
	console.log('发布配置检查通过：' + appConfig.project.id + '（prod + remote）')
}
