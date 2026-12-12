// ColorJS-X 纯净模板只读自检（T3-0）。
// 只核对结构，不删除任何文件；发现残留时退出码 1 并列出路径，由框架维护者处理。
import { test } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')

test('纯净模板：只允许框架页和两个专业版联调页', () => {
	const pagesDir = path.join(ROOT, 'pages')
	const files = []
	const walk = (dir) => {
		for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
			const full = path.join(dir, entry.name)
			if (entry.isDirectory()) walk(full)
			else if (entry.name.endsWith('.uvue')) files.push(path.relative(ROOT, full).replace(/\\/g, '/'))
		}
	}
	walk(pagesDir)
	assert.deepEqual(files.sort(), [
		'pages/account/index.uvue',
		'pages/auth/login/index.uvue',
		'pages/content/index.uvue',
		'pages/index/index.uvue',
		'pages/pro-account/index.uvue',
		'pages/pro-login/index.uvue'
	])
})

test('纯净模板：四个配置变体的页面均已注册', () => {
	const registered = [...read('pages.json').matchAll(/"path":\s*"([^"]+)"/g)].map((match) => match[1])
	for (const file of ['config/content.uts', 'config/account.uts', 'config/pro.uts', 'config/password-pro.uts']) {
		const routes = [...read(file).matchAll(/'(pages\/[^']+)'/g)].map((match) => match[1])
		for (const route of routes) {
			assert.ok(registered.includes(route), `${file} 的 ${route} 未注册`)
			assert.ok(fs.existsSync(path.join(ROOT, route + '.uvue')), `${file} 的 ${route} 没有对应页面文件`)
		}
	}
})

test('登录页：保留模拟分支并接入通用账号密码分支', () => {
	const page = read('pages/auth/login/index.uvue')
	assert.ok(page.includes('isMockAuth'))
	assert.ok(page.includes('isPasswordAuth'))
	assert.ok(page.includes('signInPassword'))
	assert.ok(page.includes('resolveReturnTarget'))
	assert.ok(!page.includes('uni.request'))
})

test('账户页：通用登录联调只显示登录成功且不调模拟账户接口', () => {
	const page = read('pages/account/index.uvue')
	assert.ok(page.includes('isPasswordAuth'))
	assert.ok(page.includes('if (isPasswordAuth(config))'))
	assert.ok(page.includes("feedback.value = '登录成功'"))
})

test('首页：通用登录联调使用独立标签与账户入口', () => {
	const page = read('pages/index/index.uvue')
	assert.ok(page.includes("config.auth.provider == 'password'"))
	assert.ok(page.includes('通用登录联调'))
})

test('纯净模板：无 probe / demo 页残留', () => {
	const pagesDir = path.join(ROOT, 'pages')
	const bad = []
	const walk = (dir) => {
		for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
			const full = path.join(dir, entry.name)
			if (/(probe|demo)/i.test(entry.name)) bad.push(path.relative(ROOT, full).replace(/\\/g, '/'))
			if (entry.isDirectory()) walk(full)
		}
	}
	walk(pagesDir)
	assert.deepEqual(bad, [])
})

test('纯净模板：只带基础库，无选装业务包与组件副本', () => {
	const modules = fs.readdirSync(path.join(ROOT, 'uni_modules'), { withFileTypes: true })
		.filter((e) => e.isDirectory()).map((e) => e.name)
	assert.deepEqual(modules, ['colorui-x'])
	assert.equal(fs.existsSync(path.join(ROOT, 'components')), false)
	for (const name of ['colorui-bingo-x', 'colorui-promo-x', 'colorui-shop-x']) {
		assert.equal(fs.existsSync(path.join(ROOT, 'uni_modules', name)), false)
	}
})

test('纯净模板：首页不含组件库 demo 引用', () => {
	const index = read('pages/index/index.uvue')
	assert.ok(!/legacy-index|probe|demo-page/.test(index))
	assert.ok(index.includes('ColorJS-X'))
})
