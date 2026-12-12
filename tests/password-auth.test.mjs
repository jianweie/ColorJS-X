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

const adapter = await loadUts('services/password-auth.uts')
const auth = {
	path: '/api/login',
	method: 'POST',
	usernameField: 'username',
	passwordField: 'password',
	headers: null,
	tokenPath: 'data.accessToken',
	expiresIn: { path: 'data.expiresIn', unit: 'milliseconds' }
}

test('登录请求：按配置写账号密码、补 JSON 头且不注入旧令牌', () => {
	const options = adapter.createPasswordLoginOptions(auth, ' alice ', ' secret ')
	assert.equal(options.url, '/api/login')
	assert.equal(options.method, 'POST')
	assert.equal(options.auth, false)
	assert.equal(options.timeout, 0)
	assert.equal(options.data.getString('username'), ' alice ')
	assert.equal(options.data.getString('password'), ' secret ')
	assert.equal(options.header.getString('Content-Type'), 'application/json')
})

test('登录请求：复制自定义头且不修改配置对象', () => {
	const configuredHeaders = new FakeUTSJSONObject({ 'Content-Type': 'application/x-www-form-urlencoded', 'X-App': 'demo' })
	const configured = { ...auth, headers: configuredHeaders }
	const options = adapter.createPasswordLoginOptions(configured, 'alice', 'secret')
	assert.equal(options.header.getString('Content-Type'), 'application/x-www-form-urlencoded')
	assert.equal(options.header.getString('X-App'), 'demo')
	options.header.set('X-App', 'changed')
	assert.equal(configuredHeaders.getString('X-App'), 'demo')
})

test('登录请求：GET 不自动补 JSON 头', () => {
	const options = adapter.createPasswordLoginOptions({ ...auth, method: 'GET' }, 'alice', 'secret')
	assert.equal(options.header.getString('Content-Type'), null)
})

test('令牌解析：支持根路径和嵌套路径并按秒保存', () => {
	const root = { ...auth, tokenPath: 'accessToken', expiresIn: { path: 'expiresIn', unit: 'seconds' } }
	assert.deepEqual(adapter.readPasswordTokens(new FakeUTSJSONObject({ accessToken: 'opaque', expiresIn: 3600 }), root), {
		accessToken: 'opaque', expiresIn: 3600
	})
	assert.deepEqual(adapter.readPasswordTokens(new FakeUTSJSONObject({ data: { accessToken: 'opaque', expiresIn: 3600 } }), root), null)
})

test('令牌解析：毫秒有效期向上取整为秒', () => {
	assert.deepEqual(adapter.readPasswordTokens(new FakeUTSJSONObject({ data: { accessToken: 'opaque', expiresIn: 1500 } }), auth), {
		accessToken: 'opaque', expiresIn: 2
	})
})

test('令牌解析：未配置有效期返回 0', () => {
	const noExpiry = { ...auth, expiresIn: null }
	assert.deepEqual(adapter.readPasswordTokens(new FakeUTSJSONObject({ data: { accessToken: 'opaque' } }), noExpiry), {
		accessToken: 'opaque', expiresIn: 0
	})
})

test('令牌解析：空令牌、非字符串或缺失路径均拒绝', () => {
	assert.equal(adapter.readPasswordTokens(new FakeUTSJSONObject({ data: { accessToken: '', expiresIn: 1500 } }), auth), null)
	assert.equal(adapter.readPasswordTokens(new FakeUTSJSONObject({ data: { accessToken: 123, expiresIn: 1500 } }), auth), null)
	assert.equal(adapter.readPasswordTokens(new FakeUTSJSONObject({}), auth), null)
})

test('令牌解析：配置有效期后缺失、非数字或非正数均拒绝', () => {
	for (const expiresIn of [undefined, '1500', 0, -1, NaN, Infinity]) {
		const body = new FakeUTSJSONObject({ data: { accessToken: 'opaque', expiresIn } })
		assert.equal(adapter.readPasswordTokens(body, auth), null)
	}
})

test('令牌解析：不把数组当作对象路径容器', () => {
	const body = new FakeUTSJSONObject({ data: [{ accessToken: 'opaque', expiresIn: 1500 }] })
	assert.equal(adapter.readPasswordTokens(body, auth), null)
})

