import { randomUUID, createHash } from 'node:crypto'
import { googleLogin } from './google-login.js'
import { events, levels, level } from './learn.js'
import { validName } from './profile.js'

const hash = (s) => createHash('sha256').update(s).digest('hex')

const month = 30 * 86400
const isColor = (c) => typeof c === 'string' && /^#[a-f0-9]{6}$/i.test(c)
export function cleanWorld(v) {
  if (
    !v ||
    !Number.isInteger(v.i) ||
    !levels[v.i] ||
    !Array.isArray(v.map) ||
    v.map.length !== 99 ||
    v.map.some((k) => !Number.isInteger(k) || k < -1 || k > 9 || k === 6) ||
    ![0, 4].every((k) => v.map.filter((t) => t === k).length === 1) ||
    v.map.filter((k) => k === 2 || k === 9).length > 8 ||
    !['Wheels', 'Legs', 'Thrusters'].includes(v.body) ||
    !isColor(v.color) ||
    !isColor(v.eyeColor) ||
    ![v.hinge, v.limit, v.gravity].every(
      (n) => Number.isInteger(n) && n >= 1 && n <= 150,
    ) ||
    !Array.isArray(v.rules) ||
    v.rules.length > 20 ||
    v.rules.some(
      (r) =>
        !Array.isArray(r) ||
        r.length !== 2 ||
        !events.includes(r[0]) ||
        !Number.isFinite(r[1]) ||
        Math.abs(r[1]) > 200,
    )
  )
    return null
  const { i, map, body, color, eyeColor, hinge, limit, gravity, rules } = v
  return {
    ...level(i),
    map,
    body,
    color,
    eyeColor,
    hinge,
    limit,
    gravity,
    rules,
    eyes: v.eyes === true,
  }
}

