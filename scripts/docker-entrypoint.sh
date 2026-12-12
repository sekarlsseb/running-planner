#!/bin/sh
set -e
# Apply pending database migrations, then start the server.
node dist/server/migrate.js
exec node dist/server/index.js
