import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { stripTypeScriptTypes } from 'node:module'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
let moduleId = 0
const T0 = 1700000000000

// options.failSet / options.failRemove：按存储键注入写盘、删盘异常，模拟基础库薄封装抛错
async function loadAuth(saved = {}, options = {}) {
	const storage = new Map(Object.entries(saved))
	const removed = []
	const written = []
	const failSet = options.failSet ?? []
	const failRemove = options.failRemove ?? []
	Object.assign(globalThis, {
		ref: (value) => ({ value }),
		setStorageString: (key, value) => {
			if (failSet.includes(key)) throw new Error('set failed: ' + key)
			written.push(key)
			storage.set(key, value)
		},
		getStorageString: (key, fallback) => storage.has(key) ? storage.get(key) : fallback,
		removeStorage: (key) => {
			if (failRemove.includes(key)) throw new Error('remove failed: ' + key)
			removed.push(key)
			storage.delete(key)
		}
	})
	const source = fs.readFileSync(path.join(ROOT, 'stores/auth.uts'), 'utf8')
		.replace(/^import .* from ['"][^'"]+['"]\r?$/gm, '')
	const javascript = stripTypeScriptTypes(source, { mode: 'strip' })
	const auth = await import('data:text/javascript;base64,' + Buffer.from(javascript).toString('base64') + '#' + moduleId++)
	return { auth, storage, removed, written }
}

// 可控时钟：Date.now 由用例推进，t.after 归还真实时钟
function useClock(t, now) {
	const real = Date.now
	let current = now
	Date.now = () => current
	t.after(() => { Date.now = real })
	return { set: (value) => { current = value }, get: () => current }
}

test('登录态：登录同时更新内存与本地持久化', async () => {
	const { auth, storage } = await loadAuth()
	auth.login({ accessToken: 'access-1', expiresIn: 3600 })
	assert.equal(auth.accessState.value, 'access-1')
	assert.equal(auth.expiresState.value, 3600)
	assert.equal(auth.token(), 'access-1')
	assert.equal(auth.isLogin(), true)
	assert.equal(storage.get('accessToken'), 'access-1')
	assert.equal(storage.get('expiresIn'), '3600')
})

test('登录态：重启后从本地恢复令牌与有效期', async (t) => {
	useClock(t, T0)
	const { auth } = await loadAuth({ accessToken: 'saved-token', expiresIn: '7200', expiresAt: String(T0 + 7200000) })
	assert.equal(auth.token(), 'saved-token')
	assert.equal(auth.expiresState.value, 7200)
	assert.equal(auth.isLogin(), true)
})

test('登录态：退出清空内存并删除两个持久化键', async () => {
	const { auth, storage, removed } = await loadAuth()
	auth.login({ accessToken: 'access-1', expiresIn: 3600 })
	auth.logout()
	assert.equal(auth.accessState.value, '')
	assert.equal(auth.expiresState.value, 0)
	assert.equal(auth.isLogin(), false)
	assert.equal(storage.size, 0)
	assert.deepEqual(removed, ['accessToken', 'accessToken', 'expiresIn', 'expiresAt'])
})

test('会话到期：到期前一毫秒仍可用，等于与之后均失效并清盘', async (t) => {
	const clock = useClock(t, T0)
	const { auth, storage } = await loadAuth()
	assert.equal(auth.login({ accessToken: 'access-1', expiresIn: 3600 }), true)
	const at = T0 + 3600000
	assert.equal(storage.get('expiresAt'), String(at))
	clock.set(at - 1)
	assert.equal(auth.token(), 'access-1')
	assert.equal(auth.isLogin(), true)
	clock.set(at)
	assert.equal(auth.token(), '')
	assert.equal(auth.isLogin(), false)
	assert.equal(storage.has('accessToken'), false)
	clock.set(at + 1)
	assert.equal(auth.token(), '')
	assert.equal(auth.accessState.value, '')
})

test('会话恢复：跨重启按原到期时刻失效且恢复不写盘', async (t) => {
	const clock = useClock(t, T0)
	const first = await loadAuth()
	assert.equal(first.auth.login({ accessToken: 'access-1', expiresIn: 3600 }), true)
	const at = T0 + 3600000
	clock.set(T0 + 1800000)
	const second = await loadAuth(Object.fromEntries(first.storage))
	assert.equal(second.auth.token(), 'access-1')
	assert.equal(second.auth.expiresState.value, 3600)
	assert.deepEqual(second.written, [])
	assert.equal(second.storage.get('expiresAt'), String(at))
	clock.set(at - 1)
	assert.equal(second.auth.token(), 'access-1')
	clock.set(at)
	assert.equal(second.auth.token(), '')
})

test('旧数据兼容：正数有效期缺到期时刻时不可恢复并清盘', async (t) => {
	useClock(t, T0)
	const { auth, storage, removed } = await loadAuth({ accessToken: 'legacy-token', expiresIn: '7200' })
	assert.equal(auth.token(), '')
	assert.equal(auth.isLogin(), false)
	assert.equal(auth.accessState.value, '')
	assert.equal(storage.size, 0)
	assert.deepEqual(removed, ['accessToken', 'expiresIn', 'expiresAt'])
})

test('零有效期：到期键缺失或为零均可恢复且不受本地时间推进影响', async (t) => {
	const clock = useClock(t, T0)
	const missing = await loadAuth({ accessToken: 'zero-token', expiresIn: '0' })
	assert.equal(missing.auth.token(), 'zero-token')
	assert.equal(missing.auth.expiresState.value, 0)
	clock.set(T0 + 31536000000)
	assert.equal(missing.auth.token(), 'zero-token')
	const explicit = await loadAuth({ accessToken: 'zero-token-2', expiresIn: '0', expiresAt: '0' })
	assert.equal(explicit.auth.token(), 'zero-token-2')
	assert.equal(explicit.auth.isLogin(), true)
})

