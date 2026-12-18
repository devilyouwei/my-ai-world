// The composition point for the current continent. Game routes only consume the shared ports.
import { varaConfig, varaIdentity, VaraReader } from '@myaiworld/vara'
import type { ChainReader, IdentityProvider, World } from '@myaiworld/protocol'

export interface GameNetwork {
  environment: World['environment']
  symbol: string
  reader: ChainReader
  identity: IdentityProvider
}

export function activeNetwork(): GameNetwork {
  const config = varaConfig()
  return {
    environment: config.environment,
    symbol: config.symbol,
    reader: new VaraReader(config),
    identity: varaIdentity(config.genesis),
  }
}
