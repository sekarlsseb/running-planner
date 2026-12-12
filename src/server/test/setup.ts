import { existsSync } from 'node:fs'

// Load .env for local runs (TEST_DATABASE_URL); real env vars take precedence.
if (existsSync('.env')) process.loadEnvFile('.env')
process.env.NODE_ENV = 'test'
