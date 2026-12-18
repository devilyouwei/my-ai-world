import { createServer } from './server.js'
import { fileURLToPath } from 'node:url'
import { activeNetwork } from './network.js'
const network = activeNetwork()
const app = await createServer({
  network,
  origin: process.env.APP_ORIGIN,
  webRoot: process.env.WEB_DIST,
  directory: fileURLToPath(
    new URL('../.local/' + network.environment + '/postgres/', import.meta.url),
  ),
})
const address = await app.listen({
  port: Number(process.env.PORT || 3001),
  host: process.env.HOST || '127.0.0.1',
})
console.log('MyAIWorld API · ' + address)
for (const signal of ['SIGINT', 'SIGTERM'])
  process.once(signal, () => {
    void app.close()
  })
