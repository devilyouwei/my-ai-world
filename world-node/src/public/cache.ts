import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { parseBlueprint } from '@myaiworld/game-core'

// Only public bytes obtained against an independently verified digest.
// Checking integrity does not establish publication permission.
function verify(hash: string, text: string) {
  if (createHash('sha256').update(text).digest('hex') !== hash) throw Error('Digest mismatch')
  return parseBlueprint(text)
}

export function publicCache(root: string) {
  const directory = join(root, 'public', 'blueprints')
  function file(hash: string) {
    if (!/^[a-f0-9]{64}$/.test(hash)) throw Error('Invalid digest')
    return join(directory, hash)
  }
  return {
    async put(hash: string, text: string) {
      const path = file(hash)
      verify(hash, text)
      await mkdir(directory, { recursive: true })
      await writeFile(path, text)
    },
    async get(hash: string) {
      return verify(hash, await readFile(file(hash), 'utf8'))
    },
    async evict(hash: string) {
      await unlink(file(hash))
    },
  }
}
