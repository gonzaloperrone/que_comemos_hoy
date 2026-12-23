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
  IF (SELECT prosecdef FROM pg_proc WHERE oid = 'public.search_public_catalog(text,text)'::regprocedure) THEN
    RAISE EXCEPTION 'search_public_catalog debe ejecutarse como invocador';
  END IF;
  IF NOT (SELECT prosecdef FROM pg_proc WHERE oid =
      'public.search_nearby_public_catalog(double precision,double precision,double precision,text,integer)'::regprocedure) OR
     pg_get_functiondef('public.search_nearby_public_catalog(double precision,double precision,double precision,text,integer)'::regprocedure)
       NOT ILIKE '%status = ''published''%' THEN
    RAISE EXCEPTION 'La búsqueda geográfica privilegiada debe limitarse a contenido publicado';
  END IF;
  IF pg_get_functiondef('public.search_nearby_public_catalog(double precision,double precision,double precision,text,integer)'::regprocedure)
       NOT ILIKE '%max_search_radius_meters%' OR
     pg_get_functiondef('public.search_nearby_public_catalog(double precision,double precision,double precision,text,integer)'::regprocedure)
       NOT ILIKE '%max_radius_meters IS NULL%' OR
     pg_get_functiondef('public.search_nearby_public_catalog(double precision,double precision,double precision,text,integer)'::regprocedure)
       NOT ILIKE '%radius_meters > max_radius_meters%' THEN
    RAISE EXCEPTION 'La búsqueda geográfica no falla cerrada ante radio sin definir o excesivo';
  END IF;
  IF obj_description('public.assign_admin(uuid,uuid)'::regprocedure, 'pg_proc')
       IS NULL OR obj_description('public.assign_admin(uuid,uuid)'::regprocedure, 'pg_proc')
       NOT ILIKE '%bootstrap único y controlado en servidor%' OR
     has_function_privilege('anon', 'public.assign_admin(uuid,uuid)', 'EXECUTE') OR
     has_function_privilege('authenticated', 'public.assign_admin(uuid,uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'El bootstrap administrativo debe documentarse y permanecer fuera del cliente';
  END IF;
  IF pg_get_functiondef('public.assign_admin(uuid,uuid)'::regprocedure)
       NOT ILIKE '%actor_user_id IS NULL AND EXISTS%' OR
     pg_get_functiondef('public.assign_admin(uuid,uuid)'::regprocedure)
       NOT ILIKE '%que_comemos_hoy_admin_bootstrap%' THEN
    RAISE EXCEPTION 'El actor NULL debe estar limitado a un bootstrap único serializado';
  END IF;
  IF pg_get_functiondef('public.can_upload_own_pending_review_photo_path(text)'::regprocedure)
       NOT ILIKE '%bucket.file_size_limit = (SELECT limits.max_upload_bytes%' OR
     pg_get_functiondef('public.can_upload_own_pending_review_photo_path(text)'::regprocedure)
       NOT ILIKE '%image/jpeg%' OR
     pg_get_functiondef('public.can_upload_own_pending_review_photo_path(text)'::regprocedure)
       NOT ILIKE '%image/png%' OR
     pg_get_functiondef('public.can_upload_own_pending_review_photo_path(text)'::regprocedure)
       NOT ILIKE '%image/webp%' THEN
    RAISE EXCEPTION 'Storage RLS no exige límite y formatos aprobados en el bucket';
  END IF;
  IF pg_get_functiondef('public.request_review_photo_upload(uuid,uuid,text,bigint,integer,integer,text)'::regprocedure)
       NOT ILIKE '%bucket.file_size_limit = limits_row.max_upload_bytes%' OR
     pg_get_functiondef('public.request_review_photo_upload(uuid,uuid,text,bigint,integer,integer,text)'::regprocedure)
       NOT ILIKE '%cardinality(bucket.allowed_mime_types) = 3%' OR
     pg_get_functiondef('public.request_review_photo_upload(uuid,uuid,text,bigint,integer,integer,text)'::regprocedure)
       NOT ILIKE '%content_type IS NULL%' OR
     pg_get_functiondef('public.request_review_photo_upload(uuid,uuid,text,bigint,integer,integer,text)'::regprocedure)
       NOT ILIKE '%file_size_bytes IS NULL%' THEN
    RAISE EXCEPTION 'La reserva debe exigir bucket exacto y rechazar declaraciones nulas';
  END IF;
  IF pg_get_functiondef('public.approve_review_photo(uuid,uuid)'::regprocedure)
       NOT ILIKE '%file_verified_at IS NOT NULL%' OR
     pg_get_functiondef('public.publish_review_photo(uuid,uuid)'::regprocedure)
       NOT ILIKE '%file_verified_at IS NOT NULL%' OR
     obj_description('public.request_review_photo_upload(uuid,uuid,text,bigint,integer,integer,text)'::regprocedure, 'pg_proc') IS NULL OR
     obj_description('public.request_review_photo_upload(uuid,uuid,text,bigint,integer,integer,text)'::regprocedure, 'pg_proc')
       NOT ILIKE '%declaraciones del cliente%' THEN
    RAISE EXCEPTION 'La aprobación debe depender de verificación de archivo real, no de metadatos del cliente';
  END IF;
  IF pg_get_functiondef('public.verify_review_photo_upload(uuid,text,bigint,integer,integer)'::regprocedure)
       NOT ILIKE '%actual_size_bytes > limits_row.max_upload_bytes%' OR
     pg_get_functiondef('public.verify_review_photo_upload(uuid,text,bigint,integer,integer)'::regprocedure)
       NOT ILIKE '%actual_width_px > limits_row.max_image_width_px%' OR
     pg_get_functiondef('public.verify_review_photo_upload(uuid,text,bigint,integer,integer)'::regprocedure)
       NOT ILIKE '%actual_height_px > limits_row.max_image_height_px%' OR
     pg_get_functiondef('public.verify_review_photo_upload(uuid,text,bigint,integer,integer)'::regprocedure)
       NOT ILIKE '%actual_mime_type NOT IN%' THEN
    RAISE EXCEPTION 'La verificación del servidor debe comprobar tamaño, dimensiones y MIME';
  END IF;
  IF has_function_privilege('service_role', 'public.can_read_review(uuid)', 'EXECUTE') OR
     has_function_privilege('service_role', 'public.can_read_review_photo(uuid)', 'EXECUTE') OR
     has_function_privilege('service_role', 'public.search_public_catalog(text,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Una función pública de lectura tiene grants innecesarios para service_role';
  END IF;
  IF has_table_privilege('anon', 'public.market_product_prices', 'SELECT') OR
     has_table_privilege('authenticated', 'public.market_product_prices', 'SELECT') OR
     has_table_privilege('anon', 'public.user_roles', 'SELECT') THEN
    RAISE EXCEPTION 'Una tabla privada tiene un grant de lectura público';
  END IF;
  IF has_column_privilege('anon', 'public.public_profiles', 'user_id', 'SELECT') OR
     has_column_privilege('authenticated', 'public.public_profiles', 'user_id', 'SELECT') OR
     has_column_privilege('anon', 'public.reviews', 'user_id', 'SELECT') OR
     has_column_privilege('authenticated', 'public.reviews', 'user_id', 'SELECT') THEN
    RAISE EXCEPTION 'Los identificadores internos de perfiles/reseñas no deben ser legibles';
  END IF;
  IF has_table_privilege('service_role', 'public.restaurants', 'SELECT') OR
     has_table_privilege('service_role', 'public.reviews', 'SELECT') OR
     has_table_privilege('service_role', 'app_private.abuse_events', 'SELECT') OR
     NOT has_table_privilege('service_role', 'app_private.runtime_limits', 'SELECT') OR
     NOT has_table_privilege('service_role', 'app_private.runtime_limits', 'UPDATE') OR
     NOT has_table_privilege('service_role', 'public.storage_cleanup_jobs', 'SELECT') OR
     NOT has_table_privilege('service_role', 'public.storage_cleanup_jobs', 'UPDATE') OR
     has_table_privilege('service_role', 'public.storage_cleanup_jobs', 'INSERT') OR
     has_table_privilege('service_role', 'public.storage_cleanup_jobs', 'DELETE') THEN
    RAISE EXCEPTION 'Grants de tablas inesperados para service_role';
  END IF;
  IF has_table_privilege('authenticated', 'public.restaurants', 'DELETE') OR
     has_table_privilege('authenticated', 'public.recipes', 'DELETE') OR
     has_table_privilege('authenticated', 'public.markets', 'DELETE') OR
     has_table_privilege('authenticated', 'public.dishes', 'DELETE') OR
     has_table_privilege('authenticated', 'public.products', 'DELETE') OR
     has_table_privilege('authenticated', 'public.recommendations', 'DELETE') OR
     has_table_privilege('authenticated', 'public.market_product_prices', 'DELETE') OR
     has_table_privilege('authenticated', 'public.restaurant_dish_prices', 'DELETE') THEN
    RAISE EXCEPTION 'No se deben conceder borrados físicos sobre contenido publicado o historial';
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns
      WHERE table_schema='public' AND table_name IN (
        'current_market_product_prices', 'current_restaurant_dish_prices', 'public_reviews')
        AND column_name IN ('user_id','restaurant_id','market_product_id','restaurant_dish_id',
                            'recorded_by','withdrawn_by','moderated_by','deleted_at','status')) THEN
    RAISE EXCEPTION 'Una vista pública expone columnas internas';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_class relation
      JOIN pg_namespace namespace ON namespace.oid = relation.relnamespace
      WHERE namespace.nspname='public'
        AND relation.relname IN ('current_market_product_prices', 'current_restaurant_dish_prices', 'public_reviews')
        AND (relation.reloptions IS NULL OR
             NOT relation.reloptions @> ARRAY['security_barrier=true'] OR
             NOT relation.reloptions @> ARRAY['security_invoker=true'])) THEN
    RAISE EXCEPTION 'Las vistas públicas deben usar security_invoker y conservar security_barrier';
  END IF;
  IF NOT has_function_privilege('anon', 'public.public_review_author(uuid)', 'EXECUTE') OR
     NOT has_function_privilege('authenticated', 'public.public_review_author(uuid)', 'EXECUTE') OR
     has_function_privilege('service_role', 'public.public_review_author(uuid)', 'EXECUTE') OR
     NOT (SELECT prosecdef FROM pg_proc
           WHERE oid = 'public.public_review_author(uuid)'::regprocedure) OR
     pg_get_functiondef('public.public_review_author(uuid)'::regprocedure)
       NOT ILIKE '%review.status = ''published''%' OR
     pg_get_functiondef('public.public_review_author(uuid)'::regprocedure)
       NOT ILIKE '%review.deleted_at IS NULL%' OR
     pg_get_functiondef('public.public_review_author(uuid)'::regprocedure)
       NOT ILIKE '%restaurant.status = ''published''%'
  THEN
    RAISE EXCEPTION 'La función de autor solo debe devolver perfil de reseña pública y tener permisos explícitos';
  END IF;
  IF has_column_privilege('anon', 'public.public_profiles', 'user_id', 'SELECT') OR
     has_column_privilege('authenticated', 'public.public_profiles', 'user_id', 'SELECT') OR
     has_column_privilege('anon', 'public.market_product_prices', 'recorded_by', 'SELECT') OR
     has_column_privilege('authenticated', 'public.market_product_prices', 'recorded_by', 'SELECT') OR
     has_column_privilege('anon', 'public.market_product_prices', 'recorded_at', 'SELECT') OR
     has_column_privilege('authenticated', 'public.market_product_prices', 'recorded_at', 'SELECT') OR
     has_column_privilege('anon', 'public.market_product_prices', 'withdrawn_at', 'SELECT') OR
     has_column_privilege('authenticated', 'public.market_product_prices', 'withdrawn_at', 'SELECT') OR
     has_column_privilege('anon', 'public.market_product_prices', 'withdrawn_by', 'SELECT') OR
     has_column_privilege('authenticated', 'public.market_product_prices', 'withdrawn_by', 'SELECT') OR
     has_column_privilege('anon', 'public.restaurant_dish_prices', 'recorded_by', 'SELECT') OR
     has_column_privilege('authenticated', 'public.restaurant_dish_prices', 'recorded_by', 'SELECT') OR
     has_column_privilege('anon', 'public.restaurant_dish_prices', 'recorded_at', 'SELECT') OR
     has_column_privilege('authenticated', 'public.restaurant_dish_prices', 'recorded_at', 'SELECT') OR
     has_column_privilege('anon', 'public.restaurant_dish_prices', 'withdrawn_at', 'SELECT') OR
     has_column_privilege('authenticated', 'public.restaurant_dish_prices', 'withdrawn_at', 'SELECT') OR
     has_column_privilege('anon', 'public.restaurant_dish_prices', 'withdrawn_by', 'SELECT') OR
     has_column_privilege('authenticated', 'public.restaurant_dish_prices', 'withdrawn_by', 'SELECT') THEN
    RAISE EXCEPTION 'Las vistas invoker no deben requerir grants sobre identificadores de autoría o auditoría';
  END IF;
  IF has_table_privilege('authenticated', 'public.market_product_prices', 'SELECT') OR
     has_table_privilege('authenticated', 'public.restaurant_dish_prices', 'SELECT') OR
     NOT has_column_privilege('anon', 'public.market_product_prices', 'market_product_id', 'SELECT') OR
     NOT has_column_privilege('authenticated', 'public.market_product_prices', 'market_product_id', 'SELECT') OR
     NOT has_column_privilege('anon', 'public.restaurant_dish_prices', 'restaurant_dish_id', 'SELECT') OR
     NOT has_column_privilege('authenticated', 'public.restaurant_dish_prices', 'restaurant_dish_id', 'SELECT') OR
     NOT has_column_privilege('anon', 'public.reviews', 'id', 'SELECT') OR
     NOT has_column_privilege('anon', 'public.reviews', 'restaurant_id', 'SELECT') OR
     NOT has_column_privilege('anon', 'public.reviews', 'rating', 'SELECT') OR
     NOT has_column_privilege('anon', 'public.reviews', 'body', 'SELECT') OR
     NOT has_column_privilege('anon', 'public.reviews', 'status', 'SELECT') OR
     NOT has_column_privilege('anon', 'public.reviews', 'created_at', 'SELECT') OR
     NOT has_column_privilege('anon', 'public.reviews', 'deleted_at', 'SELECT') OR
     NOT has_column_privilege('authenticated', 'public.reviews', 'id', 'SELECT') OR
     NOT has_column_privilege('authenticated', 'public.reviews', 'restaurant_id', 'SELECT') OR
     NOT has_column_privilege('authenticated', 'public.reviews', 'rating', 'SELECT') OR
     NOT has_column_privilege('authenticated', 'public.reviews', 'body', 'SELECT') OR
     NOT has_column_privilege('authenticated', 'public.reviews', 'status', 'SELECT') OR
     NOT has_column_privilege('authenticated', 'public.reviews', 'created_at', 'SELECT') OR
     NOT has_column_privilege('authenticated', 'public.reviews', 'deleted_at', 'SELECT') THEN
    RAISE EXCEPTION 'Faltan grants mínimos por columna o permanece un grant amplio de lectura de precios';
  END IF;
  IF EXISTS (
    WITH required_price_columns(table_name, column_name) AS (VALUES
      ('market_product_prices','id'), ('market_product_prices','market_product_id'),
      ('market_product_prices','amount'), ('market_product_prices','currency'),
      ('market_product_prices','observed_at'), ('market_product_prices','sale_quantity'),
      ('market_product_prices','sale_unit'), ('market_product_prices','source_label'),
      ('market_product_prices','source_url'), ('market_product_prices','published_at'),
      ('market_product_prices','status'),
      ('restaurant_dish_prices','id'), ('restaurant_dish_prices','restaurant_dish_id'),
      ('restaurant_dish_prices','amount'), ('restaurant_dish_prices','currency'),
      ('restaurant_dish_prices','observed_at'), ('restaurant_dish_prices','unit'),
      ('restaurant_dish_prices','source_label'), ('restaurant_dish_prices','source_url'),
      ('restaurant_dish_prices','published_at'), ('restaurant_dish_prices','status')
    )
    SELECT 1 FROM required_price_columns required
     WHERE NOT has_column_privilege('anon', 'public.' || required.table_name,
                                    required.column_name, 'SELECT')
        OR NOT has_column_privilege('authenticated', 'public.' || required.table_name,
                                    required.column_name, 'SELECT')
  ) THEN
    RAISE EXCEPTION 'Falta un grant SELECT por columna requerido por las vistas de precios invoker';
  END IF;
  IF EXISTS (
    WITH required_catalog_tables(table_name) AS (VALUES
      ('restaurants'), ('markets'), ('products'), ('market_products'),
      ('restaurant_dishes'), ('dishes')
    ), api_roles(role_name) AS (VALUES ('anon'), ('authenticated'))
    SELECT 1 FROM required_catalog_tables required
    CROSS JOIN api_roles api_role
     WHERE NOT has_table_privilege(api_role.role_name,
                                   'public.' || required.table_name, 'SELECT')
  ) THEN
    RAISE EXCEPTION 'Falta SELECT de catálogo necesario para ejecutar las vistas invoker';
  END IF;
  IF NOT has_function_privilege('anon', 'public.can_read_current_market_product_price(uuid)', 'EXECUTE') OR
     NOT has_function_privilege('authenticated', 'public.can_read_current_market_product_price(uuid)', 'EXECUTE') OR
     has_function_privilege('service_role', 'public.can_read_current_market_product_price(uuid)', 'EXECUTE') OR
     NOT (SELECT prosecdef FROM pg_proc
           WHERE oid = 'public.can_read_current_market_product_price(uuid)'::regprocedure) OR
     NOT has_function_privilege('anon', 'public.can_read_current_restaurant_dish_price(uuid)', 'EXECUTE') OR
     NOT has_function_privilege('authenticated', 'public.can_read_current_restaurant_dish_price(uuid)', 'EXECUTE') OR
     has_function_privilege('service_role', 'public.can_read_current_restaurant_dish_price(uuid)', 'EXECUTE') OR
     NOT (SELECT prosecdef FROM pg_proc
           WHERE oid = 'public.can_read_current_restaurant_dish_price(uuid)'::regprocedure) OR
     NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public'
       AND tablename='market_product_prices' AND policyname='current_public_price_read'
       AND cmd='SELECT' AND roles @> ARRAY['anon','authenticated']::name[]) OR
     NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public'
       AND tablename='restaurant_dish_prices' AND policyname='current_public_price_read'
       AND cmd='SELECT' AND roles @> ARRAY['anon','authenticated']::name[]) THEN
    RAISE EXCEPTION 'Las vistas de precio requieren funciones y políticas explícitas de lectura pública acotada';
  END IF;
  IF has_table_privilege('service_role', 'public.public_reviews', 'SELECT') OR
     has_table_privilege('service_role', 'public.current_market_product_prices', 'SELECT') OR
     has_table_privilege('service_role', 'public.current_restaurant_dish_prices', 'SELECT') OR
     pg_get_functiondef('public.can_read_current_market_product_price(uuid)'::regprocedure)
       NOT ILIKE '%NOT EXISTS%' OR
     pg_get_functiondef('public.can_read_current_market_product_price(uuid)'::regprocedure)
       NOT ILIKE '%price.status = ''published''%' OR
     pg_get_functiondef('public.can_read_current_market_product_price(uuid)'::regprocedure)
       NOT ILIKE '%newer.published_at IS NOT NULL%' OR
     pg_get_functiondef('public.can_read_current_market_product_price(uuid)'::regprocedure)
       NOT ILIKE '%newer.recorded_at%' OR
     pg_get_functiondef('public.can_read_current_market_product_price(uuid)'::regprocedure)
       NOT ILIKE '%newer.id%' OR
     pg_get_functiondef('public.can_read_current_market_product_price(uuid)'::regprocedure)
       NOT ILIKE '%market_product.availability IS TRUE%' OR
     pg_get_functiondef('public.can_read_current_market_product_price(uuid)'::regprocedure)
       NOT ILIKE '%market.status = ''published''%' OR
     pg_get_functiondef('public.can_read_current_restaurant_dish_price(uuid)'::regprocedure)
       NOT ILIKE '%NOT EXISTS%' OR
     pg_get_functiondef('public.can_read_current_restaurant_dish_price(uuid)'::regprocedure)
       NOT ILIKE '%price.status = ''published''%' OR
     pg_get_functiondef('public.can_read_current_restaurant_dish_price(uuid)'::regprocedure)
       NOT ILIKE '%newer.published_at IS NOT NULL%' OR
     pg_get_functiondef('public.can_read_current_restaurant_dish_price(uuid)'::regprocedure)
       NOT ILIKE '%newer.recorded_at%' OR
     pg_get_functiondef('public.can_read_current_restaurant_dish_price(uuid)'::regprocedure)
       NOT ILIKE '%newer.id%' OR
     pg_get_functiondef('public.can_read_current_restaurant_dish_price(uuid)'::regprocedure)
       NOT ILIKE '%restaurant_dish.is_available IS TRUE%' OR
     pg_get_functiondef('public.can_read_current_restaurant_dish_price(uuid)'::regprocedure)
       NOT ILIKE '%restaurant.status = ''published''%' OR
     pg_get_functiondef('public.can_read_current_restaurant_dish_price(uuid)'::regprocedure)
       NOT ILIKE '%dish.status = ''published''%' THEN
    RAISE EXCEPTION 'Los grants o predicados de las vistas de precio no mantienen el alcance público previsto';
  END IF;
  IF pg_get_viewdef('public.public_reviews'::regclass, true) NOT ILIKE '%review.status = ''published''%' OR
     pg_get_viewdef('public.public_reviews'::regclass, true) NOT ILIKE '%review.deleted_at IS NULL%' OR
     pg_get_viewdef('public.public_reviews'::regclass, true) NOT ILIKE '%restaurant.status = ''published''%' OR
     pg_get_viewdef('public.current_market_product_prices'::regclass, true) NOT ILIKE '%market_product.availability IS TRUE%' OR
     pg_get_viewdef('public.current_market_product_prices'::regclass, true) NOT ILIKE '%market.status = ''published''%' OR
     pg_get_viewdef('public.current_restaurant_dish_prices'::regclass, true) NOT ILIKE '%restaurant.status = ''published''%' OR
     pg_get_viewdef('public.current_restaurant_dish_prices'::regclass, true) NOT ILIKE '%dish.status = ''published''%' OR
     pg_get_viewdef('public.current_restaurant_dish_prices'::regclass, true) NOT ILIKE '%restaurant_dish.is_available IS TRUE%' THEN
    RAISE EXCEPTION 'Una vista pública perdió sus filtros de publicación, disponibilidad o borrado';
  END IF;
  IF EXISTS (
    WITH project_relations(schema_name, relation_name) AS (VALUES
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
      ('public','storage_cleanup_jobs'), ('public','current_market_product_prices'),
      ('public','current_restaurant_dish_prices'), ('public','public_reviews'),
      ('app_private','runtime_limits'), ('app_private','abuse_events')
    )
    SELECT 1 FROM project_relations expected
    JOIN pg_namespace namespace ON namespace.nspname = expected.schema_name
    JOIN pg_class relation ON relation.relnamespace = namespace.oid AND relation.relname = expected.relation_name
    CROSS JOIN LATERAL aclexplode(coalesce(relation.relacl, acldefault('r', relation.relowner))) acl
    WHERE acl.grantee = 0
  ) THEN
    RAISE EXCEPTION 'Un objeto del proyecto conserva permisos concedidos a PUBLIC';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_index index_row
      JOIN pg_class index_class ON index_class.oid = index_row.indexrelid
     WHERE index_class.relname='reviews_one_live_per_user_restaurant_uq'
       AND pg_get_expr(index_row.indpred, index_row.indrelid) ILIKE '%deleted_at IS NULL%') THEN
    RAISE EXCEPTION 'Falta índice único parcial de reseñas activas';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname='public' AND indexname='restaurants_location_gist_idx') OR
     NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname='public' AND indexname='markets_location_gist_idx') THEN
    RAISE EXCEPTION 'Falta uno de los índices GiST geográficos';
  END IF;
  IF (SELECT count(*) FROM pg_indexes WHERE schemaname='public' AND indexname LIKE '%_search_gin_idx') <> 10 THEN
    RAISE EXCEPTION 'Falta un índice GIN de búsqueda del catálogo';
  END IF;
  IF (SELECT count(*) FROM pg_trigger WHERE NOT tgisinternal AND tgname IN (
      'restaurant_hours_no_overlap', 'market_hours_no_overlap', 'market_price_no_delete',
      'restaurant_price_no_delete', 'recipe_steps_sequence_check', 'product_categories_primary_check')) <> 6 THEN
    RAISE EXCEPTION 'Falta una protección de integridad de horarios, precios, pasos o categoría principal';
  END IF;
  IF pg_get_viewdef('public.current_market_product_prices'::regclass, true) ILIKE '%price.*%' OR
     pg_get_viewdef('public.current_restaurant_dish_prices'::regclass, true) ILIKE '%price.*%' OR
     pg_get_viewdef('public.current_market_product_prices'::regclass, true) NOT ILIKE '%can_read_current_market_product_price%' OR
     pg_get_viewdef('public.current_market_product_prices'::regclass, true) NOT ILIKE '%status = ''published''%' OR
     pg_get_viewdef('public.current_restaurant_dish_prices'::regclass, true) NOT ILIKE '%can_read_current_restaurant_dish_price%' OR
     pg_get_viewdef('public.current_restaurant_dish_prices'::regclass, true) NOT ILIKE '%status = ''published''%' THEN
    RAISE EXCEPTION 'Las vistas de precios no preservan la regla de la última publicación';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='user_roles'
      AND policyname='roles_read_self_or_admin' AND cmd='SELECT') OR
     has_table_privilege('authenticated', 'public.user_roles', 'INSERT') OR
     has_table_privilege('authenticated', 'public.user_roles', 'UPDATE') THEN
    RAISE EXCEPTION 'Los usuarios no deben modificar roles';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects'
      AND policyname='review_media_upload_reserved_own' AND cmd='INSERT') OR
     NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects'
      AND policyname='review_media_read_own_pending' AND cmd='SELECT') THEN
    RAISE EXCEPTION 'Faltan controles de Storage para fotos privadas de reseñas';
  END IF;
  IF (SELECT bucket.public FROM storage.buckets AS bucket WHERE bucket.id='review-media') IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'review-media debe existir y permanecer privado';
  END IF;
  IF (SELECT bucket.file_size_limit FROM storage.buckets AS bucket WHERE bucket.id='review-media')
       IS DISTINCT FROM (SELECT limits.max_upload_bytes FROM app_private.runtime_limits limits WHERE limits.singleton) THEN
    RAISE EXCEPTION 'El límite del bucket debe coincidir exactamente con runtime_limits';
  END IF;
  IF (SELECT bucket.allowed_mime_types FROM storage.buckets AS bucket WHERE bucket.id='review-media')
       IS DISTINCT FROM ARRAY['image/jpeg','image/png','image/webp']::text[] THEN
    RAISE EXCEPTION 'El bucket debe aceptar exactamente JPEG, PNG y WebP';
  END IF;
