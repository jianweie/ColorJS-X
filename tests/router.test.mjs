import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { stripTypeScriptTypes } from 'node:module'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
async function loadUts(relativePath) {
	const source = fs.readFileSync(path.join(ROOT, relativePath), 'utf8')
		.replace(/^import .* from ['"][^'"]+['"]\r?$/gm, '')
	const javascript = stripTypeScriptTypes(source, { mode: 'strip' })
	return import('data:text/javascript;base64,' + Buffer.from(javascript).toString('base64'))
}

// 只截取账户加载的失败回调块：整文件 includes 会误命中 onShow 的同名守卫调用
function failureBlock(source, callName) {
	const call = source.indexOf(callName + '(')
	assert.ok(call >= 0, `缺少 ${callName} 调用`)
	const start = source.indexOf('}, () => {', call)
	assert.ok(start >= 0, `${callName} 缺少失败回调`)
	const end = source.indexOf('\n\t\t})', start)
	assert.ok(end >= 0, `${callName} 失败回调缺少闭合`)
	return source.slice(start, end)
}

const access = await loadUts('router/access.uts')
const { accountConfig } = await loadUts('config/account.uts')
const { contentConfig } = await loadUts('config/content.uts')
const { proConfig, proPasswordAuth } = await loadUts('config/pro.uts')
Object.assign(globalThis, { proConfig, proPasswordAuth })
const { passwordProConfig } = await loadUts('config/password-pro.uts')

test('路由归一化：去掉前导斜杠、查询串和哈希', () => {
	assert.equal(access.normalizeRoute('/pages/account/index?tab=profile#detail'), 'pages/account/index')
	assert.equal(access.normalizeRoute('pages/index/index'), 'pages/index/index')
	assert.equal(access.normalizeRoute('/pages/index/index/'), 'pages/index/index')
	assert.equal(access.normalizeRoute(''), '')
})

test('路由边界：账户变体仅保护显式登记的页面', () => {
	assert.equal(access.needAuth(accountConfig, '/pages/account/index?tab=profile'), true)
	assert.equal(access.needAuth(accountConfig, 'pages/index/index'), false)
	assert.equal(access.needAuth(accountConfig, 'pages/auth/login/index'), false)
	assert.equal(access.needAuth(accountConfig, 'pages/not-registered'), false)
})

test('路由边界：匿名变体全部页面免登录', () => {
	assert.equal(access.needAuth(contentConfig, 'pages/content/index'), false)
	assert.equal(access.needAuth(contentConfig, 'pages/account/index'), false)
})

test('路由边界：专业版变体使用自己的登录页和账户页', () => {
	assert.equal(access.needAuth(proConfig, 'pages/pro-account/index'), true)
	assert.equal(access.isLoginPage(proConfig, '/pages/pro-login/index?from=account'), true)
	assert.equal(access.isLoginPage(accountConfig, 'pages/pro-login/index'), false)
})

test('路由边界：通用登录联调保护账户页并公开登录页', () => {
	assert.equal(access.needAuth(passwordProConfig, '/pages/account/index?tab=profile'), true)
	assert.equal(access.needAuth(passwordProConfig, 'pages/auth/login/index'), false)
	assert.equal(access.isLoginPage(passwordProConfig, '/pages/auth/login/index'), true)
})

test('登录回跳：通用登录联调保留查询串并拒绝外部地址', () => {
	assert.equal(access.resolveReturnTarget(passwordProConfig, '/pages/account/index?tab=profile'), '/pages/account/index?tab=profile')
	assert.equal(access.resolveReturnTarget(passwordProConfig, 'https://example.test/account'), '/pages/account/index')
})

test('登录回跳：保留原受保护页面的查询串', () => {
	assert.equal(access.resolveReturnTarget(accountConfig, '/pages/account/index?tab=profile'), '/pages/account/index?tab=profile')
	assert.equal(access.resolveReturnTarget(accountConfig, 'pages/account/index#detail'), '/pages/account/index#detail')
})

