import { resolve } from 'node:path'
import { runWithNetwork } from '@myaiworld/vara/runtime'

const [task, ...options] = process.argv.slice(2)
if (task === 'start') process.env.WEB_DIST = resolve('frontend/dist')
await runWithNetwork(task, options, {
  dev: [
    'concurrently',
    '-k',
    '-n',
    'packages,api,web',
    'tsc -b packages/protocol packages/game-core blockchain/vara --watch --preserveWatchOutput',
    'npm run dev -w @myaiworld/api',
    'npm run dev -w @myaiworld/web',
  ],
  start: [process.execPath, 'backend/dist/index.js'],
})
