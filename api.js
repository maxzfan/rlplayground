import { setupCommunity } from './community.js'
import { validName } from './profile.js'
import { DatabaseSync } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import { contest, day } from './daily.js'
import { mkdirSync } from 'node:fs'
const folder = process.env.DATA_DIR || '.data'
mkdirSync(folder, { recursive: true })
const db = new DatabaseSync(folder + '/scores.sqlite')
db.exec(
  'CREATE TABLE IF NOT EXISTS scores (day TEXT, player TEXT, alias TEXT, points INTEGER, PRIMARY KEY(day,player))',
)
const community = setupCommunity(db)
const counts = new Map()
setInterval(() => counts.clear(), 60000).unref()
export async function api(req, res, next) {
  if (!req.url.startsWith('/api/')) return next()
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  const send = (data, status = 200) => {
    res.statusCode = status
    res.end(JSON.stringify(data))
  }
  try {
    const account = await community(req, res, send)
    if (req.url !== '/api/daily') return
    let id =
      account ||
      req.headers.cookie?.match(/(?:^|; *)rlid=([a-f0-9-]{36})(?:;|$)/)?.[1]
    if (!id) {
      if (req.method !== 'GET') return send({ error: 'Reload to join.' }, 400)
      id = randomUUID()
      res.setHeader(
        'Set-Cookie',
        'rlid=' +
          id +
          '; HttpOnly; SameSite=Strict; Path=/api; Max-Age=31536000' +
          (process.env.SECURE_COOKIE ? ' ; Secure' : ''),
      )
    }
    const today = day(),
      lookup = () =>
        db
          .prepare('SELECT alias,points FROM scores WHERE day=? AND player=?')
          .get(today, id)
    const seed = account ? account.slice(7) : id
    const alias =
      ['Sunny', 'Tiny', 'Happy', 'Swift', 'Lucky', 'Mighty', 'Brave', 'Turbo'][
        parseInt(seed[0], 16) % 8
      ] +
      ['Panda', 'Otter', 'Duck', 'Frog', 'Koala', 'Fox', 'Bot', 'Bee'][
        parseInt(seed[1], 16) % 8
      ] +
      ' ' +
      seed.slice(2, 6).toUpperCase()
    if (req.method === 'POST') {
      if (
        req.headers['content-type'] !== 'application/json' ||
        req.headers['sec-fetch-site'] === 'cross-site'
      )
        return send({}, 403)
      let raw = ''
      for await (const c of req) {
        raw += c
        if (raw.length > 512) return send({}, 413)
      }
      const { date, values, name } = JSON.parse(raw)
      if (name !== undefined && !validName(name))
        return send(
          { error: 'Use 2–16 letters, numbers, underscores or dashes.' },
          400,
        )
      if (date !== today)
        return send({ error: 'A new day has started. Reopen Daily.' }, 409)
      if (
        !Array.isArray(values) ||
        values.length !== 6 ||
        !values.every((v) => Number.isFinite(v) && Math.abs(v) <= 200)
      )
        return send({}, 400)
      if (!lookup()) {
        const ip = req.socket.remoteAddress
        if ((counts.get(ip) || 0) >= 60)
          return send({ error: 'Try again in a minute.' }, 429)
        counts.set(ip, (counts.get(ip) || 0) + 1)
        const { score } = contest(today, values)
        db.prepare('INSERT OR IGNORE INTO scores VALUES(?,?,?,?)').run(
          today,
          id,
          name ?? alias,
          score,
        )
      }
    } else if (req.method !== 'GET') return send({}, 405)
    const rows = db
      .prepare(
        'SELECT alias,points,player=? AS mine,rank() OVER (ORDER BY points DESC) AS rank FROM scores WHERE day=? ORDER BY points DESC,rowid LIMIT 100',
      )
      .all(id, today)
    const me = lookup()
    if (me)
      me.rank = db
        .prepare('SELECT COUNT(*)+1 AS r FROM scores WHERE day=? AND points>?')
        .get(today, me.points).r
    send({ date: today, rows, alias: me?.alias ?? alias, me })
  } catch {
    send({ error: 'Could not read the challenge.' }, 400)
  }
}
