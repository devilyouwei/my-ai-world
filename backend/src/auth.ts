import cookie from '@fastify/cookie'
import { randomBytes } from 'node:crypto'
import type { FastifyInstance, FastifyRequest } from 'fastify'
import { loginMessage, type IdentityProvider } from '@myaiworld/protocol'
import { players } from './players.js'

const random = () => randomBytes(32).toString('hex')
const LOGIN_TTL = 5 * 60
const SESSION_TTL = 24 * 60 * 60
const sessionName = 'maiw_session'
const challengeName = 'maiw_login'

export interface AuthOptions {
  directory?: string
  now?: () => number
  origin?: string
}

export async function registerAuth(
  app: FastifyInstance,
  identity: IdentityProvider,
  options: AuthOptions,
) {
  await app.register(cookie)
  const store = players(options.directory)
  app.addHook('onClose', () => store.close())
  const now = options.now ?? Date.now
  const challenges = new Map<
    string,
    { origin: string; address: string; message: string; browser: string; expires: number }
  >()
  const origins = options.origin
    ? [new URL(options.origin).origin]
    : ['127.0.0.1', 'localhost'].flatMap((host) =>
        [5173, Number(process.env.PORT || 3001)].map((port) => 'http://' + host + ':' + port),
      )
  function site(req: FastifyRequest) {
    return origins.find((o) => new URL(o).host === req.headers.host)
  }
  const flags = (origin: string) => ({
    path: '/api/auth',
    httpOnly: true,
    sameSite: 'strict' as const,
    secure: origin.startsWith('https:'),
  })

  await app.register(
    async (auth) => {
      auth.addHook('onRequest', async (req, reply) => {
        reply.header('Cache-Control', 'no-store')
        const origin = site(req)
        if (!origin || (req.method === 'POST' && req.headers.origin !== origin))
          return reply.code(403).send({ error: 'INVALID_ORIGIN' })
      })

      auth.post<{ Body: { address: string } }>(
        '/challenge',
        { bodyLimit: 1024 },
        async (req, reply) => {
          const origin = site(req)!
          const input = req.body?.address
          if (typeof input !== 'string' || input.length > 128)
            return reply.code(400).send({ error: 'INVALID_ADDRESS' })
          let address
          try {
            address = identity.normalize(input)
          } catch {
            return reply.code(400).send({ error: 'INVALID_ADDRESS' })
          }
          const issued = now()
          for (const [key, entry] of challenges) if (entry.expires <= issued) challenges.delete(key)
          if (challenges.size >= 2048) return reply.code(429).send({ error: 'TOO_MANY_CHALLENGES' })
          const nonce = random(),
            browser = random(),
            expires = issued + LOGIN_TTL * 1000
          const challenge = { nonce, expiresAt: expires }
          const message = loginMessage(challenge, origin, identity.network, identity.genesis, input)
          challenges.set(nonce, { origin, address, message, browser, expires })
          reply.setCookie(challengeName, browser, { ...flags(origin), maxAge: LOGIN_TTL })
          return challenge
        },
      )

      auth.post<{ Body: { nonce: string; signature: string } }>(
        '/login',
        { bodyLimit: 2048 },
        async (req, reply) => {
          const origin = site(req)!
          const { nonce, signature } = req.body ?? {}
          const c = challenges.get(nonce)
          if (!c || c.origin !== origin || c.browser !== req.cookies[challengeName])
            return reply.code(401).send({ error: 'INVALID_CHALLENGE' })
          // Consume before awaiting verification. Concurrent requests cannot both win.
          challenges.delete(nonce)
          reply.clearCookie(challengeName, flags(origin))
          if (
            c.expires <= now() ||
            typeof signature !== 'string' ||
            !(await identity.verify(c.address, c.message, signature))
          )
            return reply.code(401).send({ error: 'INVALID_SIGNATURE' })
          const token = random()
          const player = await store.login(
            {
              network: identity.network,
              genesis: identity.genesis,
              address: c.address,
              expiresAt: now() + SESSION_TTL * 1000,
            },
            origin,
            token,
            req.cookies[sessionName],
            now(),
          )
          reply.setCookie(sessionName, token, { ...flags(origin), maxAge: SESSION_TTL })
          return player
        },
      )

      auth.get('/session', async (req) => {
        const token = req.cookies[sessionName]
        return {
          player: token ? await store.current(token, site(req)!, identity.genesis, now()) : null,
        }
      })
      auth.post('/logout', async (req, reply) => {
        const token = req.cookies[sessionName]
        if (token) await store.logout(token)
        reply.clearCookie(sessionName, flags(site(req)!))
        reply.clearCookie(challengeName, flags(site(req)!))
        return reply.code(204).send()
      })
    },
    { prefix: '/api/auth' },
  )
}
