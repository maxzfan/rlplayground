import { DatabaseSync } from 'node:sqlite'
import { OAuth2Client } from 'google-auth-library'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { setupCommunity } from './community.js'
import { googleLogin } from './google-login.js'

const db = new DatabaseSync(':memory:')
const redirectUri = 'http://127.0.0.1:5173/api/google/callback'
const settings = {
  GOOGLE_CLIENT_ID: 'test-id',
  GOOGLE_CLIENT_SECRET: 'test-secret',
  GOOGLE_REDIRECT_URI: redirectUri,
}
const client = new OAuth2Client({
  clientId: 'test-id',
  clientSecret: 'test-secret',
  redirectUri,
})
let params,
  wrongNonce = false,
  calls = 0
client.getToken = async ({ code, codeVerifier, redirect_uri }) => {
  calls++
  assert.equal(redirect_uri, redirectUri)
  assert.equal(code, 'sample-code')
  assert.equal(
    createHash('sha256').update(codeVerifier).digest('base64url'),
    params.get('code_challenge'),
  )
  return { tokens: { id_token: 'test-id-token' } }
}
client.verifyIdToken = async ({ idToken, audience }) => {
  assert.equal(idToken, 'test-id-token')
  assert.equal(audience, 'test-id')
  return {
    getPayload: () => ({
      sub: 'sample-user',
      nonce: wrongNonce ? 'bad' : params.get('nonce'),
    }),
  }
}
const handler = setupCommunity(db, googleLogin(db, settings, client))
async function get(url, cookie = '') {
  const headers = {}
  const response = {
    setHeader(k, v) {
      headers[k] = v
    },
    writeHead(status, h) {
      this.statusCode = status
      Object.assign(headers, h)
    },
    end() {},
  }
  const data = await handler(
    {
      method: 'GET',
      url,
      headers: {
        cookie,
        host: '127.0.0.1:5173',
        'sec-fetch-site': 'same-origin',
      },
    },
    response,
    (d) => d,
  )
  return { status: response.statusCode, headers, data }
}
const session = (await get('/api/account')).headers['Set-Cookie'][0].split(
  ';',
)[0]
async function start() {
  const r = await get('/api/google/start', session)
  assert.equal(r.status, 302)
  assert.ok(!r.headers.Location.includes('test-secret'))
  params = new URL(r.headers.Location).searchParams
  assert.equal(params.get('redirect_uri'), redirectUri)
  assert.equal(params.get('response_type'), 'code')
  assert.equal(params.get('code_challenge_method'), 'S256')
  assert.ok(params.get('nonce'))
  return {
    cookie: r.headers['Set-Cookie'].split(';')[0],
    url: '/api/google/callback?code=sample-code&state=' + params.get('state'),
  }
}
let flow = await start()
assert.equal((await get(flow.url)).status, 400)
assert.equal((await get(flow.url + 'bad', flow.cookie)).status, 400)
assert.equal(calls, 0)
wrongNonce = true
assert.equal((await get(flow.url, flow.cookie)).status, 400)
wrongNonce = false
flow = await start()
const success = await get(flow.url, flow.cookie)
assert.equal(success.status, 200)
assert.equal((await get(flow.url, flow.cookie)).status, 400)
assert.equal((await get('/api/account', session)).data.signed, false)
assert.equal(
  (await get('/api/account', success.headers['Set-Cookie'][0].split(';')[0]))
    .data.signed,
  true,
)
console.log(
  'Google code flow with mock token service, state, nonce, PKCE, replay rejection and session rotation passed',
)
db.close()
