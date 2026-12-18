import Fastify from 'fastify'
import websocket from '@fastify/websocket'
import staticFiles from '@fastify/static'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { VaraReader, type ChainReader } from '@myaiworld/chain'
import type { Presence } from '@myaiworld/protocol'
import { world } from './world.js'

export async function createServer(
  reader: ChainReader = new VaraReader(process.env.VARA_RPC_URL, process.env.VARA_GENESIS_HASH),
) {
  const app = Fastify()
  await app.register(websocket, { options: { maxPayload: 1024 } })
  app.get('/api/health', () => ({ ok: true, service: 'myaiworld' }))
  app.get('/api/world', () => world)
  // Share one read per interval. Failure is reported separately from game health.
  let expires = 0
  let pending: ReturnType<ChainReader['status']> | undefined
  app.get('/api/networks/:network', async (req, reply) => {
    const { network } = req.params as { network: string }
    if (network !== reader.network) return reply.code(404).send({ error: 'UNKNOWN_NETWORK' })
    if (!pending || Date.now() >= expires) {
      expires = Date.now() + 12000
      pending = reader.status()
    }
    try {
      return await pending
    } catch {
      return reply.code(503).send({ error: 'NETWORK_UNAVAILABLE' })
    }
  })
  const broadcast = () => {
    const clients = app.websocketServer.clients
    const message: Presence = { type: 'presence', sessions: clients.size }
    for (const client of clients) if (client.readyState === 1) client.send(JSON.stringify(message))
  }
  app.get('/ws', { websocket: true }, (socket) => {
    socket.on('close', broadcast)
    broadcast()
  })
  const root = fileURLToPath(new URL('../../web/dist/', import.meta.url))
  if (existsSync(root)) await app.register(staticFiles, { root })
  return app
}
