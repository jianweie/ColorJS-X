import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { stripTypeScriptTypes } from 'node:module'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
let moduleId = 0

class FakeUTSJSONObject {
	constructor(value = {}) {
		this.values = value instanceof FakeUTSJSONObject ? { ...value.values } : { ...value }
	}
	get(key) { return this.values[key] ?? null }
	getAny(key) { return this.values[key] ?? null }
	getString(key) { return typeof this.values[key] === 'string' ? this.values[key] : null }
	getNumber(key) { return typeof this.values[key] === 'number' ? this.values[key] : null }
	getBoolean(key) { return typeof this.values[key] === 'boolean' ? this.values[key] : null }
	getArray(key) { return Array.isArray(this.values[key]) ? this.values[key] : null }
	set(key, value) { this.values[key] = value }
}

globalThis.UTSJSONObject = FakeUTSJSONObject

async function loadUts(relativePath) {
	const source = fs.readFileSync(path.join(ROOT, relativePath), 'utf8')
		.replace(/^import .* from ['"][^'"]+['"]\r?$/gm, '')
	const javascript = stripTypeScriptTypes(source, { mode: 'strip' })
	const url = `data:text/javascript;base64,${Buffer.from(javascript).toString('base64')}#${moduleId++}`
	return import(url)
}

const response = await loadUts('services/response.uts')
const authPolicy = await loadUts('services/auth-policy.uts')
const mock = await loadUts('services/mock.uts')
Object.assign(globalThis, authPolicy)
const interceptors = await loadUts('utils/interceptors.uts')
const { accountConfig } = await loadUts('config/account.uts')
const { contentConfig } = await loadUts('config/content.uts')

function customConfig() {
	const config = structuredClone(accountConfig)
	config.network.response = 'custom'
	config.network.responseMapping = { code: 'status', message: 'message', data: 'payload', traceId: 'requestId', status: 'ok' }
	return config
}

function options(overrides = {}) {
	return { url: '/api/account/profile', method: 'GET', data: {}, header: {}, timeout: 0, auth: true, ...overrides }
}

test('响应适配：业务码成功时解包 data 并保留 traceId', () => {
	const result = response.normalizeResponse(accountConfig, 200, { code: 0, message: '成功', data: { userName: '阿甲' }, traceId: 'trace-1' })
	assert.deepEqual(result, { code: 0, message: '成功', data: { userName: '阿甲' }, traceId: 'trace-1' })
})

test('响应适配：业务码模式兼容 msg 字段', () => {
	assert.equal(response.normalizeResponse(accountConfig, 200, { code: 0, msg: '旧字段消息' }).message, '旧字段消息')
})

test('响应适配：HTTP 200 不掩盖业务失败', () => {
	const result = response.normalizeResponse(accountConfig, 200, { code: 403, message: '无权限', data: null })
	assert.equal(result.code, 403)
	assert.equal(result.message, '无权限')
	assert.deepEqual(result.data, {})
})

test('响应适配：HTTP 401 优先于业务成功码', () => {
	const result = response.normalizeResponse(accountConfig, 401, { code: 0, message: '不应成功', data: {} })
	assert.equal(result.code, 401)
	assert.equal(result.message, '不应成功')
})

test('响应适配：HTTP 状态模式不要求业务码且保留原始数据', () => {
	const config = structuredClone(accountConfig)
	config.network.response = 'http-status'
	const data = { content: '纯 HTTP 响应' }
	assert.deepEqual(response.normalizeResponse(config, 204, null), { code: 0, message: '请求成功', data: {}, traceId: null })
	assert.deepEqual(response.normalizeResponse(config, 200, data), { code: 0, message: '请求成功', data, traceId: null })
	assert.equal(response.normalizeResponse(config, 500, { message: '服务异常' }).code, 500)
})

test('响应适配：status=false 且业务码为 0 时判为失败并保留 data', () => {
	const config = customConfig()
	const data = { reason: '库存不足' }
	const result = response.normalizeResponse(config, 200, {
		status: 0,
		ok: false,
		message: '库存不足',
		payload: data,
		requestId: 'status-false'
	})
	assert.equal(result.code, 500)
	assert.equal(result.message, '库存不足')
	assert.deepEqual(result.data, data)
})