test('登录回跳：无待回跳时进入首个受保护页面', () => {
	assert.equal(access.resolveReturnTarget(accountConfig, ''), '/pages/account/index')
	assert.equal(access.resolveReturnTarget(proConfig, ''), '/pages/pro-account/index')
})

test('登录回跳：拒绝登录页、公开页和外部地址', () => {
	assert.equal(access.resolveReturnTarget(accountConfig, '/pages/auth/login/index'), '/pages/account/index')
	assert.equal(access.resolveReturnTarget(accountConfig, '/pages/index/index'), '/pages/account/index')
	assert.equal(access.resolveReturnTarget(accountConfig, 'https://example.test/account'), '/pages/account/index')
	assert.equal(access.resolveReturnTarget(accountConfig, '//example.test/pages/account/index'), '/pages/account/index')
})

test('登录回跳：匿名变体回退到首个公开页面', () => {
	assert.equal(access.resolveReturnTarget(contentConfig, ''), '/pages/index/index')
	assert.equal(access.resolveReturnTarget(contentConfig, '/pages/account/index'), '/pages/index/index')
})

let guardConfig = accountConfig
let loggedIn = false
const openedPages = []
Object.assign(globalThis, {
	getAppConfig: () => guardConfig,
	isLogin: () => loggedIn,
	needAuth: access.needAuth,
	openPage: (url, method) => openedPages.push({ url, method })
})
const guard = await loadUts('router/guard.uts')

test('全局守卫：为四种页面跳转安装拦截器', () => {
	const names = []
	globalThis.uni = { addInterceptor: (name) => names.push(name) }
	guard.installRouterGuard()
	assert.deepEqual(names, ['navigateTo', 'redirectTo', 'reLaunch', 'switchTab'])
})

test('全局守卫：未登录访问受保护页时改写为配置登录页', () => {
	let interceptor = null
	globalThis.uni = { addInterceptor: (name, value) => { if (name == 'navigateTo') interceptor = value } }
	guard.installRouterGuard()
	const options = { url: '/pages/account/index?tab=profile' }
	assert.equal(interceptor.invoke(options), true)
	assert.equal(options.url, '/pages/auth/login/index')
	assert.equal(guard.takePendingTarget(), '/pages/account/index?tab=profile')
	assert.equal(guard.takePendingTarget(), '')
})

test('全局守卫：通用登录联调未登录时改写账户页并保存回跳', () => {
	guardConfig = passwordProConfig
	loggedIn = false
	let interceptor = null
	globalThis.uni = { addInterceptor: (name, value) => { if (name == 'navigateTo') interceptor = value } }
	guard.installRouterGuard()
	const options = { url: '/pages/account/index?tab=profile' }
	assert.equal(interceptor.invoke(options), true)
	assert.equal(options.url, '/pages/auth/login/index')
	assert.equal(guard.takePendingTarget(), '/pages/account/index?tab=profile')
	guardConfig = accountConfig
})

test('全局守卫：公开页和已登录的受保护页保持原目标', () => {
	let interceptor = null
	globalThis.uni = { addInterceptor: (name, value) => { if (name == 'navigateTo') interceptor = value } }
	guard.installRouterGuard()
	const publicOptions = { url: '/pages/index/index' }
	interceptor.invoke(publicOptions)
	assert.equal(publicOptions.url, '/pages/index/index')
	loggedIn = true
	const protectedOptions = { url: '/pages/account/index' }
	interceptor.invoke(protectedOptions)
	assert.equal(protectedOptions.url, '/pages/account/index')
	loggedIn = false
})

test('全局守卫：匿名应用不拦截账户路径', () => {
	guardConfig = contentConfig
	let interceptor = null
	globalThis.uni = { addInterceptor: (name, value) => { if (name == 'navigateTo') interceptor = value } }
	guard.installRouterGuard()
	const options = { url: '/pages/account/index' }
	interceptor.invoke(options)
	assert.equal(options.url, '/pages/account/index')
	guardConfig = accountConfig
})

