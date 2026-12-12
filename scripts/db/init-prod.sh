#!/bin/sh
# Runs once when the production postgres volume is first created
# (mounted into /docker-entrypoint-initdb.d). Creates the least-privilege
# application role and its database.
set -e
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres \
  -v app_password="$APP_DB_PASSWORD" <<-'EOSQL'
  CREATE ROLE "running-planner" WITH LOGIN PASSWORD :'app_password';
  CREATE DATABASE running_planner OWNER "running-planner";
EOSQL
