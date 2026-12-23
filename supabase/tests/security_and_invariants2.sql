-- Static/schema assertions only. Run after migrations in an isolated Supabase project.
-- This static suite uses catalog/ACL introspection. Persona-based cases are in behavioral_security_matrix.md.
BEGIN;

DO $test$
DECLARE missing text;
BEGIN
  WITH project_tables(schema_name, table_name) AS (VALUES
    ('public','profiles'), ('public','public_profiles'), ('public','user_roles'), ('public','categories'),
    ('public','tags'), ('public','ingredients'), ('public','dishes'), ('public','products'),
    ('public','restaurants'), ('public','recipes'), ('public','markets'), ('public','restaurant_dishes'),
    ('public','market_products'), ('public','recipe_ingredients'), ('public','recipe_steps'),
    ('public','restaurant_dish_ingredients'), ('public','recipe_dishes'), ('public','product_ingredients'),
    ('public','restaurant_categories'), ('public','dish_categories'), ('public','recipe_categories'),
    ('public','market_categories'), ('public','product_categories'), ('public','restaurant_tags'),
    ('public','recipe_tags'), ('public','market_tags'), ('public','restaurant_hours'), ('public','market_hours'),
    ('public','restaurant_contacts'), ('public','market_contacts'), ('public','restaurant_images'),
    ('public','restaurant_dish_images'), ('public','recipe_images'), ('public','market_images'),
    ('public','market_sale_units'), ('public','market_product_prices'), ('public','restaurant_dish_prices'),
    ('public','recommendations'), ('public','reviews'), ('public','review_dishes'), ('public','review_images'),
    ('public','review_reports'), ('public','favorites'), ('public','admin_audit_log'),
    ('public','storage_cleanup_jobs'), ('app_private','runtime_limits'), ('app_private','abuse_events')
  )
  SELECT string_agg(format('%I.%I', expected.schema_name, expected.table_name), ', ')
    INTO missing
    FROM project_tables expected
    LEFT JOIN pg_namespace namespace ON namespace.nspname = expected.schema_name
    LEFT JOIN pg_class relation ON relation.relnamespace = namespace.oid
                              AND relation.relname = expected.table_name
                              AND relation.relkind = 'r'
   WHERE relation.oid IS NULL OR NOT relation.relrowsecurity;
  IF missing IS NOT NULL THEN RAISE EXCEPTION 'RLS no habilitado en: %', missing; END IF;

  IF NOT has_function_privilege('anon', 'public.search_public_catalog(text,text)', 'EXECUTE') OR
     NOT has_function_privilege('authenticated', 'public.search_public_catalog(text,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'La función de búsqueda pública debe poder ejecutarse como invocador';
  END IF;
  IF NOT has_function_privilege('anon', 'public.is_admin()', 'EXECUTE') OR
     NOT has_function_privilege('authenticated', 'public.is_admin()', 'EXECUTE') THEN
    RAISE EXCEPTION 'is_admin() debe estar disponible para las políticas RLS';
  END IF;

  IF has_function_privilege('anon', 'public.assign_admin(uuid,uuid)', 'EXECUTE') OR
     has_function_privilege('authenticated', 'public.assign_admin(uuid,uuid)', 'EXECUTE') OR
     NOT has_function_privilege('service_role', 'public.assign_admin(uuid,uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Permisos inesperados en assign_admin';
  END IF;
  IF has_function_privilege('anon', 'public.submit_review(uuid,uuid,smallint,text,uuid[])', 'EXECUTE') OR
     has_function_privilege('authenticated', 'public.submit_review(uuid,uuid,smallint,text,uuid[])', 'EXECUTE') OR
     NOT has_function_privilege('service_role', 'public.submit_review(uuid,uuid,smallint,text,uuid[])', 'EXECUTE') THEN
    RAISE EXCEPTION 'Permisos inesperados en submit_review';
  END IF;
  IF has_function_privilege('anon', 'public.delete_own_review(uuid,uuid)', 'EXECUTE') OR
     has_function_privilege('authenticated', 'public.delete_own_review(uuid,uuid)', 'EXECUTE') OR
     NOT has_function_privilege('service_role', 'public.delete_own_review(uuid,uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Permisos inesperados en delete_own_review';
  END IF;
  IF has_function_privilege('anon', 'public.prepare_account_deletion(uuid,uuid)', 'EXECUTE') OR
     has_function_privilege('authenticated', 'public.prepare_account_deletion(uuid,uuid)', 'EXECUTE') OR
     NOT has_function_privilege('service_role', 'public.prepare_account_deletion(uuid,uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Permisos inesperados en prepare_account_deletion';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint
      WHERE conrelid = 'public.recipe_steps'::regclass AND conname = 'recipe_steps_order_uq') THEN
    RAISE EXCEPTION 'Falta unicidad de número de paso dentro de receta';
  END IF;
  IF NOT has_function_privilege('anon', 'public.search_nearby_public_catalog(double precision,double precision,double precision,text,integer)', 'EXECUTE') OR
     NOT has_function_privilege('authenticated', 'public.search_nearby_public_catalog(double precision,double precision,double precision,text,integer)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Permisos inesperados en search_nearby_public_catalog';
  END IF;
  IF has_function_privilege('anon', 'public.verify_review_photo_upload(uuid,text,bigint,integer,integer)', 'EXECUTE') OR
     has_function_privilege('authenticated', 'public.verify_review_photo_upload(uuid,text,bigint,integer,integer)', 'EXECUTE') OR
     NOT has_function_privilege('service_role', 'public.verify_review_photo_upload(uuid,text,bigint,integer,integer)', 'EXECUTE') OR
     has_function_privilege('anon', 'public.reject_unverified_review_photo(uuid,text)', 'EXECUTE') OR
     has_function_privilege('authenticated', 'public.reject_unverified_review_photo(uuid,text)', 'EXECUTE') OR
     NOT has_function_privilege('service_role', 'public.reject_unverified_review_photo(uuid,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'La verificación y limpieza de cargas deben ser exclusivas del servidor';
  END IF;