END;
$test$;

DO $test$
DECLARE relation_name text;
BEGIN
  FOREACH relation_name IN ARRAY ARRAY[
    'profiles','public_profiles','user_roles','categories','tags','ingredients','dishes','products',
    'restaurants','recipes','markets','restaurant_dishes','market_products','recipe_ingredients','recipe_steps',
    'restaurant_dish_ingredients','recipe_dishes','product_ingredients','restaurant_categories','dish_categories',
    'recipe_categories','market_categories','product_categories','restaurant_tags','recipe_tags','market_tags',
    'restaurant_hours','market_hours','restaurant_contacts','market_contacts','restaurant_images',
    'restaurant_dish_images','recipe_images','market_images','market_sale_units','market_product_prices',
    'restaurant_dish_prices','recommendations','reviews','review_dishes','review_images','review_reports',
    'favorites','admin_audit_log','current_market_product_prices','current_restaurant_dish_prices','public_reviews'
  ] LOOP
    IF has_table_privilege('service_role', 'public.' || relation_name, 'SELECT') OR
       has_table_privilege('service_role', 'public.' || relation_name, 'INSERT') OR
       has_table_privilege('service_role', 'public.' || relation_name, 'UPDATE') OR
       has_table_privilege('service_role', 'public.' || relation_name, 'DELETE') THEN
      RAISE EXCEPTION 'service_role conserva acceso directo no requerido a public.%', relation_name;
    END IF;
  END LOOP;