test('全局守卫：页面显式检查未登录时跳配置登录页并拒绝进入', () => {
	openedPages.length = 0
	assert.equal(guard.beforeEach('pages/account/index', 'pages/index/index'), false)
	assert.deepEqual(openedPages, [{ url: '/pages/auth/login/index', method: 'redirectTo' }])
	assert.equal(guard.takePendingTarget(), 'pages/account/index')
	loggedIn = true
	assert.equal(guard.beforeEach('pages/account/index', 'pages/index/index'), true)
	loggedIn = false
})

test('全局守卫：过期等价未登录状态保存带参目标并验证回跳', () => {
	let interceptor = null
	globalThis.uni = { addInterceptor: (name, value) => { if (name == 'navigateTo') interceptor = value } }
	guard.installRouterGuard()
	loggedIn = false
	const options = { url: '/pages/account/index?tab=profile' }
	assert.equal(interceptor.invoke(options), true)
	assert.equal(options.url, '/pages/auth/login/index')
	const target = guard.takePendingTarget()
	assert.equal(target, '/pages/account/index?tab=profile')
	assert.equal(access.resolveReturnTarget(accountConfig, target), '/pages/account/index?tab=profile')
})

test('通用账户页：请求失败入口调用本页守卫路径且无直跳', () => {
	const source = fs.readFileSync(path.join(ROOT, 'pages/account/index.uvue'), 'utf8')
	const failure = failureBlock(source, 'getAccount')
	assert.ok(failure.includes("beforeEach('pages/account/index', '')"), '失败回调应传本页路径给守卫')
	assert.ok(!failure.includes('uni.redirectTo'), '失败回调不应直接跳转登录页')
	// 反例证明旧断言的假阳性：onShow 有守卫、失败回调仍是直跳时，整文件 includes 会通过而限定块会失败
	const counter = [
		'\tonShow(() => {',
		"\t\tallowed.value = beforeEach('pages/account/index', '')",
		'\t})',
		'\t\tgetAccount((name: string) => {',
		'\t\t}, () => {',
		'\t\t\tallowed.value = false',
		"\t\t\tuni.redirectTo({ url: '/pages/auth/login/index' })",
		'\t\t})'
	].join('\n')
	assert.ok(counter.includes("beforeEach('pages/account/index', '')"), '反例：整文件检索被 onShow 误命中')
	const counterFailure = failureBlock(counter, 'getAccount')
	assert.ok(!counterFailure.includes("beforeEach('pages/account/index', '')"), '反例：限定失败回调后不再误命中')
	assert.ok(counterFailure.includes('uni.redirectTo'), '反例：限定后仍能检出残留直跳')
})

test('专业版账户页：请求失败入口调用本页守卫路径且无直跳', () => {
	const source = fs.readFileSync(path.join(ROOT, 'pages/pro-account/index.uvue'), 'utf8')
	const failure = failureBlock(source, 'getProAccount')
	assert.ok(failure.includes("beforeEach('pages/pro-account/index', '')"), '失败回调应传本页路径给守卫')
	assert.ok(!failure.includes('uni.redirectTo'), '失败回调不应直接跳转登录页')
	const counter = [
		'\tonShow(() => {',
		"\t\tallowed.value = beforeEach('pages/pro-account/index', '')",
		'\t})',
		'\t\tgetProAccount((name: string) => {',
		'\t\t}, () => {',
		'\t\t\tallowed.value = false',
		"\t\t\tuni.redirectTo({ url: '/pages/pro-login/index' })",
		'\t\t})'
	].join('\n')
	assert.ok(counter.includes("beforeEach('pages/pro-account/index', '')"), '反例：整文件检索被 onShow 误命中')
	const counterFailure = failureBlock(counter, 'getProAccount')
	assert.ok(!counterFailure.includes("beforeEach('pages/pro-account/index', '')"), '反例：限定失败回调后不再误命中')
	assert.ok(counterFailure.includes('uni.redirectTo'), '反例：限定后仍能检出残留直跳')
})
