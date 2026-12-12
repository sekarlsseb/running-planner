import { defineConfig } from 'tsup'

export default defineConfig({
  entry: {
    index: 'src/server/index.ts',
    migrate: 'src/server/db/migrate.ts',
    seed: 'src/server/seed.ts',
  },
  outDir: 'dist/server',
  format: ['esm'],
  platform: 'node',
  target: 'node22',
  clean: true,
  sourcemap: true,
  tsconfig: 'tsconfig.node.json',
  // Keep node_modules external (the runtime image installs production deps),
  // but always bundle our own path aliases.
  skipNodeModulesBundle: true,
  noExternal: [/^@shared\//, /^@server\//],
})