END;
$test$;

-- PUBLIC cannot invoke mutation RPCs: these checks cover the remaining exposed functions.
DO $test$
DECLARE function_signature text;
BEGIN
  FOREACH function_signature IN ARRAY ARRAY[
    'app_private.set_updated_at()',
    'app_private.handle_new_auth_user()',
    'app_private.actor_is_admin(uuid)',
    'app_private.assert_primary_category(text,uuid)',
    'app_private.guard_price_observation()',
    'app_private.prevent_price_history_delete()',
    'app_private.record_abuse_event(uuid,text)',
    'app_private.remove_review_images(uuid,uuid,text)',
    'app_private.guard_published_catalog_row()',
    'app_private.guard_available_market_product()',
    'app_private.assert_category_owner_if_published(text,uuid)',
    'app_private.guard_primary_category_after_change()',
    'app_private.assert_recipe_steps_if_published(uuid)',
    'app_private.guard_recipe_steps_after_change()',
    'app_private.hours_intervals_overlap(integer,time,time,integer,time,time)',
    'app_private.guard_restaurant_hours_overlap()',
    'app_private.guard_market_hours_overlap()',
    'app_private.queue_catalog_image_cleanup()',
    'app_private.guard_catalog_image_count()'
  ] LOOP
    IF has_function_privilege('anon', function_signature, 'EXECUTE') OR
       has_function_privilege('authenticated', function_signature, 'EXECUTE') OR
       has_function_privilege('service_role', function_signature, 'EXECUTE') THEN
      RAISE EXCEPTION 'La función interna % tiene un grant directo', function_signature;
    END IF;
  END LOOP;

  FOREACH function_signature IN ARRAY ARRAY[
    'public.publish_catalog_content(uuid,text,uuid)',
    'public.publish_review(uuid,uuid)',
    'public.reject_review(uuid,uuid,text)',
    'public.withdraw_review(uuid,uuid,text)',
    'public.published_review_photo_path(uuid)',
    'public.submit_review_report(uuid,uuid,text,text)',
    'public.resolve_review_report(uuid,uuid,text,text)',
    'public.request_review_photo_upload(uuid,uuid,text,bigint,integer,integer,text)',
    'public.verify_review_photo_upload(uuid,text,bigint,integer,integer)',
    'public.reject_unverified_review_photo(uuid,text)',
    'public.approve_review_photo(uuid,uuid)',
    'public.reject_review_photo(uuid,uuid,text)',
    'public.publish_review_photo(uuid,uuid)',
    'public.withdraw_review_photo(uuid,uuid,text)'
  ] LOOP
    IF has_function_privilege('anon', function_signature, 'EXECUTE') OR
       has_function_privilege('authenticated', function_signature, 'EXECUTE') OR
       NOT has_function_privilege('service_role', function_signature, 'EXECUTE') THEN
      RAISE EXCEPTION 'Permisos inesperados en %', function_signature;
    END IF;
  END LOOP;