test('令牌解析：兼容普通对象且不改写令牌原文', () => {
	assert.deepEqual(adapter.readPasswordTokens({ data: { accessToken: ' opaque ', expiresIn: 1500 } }, auth), {
		accessToken: ' opaque ', expiresIn: 2
	})
})

const authPolicy = await loadUts('services/auth-policy.uts')
Object.assign(globalThis, authPolicy)

function runtimeConfig() {
	return {
		auth: {
			mode: 'bearer',
			provider: 'password',
			password: { ...auth, tokenPath: 'accessToken', expiresIn: { path: 'expiresIn', unit: 'seconds' } }
		},
		network: { dataSource: 'remote', baseUrl: 'https://example.test' }
	}
}

let activeConfig = runtimeConfig()
let requestHandler = null
let requestCalls = 0
let capturedOptions = null
let loginCalls = 0
let savedTokens = null
let loginResult = true

Object.assign(globalThis, {
	...adapter,
	getAppConfig: () => activeConfig,
	request: (options, success, fail) => {
		requestCalls++
		capturedOptions = options
		requestHandler(options, success, fail)
	},
	login: (tokens) => {
		loginCalls++
		savedTokens = tokens
		return loginResult
	}
})

const passwordApi = await loadUts('api/password-auth.uts')

function resetRuntime() {
	activeConfig = runtimeConfig()
	requestHandler = (options, success) => success({
		code: 0,
		message: '成功',
		data: new FakeUTSJSONObject({ accessToken: 'access-1', expiresIn: 3600 }),
		traceId: null
	})
	requestCalls = 0
	capturedOptions = null
	loginCalls = 0
	savedTokens = null
	loginResult = true
}

test('认证策略：仅完整远端账号密码配置启用通用提供方', () => {
	assert.equal(authPolicy.isPasswordAuth(runtimeConfig()), true)
	const anonymous = runtimeConfig()
	anonymous.auth.mode = 'anonymous'
	assert.equal(authPolicy.isPasswordAuth(anonymous), false)
	const mockSource = runtimeConfig()
	mockSource.network.dataSource = 'mock'
	assert.equal(authPolicy.isPasswordAuth(mockSource), false)
	const missingBaseUrl = runtimeConfig()
	missingBaseUrl.network.baseUrl = ''
	assert.equal(authPolicy.isPasswordAuth(missingBaseUrl), false)
	const missingContract = runtimeConfig()
	missingContract.auth.password = null
	assert.equal(authPolicy.isPasswordAuth(missingContract), false)
})

test('通用登录：成功后只请求一次并写一次会话', () => {
	resetRuntime()
	let doneCount = 0
	let rejectedCount = 0
	passwordApi.signInPassword(' alice ', ' secret ', () => { doneCount++ }, () => { rejectedCount++ })
	assert.equal(requestCalls, 1)
	assert.equal(capturedOptions.auth, false)
	assert.equal(capturedOptions.data.getString('username'), 'alice')
	assert.equal(capturedOptions.data.getString('password'), ' secret ')
	assert.equal(loginCalls, 1)
	assert.deepEqual(savedTokens, { accessToken: 'access-1', expiresIn: 3600 })
	assert.equal(doneCount, 1)
	assert.equal(rejectedCount, 0)
})

test('通用登录：业务失败、缺令牌和网络异常均不写会话', () => {
	for (const handler of [
		(options, success, fail) => fail({ code: 401, message: '未登录' }),
		(options, success) => success({ code: 0, message: '成功', data: new FakeUTSJSONObject({}), traceId: null }),
		(options, success, fail) => fail({ errMsg: 'request:fail timeout' })
	]) {
		resetRuntime()
		requestHandler = handler
		let doneCount = 0
		let rejectedCount = 0
		passwordApi.signInPassword('alice', 'secret', () => { doneCount++ }, () => { rejectedCount++ })
		assert.equal(requestCalls, 1)
		assert.equal(loginCalls, 0)
		assert.equal(doneCount, 0)
		assert.equal(rejectedCount, 1)
	}
})

