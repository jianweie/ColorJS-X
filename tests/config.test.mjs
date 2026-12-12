import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { stripTypeScriptTypes } from 'node:module'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
let moduleId = 0

async function loadUts(relativePath) {
	const absolutePath = path.resolve(ROOT, relativePath)
	const raw = fs.readFileSync(absolutePath, 'utf8')
	const imports = [...raw.matchAll(/^import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"]\r?$/gm)]
	for (const match of imports) {
		if (!match[2].startsWith('.')) continue
		const dependencyPath = path.resolve(path.dirname(absolutePath), match[2])
		Object.assign(globalThis, await loadUts(path.relative(ROOT, dependencyPath)))
	}
	const source = raw.replace(/^import .* from ['"][^'"]+['"]\r?$/gm, '')
	const javascript = stripTypeScriptTypes(source, { mode: 'strip' })
	const url = `data:text/javascript;base64,${Buffer.from(javascript).toString('base64')}#${moduleId++}`
	return import(url)
}

const rules = await loadUts('services/config-rules.uts')
const { contentConfig } = await loadUts('config/content.uts')
const { accountConfig } = await loadUts('config/account.uts')
const { proConfig } = await loadUts('config/pro.uts')

function passwordConfig() {
	const config = structuredClone(proConfig)
	config.auth.provider = 'password'
	config.auth.loginPage = 'pages/auth/login/index'
	config.auth.password = {
		path: '/api/Login/GetJwtToken',
		method: 'POST',
		usernameField: 'userName',
		passwordField: 'password',
		headers: null,
		tokenPath: 'token.token',
		expiresIn: { path: 'token.expires_in', unit: 'seconds' }
	}
	config.router.publicPages = ['pages/index/index', 'pages/auth/login/index']
	config.router.protectedPages = ['pages/account/index']
	return config
}

test('配置校验：内容变体通过且保持匿名免登录', () => {
	assert.deepEqual(rules.validateAppConfig(contentConfig), [])
	assert.equal(contentConfig.auth.mode, 'anonymous')
	assert.equal(contentConfig.auth.provider, 'mock')
	assert.deepEqual(contentConfig.router.protectedPages, [])
	assert.equal(contentConfig.network.dataSource, 'mock')
})

test('配置校验：账户变体通过且使用无刷新令牌 Bearer', () => {
	assert.deepEqual(rules.validateAppConfig(accountConfig), [])
	assert.equal(accountConfig.auth.mode, 'bearer')
	assert.equal(accountConfig.auth.storage, 'local')
	assert.equal(accountConfig.auth.loginPage, 'pages/auth/login/index')
	assert.deepEqual(accountConfig.router.protectedPages, ['pages/account/index'])
})

test('配置校验：专业版变体保留真实接口与独立登录页', () => {
	assert.deepEqual(rules.validateAppConfig(proConfig), [])
	assert.equal(proConfig.network.dataSource, 'remote')
	assert.equal(proConfig.auth.provider, 'pro')
	assert.equal(proConfig.network.response, 'business-code')
	assert.equal(proConfig.network.baseUrl, 'https://admin.pro.demo.coreshop.cn')
	assert.deepEqual(proConfig.router.protectedPages, ['pages/pro-account/index'])
})

test('配置校验：通用账号密码配置可通过', () => {
	assert.deepEqual(rules.validateAppConfig(passwordConfig()), [])
})

test('配置校验：通用账号密码联调变体使用现有页面与演示后端', async () => {
	const { passwordProConfig } = await loadUts('config/password-pro.uts')
	assert.deepEqual(rules.validateAppConfig(passwordProConfig), [])
	assert.equal(passwordProConfig.auth.provider, 'password')
	assert.equal(passwordProConfig.auth.loginPage, 'pages/auth/login/index')
	assert.equal(passwordProConfig.network.baseUrl, proConfig.network.baseUrl)
	assert.deepEqual(passwordProConfig.router.protectedPages, ['pages/account/index'])
})

test('配置校验：旧变体显式不使用账号密码契约', () => {
	assert.equal(contentConfig.auth.password, null)
	assert.equal(accountConfig.auth.password, null)
	assert.equal(proConfig.auth.password, null)
})

test('配置校验：通用账号密码提供方拒绝非法组合', () => {
	const anonymous = passwordConfig()
	anonymous.auth.mode = 'anonymous'
	assert.ok(rules.validateAppConfig(anonymous).includes('password 认证提供方必须使用 Bearer 模式'))

	const mockSource = passwordConfig()
	mockSource.network.dataSource = 'mock'
	assert.ok(rules.validateAppConfig(mockSource).includes('password 认证提供方必须使用远端数据源'))

	const missingContract = passwordConfig()
	missingContract.auth.password = null
	assert.ok(rules.validateAppConfig(missingContract).includes('password 认证提供方必须配置登录契约'))

	const missingBaseUrl = passwordConfig()
	missingBaseUrl.network.baseUrl = ''
	assert.ok(rules.validateAppConfig(missingBaseUrl).includes('password 认证提供方必须配置远端地址'))

	const unusedContract = structuredClone(accountConfig)
	unusedContract.auth.password = passwordConfig().auth.password
	assert.ok(rules.validateAppConfig(unusedContract).includes('auth.password 仅 password 认证提供方使用'))
})

test('配置校验：通用登录路径拒绝完整网址、双斜线、查询串、哈希和空白', () => {
	for (const value of ['https://example.test/login', '//example.test/login', '/login?next=/', '/login#top', '/log in', '/login\t']) {
		const config = passwordConfig()
		config.auth.password.path = value
		assert.ok(rules.validateAppConfig(config).includes('password 登录路径必须是以 / 开头的相对路径'), value)
	}
})

test('配置校验：通用登录请求字段与令牌路径必须合法', () => {
	const cases = [
		['method', 'DELETE', 'password 登录方式仅支持 GET、POST、PUT、PATCH'],
		['usernameField', ' ', 'password 登录账号字段和密码字段不能为空或相同'],
		['passwordField', 'userName', 'password 登录账号字段和密码字段不能为空或相同'],
		['tokenPath', 'token..token', 'password 令牌路径格式无效'],
		['tokenPath', '.token', 'password 令牌路径格式无效']
	]
	for (const [field, value, message] of cases) {
		const config = passwordConfig()
		config.auth.password[field] = value
		assert.ok(rules.validateAppConfig(config).includes(message), field)
	}
})

test('配置校验：通用登录有效期路径和单位必须合法', () => {
	const badPath = passwordConfig()
	badPath.auth.password.expiresIn.path = 'token.'
	assert.ok(rules.validateAppConfig(badPath).includes('password 有效期路径格式无效'))

	const badUnit = passwordConfig()
	badUnit.auth.password.expiresIn.unit = 'minutes'
	assert.ok(rules.validateAppConfig(badUnit).includes('password 有效期单位仅支持 seconds、milliseconds'))
})

test('配置校验：仅接受首轮已实现的传输方式', () => {
	const config = structuredClone(accountConfig)
	config.network.transport = 'graphql'
	assert.ok(rules.validateAppConfig(config).includes('network.transport 仅支持 rest'))
})

test('配置校验：仅接受已实现的响应约定且自定义映射必须完整', () => {
	const unsupported = structuredClone(accountConfig)
	unsupported.network.response = 'websocket'
	assert.ok(rules.validateAppConfig(unsupported).includes('network.response 仅支持 business-code、http-status、custom'))

	const missingMapping = structuredClone(accountConfig)
	missingMapping.network.response = 'custom'
	missingMapping.network.responseMapping = null
	assert.ok(rules.validateAppConfig(missingMapping).includes('自定义响应必须提供完整字段映射'))

	const incompleteMapping = structuredClone(accountConfig)
	incompleteMapping.network.response = 'custom'
	incompleteMapping.network.responseMapping = { code: '', message: 'msg', data: 'result', traceId: 'requestId' }
	assert.ok(rules.validateAppConfig(incompleteMapping).includes('自定义响应必须提供完整字段映射'))
})

test('配置校验：自定义响应映射通过且不修改原字段', () => {
	const config = structuredClone(accountConfig)
	config.network.response = 'custom'
	config.network.responseMapping = { code: 'status', message: 'msg', data: 'result', traceId: 'requestId' }
	assert.deepEqual(rules.validateAppConfig(config), [])
	assert.deepEqual(config.network.responseMapping, { code: 'status', message: 'msg', data: 'result', traceId: 'requestId' })
})

test('配置校验：超时必须为正整数', () => {
	for (const timeout of [0, -1, 1.5]) {
		const config = structuredClone(accountConfig)
		config.network.timeout = timeout
		assert.ok(rules.validateAppConfig(config).includes('network.timeout 必须为正整数'))
	}
})

test('配置校验：生产远端地址不能为空', () => {
	const config = structuredClone(accountConfig)
	config.env = 'prod'
	config.network.dataSource = 'remote'
	config.network.baseUrl = ''
	assert.ok(rules.validateAppConfig(config).includes('生产远端地址不能为空'))
})

test('配置校验：生产环境禁止模拟数据', () => {
	const config = structuredClone(accountConfig)
	config.env = 'prod'
	assert.ok(rules.validateAppConfig(config).includes('生产环境禁止模拟数据'))
})

test('发布门禁：默认开发模拟配置不得发布', () => {
	const errors = rules.validateReleaseConfig(accountConfig)
	assert.ok(errors.includes('发布配置必须使用 prod 环境'))
	assert.ok(errors.includes('发布配置必须使用远端数据源'))
})

test('发布门禁：生产远端配置通过', () => {
	const config = structuredClone(proConfig)
	config.env = 'prod'
	assert.deepEqual(rules.validateReleaseConfig(config), [])
})

test('发布门禁：生产模拟配置仍不得发布', () => {
	const config = structuredClone(contentConfig)
	config.env = 'prod'
	const errors = rules.validateReleaseConfig(config)
	assert.ok(errors.includes('生产环境禁止模拟数据'))
	assert.ok(errors.includes('发布配置必须使用远端数据源'))
})

test('配置校验：匿名应用不能配置受保护页面', () => {
	const config = structuredClone(contentConfig)
	config.router.protectedPages = ['pages/private/index']
	assert.ok(rules.validateAppConfig(config).includes('匿名应用不能配置受保护页面'))
})

test('配置校验：Bearer 应用必须提供登录页', () => {
	const config = structuredClone(accountConfig)
	config.auth.loginPage = ''
	assert.ok(rules.validateAppConfig(config).includes('Bearer 应用必须提供登录页'))
})

test('配置校验：认证提供方必须匹配数据源', () => {
	const remoteMock = structuredClone(accountConfig)
	remoteMock.network.dataSource = 'remote'
	remoteMock.network.baseUrl = 'https://example.test'
	assert.ok(rules.validateAppConfig(remoteMock).includes('mock 认证提供方必须使用模拟数据源'))

	const mockPro = structuredClone(proConfig)
	mockPro.network.dataSource = 'mock'
	assert.ok(rules.validateAppConfig(mockPro).includes('pro 认证提供方必须使用远端数据源'))
})

test('配置校验：Bearer 应用至少配置一个受保护页面', () => {
	const config = structuredClone(accountConfig)
	config.router.protectedPages = []
	assert.ok(rules.validateAppConfig(config).includes('Bearer 应用至少配置一个受保护页面'))
})

test('配置校验：Bearer 登录页必须公开且不能同时受保护', () => {
	const missingPublic = structuredClone(accountConfig)
	missingPublic.router.publicPages = ['pages/index/index']
	assert.ok(rules.validateAppConfig(missingPublic).includes('Bearer 登录页必须公开且不能同时受保护'))

	const overlap = structuredClone(accountConfig)
	overlap.router.protectedPages.push(overlap.auth.loginPage)
	assert.ok(rules.validateAppConfig(overlap).includes('Bearer 登录页必须公开且不能同时受保护'))
})

test('配置校验：拒绝未实现的存储、数据源、日志和更新选项', () => {
	const cases = [
		['auth.storage', 'secure', 'auth.storage 仅支持 local'],
		['network.dataSource', 'cache', 'network.dataSource 仅支持 remote、mock'],
		['observability.reporter', 'remote', 'observability.reporter 仅支持 console'],
		['release.update', 'silent', 'release.update 仅支持 off'],
		['auth.provider', 'oauth', 'auth.provider 仅支持 mock、pro、password']
	]
	for (const [field, value, message] of cases) {
		const config = structuredClone(accountConfig)
		if (field.startsWith('auth.')) config.auth[field.slice(5)] = value
		else if (field.startsWith('network.')) config.network[field.slice(8)] = value
		else if (field.startsWith('observability.')) config.observability[field.slice(14)] = value
		else config.release[field.slice(8)] = value
		assert.ok(rules.validateAppConfig(config).includes(message), field)
	}
})

test('配置校验：项目标识、名称和环境不能为空或未知', () => {
	const emptyId = structuredClone(contentConfig)
	emptyId.project.id = ''
	assert.ok(rules.validateAppConfig(emptyId).includes('project.id 不能为空'))

	const emptyName = structuredClone(contentConfig)
	emptyName.project.name = ''
	assert.ok(rules.validateAppConfig(emptyName).includes('project.name 不能为空'))

	const unknownEnv = structuredClone(contentConfig)
	unknownEnv.env = 'staging'
	assert.ok(rules.validateAppConfig(unknownEnv).includes('env 仅支持 dev、test、prod'))
})
