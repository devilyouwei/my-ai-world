import { createServer } from './server.js'
const app = await createServer()
const address = await app.listen({
  port: Number(process.env.PORT || 3001),
  host: process.env.HOST || '127.0.0.1',
})
console.log('MyAIWorld API · ' + address)
for (const signal of ['SIGINT', 'SIGTERM'])
  process.once(signal, () => {
    void app.close()
  })