test('响应适配：平台对象的 status=false 同样判为失败', () => {
	const result = response.normalizeResponse(customConfig(), 200, new FakeUTSJSONObject({
		status: 0,
		ok: false,
		message: '平台失败',
		payload: { reason: '平台对象' },
		requestId: 'status-false-platform'
	}))
	assert.equal(result.code, 500)
	assert.deepEqual(result.data, { reason: '平台对象' })
})
test('响应适配：自定义映射读取映射后的业务数据', () => {
	const result = response.normalizeResponse(customConfig(), 200, { status: 0, message: '映射成功', payload: { id: 7 }, requestId: 'custom-trace', code: 999 })
	assert.deepEqual(result, { code: 0, message: '映射成功', data: { id: 7 }, traceId: 'custom-trace' })
})

test('响应适配：自定义映射缺失时返回明确失败', () => {
	const config = customConfig()
	config.network.responseMapping = null
	const result = response.normalizeResponse(config, 200, { status: 0 })
	assert.equal(result.code, 500)
	assert.equal(result.message, '自定义响应映射未配置')
})

test('响应适配：空响应使用默认消息、空数据和空追踪号', () => {
	assert.deepEqual(response.normalizeResponse(accountConfig, 200, null), { code: 500, message: '请求失败', data: {}, traceId: null })
	assert.deepEqual(response.normalizeResponse(accountConfig, 200, {}), { code: 500, message: '请求失败', data: {}, traceId: null })
})

test('响应适配：兼容 UTSJSONObject 的真实读取方式', () => {
	const body = new FakeUTSJSONObject({ code: 0, message: '平台对象', data: { ok: true }, traceId: 'platform-trace' })
	assert.deepEqual(response.normalizeResponse(accountConfig, 200, body), { code: 0, message: '平台对象', data: { ok: true }, traceId: 'platform-trace' })
	const mapped = response.normalizeResponse(customConfig(), 200, new FakeUTSJSONObject({ status: 0, message: '自定义平台对象', payload: 3, requestId: 'mapped-trace' }))
	assert.deepEqual(mapped, { code: 0, message: '自定义平台对象', data: 3, traceId: 'mapped-trace' })
})

test('请求头：Bearer 模式注入令牌并保留原有请求头', () => {
	const original = options({ header: { 'Content-Type': 'application/json' } })
	const prepared = interceptors.beforeRequest(original, 'access-1', accountConfig)
	assert.equal(prepared.header.getString('Authorization'), 'Bearer access-1')
	assert.equal(prepared.header.getString('Content-Type'), 'application/json')
	assert.equal(original.header.Authorization, undefined, '不应修改调用方原始对象')
})

test('请求头：匿名应用即使请求标记 auth 也不注入令牌', () => {
	const prepared = interceptors.beforeRequest(options({ header: { 'X-Test': 'content' } }), 'stale-token', contentConfig)
	assert.equal(prepared.header.getString('Authorization'), null)
	assert.equal(prepared.header.getString('X-Test'), 'content')
})

test('请求头：登录请求和空令牌不注入 Authorization', () => {
	assert.equal(interceptors.beforeRequest(options({ auth: false, header: { 'Content-Type': 'application/json' } }), 'access-1', accountConfig).header.getString('Authorization'), null)
	const empty = interceptors.beforeRequest(options({ header: {} }), '', accountConfig)
	assert.equal(empty.header.getString('Authorization'), null)
})

test('认证策略：仅 Bearer 且数据源为模拟时启用模拟提供方', () => {
	assert.equal(authPolicy.shouldAuthenticate(accountConfig, options()), true)
	assert.equal(authPolicy.shouldAuthenticate(contentConfig, options()), false)
	assert.equal(authPolicy.shouldAuthenticate(accountConfig, options({ auth: false })), false)
	const remote = structuredClone(accountConfig)
	remote.network.dataSource = 'remote'
	assert.equal(authPolicy.isMockAuth(remote), false)
	const pro = structuredClone(accountConfig)
	pro.auth.provider = 'pro'
	assert.equal(authPolicy.isMockAuth(pro), false)
})

