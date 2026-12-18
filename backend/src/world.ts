import { frontierOf } from '@myaiworld/game-core'
import type { Cell, World } from '@myaiworld/protocol'

// Public demo cells only. This is not an authoritative genesis record.
const explored: Cell[] = []
for (let z = -6; z <= 6; z++) {
  for (let x = -8; x <= 8; x++) {
    if (
      (x / 7.4) ** 2 + (z / 5.3) ** 2 <
      1 + 0.12 * Math.cos(x - z * 1.5) + 0.08 * Math.sin(2 * x + z)
    ) {
      explored.push({ x, z })
    }
  }
}
export function createWorld(
  environment: World['environment'],
  symbol: string,
  continent: World['continent'],
  id: 'aurora' | 'solara' = 'aurora',
): World {
  const cells =
    id === 'aurora'
      ? explored
      : explored.map(({ x, z }) => ({ x: -x, z: z + Math.round(Math.sin(x * 0.65)) }))
  return {
    environment,
    mode: 'preview',
    fees: { symbol, privateCell: 10, publicCell: 2 },
    continent,
    country:
      id === 'aurora'
        ? { id, name: 'Aurora', token: 'AUR' }
        : { id, name: 'Solara', token: 'SOLA' },
    origin: { x: 0, z: 0 },
    explored: cells,
    frontier: frontierOf(cells),
  }
}
