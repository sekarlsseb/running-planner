import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { createDb } from './client'

/** Folder with generated SQL migrations: ./drizzle relative to the working directory. */
export const migrationsFolder = path.resolve(process.env.MIGRATIONS_DIR ?? 'drizzle')

export async function runMigrations(connectionString: string) {
  const { db, pool } = createDb(connectionString)
  try {
    await migrate(db, { migrationsFolder })
  } finally {
    await pool.end()
  }
}

/* c8 ignore start */
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const url = process.env.DATABASE_URL
  if (!url) {
    console.error('DATABASE_URL is not set')
    process.exit(1)
  }
  runMigrations(url)
    .then(() => console.log('Migrations applied'))
    .catch((err: unknown) => {
      console.error(err)
      process.exit(1)
    })
}
/* c8 ignore stop */