END;
$test$;

-- Public views must be readable through their own ACL by both API roles.
DO $test$
DECLARE view_name text;
BEGIN
  FOREACH view_name IN ARRAY ARRAY[
    'public.public_reviews',
    'public.current_market_product_prices',
    'public.current_restaurant_dish_prices'
  ] LOOP
    IF NOT has_table_privilege('anon', view_name, 'SELECT') OR
       NOT has_table_privilege('authenticated', view_name, 'SELECT') THEN
      RAISE EXCEPTION 'Falta SELECT pÃºblico/autenticado en la vista %', view_name;
    END IF;
  END LOOP;
END;
$test$;

-- A grant to PUBLIC can be made at either relation or column level.
DO $test$
DECLARE leaked_object text;
BEGIN
  WITH project_relations(schema_name, relation_name) AS (VALUES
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
    ('public','storage_cleanup_jobs'), ('public','public_reviews'),
    ('public','current_market_product_prices'), ('public','current_restaurant_dish_prices'),
    ('app_private','runtime_limits'), ('app_private','abuse_events')
  )
  SELECT format('%I.%I', expected.schema_name, relation.relname)
    INTO leaked_object
    FROM project_relations expected
    JOIN pg_namespace namespace ON namespace.nspname = expected.schema_name
    JOIN pg_class relation ON relation.relnamespace = namespace.oid AND relation.relname = expected.relation_name
    CROSS JOIN LATERAL aclexplode(coalesce(relation.relacl, acldefault('r', relation.relowner))) acl
   WHERE acl.grantee = 0 AND acl.privilege_type IN ('SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER')
  UNION ALL
  SELECT format('%I.%I.%I', expected.schema_name, relation.relname, attribute.attname)
    FROM project_relations expected
    JOIN pg_namespace namespace ON namespace.nspname = expected.schema_name
    JOIN pg_class relation ON relation.relnamespace = namespace.oid AND relation.relname = expected.relation_name
    JOIN pg_attribute attribute ON attribute.attrelid = relation.oid AND attribute.attnum > 0 AND NOT attribute.attisdropped
    CROSS JOIN LATERAL aclexplode(attribute.attacl) acl
   WHERE acl.grantee = 0;
  IF leaked_object IS NOT NULL THEN
    RAISE EXCEPTION 'Se encontrÃ³ un grant de PUBLIC en %', leaked_object;
  END IF;
