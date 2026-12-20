import { randomBytes, createHash } from 'node:crypto'
import { OAuth2Client } from 'google-auth-library'

const random = () => randomBytes(32).toString('base64url')
const digest = (value) => createHash('sha256').update(value).digest('base64url')
export function googleLogin(db, env = process.env, provider) {
  const {
    GOOGLE_CLIENT_ID: clientId,
    GOOGLE_CLIENT_SECRET: clientSecret,
    GOOGLE_REDIRECT_URI: redirectUri,
  } = env
  if (!clientId || !clientSecret || !redirectUri) return null
  const uri = new URL(redirectUri)
  if (
    uri.pathname !== '/api/google/callback' ||
    uri.search ||
    uri.hash ||
    !(
      uri.protocol === 'https:' ||
      (uri.protocol === 'http:' &&
        ['localhost', '127.0.0.1'].includes(uri.hostname))
    )
  )
    throw Error('Invalid GOOGLE_REDIRECT_URI')
  const client =
    provider || new OAuth2Client({ clientId, clientSecret, redirectUri })
  db.exec(
    'CREATE TABLE IF NOT EXISTS logins(state TEXT PRIMARY KEY,browser TEXT,session TEXT,nonce TEXT,verifier TEXT,expires INTEGER)',
  )
  const cookie = (token, age) =>
    'rlflow=' +
    token +
    '; Path=/api/google/callback; HttpOnly; SameSite=Lax; Max-Age=' +
    age +
    (uri.protocol === 'https:' ? '; Secure' : '')
  function start(session) {
    const state = random(),
      browser = random(),
      nonce = random(),
      verifier = random()
    db.prepare('DELETE FROM logins WHERE expires<=? OR session=?').run(
      Date.now(),
      session,
    )
    db.prepare('INSERT INTO logins VALUES(?,?,?,?,?,?)').run(
      digest(state),
      digest(browser),
      session,
      nonce,
      verifier,
      Date.now() + 600000,
    )
    const url = client.generateAuthUrl({
      scope: ['openid'],
      response_type: 'code',
      state,
      nonce,
      code_challenge: digest(verifier),
      code_challenge_method: 'S256',
      prompt: 'select_account',
    })
    return { url, cookie: cookie(browser, 600) }
  }
  async function finish(params, cookies) {
    const browser = cookies?.match(/(?:^|; *)rlflow=([\w-]{43})(?:;|$)/)?.[1]
    if (!browser || !params.get('state')) throw Error('Unknown sign-in')
    const row = db
      .prepare(
        'DELETE FROM logins WHERE state=? AND browser=? AND expires>? RETURNING *',
      )
      .get(digest(params.get('state')), digest(browser), Date.now())
    if (!row || !params.get('code') || params.has('error'))
      throw Error('Invalid sign-in')
    const { tokens } = await client.getToken({
      code: params.get('code'),
      codeVerifier: row.verifier,
      redirect_uri: redirectUri,
    })
    if (!tokens.id_token) throw Error('No ID token')
    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: clientId,
    })
    const payload = ticket.getPayload()
    if (!payload?.sub || payload.nonce !== row.nonce)
      throw Error('Invalid identity')
    return { subject: payload.sub, session: row.session, cookie: cookie('', 0) }
  }
  return { start, finish, host: uri.host }
}
