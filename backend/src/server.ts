import Fastify from 'fastify'
import websocket from '@fastify/websocket'
import staticFiles from '@fastify/static'
import { existsSync } from 'node:fs'
import { activeNetwork, type GameNetwork } from './network.js'
import { registerAuth, type AuthOptions } from './auth.js'
import type { Presence, ChainReader } from '@myaiworld/protocol'
import { createWorld } from './world.js'

export async function createServer(
  options: AuthOptions & { network?: GameNetwork; reader?: ChainReader; webRoot?: string } = {},
) {
  const config = options.network ?? activeNetwork()
  const reader = options.reader ?? config.reader
  const world = createWorld(config.environment, config.symbol, reader.network)
  const app = Fastify()
  await registerAuth(app, config.identity, options)
  await app.register(websocket, { options: { maxPayload: 1024 } })
  app.get('/api/health', () => ({ ok: true, service: 'myaiworld' }))
  const solara = createWorld(config.environment, config.symbol, reader.network, 'solara')
  app.get<{ Querystring: { country?: string } }>('/api/world', (req, reply) => {
    const id = req.query.country ?? 'aurora'
    if (id === 'aurora') return world
    if (id === 'solara' && reader.network === 'vara') return solara
    return reply.code(404).send({ error: 'UNKNOWN_COUNTRY' })
  })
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
  const root = options.webRoot
  if (root && existsSync(root)) await app.register(staticFiles, { root })
  return app
}