END;
$test$;

-- Check exact policy inventory and that each command has its required predicate.
-- This makes a newly added permissive policy fail the test instead of silently widening RLS.
DO $test$
DECLARE mismatch text;
BEGIN
  WITH expected(schema_name, relation_name, policy_name, command) AS (VALUES
    -- These 32 policies are generated by the dynamic admin_manage loop in migration 0009.
    ('public','categories','admin_manage','ALL'),
    ('public','tags','admin_manage','ALL'),
    ('public','ingredients','admin_manage','ALL'),
    ('public','dishes','admin_manage','ALL'),
    ('public','products','admin_manage','ALL'),
    ('public','restaurants','admin_manage','ALL'),
    ('public','recipes','admin_manage','ALL'),
    ('public','markets','admin_manage','ALL'),
    ('public','restaurant_categories','admin_manage','ALL'),
    ('public','dish_categories','admin_manage','ALL'),
    ('public','recipe_categories','admin_manage','ALL'),
    ('public','market_categories','admin_manage','ALL'),
    ('public','product_categories','admin_manage','ALL'),
    ('public','restaurant_tags','admin_manage','ALL'),
    ('public','recipe_tags','admin_manage','ALL'),
    ('public','market_tags','admin_manage','ALL'),
    ('public','restaurant_dishes','admin_manage','ALL'),
    ('public','market_products','admin_manage','ALL'),
    ('public','recipe_ingredients','admin_manage','ALL'),
    ('public','recipe_steps','admin_manage','ALL'),
    ('public','restaurant_dish_ingredients','admin_manage','ALL'),
    ('public','recipe_dishes','admin_manage','ALL'),
    ('public','product_ingredients','admin_manage','ALL'),
    ('public','restaurant_hours','admin_manage','ALL'),
    ('public','market_hours','admin_manage','ALL'),
    ('public','restaurant_contacts','admin_manage','ALL'),
    ('public','market_contacts','admin_manage','ALL'),
    ('public','restaurant_images','admin_manage','ALL'),
    ('public','restaurant_dish_images','admin_manage','ALL'),
    ('public','recipe_images','admin_manage','ALL'),
    ('public','market_images','admin_manage','ALL'),
    ('public','recommendations','admin_manage','ALL'),
    ('public','market_product_prices','admin_manage','ALL'),
    ('public','restaurant_dish_prices','admin_manage','ALL'),
    ('public','market_sale_units','admin_manage','ALL'),
    ('public','profiles','profiles_read_self','SELECT'),
    ('public','profiles','profiles_update_self','UPDATE'),
    ('public','public_profiles','public_profiles_read','SELECT'),
    ('public','public_profiles','public_profiles_insert_self','INSERT'),
    ('public','public_profiles','public_profiles_update_self','UPDATE'),
    ('public','user_roles','roles_read_self_or_admin','SELECT'),
    ('public','categories','categories_read_active','SELECT'),
    ('public','tags','tags_read_active','SELECT'),
    ('public','ingredients','ingredients_read_catalog','SELECT'),
    ('public','dishes','dishes_read_published','SELECT'),
    ('public','products','products_read_available','SELECT'),
    ('public','restaurants','restaurants_read_published','SELECT'),
    ('public','recipes','recipes_read_published','SELECT'),
    ('public','markets','markets_read_published','SELECT'),
    ('public','restaurant_categories','restaurant_categories_read','SELECT'),
    ('public','dish_categories','dish_categories_read','SELECT'),
    ('public','recipe_categories','recipe_categories_read','SELECT'),
    ('public','market_categories','market_categories_read','SELECT'),
    ('public','product_categories','product_categories_read','SELECT'),
    ('public','restaurant_tags','restaurant_tags_read','SELECT'),
    ('public','recipe_tags','recipe_tags_read','SELECT'),
    ('public','market_tags','market_tags_read','SELECT'),
    ('public','restaurant_dishes','restaurant_dishes_read','SELECT'),
    ('public','market_products','market_products_read','SELECT'),
    ('public','recipe_ingredients','recipe_ingredients_read','SELECT'),
    ('public','recipe_steps','recipe_steps_read','SELECT'),
    ('public','restaurant_dish_ingredients','restaurant_dish_ingredients_read','SELECT'),
    ('public','recipe_dishes','recipe_dishes_read','SELECT'),
    ('public','product_ingredients','product_ingredients_read_verified','SELECT'),
    ('public','restaurant_hours','restaurant_hours_read','SELECT'),
    ('public','market_hours','market_hours_read','SELECT'),
    ('public','restaurant_contacts','restaurant_contacts_read','SELECT'),
    ('public','market_contacts','market_contacts_read','SELECT'),
    ('public','restaurant_images','restaurant_images_read','SELECT'),
    ('public','restaurant_dish_images','restaurant_dish_images_read','SELECT'),
    ('public','recipe_images','recipe_images_read','SELECT'),
    ('public','market_images','market_images_read','SELECT'),
    ('public','recommendations','recommendations_read_published','SELECT'),
    ('public','market_sale_units','market_sale_units_read_active','SELECT'),
    ('public','reviews','reviews_read_public_or_self','SELECT'),
    ('public','review_dishes','review_dishes_read_public_or_owner','SELECT'),
    ('public','review_images','review_images_read_public_or_owner','SELECT'),
    ('public','favorites','favorites_read_own','SELECT'),
    ('public','favorites','favorites_insert_own','INSERT'),
    ('public','favorites','favorites_delete_own','DELETE'),
    ('public','review_reports','review_reports_read_own_or_admin','SELECT'),
    ('public','admin_audit_log','admin_audit_read_admin','SELECT'),
    ('public','market_product_prices','current_public_price_read','SELECT'),
    ('public','restaurant_dish_prices','current_public_price_read','SELECT'),
    ('storage','objects','review_media_upload_reserved_own','INSERT'),
    ('storage','objects','review_media_read_own_pending','SELECT')
  ), actual AS (
    SELECT schemaname, tablename, policyname, cmd, qual, with_check, permissive
      FROM pg_policies
     WHERE (schemaname='public' AND tablename IN (
       'profiles','public_profiles','user_roles','categories','tags','ingredients','dishes','products',
       'restaurants','recipes','markets','restaurant_dishes','market_products','recipe_ingredients','recipe_steps',
       'restaurant_dish_ingredients','recipe_dishes','product_ingredients','restaurant_categories','dish_categories',
       'recipe_categories','market_categories','product_categories','restaurant_tags','recipe_tags','market_tags',
       'restaurant_hours','market_hours','restaurant_contacts','market_contacts','restaurant_images',
       'restaurant_dish_images','recipe_images','market_images','market_sale_units','market_product_prices',
       'restaurant_dish_prices','recommendations','reviews','review_dishes','review_images','review_reports',
       'favorites','admin_audit_log','storage_cleanup_jobs')) OR
       (schemaname='storage' AND tablename='objects' AND policyname IN (
        'review_media_upload_reserved_own','review_media_read_own_pending'))
  )
  SELECT string_agg(coalesce(expected.schema_name, actual.schemaname) || '.' ||
                    coalesce(expected.relation_name, actual.tablename) || ':' ||
                    coalesce(expected.policy_name, actual.policyname), ', ')
    INTO mismatch
    FROM expected
    FULL JOIN actual ON actual.schemaname=expected.schema_name
                    AND actual.tablename=expected.relation_name
                    AND actual.policyname=expected.policy_name
   WHERE expected.policy_name IS NULL OR actual.policyname IS NULL OR
         actual.cmd <> expected.command OR actual.permissive <> 'PERMISSIVE' OR
         (expected.command IN ('SELECT','UPDATE','DELETE','ALL') AND actual.qual IS NULL) OR
         (expected.command IN ('INSERT','UPDATE','ALL') AND actual.with_check IS NULL);
  IF mismatch IS NOT NULL THEN RAISE EXCEPTION 'Inventario/expresiones RLS inesperados: %', mismatch; END IF;
