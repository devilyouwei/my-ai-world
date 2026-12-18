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
    try {
      await db.transaction(async (tx) => {
        await tx.exec(`
        CREATE TABLE IF NOT EXISTS players (
          network text NOT NULL,
          address text NOT NULL,
          PRIMARY KEY(network, address)
        );
        CREATE TABLE IF NOT EXISTS login_sessions (
          token_hash text PRIMARY KEY,
          network text NOT NULL,
          address text NOT NULL,
          genesis text NOT NULL,
          origin text NOT NULL,
          expires_at bigint NOT NULL,
          FOREIGN KEY(network,address) REFERENCES players(network,address)
        );
        CREATE INDEX IF NOT EXISTS session_expiry ON login_sessions(expires_at);
      `)
        // Preserve all established sessions. Fail atomically on any unmapped address.
        const legacy = await tx.query(`SELECT 1 FROM information_schema.columns
        WHERE table_schema='public' AND table_name='login_sessions' AND column_name='player_id'`)
        if (legacy.rows.length)
          await tx.exec(`
        ALTER TABLE login_sessions ADD COLUMN network text, ADD COLUMN address text;
        UPDATE login_sessions AS s SET network=p.network,address=p.address
          FROM players p WHERE p.id=s.player_id;
        ALTER TABLE login_sessions ALTER COLUMN network SET NOT NULL,
          ALTER COLUMN address SET NOT NULL, DROP COLUMN player_id,
          ADD FOREIGN KEY(network,address) REFERENCES players(network,address);
        ALTER TABLE players DROP COLUMN id;
      `)
      })
    } catch (error) {
      await db.close()
      throw error
    }
    return db
  }
  let pending: ReturnType<typeof open> | undefined
  const database = () => (pending ??= open())

  return {
    async login(
      player: PlayerSession,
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
        const { network, address, genesis, expiresAt } = player
        await tx.query(
          'INSERT INTO players(network,address) VALUES ($1,$2) ON CONFLICT DO NOTHING',
          [network, address],
        )
        await tx.query(
          'INSERT INTO login_sessions(token_hash,network,address,genesis,origin,expires_at) VALUES ($1,$2,$3,$4,$5,$6)',
          [digest(token), network, address, genesis, origin, expiresAt],
        )
        return { network, address, genesis, expiresAt }
      })
    },
    async current(token: string, origin: string, genesis: string, now: number) {
      const db = await database()
      const { rows } = await db.query<PlayerSession>(
        `
        SELECT s.address, s.network, s.genesis, s.expires_at::float8 AS "expiresAt"
        FROM login_sessions s
        WHERE s.token_hash=$1 AND s.origin=$2 AND s.genesis=$3 AND s.expires_at>$4`,
        [digest(token), origin, genesis, now],
      )
      return rows[0] ?? null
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
