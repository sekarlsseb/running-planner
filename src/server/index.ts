import { serve } from '@hono/node-server'
import { createApp } from './app'
import { buildContainer } from './container'

const { env, auth, db, pool } = buildContainer()

const app = createApp({ auth, db, staticDir: env.STATIC_DIR, log: true })

const server = serve({ fetch: app.fetch, port: env.API_PORT }, (info) => {
  console.log(`Running Planner API listening on http://localhost:${info.port}`)
})

const shutdown = () => {
  server.close(() => {
    void pool.end().then(() => process.exit(0))
  })
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