END;
$test$;

-- Assert security-critical policy predicates, not only policy names/commands.
DO $test$
DECLARE bad_policy text;
BEGIN
  WITH required_predicates(schema_name, relation_name, policy_name, predicate_kind, fragment) AS (VALUES
    ('public','profiles','profiles_read_self','qual','auth.uid()'),
    ('public','profiles','profiles_update_self','qual','auth.uid()'),
    ('public','public_profiles','public_profiles_read','qual','true'),
    ('public','public_profiles','public_profiles_insert_self','with_check','auth.uid()'),
    ('public','public_profiles','public_profiles_update_self','qual','auth.uid()'),
    ('public','user_roles','roles_read_self_or_admin','qual','auth.uid()'),
    ('public','user_roles','roles_read_self_or_admin','qual','is_admin'),
    ('public','restaurants','restaurants_read_published','qual','published'),
    ('public','recipes','recipes_read_published','qual','published'),
    ('public','markets','markets_read_published','qual','published'),
    ('public','market_product_prices','admin_manage','qual','is_admin'),
    ('public','market_product_prices','admin_manage','with_check','is_admin'),
    ('public','restaurant_dish_prices','admin_manage','qual','is_admin'),
    ('public','restaurant_dish_prices','admin_manage','with_check','is_admin'),
    ('public','market_sale_units','admin_manage','qual','is_admin'),
    ('public','market_sale_units','admin_manage','with_check','is_admin'),
    ('public','reviews','reviews_read_public_or_self','qual','deleted_at'),
    ('public','reviews','reviews_read_public_or_self','qual','auth.uid()'),
    ('public','favorites','favorites_read_own','qual','auth.uid()'),
    ('public','favorites','favorites_insert_own','with_check','auth.uid()'),
    ('public','favorites','favorites_delete_own','qual','auth.uid()'),
    ('public','review_reports','review_reports_read_own_or_admin','qual','auth.uid()'),
    ('public','review_reports','review_reports_read_own_or_admin','qual','is_admin'),
    ('public','admin_audit_log','admin_audit_read_admin','qual','is_admin'),
    ('storage','objects','review_media_upload_reserved_own','with_check','review-media'),
    ('storage','objects','review_media_upload_reserved_own','with_check','auth.uid()'),
    ('storage','objects','review_media_upload_reserved_own','with_check','can_upload_own_pending_review_photo_path'),
    ('storage','objects','review_media_read_own_pending','qual','can_read_own_pending_review_photo_path')
  ), admin_tables(relation_name) AS (VALUES
    ('categories'),('tags'),('ingredients'),('dishes'),('products'),('restaurants'),('recipes'),('markets'),
    ('restaurant_categories'),('dish_categories'),('recipe_categories'),('market_categories'),('product_categories'),
    ('restaurant_tags'),('recipe_tags'),('market_tags'),('restaurant_dishes'),('market_products'),
    ('recipe_ingredients'),('recipe_steps'),('restaurant_dish_ingredients'),('recipe_dishes'),('product_ingredients'),
    ('restaurant_hours'),('market_hours'),('restaurant_contacts'),('market_contacts'),('restaurant_images'),
    ('restaurant_dish_images'),('recipe_images'),('market_images'),('recommendations')
  ), admin_predicates AS (
    SELECT 'public'::text AS schema_name, admin_tables.relation_name,
           'admin_manage'::text AS policy_name, predicate_kind.kind AS predicate_kind,
           'is_admin'::text AS fragment
      FROM admin_tables CROSS JOIN (VALUES ('qual'::text),('with_check'::text)) predicate_kind(kind)
  ), all_required AS (
    SELECT * FROM required_predicates
    UNION ALL SELECT * FROM admin_predicates
  ), expressions AS (
    SELECT policy.schemaname AS schema_name, policy.tablename AS relation_name,
           policy.policyname AS policy_name, 'qual' AS predicate_kind, policy.qual AS expression
      FROM pg_policies policy
    UNION ALL
    SELECT policy.schemaname, policy.tablename, policy.policyname,
           'with_check', policy.with_check FROM pg_policies policy
  )
  SELECT string_agg(required.policy_name || '.' || required.predicate_kind || ' missing ' || required.fragment, ', ')
    INTO bad_policy
    FROM all_required required
    LEFT JOIN expressions actual ON actual.schema_name=required.schema_name
      AND actual.relation_name=required.relation_name AND actual.policy_name=required.policy_name
      AND actual.predicate_kind=required.predicate_kind
   WHERE actual.expression IS NULL OR actual.expression NOT ILIKE '%' || required.fragment || '%';
  IF bad_policy IS NOT NULL THEN RAISE EXCEPTION 'Predicados RLS crÃ­ticos inesperados: %', bad_policy; END IF;