export function setupCommunity(db, login = googleLogin(db)) {
  db.exec(`
 CREATE TABLE IF NOT EXISTS completed(owner TEXT, number TEXT, PRIMARY KEY(owner,number));
 CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY, created INTEGER);
 CREATE TABLE IF NOT EXISTS walkthrough(owner TEXT PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS publications(owner TEXT, day TEXT, used INTEGER, PRIMARY KEY(owner,day));
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, owner TEXT, expires INTEGER);
 CREATE TABLE IF NOT EXISTS worlds(id TEXT PRIMARY KEY, owner TEXT, title TEXT, author TEXT, data TEXT, created INTEGER);
 CREATE INDEX IF NOT EXISTS by_owner ON worlds(owner);
 CREATE INDEX IF NOT EXISTS by_date ON worlds(created DESC);
 `)
  const getSession = db.prepare(
    'SELECT owner FROM sessions WHERE token=? AND expires>?',
  )
  return async function community(req, res, send) {
    const now = Date.now()
    const token = req.headers.cookie?.match(
      /(?:^|; *)rlsession=([a-f0-9-]{36})(?:;|$)/,
    )?.[1]
    let key = token ? hash(token) : ''
    let owner = key && getSession.get(key, now)?.owner
    const signed = !!owner?.startsWith('google:')
    const today = new Date(now).toISOString().slice(0, 10)
    const seen = () =>
      !!db.prepare('SELECT 1 FROM walkthrough WHERE owner=?').get(owner)
    const markSeen = () =>
      db.prepare('INSERT OR IGNORE INTO walkthrough VALUES(?)').run(owner)
    const remaining = () =>
      3 -
      (db
        .prepare('SELECT used FROM publications WHERE owner=? AND day=?')
        .get(owner, today)?.used || 0)
    const cookie = (name, value, age) =>
      name +
      '=' +
      value +
      '; HttpOnly; SameSite=Strict; Path=/api; Max-Age=' +
      age +
      (process.env.SECURE_COOKIE ? '; Secure' : '')
    function issue(nextOwner) {
      const secret = randomUUID()
      db.prepare('DELETE FROM sessions WHERE token=? OR expires<=?').run(
        key,
        now,
      )
      db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(
        hash(secret),
        nextOwner,
        now + month * 1000,
      )
      owner = nextOwner
      return cookie('rlsession', secret, month)
    }
    if (req.method === 'GET' && req.url.startsWith('/api/google/')) {
      res.setHeader('Referrer-Policy', 'no-referrer')
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      const done = (ok) => {
        res.statusCode = ok ? 200 : 400
        res.end(
          '<!doctype html><title>RL Playground</title><p>' +
            (ok
              ? 'Signed in. You can close this window.'
              : 'Sign-in canceled or expired. Please close this window and try again.') +
            '</p><script>window.close()</script>',
        )
      }
      if (!login || req.headers.host !== login.host) return done(false)
      if (req.url === '/api/google/start') {
        if (!owner || signed || req.headers['sec-fetch-site'] !== 'same-origin')
          return done(false)
        const flow = login.start(key)
        res.setHeader('Set-Cookie', flow.cookie)
        res.writeHead(302, { Location: flow.url })
        return res.end()
      }
      const url = new URL(req.url, 'https://local.invalid')
      if (url.pathname !== '/api/google/callback') return done(false)
      try {
        const result = await login.finish(url.searchParams, req.headers.cookie)
        key = result.session
        if (!getSession.get(key, Date.now())) return done(false)
        const account = 'google:' + hash(result.subject)
        db.prepare('INSERT OR IGNORE INTO accounts VALUES(?,?)').run(
          account,
          now,
        )
        res.setHeader('Set-Cookie', [issue(account), result.cookie])
        return done(true)
      } catch {
        return done(false)
      }
    }
    if (req.url === '/api/daily') return signed ? owner : null
    if (req.method === 'GET' && req.url === '/api/account') {
      const cookies = []
      if (!owner) cookies.push(issue('guest:' + randomUUID()))
      if (cookies.length) res.setHeader('Set-Cookie', cookies)
      return send({
        signed,
        scope: signed ? hash('study:' + owner) : null,
        completed: signed
          ? db
              .prepare('SELECT number FROM completed WHERE owner=?')
              .all(owner)
              .map((row) => row.number)
          : [],
        configured: !!login,
        matchingHost: login?.host === req.headers.host,
        seen: signed && seen(),
        remaining: signed ? remaining() : 0,
      })
    }
    if (req.url === '/api/worlds' && req.method === 'GET') {
      const rows = db
        .prepare(
          'SELECT id,title,author,data,owner=? AS mine FROM worlds WHERE owner=? OR id IN (SELECT id FROM worlds ORDER BY created DESC LIMIT 100) ORDER BY created DESC',
        )
        .all(owner || '', owner || '')
      return send(rows.map(({ data, ...r }) => ({ ...r, w: JSON.parse(data) })))
    }
    if (
      req.method !== 'POST' ||
      req.headers['content-type'] !== 'application/json' ||
      (req.headers['sec-fetch-site'] &&
        req.headers['sec-fetch-site'] !== 'same-origin')
    )
      return send({ error: 'Invalid request.' }, 403)
    if (!owner)
      return send({ error: 'Session expired. Reload to continue.' }, 401)
    let raw = ''
    req.setEncoding('utf8')
    for await (const chunk of req) {
      raw += chunk
      if (raw.length > 10000) return send({ error: 'Upload too large.' }, 413)
    }
    const data = JSON.parse(raw)
    if (req.url === '/api/progress') {
      if (!signed) return send({ error: 'Sign in required.' }, 401)
      if (
        typeof data?.number !== 'string' ||
        !/^(0[1-9]|1[0-35-8])$/.test(data.number)
      )
        return send({ error: 'Unknown lesson.' }, 400)
      db.prepare('INSERT OR IGNORE INTO completed VALUES(?,?)').run(
        owner,
        data.number,
      )
      return send({ ok: true })
    }
    if (req.url === '/api/walkthrough' && signed) {
      markSeen()
      return send({ ok: true })
    }
    if (req.url === '/api/logout') {
      res.setHeader('Set-Cookie', issue('guest:' + randomUUID()))
      return send({ ok: true })
    }
    if (!signed)
      return send(
        { error: 'Sign in with Google to publish or remove a world.' },
        401,
      )
    if (req.url === '/api/worlds/remove') {
      const result = db
        .prepare('DELETE FROM worlds WHERE id=? AND owner=?')
        .run(data.id, owner)
      if (!result.changes)
        return send({ error: 'Only the creator can remove this world.' }, 403)
      return send({ ok: true })
    }
    if (req.url === '/api/worlds') {
      const world = cleanWorld(data.w)
      if (
        !world ||
        !validName(data.author) ||
        typeof data.title !== 'string' ||
        !/^[-A-Za-z0-9 _!?]{2,40}$/.test(data.title.trim())
      )
        return send(
          {
            error:
              'Check your world and title. Use 2–40 letters, numbers, spaces or - _ ! ?.',
          },
          400,
        )
      const id = randomUUID()
      db.exec('BEGIN IMMEDIATE')
      try {
        const result = db
          .prepare(
            'INSERT INTO publications VALUES(?,?,1) ON CONFLICT(owner,day) DO UPDATE SET used=used+1 WHERE used<3',
          )
          .run(owner, today)
        if (!result.changes) {
          db.exec('ROLLBACK')
          return send(
            {
              error:
                'You’ve published three worlds today. Come back after midnight UTC.',
            },
            429,
          )
        }
        db.prepare('INSERT INTO worlds VALUES(?,?,?,?,?,?)').run(
          id,
          owner,
          data.title.trim(),
          data.author,
          JSON.stringify(world),
          now,
        )
        db.exec('COMMIT')
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
      return send({ id }, 201)
    }
    return send({}, 404)
  }
}
