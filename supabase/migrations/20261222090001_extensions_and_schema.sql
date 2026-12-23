BEGIN;

CREATE SCHEMA IF NOT EXISTS extensions;
CREATE SCHEMA IF NOT EXISTS app_private;

REVOKE ALL ON SCHEMA app_private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA app_private TO service_role;

CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions;

-- Fail early instead of creating geography columns that cannot resolve the
-- PostGIS type if this project already installed PostGIS in another schema.
DO $migration_check$
DECLARE
  postgis_schema text;
BEGIN
  SELECT namespace.nspname
    INTO postgis_schema
    FROM pg_extension extension
    JOIN pg_namespace namespace ON namespace.oid = extension.extnamespace
   WHERE extension.extname = 'postgis';

  IF postgis_schema IS DISTINCT FROM 'extensions' THEN
    RAISE EXCEPTION 'PostGIS must be installed in schema extensions (currently: %)', postgis_schema;
  END IF;
END;
$migration_check$;

COMMIT;