END;
$test$;

-- Validate PostGIS placement, concrete geography typmods and GiST access methods.
DO $test$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_extension extension
      JOIN pg_namespace namespace ON namespace.oid=extension.extnamespace
     WHERE extension.extname='postgis' AND namespace.nspname='extensions') THEN
    RAISE EXCEPTION 'PostGIS no estÃ¡ instalado en extensions';
  END IF;
  IF (SELECT format_type(attribute.atttypid, attribute.atttypmod) LIKE '%geography(Point,4326)'
        FROM pg_attribute attribute
       WHERE attribute.attrelid='public.restaurants'::regclass AND attribute.attname='location')
       IS DISTINCT FROM true OR
     (SELECT format_type(attribute.atttypid, attribute.atttypmod) LIKE '%geography(Point,4326)'
        FROM pg_attribute attribute
       WHERE attribute.attrelid='public.markets'::regclass AND attribute.attname='location')
       IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Las ubicaciones deben ser geography(Point,4326)';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_index index_row
      JOIN pg_class index_class ON index_class.oid=index_row.indexrelid
      JOIN pg_am access_method ON access_method.oid=index_class.relam
     WHERE index_class.relname='restaurants_location_gist_idx' AND access_method.amname='gist'
       AND index_row.indrelid='public.restaurants'::regclass) OR
     NOT EXISTS (SELECT 1 FROM pg_index index_row
      JOIN pg_class index_class ON index_class.oid=index_row.indexrelid
      JOIN pg_am access_method ON access_method.oid=index_class.relam
     WHERE index_class.relname='markets_location_gist_idx' AND access_method.amname='gist'
       AND index_row.indrelid='public.markets'::regclass) THEN
    RAISE EXCEPTION 'Faltan los Ã­ndices GiST sobre ubicaciones';
  END IF;
END;
$test$;

