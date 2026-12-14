import { createServer } from 'node:http'
import { env } from 'node:process'
import { fileURLToPath } from 'node:url'
import sirv from 'sirv'
import { attachMatches } from './matchServer.js'

const port = Number(env.PORT || 4173)
const host = env.HOST || '0.0.0.0'
const buildDir = env.TYPEBATTLE_DIST_DIR || fileURLToPath(new URL('./dist/', import.meta.url))
const staticFiles = sirv(buildDir, {
  single: true,
  gzip: true,
})
const httpServer = createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }
  if (request.url === '/healthz') {
    response.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control':'no-store' }).end('ok')
    return
  }
  staticFiles(request, response)
})

attachMatches({ httpServer })
httpServer.on('upgrade', (request, socket) => {
  if (request.url !== '/match-socket') socket.destroy()
})
httpServer.listen(port, host, () => {
  console.log(`TypeBattle is listening on ${host}:${port}`)
})
