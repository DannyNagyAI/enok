import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { config } from './config.ts'
import { migrate } from './db.ts'
import { cleanupSessions, createApp } from './app.ts'

await migrate()
const app = createApp()

// The built web app. Hashed assets can be cached forever; index.html never.
app.use(
  '/assets/*',
  serveStatic({
    root: config.staticDir,
    onFound: (_p, c) => {
      c.header('Cache-Control', 'public, max-age=31536000, immutable')
    },
  }),
)
app.use(
  '*',
  serveStatic({
    root: config.staticDir,
    onFound: (_p, c) => {
      c.header('Cache-Control', 'no-cache')
    },
  }),
)

setInterval(() => void cleanupSessions().catch(() => {}), 60 * 60_000).unref()

serve({ fetch: app.fetch, port: config.port, hostname: process.env.HOST ?? '127.0.0.1' }, (info) => {
  console.log(`Storyblocks running on http://${info.address}:${info.port} (${config.production ? 'production' : 'development'})`)
})