-- Every project SECURITY DEFINER function must have a controlled owner and a fixed path.
DO $test$
DECLARE bad_function text;
BEGIN
  WITH project_definers AS (
    SELECT proc.oid, namespace.nspname, proc.proname, proc.proconfig, proc.proacl,
           proc.proowner, pg_get_userbyid(proc.proowner) AS owner_name
      FROM pg_proc proc JOIN pg_namespace namespace ON namespace.oid=proc.pronamespace
     WHERE proc.prosecdef AND namespace.nspname IN ('public','app_private')
       AND proc.proname IN (
         'set_updated_at','handle_new_auth_user','is_admin','actor_is_admin','assign_admin',
        'assert_primary_category','guard_price_observation','prevent_price_history_delete','record_abuse_event',
        'submit_review','delete_own_review','remove_review_images',
        'publish_review','reject_review','withdraw_review','submit_review_report','resolve_review_report',
        'request_review_photo_upload','verify_review_photo_upload','reject_unverified_review_photo',
        'approve_review_photo','reject_review_photo','publish_review_photo','withdraw_review_photo',
        'publish_catalog_content','guard_published_catalog_row','guard_available_market_product',
        'guard_and_prepare_account_deletion',
        'assert_category_owner_if_published','guard_primary_category_after_change',
        'assert_recipe_steps_if_published','guard_recipe_steps_after_change','guard_restaurant_hours_overlap',
        'guard_market_hours_overlap','queue_catalog_image_cleanup','guard_catalog_image_count',
        'published_review_photo_path','can_read_review','can_read_review_photo',
        'can_read_own_pending_review_photo_path','can_upload_own_pending_review_photo_path',
        'prepare_account_deletion','search_nearby_public_catalog','public_review_author',
        'can_read_current_market_product_price','can_read_current_restaurant_dish_price'
       )
  )
  SELECT format('%I.%I(%s)', namespace.nspname, proc.proname,
                pg_get_function_identity_arguments(proc.oid))
    INTO bad_function
    FROM project_definers proc
    JOIN pg_namespace namespace ON namespace.nspname=proc.nspname
   WHERE proc.owner_name IN ('anon','authenticated','service_role') OR
         NOT EXISTS (SELECT 1 FROM unnest(coalesce(proc.proconfig, ARRAY[]::text[])) setting
                      WHERE setting LIKE 'search_path=pg_catalog%') OR
         EXISTS (SELECT 1 FROM aclexplode(coalesce(proc.proacl,
                          acldefault('f', proc.proowner))) function_acl
                  WHERE function_acl.grantee=0 AND function_acl.privilege_type='EXECUTE');
  IF bad_function IS NOT NULL THEN
    RAISE EXCEPTION 'SECURITY DEFINER con owner/path/PUBLIC EXECUTE inseguro: %', bad_function;
  END IF;
END;
$test$;

-- Account deletion must use the transactional Auth trigger and remain unavailable to API roles.
DO $test$
DECLARE trigger_function oid;
BEGIN
  SELECT trigger_row.tgfoid INTO trigger_function
    FROM pg_trigger trigger_row
    JOIN pg_class relation ON relation.oid = trigger_row.tgrelid
    JOIN pg_namespace namespace ON namespace.oid = relation.relnamespace
   WHERE namespace.nspname = 'auth' AND relation.relname = 'users'
     AND trigger_row.tgname = 'qch_guard_auth_user_deletion'
     AND NOT trigger_row.tgisinternal
     AND (trigger_row.tgtype & 2) = 2
     AND (trigger_row.tgtype & 8) = 8;
  IF trigger_function IS NULL OR
     (SELECT NOT proc.prosecdef OR
        NOT EXISTS (SELECT 1 FROM unnest(coalesce(proc.proconfig, ARRAY[]::text[])) setting
                     WHERE setting LIKE 'search_path=pg_catalog%')
        FROM pg_proc proc WHERE proc.oid = trigger_function) THEN
    RAISE EXCEPTION 'Falta el trigger SECURITY DEFINER de baja de cuenta con search_path fijo';
  END IF;
  IF has_function_privilege('anon', trigger_function, 'EXECUTE') OR
     has_function_privilege('authenticated', trigger_function, 'EXECUTE') OR
     has_function_privilege('service_role', trigger_function, 'EXECUTE') THEN
    RAISE EXCEPTION 'La función de trigger de baja no debe tener EXECUTE directo para roles API';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='on_auth_user_created' AND NOT tgisinternal) OR
     NOT EXISTS (SELECT 1 FROM pg_proc WHERE oid='public.prepare_account_deletion(uuid,uuid)'::regprocedure) THEN
    RAISE EXCEPTION 'La baja debe reutilizar el alta de perfil existente y la limpieza de cuenta aprobada';
  END IF;
END;
$test$;

-- SECURITY DEFINER execution is an allowlist, not a schema-wide grant.
DO $test$
DECLARE bad_grant text;
BEGIN
  WITH expected_functions(schema_name, function_name, anon_exec, authenticated_exec, service_exec) AS (VALUES
    ('public','is_admin',true,true,false),
    ('public','assign_admin',false,false,true),
    ('public','submit_review',false,false,true),
    ('public','delete_own_review',false,false,true),
    ('public','publish_review',false,false,true),
    ('public','reject_review',false,false,true),
    ('public','withdraw_review',false,false,true),
    ('public','submit_review_report',false,false,true),
    ('public','resolve_review_report',false,false,true),
    ('public','request_review_photo_upload',false,false,true),
    ('public','verify_review_photo_upload',false,false,true),
    ('public','reject_unverified_review_photo',false,false,true),
    ('public','approve_review_photo',false,false,true),
    ('public','reject_review_photo',false,false,true),
    ('public','publish_review_photo',false,false,true),
    ('public','withdraw_review_photo',false,false,true),
    ('public','publish_catalog_content',false,false,true),
    ('public','published_review_photo_path',false,false,true),
    ('public','prepare_account_deletion',false,false,true),
    ('public','can_read_review',true,true,false),
    ('public','can_read_review_photo',true,true,false),
    ('public','can_read_own_pending_review_photo_path',false,true,false),
    ('public','can_upload_own_pending_review_photo_path',false,true,false),
    ('public','search_nearby_public_catalog',true,true,false),
    ('public','public_review_author',true,true,false),
    ('public','can_read_current_market_product_price',true,true,false),
    ('public','can_read_current_restaurant_dish_price',true,true,false)
  ), actual AS (
    SELECT namespace.nspname AS schema_name, proc.proname AS function_name, proc.oid
      FROM pg_proc proc JOIN pg_namespace namespace ON namespace.oid=proc.pronamespace
     WHERE proc.prosecdef AND namespace.nspname IN ('public','app_private')
  ), checked AS (
    SELECT actual.schema_name, actual.function_name, actual.oid,
           coalesce(expected.anon_exec,false) AS anon_expected,
           coalesce(expected.authenticated_exec,false) AS authenticated_expected,
           coalesce(expected.service_exec,false) AS service_expected
      FROM actual LEFT JOIN expected_functions expected
        ON expected.schema_name=actual.schema_name AND expected.function_name=actual.function_name
  )
  SELECT format('%I.%I(%s)', checked.schema_name, checked.function_name,
                pg_get_function_identity_arguments(checked.oid))
    INTO bad_grant
    FROM checked
   WHERE has_function_privilege('anon', checked.oid, 'EXECUTE') IS DISTINCT FROM checked.anon_expected OR
         has_function_privilege('authenticated', checked.oid, 'EXECUTE') IS DISTINCT FROM checked.authenticated_expected OR
         has_function_privilege('service_role', checked.oid, 'EXECUTE') IS DISTINCT FROM checked.service_expected;
  IF bad_grant IS NOT NULL THEN RAISE EXCEPTION 'ACL EXECUTE SECURITY DEFINER fuera de allowlist: %', bad_grant; END IF;
END;
$test$;

ROLLBACK;