test('通用登录：会话保存失败时只走失败回调且不回成功', () => {
	resetRuntime()
	loginResult = false
	let doneCount = 0
	let rejectedCount = 0
	passwordApi.signInPassword('alice', 'secret', () => { doneCount++ }, () => { rejectedCount++ })
	assert.equal(requestCalls, 1)
	assert.equal(loginCalls, 1)
	assert.deepEqual(savedTokens, { accessToken: 'access-1', expiresIn: 3600 })
	assert.equal(doneCount, 0)
	assert.equal(rejectedCount, 1)
})

test('通用登录：提供方不匹配或空白输入在请求前拒绝', () => {
	resetRuntime()
	activeConfig.auth.provider = 'mock'
	let rejectedCount = 0
	passwordApi.signInPassword('alice', 'secret', () => assert.fail('提供方不匹配不应成功'), () => { rejectedCount++ })
	assert.equal(requestCalls, 0)
	assert.equal(loginCalls, 0)
	assert.equal(rejectedCount, 1)

	resetRuntime()
	passwordApi.signInPassword('   ', 'secret', () => assert.fail('空白账号不应成功'), () => {})
	passwordApi.signInPassword('alice', '', () => assert.fail('空密码不应成功'), () => {})
	assert.equal(requestCalls, 0)
	assert.equal(loginCalls, 0)
})

test('通用登录：提交核心可复用且不重复校验提供方', () => {
	resetRuntime()
	activeConfig.auth.provider = 'pro'
	let doneCount = 0
	const contract = { ...auth, tokenPath: 'accessToken', expiresIn: { path: 'expiresIn', unit: 'seconds' } }
	passwordApi.submitPasswordLogin(contract, 'alice', 'secret', () => { doneCount++ }, () => assert.fail('复用提交不应失败'))
	assert.equal(requestCalls, 1)
	assert.equal(loginCalls, 1)
	assert.equal(doneCount, 1)
})

const proPreset = await loadUts('config/pro.uts')
const proToken = await loadUts('api/pro-login-token.uts')
Object.assign(globalThis, proPreset, proToken, passwordApi)
const proApi = await loadUts('api/pro-auth.uts')

function useProConfig(baseUrl = proPreset.proConfig.network.baseUrl) {
	resetRuntime()
	activeConfig = {
		auth: { provider: 'pro' },
		network: { dataSource: 'remote', baseUrl }
	}
	requestHandler = (options, success) => success({
		code: 0,
		message: '成功',
		data: new FakeUTSJSONObject({ token: { token: 'pro-access', expires_in: 300 } }),
		traceId: null
	})
}

test('专业版登录：地址不符时零请求且不写会话', () => {
	useProConfig('https://example.test')
	let rejectedCount = 0
	proApi.signInPro('alice', 'secret', () => assert.fail('错误地址不应登录成功'), () => { rejectedCount++ })
	assert.equal(requestCalls, 0)
	assert.equal(loginCalls, 0)
	assert.equal(rejectedCount, 1)
})

test('专业版登录：使用固定契约请求并只写一次会话', () => {
	useProConfig()
	let doneCount = 0
	let rejectedCount = 0
	proApi.signInPro('alice', 'secret', () => { doneCount++ }, () => { rejectedCount++ })
	assert.equal(requestCalls, 1)
	assert.equal(capturedOptions.url, '/api/Login/GetJwtToken')
	assert.equal(capturedOptions.data.getString('userName'), 'alice')
	assert.equal(capturedOptions.data.getString('password'), 'secret')
	assert.equal(loginCalls, 1)
	assert.deepEqual(savedTokens, { accessToken: 'pro-access', expiresIn: 300 })
	assert.equal(doneCount, 1)
	assert.equal(rejectedCount, 0)
})

test('专业版登录：接口失败时零会话写入', () => {
	useProConfig()
	requestHandler = (options, success, fail) => fail({ code: 401, message: '登录失败' })
	let rejectedCount = 0
	proApi.signInPro('alice', 'wrong', () => assert.fail('失败响应不应登录成功'), () => { rejectedCount++ })
	assert.equal(requestCalls, 1)
	assert.equal(loginCalls, 0)
	assert.equal(rejectedCount, 1)
})
