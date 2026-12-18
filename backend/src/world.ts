import { frontierOf, type Cell, type World } from '@myaiworld/protocol'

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
): World {
  return {
    environment,
    mode: 'preview',
    fees: { symbol, privateCell: 10, publicCell: 2 },
    continent,
    country: { id: 'aurora', name: 'Aurora', token: 'AUR' },
    origin: { x: 0, z: 0 },
    explored,
    frontier: frontierOf(explored),
  }
}