test('残缺恢复：有令牌但有效期缺失时拒绝恢复并清盘', async (t) => {
	useClock(t, T0)
	const missing = await loadAuth({ accessToken: 'no-duration-token' })
	assert.equal(missing.auth.token(), '')
	assert.equal(missing.auth.isLogin(), false)
	assert.equal(missing.auth.accessState.value, '')
	assert.equal(missing.storage.size, 0)
	assert.deepEqual(missing.removed, ['accessToken', 'expiresIn', 'expiresAt'])
	const withAt = await loadAuth({ accessToken: 'no-duration-token', expiresAt: String(T0 + 60000) })
	assert.equal(withAt.auth.token(), '')
	assert.equal(withAt.auth.isLogin(), false)
	assert.equal(withAt.storage.size, 0)
})

test('残缺恢复：无令牌但留有到期元数据时清理残留', async (t) => {
	useClock(t, T0)
	const orphan = await loadAuth({ expiresIn: '60', expiresAt: String(T0 + 60000) })
	assert.equal(orphan.auth.token(), '')
	assert.equal(orphan.auth.isLogin(), false)
	assert.equal(orphan.auth.accessState.value, '')
	assert.equal(orphan.storage.size, 0)
	assert.deepEqual(orphan.removed, ['accessToken', 'expiresIn', 'expiresAt'])
})

test('非法与越界取值：登录侧不动现存会话，恢复侧一律清盘', async (t) => {
	const clock = useClock(t, T0)
	const live = await loadAuth()
	assert.equal(live.auth.login({ accessToken: 'access-1', expiresIn: 3600 }), true)
	const liveEpoch = live.auth.sessionEpoch()
	const rejectedInputs = [
		{ accessToken: '', expiresIn: 3600 },
		{ accessToken: '   ', expiresIn: 3600 },
		{ accessToken: 'access-2', expiresIn: -1 },
		{ accessToken: 'access-2', expiresIn: 1.5 },
		{ accessToken: 'access-2', expiresIn: NaN },
		{ accessToken: 'access-2', expiresIn: 9007199254740992 },
		{ accessToken: 'access-2', expiresIn: 9007199254740991 }
	]
	for (const tokens of rejectedInputs) {
		assert.equal(live.auth.login(tokens), false, `应拒绝 ${JSON.stringify(tokens)}`)
		assert.equal(live.auth.token(), 'access-1')
		assert.equal(live.auth.sessionEpoch(), liveEpoch)
		assert.equal(live.storage.get('accessToken'), 'access-1')
	}
	const damaged = [
		{ accessToken: '   ', expiresIn: '0' },
		{ accessToken: '\t \n', expiresIn: '7200', expiresAt: String(T0 + 7200000) },
		{ accessToken: 'bad-1', expiresIn: '007' },
		{ accessToken: 'bad-2', expiresIn: '12.5' },
		{ accessToken: 'bad-3', expiresIn: ' 12' },
		{ accessToken: 'bad-4', expiresIn: '-5' },
		{ accessToken: 'bad-5', expiresIn: '12abc' },
		{ accessToken: 'bad-6', expiresIn: '0', expiresAt: '123' },
		{ accessToken: 'bad-7', expiresIn: '7200', expiresAt: '0' },
		{ accessToken: 'bad-8', expiresIn: '7200', expiresAt: '9007199254740992' }
	]
	for (const saved of damaged) {
		const probe = await loadAuth(saved)
		assert.equal(probe.auth.token(), '', `不可恢复 ${JSON.stringify(saved)}`)
		assert.equal(probe.storage.size, 0)
	}
	const expired = await loadAuth({ accessToken: 'gone', expiresIn: '7200', expiresAt: String(T0 - 1) })
	assert.equal(expired.auth.token(), '')
	assert.equal(expired.storage.size, 0)
	clock.set(T0)
})

test('写入中断：落令牌失败时返回假并清掉会话与磁盘', async (t) => {
	useClock(t, T0)
	const { auth, storage, removed } = await loadAuth({}, { failSet: ['accessToken'] })
	assert.equal(auth.login({ accessToken: 'access-1', expiresIn: 3600 }), false)
	assert.equal(auth.accessState.value, '')
	assert.equal(auth.expiresState.value, 0)
	assert.equal(auth.token(), '')
	assert.equal(auth.isLogin(), false)
	assert.equal(storage.has('accessToken'), false)
	assert.equal(storage.has('expiresIn'), false)
	assert.equal(storage.has('expiresAt'), false)
	assert.deepEqual(removed, ['accessToken', 'accessToken', 'expiresIn', 'expiresAt'])
})

test('磁盘删除失败：本进程不再复用旧令牌，冷启动可靠性不签收', async (t) => {
	const clock = useClock(t, T0)
	const { auth, storage } = await loadAuth({ accessToken: 'stale-token', expiresIn: '0' }, { failRemove: ['accessToken'] })
	assert.equal(auth.token(), 'stale-token')
	const restoredEpoch = auth.sessionEpoch()
	auth.logout()
	assert.equal(auth.accessState.value, '')
	assert.equal(auth.token(), '')
	assert.equal(auth.isLogin(), false)
	assert.equal(auth.sessionEpoch(), restoredEpoch + 1)
	assert.equal(storage.get('accessToken'), '')
	clock.set(T0 + 31536000000)
	assert.equal(auth.token(), '')
})