test('模拟会话：拒绝空账号或空密码并签发无刷新令牌的访问令牌', () => {
	assert.equal(authPolicy.createMockSession('', 'secret'), null)
	assert.equal(authPolicy.createMockSession('demo', ''), null)
	assert.deepEqual(authPolicy.createMockSession('demo', 'secret'), { accessToken: 'mock-access-token', expiresIn: 0 })
})

test('模拟数据：账户与公开内容路由返回可用业务数据', () => {
	const profile = mock.mockResponse('/api/account/profile')
	assert.equal(profile.code, 0)
	assert.equal(profile.data.getString('userName'), '演示用户')
	const content = mock.mockResponse('/api/content/list?page=1&pageSize=10')
	assert.equal(content.code, 0)
	const items = content.data.getAny('items')
	assert.equal(items.length, 2)
	assert.equal(items[0].getString('title'), 'ColorJS-X 内容起步示例')
})

test('模拟数据：未知路由明确失败而不是回落成功', () => {
	const result = mock.mockResponse('/api/not-configured')
	assert.equal(result.code, 404)
	assert.match(result.message, /未配置模拟接口/)
	assert.deepEqual(result.data, {})
	assert.equal(result.traceId, null)
})

test('错误提示：非成功且非 401 业务码显示服务端消息', () => {
	const toasts = []
	globalThis.uni = { showToast: (value) => toasts.push(value) }
	interceptors.afterResponse({ code: 403, message: '无权限', data: {}, traceId: null })
	interceptors.afterResponse({ code: 401, message: '未登录', data: {}, traceId: null })
	assert.deepEqual(toasts, [{ title: '无权限', icon: 'none' }])
})

let activeConfig = accountConfig
let logoutCount = 0
let networkErrorCount = 0
let currentToken = 'access-1'
let currentEpoch = 1
let tokenCalls = 0
Object.assign(globalThis, {
	getAppConfig: () => activeConfig,
	beforeRequest: interceptors.beforeRequest,
	afterResponse: interceptors.afterResponse,
	onError: () => { networkErrorCount++ },
	token: () => { tokenCalls++; return currentToken },
	logout: () => { logoutCount++ },
	sessionEpoch: () => currentEpoch,
	mockResponse: mock.mockResponse,
	normalizeResponse: response.normalizeResponse
})
const network = await loadUts('utils/request.uts')

test('网络出口：模拟成功直接回调且不调用 uni.request', () => {
	let requestCount = 0
	let result = null
	globalThis.uni = { request: () => { requestCount++ } }
	network.request(options(), (value) => { result = value }, () => assert.fail('模拟账户不应失败'))
	assert.equal(requestCount, 0)
	assert.equal(result.code, 0)
	assert.equal(result.data.getString('userName'), '演示用户')
})

test('网络出口：未知模拟路由失败且不联网', () => {
	let requestCount = 0
	let failure = null
	globalThis.uni = { request: () => { requestCount++ }, showToast: () => {} }
	network.request(options({ url: '/api/missing' }), () => assert.fail('未知路由不应成功'), (value) => { failure = value })
	assert.equal(requestCount, 0)
	assert.equal(failure.code, 404)
	assert.match(failure.message, /未配置模拟接口/)
})

test('网络出口：远端请求使用配置地址、超时和 Authorization 头', () => {
	activeConfig = structuredClone(accountConfig)
	activeConfig.network.dataSource = 'remote'
	activeConfig.network.baseUrl = 'https://example.test'
	activeConfig.network.timeout = 23456
	let captured = null
	let result = null
	globalThis.uni = { request: (value) => {
		captured = value
		value.success({ statusCode: 200, data: { code: 0, message: '远端成功', data: { id: 9 }, traceId: 'remote-trace' } })
	} }
	network.request(options({ header: { 'Content-Type': 'application/json' } }), (value) => { result = value }, () => assert.fail('远端成功不应失败'))
	assert.equal(captured.url, 'https://example.test/api/account/profile')
	assert.equal(captured.timeout, 23456)
	assert.equal(captured.header.getString('Authorization'), 'Bearer access-1')
	assert.equal(captured.header.getString('Content-Type'), 'application/json')
	assert.deepEqual(result, { code: 0, message: '远端成功', data: { id: 9 }, traceId: 'remote-trace' })
	activeConfig = accountConfig
})

