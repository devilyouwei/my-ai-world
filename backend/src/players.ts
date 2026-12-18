import { createHash } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import type { PlayerSession } from '@myaiworld/protocol'

const digest = (token: string) => createHash('sha256').update(token).digest('hex')

// One embedded Postgres instance per environment. Never persist bearer tokens or wallet signatures.
export function players(directory?: string) {
  async function open() {
    if (directory) await mkdir(directory, { recursive: true, mode: 0o700 })
    const db = await PGlite.create(directory ?? 'memory://')
    await db.exec(`
      CREATE TABLE IF NOT EXISTS players (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        network text NOT NULL,
        address text NOT NULL,
        UNIQUE(network, address)
      );
      CREATE TABLE IF NOT EXISTS login_sessions (
        token_hash text PRIMARY KEY,
        player_id bigint NOT NULL REFERENCES players(id),
        genesis text NOT NULL,
        origin text NOT NULL,
        expires_at bigint NOT NULL
      );
      CREATE INDEX IF NOT EXISTS session_expiry ON login_sessions(expires_at);
    `)
    return db
  }
  let pending: ReturnType<typeof open> | undefined
  const database = () => (pending ??= open())

  return {
    async login(
      player: Omit<PlayerSession, 'worldId'>,
      origin: string,
      token: string,
      old: string | undefined,
      now: number,
    ) {
      const db = await database()
      return db.transaction(async (tx) => {
        await tx.query('DELETE FROM login_sessions WHERE expires_at <= $1 OR token_hash = $2', [
          now,
          old ? digest(old) : null,
        ])
        const { rows } = await tx.query<{ id: string }>(
          `
          INSERT INTO players(network,address) VALUES ($1,$2)
          ON CONFLICT(network,address) DO UPDATE SET address = EXCLUDED.address
          RETURNING id::text`,
          [player.network, player.address],
        )
        const id = rows[0]!.id
        await tx.query(
          'INSERT INTO login_sessions(token_hash,player_id,genesis,origin,expires_at) VALUES ($1,$2,$3,$4,$5)',
          [digest(token), id, player.genesis, origin, player.expiresAt],
        )
        return { ...player, worldId: id.padStart(8, '0') }
      })
    },
    async current(token: string, origin: string, genesis: string, now: number) {
      const db = await database()
      const { rows } = await db.query<PlayerSession>(
        `
        SELECT p.id::text AS "worldId", p.address, p.network, s.genesis, s.expires_at::float8 AS "expiresAt"
        FROM login_sessions s JOIN players p ON p.id = s.player_id
        WHERE s.token_hash=$1 AND s.origin=$2 AND s.genesis=$3 AND s.expires_at>$4`,
        [digest(token), origin, genesis, now],
      )
      const row = rows[0]
      return row ? { ...row, worldId: row.worldId.padStart(8, '0') } : null
    },
    async logout(token: string) {
      await (
        await database()
      ).query('DELETE FROM login_sessions WHERE token_hash=$1', [digest(token)])
    },
    async close() {
      if (pending) await (await pending).close()
    },
  }
}
