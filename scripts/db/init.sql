-- Run once as the postgres superuser, e.g.:
--   docker exec -i postgres psql -U postgres < scripts/db/init.sql
-- The application role only needs LOGIN; owning the databases lets it run migrations.
-- Set the role's password separately if not done already:
--   ALTER ROLE "running-planner" WITH LOGIN PASSWORD '...';

CREATE DATABASE running_planner OWNER "running-planner";
CREATE DATABASE running_planner_test OWNER "running-planner";
