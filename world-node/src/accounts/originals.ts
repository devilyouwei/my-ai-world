import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises'
import { join } from 'node:path'
import { parseBlueprint, type Blueprint } from '@myaiworld/game-core'
import type { PlayerSession, World } from '@myaiworld/protocol'

type Account = Pick<PlayerSession, 'network' | 'genesis' | 'address'>

// Caller supplies an unlocked account data key and a normalized authenticated identity.
// No wallet keys, login tokens or private paths are distributed to the renderer.
export function originals(
  root: string,
  environment: World['environment'],
  account: Account,
  key: Buffer,
) {
  if (key.length !== 32) throw Error('Expected a 256-bit account key')
  const scope = createHash('sha256')
    .update(JSON.stringify([environment, account.network, account.genesis, account.address]))
    .digest('hex')
  const directory = join(root, 'accounts', scope)
  function entry(id: string) {
    if (!/^[a-z0-9_-]{1,80}$/i.test(id)) throw Error('Invalid draft ID')
    const aad = Buffer.from(JSON.stringify(['draft/1', scope, id]))
    return { aad, file: join(directory, createHash('sha256').update(aad).digest('hex')) }
  }
  return {
    async save(id: string, plan: Blueprint) {
      const { aad, file } = entry(id)
      const text = JSON.stringify(parseBlueprint(JSON.stringify(plan)))
      const iv = randomBytes(12)
      const cipher = createCipheriv('aes-256-gcm', key, iv)
      cipher.setAAD(aad)
      const encrypted = Buffer.concat([
        iv,
        cipher.update(text, 'utf8'),
        cipher.final(),
        cipher.getAuthTag(),
      ])
      await mkdir(directory, { recursive: true, mode: 0o700 })
      const temp = file + '.' + randomBytes(12).toString('hex')
      await writeFile(temp, encrypted, { flag: 'wx', mode: 0o600 })
      await rename(temp, file)
    },
    async load(id: string) {
      const { aad, file } = entry(id)
      const data = await readFile(file)
      const cipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12))
      cipher.setAAD(aad)
      cipher.setAuthTag(data.subarray(-16))
      return parseBlueprint(
        Buffer.concat([cipher.update(data.subarray(12, -16)), cipher.final()]).toString('utf8'),
      )
    },
  }
}