test('网络出口：远端 401 清登录态并失败且不重试', () => {
	activeConfig = structuredClone(accountConfig)
	activeConfig.network.dataSource = 'remote'
	currentToken = 'access-1'
	currentEpoch = 1
	logoutCount = 0
	let requestCount = 0
	let failure = null
	globalThis.uni = { request: (value) => {
		requestCount++
		value.success({ statusCode: 401, data: { code: 0, message: '登录已过期', data: {} } })
	} }
	network.request(options(), () => assert.fail('401 不应成功'), (value) => { failure = value })
	assert.equal(requestCount, 1, '当前会话 401 后不重发，发包仅一次')
	assert.equal(logoutCount, 1)
	assert.equal(failure.code, 401)
	activeConfig = accountConfig
})

test('网络出口：网络异常只提示并交回失败回调', () => {
	activeConfig = structuredClone(accountConfig)
	activeConfig.network.dataSource = 'remote'
	networkErrorCount = 0
	const error = { errMsg: 'request:fail timeout' }
	let failure = null
	globalThis.uni = { request: (value) => value.fail(error) }
	network.request(options(), () => assert.fail('网络异常不应成功'), (value) => { failure = value })
	assert.equal(networkErrorCount, 1)
	assert.equal(failure, error)
	activeConfig = accountConfig
})

test('网络出口：缺失或已过期的保护请求零发包且只失败一次', async (t) => {
	// 子场景一（缺失会话）：令牌替身返回空串，输入为「从未登录」
	activeConfig = structuredClone(accountConfig)
	activeConfig.network.dataSource = 'remote'
	activeConfig.network.baseUrl = 'https://example.test'
	currentToken = ''
	currentEpoch = 7
	logoutCount = 0
	let requestCount = 0
	let failCount = 0
	let failure = null
	globalThis.uni = { request: () => { requestCount++ }, showToast: () => {} }
	network.request(options(), () => assert.fail('缺失会话不应成功'), (value) => { failCount++; failure = value })
	assert.equal(requestCount, 0, '缺失会话不应发包')
	assert.equal(failCount, 1, '缺失会话应只失败一次')
	assert.deepEqual(failure, { code: 401, message: '登录已失效，请重新登录', data: {}, traceId: null })

	// 子场景二（真实过期）：接真实 stores/auth.uts 的 token()，可控时钟从有效推进到到期；不改 stores 文件，收尾归还全部替身
	const T0 = 1700000000000
	const realNow = Date.now
	let now = T0
	Date.now = () => now
	const saved = {}
	for (const key of ['ref', 'setStorageString', 'getStorageString', 'removeStorage', 'token', 'logout']) {
		saved[key] = globalThis[key]
	}
	t.after(() => {
		Date.now = realNow
		for (const key of Object.keys(saved)) {
			if (saved[key] === undefined) delete globalThis[key]
			else globalThis[key] = saved[key]
		}
	})
	const store = new Map()
	Object.assign(globalThis, {
		ref: (value) => ({ value }),
		setStorageString: (key, value) => store.set(key, value),
		getStorageString: (key, fallback) => store.has(key) ? store.get(key) : fallback,
		removeStorage: (key) => store.delete(key)
	})
	const realAuth = await loadUts('stores/auth.uts')
	assert.equal(realAuth.login({ accessToken: 'real-access', expiresIn: 3600 }), true, '真实会话应在有效时刻安装成功')
	assert.equal(realAuth.token(), 'real-access', '到期前真实 token() 应返回令牌')
	now = T0 + 3600000
	assert.equal(realAuth.token(), '', '推进到到期时刻后真实 token() 应返回空')

	globalThis.token = realAuth.token
	globalThis.logout = realAuth.logout
	activeConfig = structuredClone(accountConfig)
	activeConfig.network.dataSource = 'remote'
	activeConfig.network.baseUrl = 'https://example.test'
	currentEpoch = 7
	logoutCount = 0
	let expiredRequests = 0
	let expiredFails = 0
	let expiredFailure = null
	globalThis.uni = { request: () => { expiredRequests++ }, showToast: () => {} }
	network.request(options(), () => assert.fail('真实过期会话不应成功'), (value) => { expiredFails++; expiredFailure = value })
	assert.equal(expiredRequests, 0, '真实过期会话不应发包')
	assert.equal(expiredFails, 1, '真实过期会话应只失败一次')
	assert.deepEqual(expiredFailure, { code: 401, message: '登录已失效，请重新登录', data: {}, traceId: null })
	assert.equal(realAuth.token(), '', '请求失败后仍无会话')

	currentToken = 'access-1'
	activeConfig = accountConfig
})

