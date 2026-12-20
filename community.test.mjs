import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { setupCommunity } from './community.js'
import { createHash, randomUUID } from 'node:crypto'
import { level } from './learn.js'
import { Readable } from 'node:stream'
const db = new DatabaseSync(':memory:')
const handle = setupCommunity(db)
const request = async (token, url, data) => {
  const req = Object.assign(
    Readable.from([Buffer.from(JSON.stringify(data ?? {}))]),
    {
      url: '/api/' + url,
      method: data ? 'POST' : 'GET',
      headers: {
        cookie: 'rlsession=' + token,
        'content-type': 'application/json',
      },
    },
  )
  return handle(req, { setHeader() {} }, (data, status = 200) => ({
    data,
    status,
  }))
}
function session(owner) {
  const id = randomUUID()
  db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(
    createHash('sha256').update(id).digest('hex'),
    owner,
    Date.now() + 60000,
  )
  return id
}
const guest = session('guest:tester'),
  a = session('google:alice'),
  b = session('google:bob')
const world = { w: level(0), title: 'Test island', author: 'Pixel' }
assert.equal((await request(guest, 'worlds', world)).status, 401)
assert.equal((await request('', 'worlds', world)).status, 401)
assert.equal((await request(a, 'account')).data.seen, false)
await request(a, 'walkthrough', {})
assert.equal(
  (await request(session('google:alice'), 'account')).data.seen,
  true,
)
assert.equal((await request(b, 'account')).data.seen, false)
assert.equal(
  (await request(a, 'worlds', { ...world, title: '<invalid>' })).status,
  400,
)
const first = await request(a, 'worlds', world)
assert.equal(first.status, 201)
assert.equal((await request(b, 'worlds/remove', first.data)).status, 403)
assert.equal((await request(a, 'worlds/remove', first.data)).status, 200)
const results = await Promise.all(
  [a, a, session('google:alice')].map((t) => request(t, 'worlds', world)),
)
assert.deepEqual(results.map((r) => r.status).sort(), [201, 201, 429])
assert.equal((await request(a, 'account')).data.remaining, 0)
assert.equal((await request(b, 'worlds', world)).status, 201)
assert.equal((await request(guest, 'worlds')).data.length, 3)
db.prepare("UPDATE publications SET day='2020-01-01'").run()
assert.equal((await request(a, 'worlds', world)).status, 201)
console.log(
  'World ownership, guest restrictions, per-account onboarding and UTC rate limit passed',
)
assert.equal((await request(guest, 'progress', { number: '06' })).status, 401)
assert.equal((await request(a, 'progress', { number: '14' })).status, 400)
for (let i = 0; i < 2; i++)
  assert.equal((await request(a, 'progress', { number: '06' })).status, 200)
assert.deepEqual(
  (await request(session('google:alice'), 'account')).data.completed,
  ['06'],
)
assert.deepEqual((await request(b, 'account')).data.completed, [])
console.log('Lesson completion sync and account isolation passed')
db.close()
