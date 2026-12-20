import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { api } from './api.js'
const mime = {
  html: 'text/html; charset=utf-8',
  css: 'text/css',
  js: 'text/javascript',
  png: 'image/png',
  wasm: 'application/wasm',
  woff: 'font/woff',
  ttf: 'font/ttf',
  woff2: 'font/woff2',
}
const server = createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  api(req, res, async () => {
    const name = req.url.split('?')[0]
    const file = name === '/' ? 'index.html' : name.slice(1)
    if (
      !/^(index\.html|assets\/[\w.-]+\.(css|js|woff2|woff|ttf|png|wasm))$/.test(
        file,
      )
    ) {
      res.writeHead(404)
      return res.end()
    }
    try {
      const body = await readFile('dist/' + file)
      res.setHeader('Content-Type', mime[file.split('.').pop()])
      res.end(body)
    } catch {
      res.writeHead(404)
      res.end()
    }
  })
})
server.listen(
  Number(process.env.PORT || 3000),
  process.env.HOST || '127.0.0.1',
  () => console.log('RL Playground on port ' + server.address().port),
)