test('网络出口：旧会话迟到的 401 令牌不同不清新会话', () => {
	activeConfig = structuredClone(accountConfig)
	activeConfig.network.dataSource = 'remote'
	activeConfig.network.baseUrl = 'https://example.test'
	currentToken = 'old-token'
	currentEpoch = 1
	logoutCount = 0
	let captured = null
	let failCount = 0
	globalThis.uni = { request: (value) => { captured = value }, showToast: () => {} }
	network.request(options(), () => assert.fail('不应成功'), () => { failCount++ })
	currentToken = 'new-token'
	currentEpoch = 2
	captured.success({ statusCode: 401, data: { code: 0, message: '登录已过期', data: {} } })
	assert.equal(logoutCount, 0, '旧会话迟到响应不应清掉新会话')
	assert.equal(failCount, 1)
	currentToken = 'access-1'
	activeConfig = accountConfig
})

test('网络出口：迟到 401 两次令牌相同仍靠会话代号区分', () => {
	activeConfig = structuredClone(accountConfig)
	activeConfig.network.dataSource = 'remote'
	activeConfig.network.baseUrl = 'https://example.test'
	currentToken = 'same-token'
	currentEpoch = 3
	logoutCount = 0
	let captured = null
	let failCount = 0
	globalThis.uni = { request: (value) => { captured = value }, showToast: () => {} }
	network.request(options(), () => assert.fail('不应成功'), () => { failCount++ })
	currentEpoch = 4
	captured.success({ statusCode: 401, data: { code: 0, message: '登录已过期', data: {} } })
	assert.equal(logoutCount, 0, '同令牌新会话不应被旧响应清除')
	assert.equal(failCount, 1)
	currentToken = 'access-1'
	activeConfig = accountConfig
})

test('网络出口：公开请求与匿名应用的 401 不清会话且不读登录存储', () => {
	const scenarios = [
		{ name: '公开请求', config: structuredClone(accountConfig), opts: options({ auth: false }) },
		{ name: '匿名应用', config: structuredClone(contentConfig), opts: options({ auth: true }) }
	]
	for (const scenario of scenarios) {
		activeConfig = scenario.config
		activeConfig.network.dataSource = 'remote'
		activeConfig.network.baseUrl = 'https://example.test'
		currentToken = 'access-1'
		currentEpoch = 9
		logoutCount = 0
		tokenCalls = 0
		let failCount = 0
		globalThis.uni = { request: (value) => value.success({ statusCode: 401, data: { code: 0, message: '未登录', data: {} } }), showToast: () => {} }
		network.request(scenario.opts, () => assert.fail(`${scenario.name}不应成功`), () => { failCount++ })
		assert.equal(failCount, 1, `${scenario.name}应失败一次`)
		assert.equal(logoutCount, 0, `${scenario.name}不应清会话`)
		assert.equal(tokenCalls, 0, `${scenario.name}不应读取登录存储`)
	}
	activeConfig = accountConfig
})
