BEGIN;

CREATE FUNCTION app_private.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $function$
BEGIN
  NEW.updated_at := clock_timestamp();
  RETURN NEW;
END;
$function$;

CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION app_private.set_updated_at();
CREATE TRIGGER public_profiles_set_updated_at BEFORE UPDATE ON public.public_profiles
FOR EACH ROW EXECUTE FUNCTION app_private.set_updated_at();
CREATE TRIGGER categories_set_updated_at BEFORE UPDATE ON public.categories
FOR EACH ROW EXECUTE FUNCTION app_private.set_updated_at();
CREATE TRIGGER tags_set_updated_at BEFORE UPDATE ON public.tags
FOR EACH ROW EXECUTE FUNCTION app_private.set_updated_at();
CREATE TRIGGER ingredients_set_updated_at BEFORE UPDATE ON public.ingredients
FOR EACH ROW EXECUTE FUNCTION app_private.set_updated_at();
CREATE TRIGGER dishes_set_updated_at BEFORE UPDATE ON public.dishes
FOR EACH ROW EXECUTE FUNCTION app_private.set_updated_at();
CREATE TRIGGER products_set_updated_at BEFORE UPDATE ON public.products
FOR EACH ROW EXECUTE FUNCTION app_private.set_updated_at();
CREATE TRIGGER restaurants_set_updated_at BEFORE UPDATE ON public.restaurants
FOR EACH ROW EXECUTE FUNCTION app_private.set_updated_at();
CREATE TRIGGER recipes_set_updated_at BEFORE UPDATE ON public.recipes
FOR EACH ROW EXECUTE FUNCTION app_private.set_updated_at();
CREATE TRIGGER markets_set_updated_at BEFORE UPDATE ON public.markets
FOR EACH ROW EXECUTE FUNCTION app_private.set_updated_at();
CREATE TRIGGER restaurant_dishes_set_updated_at BEFORE UPDATE ON public.restaurant_dishes
FOR EACH ROW EXECUTE FUNCTION app_private.set_updated_at();
CREATE TRIGGER market_products_set_updated_at BEFORE UPDATE ON public.market_products
FOR EACH ROW EXECUTE FUNCTION app_private.set_updated_at();
CREATE TRIGGER recommendations_set_updated_at BEFORE UPDATE ON public.recommendations
FOR EACH ROW EXECUTE FUNCTION app_private.set_updated_at();

CREATE FUNCTION app_private.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  first_name_value text := nullif(btrim(NEW.raw_user_meta_data ->> 'first_name'), '');
  last_name_value text := nullif(btrim(NEW.raw_user_meta_data ->> 'last_name'), '');
BEGIN
  IF first_name_value IS NULL OR last_name_value IS NULL THEN
    RAISE EXCEPTION 'El alta requiere nombre y apellido';
  END IF;

  INSERT INTO public.profiles (id, first_name, last_name)
  VALUES (NEW.id, first_name_value, last_name_value);
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$function$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION app_private.handle_new_auth_user();

CREATE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $function$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.user_roles role_row
     WHERE role_row.user_id = auth.uid() AND role_row.role = 'admin'
  );
$function$;

CREATE FUNCTION app_private.actor_is_admin(actor_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
  SELECT actor_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.user_roles role_row
     WHERE role_row.user_id = actor_id AND role_row.role = 'admin'
  );
$function$;

CREATE FUNCTION public.assign_admin(target_user_id uuid, actor_user_id uuid DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
BEGIN
  -- NULL actor is reserved for the one-time server-only bootstrap; clients have no EXECUTE grant.
  IF actor_user_id IS NULL THEN
    PERFORM pg_advisory_xact_lock(hashtextextended('que_comemos_hoy_admin_bootstrap', 0));
  END IF;
  IF target_user_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM auth.users auth_user WHERE auth_user.id = target_user_id
  ) OR NOT EXISTS (
    SELECT 1 FROM public.profiles profile WHERE profile.id = target_user_id
  ) THEN
    RAISE EXCEPTION 'La cuenta de destino no existe';
  END IF;
  IF actor_user_id IS NOT NULL AND actor_user_id = target_user_id THEN
    RAISE EXCEPTION 'No se permite autoasignar el rol administrador';
  END IF;
  IF actor_user_id IS NOT NULL AND NOT app_private.actor_is_admin(actor_user_id) THEN
    RAISE EXCEPTION 'El actor no tiene permisos administrativos';
  END IF;
  IF actor_user_id IS NULL AND EXISTS (
    SELECT 1 FROM public.user_roles role_row WHERE role_row.role = 'admin'
  ) THEN
    RAISE EXCEPTION 'El bootstrap sin actor solo se permite antes de existir un administrador';
  END IF;

  INSERT INTO public.user_roles (user_id, role, granted_by)
  VALUES (target_user_id, 'admin', actor_user_id)
  ON CONFLICT (user_id) DO UPDATE
    SET role = 'admin', granted_at = clock_timestamp(), granted_by = EXCLUDED.granted_by;

  INSERT INTO public.admin_audit_log (actor_id, action, entity_type, entity_id)
  VALUES (actor_user_id, 'grant_admin', 'user', target_user_id);
END;
$function$;
COMMENT ON FUNCTION public.assign_admin(uuid, uuid) IS
  'actor_user_id NULL solo puede usarse desde un procedimiento de bootstrap único y controlado en servidor; nunca exponer esa llamada al cliente.';

CREATE FUNCTION app_private.assert_primary_category(entity_type text, entity_uuid uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  category_count integer;
BEGIN
  CASE entity_type
    WHEN 'restaurant' THEN
      SELECT count(*) FILTER (WHERE is_primary) INTO category_count
        FROM public.restaurant_categories WHERE restaurant_id = entity_uuid;
    WHEN 'dish' THEN
      SELECT count(*) FILTER (WHERE is_primary) INTO category_count
        FROM public.dish_categories WHERE dish_id = entity_uuid;
    WHEN 'recipe' THEN
      SELECT count(*) FILTER (WHERE is_primary) INTO category_count
        FROM public.recipe_categories WHERE recipe_id = entity_uuid;
    WHEN 'market' THEN
      SELECT count(*) FILTER (WHERE is_primary) INTO category_count
        FROM public.market_categories WHERE market_id = entity_uuid;
    WHEN 'product' THEN
      SELECT count(*) FILTER (WHERE is_primary) INTO category_count
        FROM public.product_categories WHERE product_id = entity_uuid;
    ELSE RAISE EXCEPTION 'Tipo de contenido no válido';
  END CASE;

  IF coalesce(category_count, 0) <> 1 THEN
    RAISE EXCEPTION 'El contenido debe tener exactamente una categoría principal';
  END IF;
END;
$function$;

CREATE FUNCTION app_private.guard_price_observation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'draft' OR NEW.recorded_by IS NULL
       OR NOT app_private.actor_is_admin(NEW.recorded_by) THEN
      RAISE EXCEPTION 'Una observación inicia como borrador y requiere administrador registrador';
    END IF;
    RETURN NEW;
  END IF;

  IF OLD.status = 'draft' AND NEW.status = 'published' THEN
    IF NEW.recorded_by IS NULL OR NOT app_private.actor_is_admin(NEW.recorded_by) THEN
      RAISE EXCEPTION 'Solo un administrador puede publicar el precio';
    END IF;
    IF TG_TABLE_NAME = 'market_product_prices' THEN
      IF NOT EXISTS (
        SELECT 1 FROM public.market_sale_units unit_row
         WHERE unit_row.code = NEW.sale_unit AND unit_row.is_active
      ) THEN
        RAISE EXCEPTION 'La unidad de venta debe existir y estar activa';
      END IF;
    END IF;
    NEW.published_at := clock_timestamp();
    NEW.withdrawn_at := NULL;
    NEW.withdrawn_by := NULL;
    RETURN NEW;
  END IF;

  IF OLD.status = 'draft' AND NEW.status = 'draft' THEN
    IF NEW.recorded_by IS NULL OR NOT app_private.actor_is_admin(NEW.recorded_by) THEN
      RAISE EXCEPTION 'Solo un administrador puede editar un borrador de precio';
    END IF;
    RETURN NEW;
  END IF;

  IF OLD.status = 'published' AND NEW.status = 'withdrawn' THEN
    IF NEW.withdrawn_by IS NULL OR NOT app_private.actor_is_admin(NEW.withdrawn_by) THEN
      RAISE EXCEPTION 'Solo un administrador puede retirar el precio';
    END IF;
    IF (to_jsonb(NEW) - ARRAY['status', 'withdrawn_at', 'withdrawn_by'])
       IS DISTINCT FROM (to_jsonb(OLD) - ARRAY['status', 'withdrawn_at', 'withdrawn_by']) THEN
      RAISE EXCEPTION 'Una observación publicada es inmutable';
    END IF;
    NEW.published_at := OLD.published_at;
    NEW.withdrawn_at := clock_timestamp();
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Transición de precio no permitida: % → %', OLD.status, NEW.status;
END;
$function$;

CREATE FUNCTION app_private.prevent_price_history_delete()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $function$
BEGIN
  RAISE EXCEPTION 'Las observaciones de precios se conservan como historial';
END;
$function$;

CREATE TRIGGER market_price_state_guard BEFORE INSERT OR UPDATE
ON public.market_product_prices FOR EACH ROW EXECUTE FUNCTION app_private.guard_price_observation();
CREATE TRIGGER restaurant_price_state_guard BEFORE INSERT OR UPDATE
ON public.restaurant_dish_prices FOR EACH ROW EXECUTE FUNCTION app_private.guard_price_observation();
CREATE TRIGGER market_price_no_delete BEFORE DELETE ON public.market_product_prices
FOR EACH ROW EXECUTE FUNCTION app_private.prevent_price_history_delete();
CREATE TRIGGER restaurant_price_no_delete BEFORE DELETE ON public.restaurant_dish_prices
FOR EACH ROW EXECUTE FUNCTION app_private.prevent_price_history_delete();

CREATE FUNCTION app_private.record_abuse_event(actor_id uuid, action_name text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, app_private
AS $function$
DECLARE
  window_size integer;
  action_limit integer;
  action_count integer;
BEGIN
  SELECT rate_window_seconds,
         CASE action_name WHEN 'review' THEN max_reviews_per_window
                          WHEN 'report' THEN max_reports_per_window
                          WHEN 'review_photo' THEN max_photo_uploads_per_window
                          ELSE NULL END
    INTO window_size, action_limit
    FROM app_private.runtime_limits WHERE singleton;

  IF window_size IS NULL OR action_limit IS NULL THEN
    RAISE EXCEPTION 'Los límites de seguridad deben configurarse antes de habilitar esta acción';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(actor_id::text || ':' || action_name, 0));
  SELECT count(*) INTO action_count
    FROM app_private.abuse_events event
   WHERE event.user_id = actor_id
     AND event.action = action_name
     AND event.occurred_at >= clock_timestamp() - make_interval(secs => window_size);
  IF action_count >= action_limit THEN
    RAISE EXCEPTION 'Se alcanzó el límite temporal de esta acción';
  END IF;
  INSERT INTO app_private.abuse_events (user_id, action) VALUES (actor_id, action_name);
END;
$function$;

CREATE FUNCTION public.submit_review(
  actor_id uuid,
  target_restaurant_id uuid,
  review_rating smallint,
  review_body text DEFAULT NULL,
  tried_dish_ids uuid[] DEFAULT '{}'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
DECLARE
  review_id_value uuid;
  invalid_dish_count integer;
  max_body_length integer;
BEGIN
  IF actor_id IS NULL OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = actor_id) THEN
    RAISE EXCEPTION 'Se requiere una cuenta activa';
  END IF;
  IF review_rating NOT BETWEEN 1 AND 5 THEN RAISE EXCEPTION 'La calificación debe estar entre 1 y 5'; END IF;
  SELECT max_review_characters INTO max_body_length FROM app_private.runtime_limits WHERE singleton;
  IF max_body_length IS NULL OR (review_body IS NOT NULL AND length(review_body) > max_body_length) THEN
    RAISE EXCEPTION 'El límite de texto de reseñas no está configurado o fue superado';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.restaurants restaurant
     WHERE restaurant.id = target_restaurant_id AND restaurant.status = 'published'
  ) THEN RAISE EXCEPTION 'El restaurante no está disponible'; END IF;

  PERFORM app_private.record_abuse_event(actor_id, 'review');
  SELECT count(*) INTO invalid_dish_count
    FROM unnest(coalesce(tried_dish_ids, '{}'::uuid[])) AS tried(dish_id)
   WHERE NOT EXISTS (
     SELECT 1 FROM public.restaurant_dishes restaurant_dish
      WHERE restaurant_dish.restaurant_id = target_restaurant_id
        AND restaurant_dish.dish_id = tried.dish_id
        AND restaurant_dish.is_available IS TRUE
   );
  IF invalid_dish_count <> 0 THEN
    RAISE EXCEPTION 'La reseña contiene platos que no pertenecen a ese restaurante';
  END IF;

  INSERT INTO public.reviews (restaurant_id, user_id, rating, body, status)
  VALUES (target_restaurant_id, actor_id, review_rating, nullif(btrim(review_body), ''), 'pending')
  RETURNING id INTO review_id_value;

  INSERT INTO public.review_dishes (review_id, restaurant_dish_id)
  SELECT review_id_value, restaurant_dish.id
    FROM public.restaurant_dishes restaurant_dish
   WHERE restaurant_dish.restaurant_id = target_restaurant_id
     AND restaurant_dish.dish_id = ANY(coalesce(tried_dish_ids, '{}'::uuid[]));
  RETURN review_id_value;
END;
$function$;

CREATE FUNCTION public.delete_own_review(actor_id uuid, review_id_value uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
DECLARE
  image_row record;
BEGIN
  IF actor_id IS NULL THEN RAISE EXCEPTION 'Se requiere una cuenta activa'; END IF;

  PERFORM 1 FROM public.reviews review
   WHERE review.id = review_id_value AND review.user_id = actor_id
     AND review.deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'La reseña no existe o no pertenece a esta cuenta'; END IF;

  FOR image_row IN
    SELECT id, storage_path FROM public.review_images
     WHERE review_id = review_id_value AND storage_path IS NOT NULL FOR UPDATE
  LOOP
    INSERT INTO public.storage_cleanup_jobs (bucket, storage_path, reason)
    VALUES ('review-media', image_row.storage_path, 'review_deleted');
    UPDATE public.review_images
       SET storage_path = NULL, alt_text = NULL, origin_type = NULL, source_url = NULL,
           credit = NULL, rights_reference = NULL, verified_mime_type = NULL,
           verified_size_bytes = NULL, verified_width_px = NULL, verified_height_px = NULL,
           file_verified_at = NULL, moderation_status = 'withdrawn',
           moderated_at = coalesce(moderated_at, clock_timestamp()), deleted_at = clock_timestamp()
     WHERE id = image_row.id;
  END LOOP;

  DELETE FROM public.review_dishes WHERE review_id = review_id_value;
  UPDATE public.reviews
     SET user_id = NULL, rating = NULL, body = NULL, status = 'hidden',
         moderated_at = coalesce(moderated_at, clock_timestamp()), deleted_at = clock_timestamp(), deleted_by = NULL
   WHERE id = review_id_value;
  INSERT INTO public.admin_audit_log (actor_id, action, entity_type, entity_id)
  VALUES (NULL, 'review_deleted_by_owner', 'review', review_id_value);
END;
$function$;

CREATE FUNCTION app_private.remove_review_images(review_id_value uuid, actor_id uuid, reason_code text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE image_row record;
BEGIN
  FOR image_row IN
    SELECT image.id, image.storage_path FROM public.review_images image
     WHERE image.review_id = review_id_value AND image.storage_path IS NOT NULL FOR UPDATE
  LOOP
    INSERT INTO public.storage_cleanup_jobs (bucket, storage_path, reason)
    VALUES ('review-media', image_row.storage_path, reason_code);
    UPDATE public.review_images image
       SET storage_path = NULL, alt_text = NULL, origin_type = NULL, source_url = NULL,
           credit = NULL, rights_reference = NULL, verified_mime_type = NULL,
           verified_size_bytes = NULL, verified_width_px = NULL, verified_height_px = NULL,
           file_verified_at = NULL, moderation_status = 'withdrawn',
           moderated_by = actor_id, moderated_at = clock_timestamp(), deleted_at = clock_timestamp(),
           deleted_by = actor_id, retention_reason = NULL
     WHERE image.id = image_row.id;
  END LOOP;
END;
$function$;

CREATE FUNCTION public.publish_review(actor_id uuid, review_id_value uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
BEGIN
  IF NOT app_private.actor_is_admin(actor_id) THEN RAISE EXCEPTION 'Se requiere una cuenta administradora'; END IF;
  UPDATE public.reviews
     SET status = 'published', moderated_by = actor_id, moderated_at = clock_timestamp()
   WHERE id = review_id_value AND deleted_at IS NULL AND status IN ('pending', 'hidden');
  IF NOT FOUND THEN RAISE EXCEPTION 'La reseña no existe o ya fue eliminada'; END IF;
  INSERT INTO public.admin_audit_log (actor_id, action, entity_type, entity_id)
  VALUES (actor_id, 'review_published', 'review', review_id_value);
END;
$function$;

CREATE FUNCTION public.reject_review(actor_id uuid, review_id_value uuid, rejection_reason text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
BEGIN
  IF NOT app_private.actor_is_admin(actor_id) THEN RAISE EXCEPTION 'Se requiere una cuenta administradora'; END IF;
  UPDATE public.reviews
     SET status = 'rejected', moderated_by = actor_id, moderated_at = clock_timestamp()
   WHERE id = review_id_value AND deleted_at IS NULL AND status IN ('pending', 'hidden');
  IF NOT FOUND THEN RAISE EXCEPTION 'La reseña no está pendiente de moderación'; END IF;
  PERFORM app_private.remove_review_images(review_id_value, actor_id, 'review_rejected');
  INSERT INTO public.admin_audit_log (actor_id, action, entity_type, entity_id, details)
  VALUES (actor_id, 'review_rejected', 'review', review_id_value,
          jsonb_build_object('reason', left(coalesce(rejection_reason, ''), 300)));
END;
$function$;

CREATE FUNCTION public.withdraw_review(actor_id uuid, review_id_value uuid, withdrawal_reason text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
BEGIN
  IF NOT app_private.actor_is_admin(actor_id) THEN RAISE EXCEPTION 'Se requiere una cuenta administradora'; END IF;
  UPDATE public.reviews
     SET status = 'hidden', moderated_by = actor_id, moderated_at = clock_timestamp()
   WHERE id = review_id_value AND deleted_at IS NULL AND status IN ('published', 'pending');
  IF NOT FOUND THEN RAISE EXCEPTION 'La reseña no está disponible para retirar'; END IF;
  PERFORM app_private.remove_review_images(review_id_value, actor_id, 'review_withdrawn');
  INSERT INTO public.admin_audit_log (actor_id, action, entity_type, entity_id, details)
  VALUES (actor_id, 'review_withdrawn', 'review', review_id_value,
          jsonb_build_object('reason', left(coalesce(withdrawal_reason, ''), 300)));
END;
$function$;

CREATE FUNCTION public.submit_review_report(
  actor_id uuid, target_review_id uuid, report_reason text, report_details text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
DECLARE report_id_value uuid;
        max_report_length integer;
BEGIN
  IF actor_id IS NULL OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = actor_id) THEN
    RAISE EXCEPTION 'Se requiere una cuenta activa';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.reviews WHERE id = target_review_id AND status = 'published' AND deleted_at IS NULL) THEN
    RAISE EXCEPTION 'La reseña no está disponible para denunciar';
  END IF;
  SELECT max_report_characters INTO max_report_length FROM app_private.runtime_limits WHERE singleton;
  IF max_report_length IS NULL OR length(btrim(report_reason)) > max_report_length OR
     length(coalesce(report_details, '')) > max_report_length THEN
    RAISE EXCEPTION 'El límite de texto de denuncias no está configurado o fue superado';
  END IF;
  PERFORM app_private.record_abuse_event(actor_id, 'report');
  INSERT INTO public.review_reports (review_id, reporter_user_id, reason, details)
  VALUES (target_review_id, actor_id, btrim(report_reason), nullif(btrim(report_details), ''))
  RETURNING id INTO report_id_value;
  RETURN report_id_value;
END;
$function$;

CREATE FUNCTION public.resolve_review_report(
  actor_id uuid, report_id_value uuid, next_status text, resolution_text text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
BEGIN
  IF NOT app_private.actor_is_admin(actor_id) THEN RAISE EXCEPTION 'Se requiere una cuenta administradora'; END IF;
  IF next_status NOT IN ('reviewed', 'dismissed', 'actioned') THEN RAISE EXCEPTION 'Estado de denuncia no permitido'; END IF;
  UPDATE public.review_reports
     SET status = next_status, reviewed_by = actor_id, reviewed_at = clock_timestamp(),
         resolution = nullif(btrim(resolution_text), '')
   WHERE id = report_id_value AND status = 'pending';
  IF NOT FOUND THEN RAISE EXCEPTION 'La denuncia no existe o ya fue resuelta'; END IF;
  INSERT INTO public.admin_audit_log (actor_id, action, entity_type, entity_id)
  VALUES (actor_id, 'report_' || next_status, 'review_report', report_id_value);
END;
$function$;

CREATE FUNCTION public.request_review_photo_upload(
  actor_id uuid,
  target_review_id uuid,
  content_type text,
  file_size_bytes bigint,
  image_width_px integer,
  image_height_px integer,
  image_alt_text text
)
RETURNS TABLE (review_image_id uuid, storage_path text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
DECLARE
  limits_row app_private.runtime_limits%ROWTYPE;
  photo_count integer;
  new_id uuid := gen_random_uuid();
  extension_name text;
  path_value text;
BEGIN
  IF actor_id IS NULL OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = actor_id) THEN
    RAISE EXCEPTION 'Se requiere una cuenta activa';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.reviews review
     WHERE review.id = target_review_id AND review.user_id = actor_id
       AND review.status = 'pending' AND review.deleted_at IS NULL
  ) THEN RAISE EXCEPTION 'Solo se pueden adjuntar fotos a una reseña propia pendiente'; END IF;

  SELECT * INTO limits_row FROM app_private.runtime_limits WHERE singleton;
  IF limits_row.max_upload_bytes IS NULL OR limits_row.max_image_width_px IS NULL
     OR limits_row.max_image_height_px IS NULL OR limits_row.max_photos_per_review IS NULL
     OR limits_row.max_photo_uploads_per_window IS NULL OR limits_row.rate_window_seconds IS NULL THEN
    RAISE EXCEPTION 'Los límites de carga deben configurarse antes de habilitar fotografías';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM storage.buckets bucket
      WHERE bucket.id = 'review-media' AND bucket.public IS FALSE
        AND bucket.file_size_limit = limits_row.max_upload_bytes
        AND cardinality(bucket.allowed_mime_types) = 3
        AND bucket.allowed_mime_types @> ARRAY['image/jpeg','image/png','image/webp']::text[]
        AND ARRAY['image/jpeg','image/png','image/webp']::text[] @> bucket.allowed_mime_types) THEN
    RAISE EXCEPTION 'El bucket privado debe coincidir con el límite de bytes y los formatos permitidos';
  END IF;
  -- These values are client claims used only for preflight rejection and path extension selection.
  -- The server must independently inspect the stored object before it can be approved.
  IF content_type IS NULL OR content_type NOT IN ('image/jpeg', 'image/png', 'image/webp')
     OR file_size_bytes IS NULL OR file_size_bytes <= 0 OR file_size_bytes > limits_row.max_upload_bytes
     OR image_width_px IS NULL OR image_width_px <= 0 OR image_width_px > limits_row.max_image_width_px
     OR image_height_px IS NULL OR image_height_px <= 0 OR image_height_px > limits_row.max_image_height_px
     OR nullif(btrim(image_alt_text), '') IS NULL THEN
    RAISE EXCEPTION 'El archivo no cumple los límites de formato o tamaño';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(actor_id::text || ':' || target_review_id::text || ':photos', 0));
  SELECT count(*) INTO photo_count
    FROM public.review_images image
   WHERE image.review_id = target_review_id AND image.deleted_at IS NULL
     AND image.moderation_status IN ('pending', 'approved', 'published');
  IF photo_count >= limits_row.max_photos_per_review THEN
    RAISE EXCEPTION 'La reseña alcanzó el máximo de fotografías';
  END IF;
  PERFORM app_private.record_abuse_event(actor_id, 'review_photo');

  extension_name := CASE content_type WHEN 'image/jpeg' THEN 'jpg'
                                      WHEN 'image/png' THEN 'png' ELSE 'webp' END;
  path_value := actor_id::text || '/' || target_review_id::text || '/' || new_id::text || '.' || extension_name;
  INSERT INTO public.review_images (id, review_id, storage_path, alt_text, origin_type)
  VALUES (new_id, target_review_id, path_value, btrim(image_alt_text), 'own');
  RETURN QUERY SELECT new_id, path_value;
END;
$function$;
COMMENT ON FUNCTION public.request_review_photo_upload(uuid, uuid, text, bigint, integer, integer, text) IS
  'Los metadatos recibidos son declaraciones del cliente y solo sirven para preflight; la aprobación requiere verificación independiente del archivo real por el servidor.';

CREATE FUNCTION public.verify_review_photo_upload(
  photo_id uuid,
  actual_mime_type text,
  actual_size_bytes bigint,
  actual_width_px integer,
  actual_height_px integer
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, storage, app_private
AS $function$
DECLARE
  photo_path text;
  limits_row app_private.runtime_limits%ROWTYPE;
  expected_extension text;
BEGIN
  SELECT image.storage_path INTO photo_path FROM public.review_images image
   WHERE image.id = photo_id AND image.moderation_status = 'pending'
     AND image.deleted_at IS NULL AND image.storage_path IS NOT NULL
   FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'La reserva de foto pendiente no existe'; END IF;

  SELECT * INTO limits_row FROM app_private.runtime_limits WHERE singleton;
  IF limits_row.max_upload_bytes IS NULL OR limits_row.max_image_width_px IS NULL
     OR limits_row.max_image_height_px IS NULL THEN
    RAISE EXCEPTION 'Los límites de archivo deben configurarse antes de verificar la foto';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM storage.buckets bucket
      WHERE bucket.id = 'review-media' AND bucket.public IS FALSE
        AND bucket.file_size_limit = limits_row.max_upload_bytes
        AND cardinality(bucket.allowed_mime_types) = 3
        AND bucket.allowed_mime_types @> ARRAY['image/jpeg','image/png','image/webp']::text[]
        AND ARRAY['image/jpeg','image/png','image/webp']::text[] @> bucket.allowed_mime_types) THEN
    RAISE EXCEPTION 'El bucket no coincide con el límite de bytes o los formatos permitidos';
  END IF;
  IF actual_mime_type IS NULL OR actual_mime_type NOT IN ('image/jpeg', 'image/png', 'image/webp')
     OR actual_size_bytes IS NULL OR actual_size_bytes <= 0 OR actual_size_bytes > limits_row.max_upload_bytes
     OR actual_width_px IS NULL OR actual_width_px <= 0 OR actual_width_px > limits_row.max_image_width_px
     OR actual_height_px IS NULL OR actual_height_px <= 0 OR actual_height_px > limits_row.max_image_height_px
     OR NOT EXISTS (SELECT 1 FROM storage.objects object
       WHERE object.bucket_id = 'review-media' AND object.name = photo_path) THEN
    RAISE EXCEPTION 'El archivo real no cumple los límites o no está en el bucket privado';
  END IF;
  expected_extension := CASE actual_mime_type WHEN 'image/jpeg' THEN '.jpg'
                                               WHEN 'image/png' THEN '.png' ELSE '.webp' END;
  IF right(lower(photo_path), length(expected_extension)) <> expected_extension THEN
    RAISE EXCEPTION 'La extensión reservada no coincide con el formato real';
  END IF;

  UPDATE public.review_images
     SET verified_mime_type = actual_mime_type,
         verified_size_bytes = actual_size_bytes,
         verified_width_px = actual_width_px,
         verified_height_px = actual_height_px,
         file_verified_at = clock_timestamp()
   WHERE id = photo_id;
END;
$function$;
COMMENT ON FUNCTION public.verify_review_photo_upload(uuid, text, bigint, integer, integer) IS
  'El servidor solo debe llamarla después de descargar e inspeccionar los bytes reales; sus argumentos no se aceptan desde el cliente.';

CREATE FUNCTION public.reject_unverified_review_photo(photo_id uuid, rejection_reason text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
DECLARE photo_path text;
BEGIN
  SELECT image.storage_path INTO photo_path FROM public.review_images image
   WHERE image.id = photo_id AND image.moderation_status = 'pending'
     AND image.deleted_at IS NULL AND image.file_verified_at IS NULL
   FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Solo se puede descartar una carga pendiente no verificada'; END IF;
  IF photo_path IS NOT NULL THEN
    INSERT INTO public.storage_cleanup_jobs (bucket, storage_path, reason)
    VALUES ('review-media', photo_path, 'review_photo_upload_validation_failed');
  END IF;
  UPDATE public.review_images
     SET storage_path = NULL, alt_text = NULL, origin_type = NULL, source_url = NULL,
         credit = NULL, rights_reference = NULL, verified_mime_type = NULL,
         verified_size_bytes = NULL, verified_width_px = NULL, verified_height_px = NULL,
         file_verified_at = NULL, moderation_status = 'rejected', moderated_at = clock_timestamp(),
         deleted_at = clock_timestamp()
   WHERE id = photo_id;
  INSERT INTO public.admin_audit_log (actor_id, action, entity_type, entity_id, details)
  VALUES (NULL, 'review_photo_upload_rejected_by_server', 'review_image', photo_id,
          jsonb_build_object('reason', left(coalesce(rejection_reason, ''), 300)));
END;
$function$;
COMMENT ON FUNCTION public.reject_unverified_review_photo(uuid, text) IS
  'Solo operación interna del servidor para borrar una subida cuya inspección real falló.';

CREATE FUNCTION public.approve_review_photo(actor_id uuid, photo_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
BEGIN
  IF NOT app_private.actor_is_admin(actor_id) THEN RAISE EXCEPTION 'Se requiere una cuenta administradora'; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.review_images image
    JOIN storage.objects object ON object.bucket_id = 'review-media' AND object.name = image.storage_path
    WHERE image.id = photo_id AND image.moderation_status = 'pending' AND image.storage_path IS NOT NULL
      AND image.file_verified_at IS NOT NULL AND image.verified_mime_type IS NOT NULL
      AND image.verified_size_bytes IS NOT NULL AND image.verified_width_px IS NOT NULL
      AND image.verified_height_px IS NOT NULL
  ) THEN RAISE EXCEPTION 'La fotografía no existe, no está en el bucket privado o no pasó la verificación de archivo'; END IF;
  UPDATE public.review_images
     SET moderation_status = 'approved', moderated_by = actor_id, moderated_at = clock_timestamp()
   WHERE id = photo_id AND moderation_status = 'pending' AND file_verified_at IS NOT NULL;
  INSERT INTO public.admin_audit_log (actor_id, action, entity_type, entity_id)
  VALUES (actor_id, 'review_photo_approved', 'review_image', photo_id);
END;
$function$;

CREATE FUNCTION public.reject_review_photo(actor_id uuid, photo_id uuid, rejection_reason text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
DECLARE old_path text;
BEGIN
  IF NOT app_private.actor_is_admin(actor_id) THEN RAISE EXCEPTION 'Se requiere una cuenta administradora'; END IF;
  SELECT storage_path INTO old_path FROM public.review_images
   WHERE id = photo_id AND moderation_status = 'pending' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'La fotografía no está pendiente'; END IF;
  IF old_path IS NOT NULL THEN
    INSERT INTO public.storage_cleanup_jobs (bucket, storage_path, reason)
    VALUES ('review-media', old_path, 'review_photo_rejected');
  END IF;
  UPDATE public.review_images
     SET storage_path = NULL, alt_text = NULL, origin_type = NULL, source_url = NULL,
         credit = NULL, rights_reference = NULL, verified_mime_type = NULL,
         verified_size_bytes = NULL, verified_width_px = NULL, verified_height_px = NULL,
         file_verified_at = NULL, moderation_status = 'rejected',
         moderated_by = actor_id, moderated_at = clock_timestamp(), deleted_at = clock_timestamp(),
         retention_reason = NULL
   WHERE id = photo_id;
  INSERT INTO public.admin_audit_log (actor_id, action, entity_type, entity_id, details)
  VALUES (actor_id, 'review_photo_rejected', 'review_image', photo_id,
          jsonb_build_object('reason', left(coalesce(rejection_reason, ''), 300)));
END;
$function$;

CREATE FUNCTION public.publish_review_photo(actor_id uuid, photo_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
BEGIN
  IF NOT app_private.actor_is_admin(actor_id) THEN RAISE EXCEPTION 'Se requiere una cuenta administradora'; END IF;
  UPDATE public.review_images image
     SET moderation_status = 'published'
    FROM public.reviews review
   WHERE image.id = photo_id AND review.id = image.review_id
     AND image.moderation_status = 'approved' AND image.storage_path IS NOT NULL
     AND image.file_verified_at IS NOT NULL
     AND review.status = 'published' AND review.deleted_at IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'Solo se publica una foto aprobada de una reseña publicada'; END IF;
  INSERT INTO public.admin_audit_log (actor_id, action, entity_type, entity_id)
  VALUES (actor_id, 'review_photo_published', 'review_image', photo_id);
END;
$function$;

CREATE FUNCTION public.withdraw_review_photo(actor_id uuid, photo_id uuid, withdrawal_reason text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
DECLARE old_path text;
BEGIN
  IF NOT app_private.actor_is_admin(actor_id) THEN RAISE EXCEPTION 'Se requiere una cuenta administradora'; END IF;
  SELECT storage_path INTO old_path FROM public.review_images
   WHERE id = photo_id AND moderation_status IN ('pending', 'approved', 'published') FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'La fotografía ya fue retirada o no existe'; END IF;
  IF old_path IS NOT NULL THEN
    INSERT INTO public.storage_cleanup_jobs (bucket, storage_path, reason)
    VALUES ('review-media', old_path, 'review_photo_withdrawn');
  END IF;
  UPDATE public.review_images
     SET storage_path = NULL, alt_text = NULL, origin_type = NULL, source_url = NULL,
         credit = NULL, rights_reference = NULL, verified_mime_type = NULL,
         verified_size_bytes = NULL, verified_width_px = NULL, verified_height_px = NULL,
         file_verified_at = NULL, moderation_status = 'withdrawn',
         moderated_by = actor_id, moderated_at = clock_timestamp(), deleted_at = clock_timestamp(),
         retention_reason = NULL
   WHERE id = photo_id;
  INSERT INTO public.admin_audit_log (actor_id, action, entity_type, entity_id)
  VALUES (actor_id, 'review_photo_withdrawn', 'review_image', photo_id,
          jsonb_build_object('reason', left(coalesce(withdrawal_reason, ''), 300)));
END;
$function$;

-- Stored Spanish vectors refresh automatically when each row's own text changes.
-- Cross-entity text is queried through explicit relations below, never copied by name similarity.
ALTER TABLE public.restaurants ADD COLUMN search_vector tsvector GENERATED ALWAYS AS
  (to_tsvector('spanish'::regconfig, coalesce(name, '') || ' ' || coalesce(description, '') || ' ' || coalesce(neighborhood, '') || ' ' || coalesce(city, '') || ' ' || coalesce(department, ''))) STORED;
ALTER TABLE public.dishes ADD COLUMN search_vector tsvector GENERATED ALWAYS AS
  (to_tsvector('spanish'::regconfig, coalesce(name, '') || ' ' || coalesce(description, ''))) STORED;
ALTER TABLE public.restaurant_dishes ADD COLUMN search_vector tsvector GENERATED ALWAYS AS
  (to_tsvector('spanish'::regconfig, coalesce(description, ''))) STORED;
ALTER TABLE public.recipes ADD COLUMN search_vector tsvector GENERATED ALWAYS AS
  (to_tsvector('spanish'::regconfig, coalesce(name, '') || ' ' || coalesce(description, ''))) STORED;
ALTER TABLE public.recipe_steps ADD COLUMN search_vector tsvector GENERATED ALWAYS AS
  (to_tsvector('spanish'::regconfig, coalesce(instruction, ''))) STORED;
ALTER TABLE public.ingredients ADD COLUMN search_vector tsvector GENERATED ALWAYS AS
  (to_tsvector('spanish'::regconfig, coalesce(name, '') || ' ' || coalesce(normalized_name, '') || ' ' || coalesce(description, ''))) STORED;
ALTER TABLE public.markets ADD COLUMN search_vector tsvector GENERATED ALWAYS AS
  (to_tsvector('spanish'::regconfig, coalesce(name, '') || ' ' || coalesce(description, '') || ' ' || coalesce(neighborhood, '') || ' ' || coalesce(city, '') || ' ' || coalesce(department, ''))) STORED;
ALTER TABLE public.products ADD COLUMN search_vector tsvector GENERATED ALWAYS AS
  (to_tsvector('spanish'::regconfig, coalesce(name, '') || ' ' || coalesce(description, ''))) STORED;
ALTER TABLE public.categories ADD COLUMN search_vector tsvector GENERATED ALWAYS AS
  (to_tsvector('spanish'::regconfig, coalesce(name, '') || ' ' || coalesce(description, ''))) STORED;
ALTER TABLE public.tags ADD COLUMN search_vector tsvector GENERATED ALWAYS AS
  (to_tsvector('spanish'::regconfig, coalesce(name, ''))) STORED;

CREATE INDEX restaurants_search_gin_idx ON public.restaurants USING gin (search_vector);
CREATE INDEX dishes_search_gin_idx ON public.dishes USING gin (search_vector);
CREATE INDEX restaurant_dishes_search_gin_idx ON public.restaurant_dishes USING gin (search_vector);
CREATE INDEX recipes_search_gin_idx ON public.recipes USING gin (search_vector);
CREATE INDEX recipe_steps_search_gin_idx ON public.recipe_steps USING gin (search_vector);
CREATE INDEX ingredients_search_gin_idx ON public.ingredients USING gin (search_vector);
CREATE INDEX markets_search_gin_idx ON public.markets USING gin (search_vector);
CREATE INDEX products_search_gin_idx ON public.products USING gin (search_vector);
CREATE INDEX categories_search_gin_idx ON public.categories USING gin (search_vector);
CREATE INDEX tags_search_gin_idx ON public.tags USING gin (search_vector);

CREATE FUNCTION public.publish_catalog_content(actor_id uuid, content_type text, content_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
DECLARE current_status text;
BEGIN
  IF NOT app_private.actor_is_admin(actor_id) THEN RAISE EXCEPTION 'Se requiere una cuenta administradora'; END IF;
  IF content_type = 'restaurant' THEN
    SELECT status INTO current_status FROM public.restaurants WHERE id = content_id FOR UPDATE;
    IF current_status IS NULL THEN RAISE EXCEPTION 'No existe el restaurante'; END IF;
    PERFORM app_private.assert_primary_category(content_type, content_id);
    UPDATE public.restaurants SET status = 'published' WHERE id = content_id;
  ELSIF content_type = 'recipe' THEN
    SELECT status INTO current_status FROM public.recipes WHERE id = content_id FOR UPDATE;
    IF current_status IS NULL THEN RAISE EXCEPTION 'No existe la receta'; END IF;
    PERFORM app_private.assert_primary_category(content_type, content_id);
    IF NOT EXISTS (SELECT 1 FROM public.recipe_steps WHERE recipe_id = content_id) OR
       (SELECT min(step_number) FROM public.recipe_steps WHERE recipe_id = content_id) <> 1 OR
       (SELECT max(step_number) FROM public.recipe_steps WHERE recipe_id = content_id) <>
       (SELECT count(*) FROM public.recipe_steps WHERE recipe_id = content_id) THEN
      RAISE EXCEPTION 'La receta debe tener pasos consecutivos desde el número uno';
    END IF;
    UPDATE public.recipes SET status = 'published' WHERE id = content_id;
  ELSIF content_type = 'market' THEN
    SELECT status INTO current_status FROM public.markets WHERE id = content_id FOR UPDATE;
    IF current_status IS NULL THEN RAISE EXCEPTION 'No existe el mercado'; END IF;
    PERFORM app_private.assert_primary_category(content_type, content_id);
    UPDATE public.markets SET status = 'published' WHERE id = content_id;
  ELSIF content_type = 'dish' THEN
    SELECT status INTO current_status FROM public.dishes WHERE id = content_id FOR UPDATE;
    IF current_status IS NULL THEN RAISE EXCEPTION 'No existe el plato'; END IF;
    PERFORM app_private.assert_primary_category(content_type, content_id);
    UPDATE public.dishes SET status = 'published' WHERE id = content_id;
  ELSE
    RAISE EXCEPTION 'Tipo de contenido no admitido';
  END IF;
  INSERT INTO public.admin_audit_log (actor_id, action, entity_type, entity_id)
  VALUES (actor_id, 'catalog_content_published', content_type, content_id);
END;
$function$;

CREATE FUNCTION app_private.guard_published_catalog_row()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
DECLARE entity_kind text := TG_ARGV[0];
BEGIN
  IF NEW.status = 'published' THEN
    IF auth.role() IS DISTINCT FROM 'service_role' AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Solo una cuenta administradora puede publicar contenido';
    END IF;
    PERFORM app_private.assert_primary_category(entity_kind, NEW.id);
    IF entity_kind = 'market' THEN
      PERFORM app_private.assert_primary_category('product', market_product.product_id)
        FROM public.market_products market_product
       WHERE market_product.market_id = NEW.id AND market_product.availability IS TRUE;
    END IF;
    IF entity_kind = 'recipe' AND (
      NOT EXISTS (SELECT 1 FROM public.recipe_steps WHERE recipe_id = NEW.id) OR
      (SELECT min(step_number) FROM public.recipe_steps WHERE recipe_id = NEW.id) <> 1 OR
      (SELECT max(step_number) FROM public.recipe_steps WHERE recipe_id = NEW.id) <>
      (SELECT count(*) FROM public.recipe_steps WHERE recipe_id = NEW.id)
    ) THEN
      RAISE EXCEPTION 'La receta debe tener pasos consecutivos desde el número uno';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER restaurants_guard_publication
BEFORE INSERT OR UPDATE OF status ON public.restaurants
FOR EACH ROW EXECUTE FUNCTION app_private.guard_published_catalog_row('restaurant');
CREATE TRIGGER recipes_guard_publication
BEFORE INSERT OR UPDATE OF status ON public.recipes
FOR EACH ROW EXECUTE FUNCTION app_private.guard_published_catalog_row('recipe');
CREATE TRIGGER markets_guard_publication
BEFORE INSERT OR UPDATE OF status ON public.markets
FOR EACH ROW EXECUTE FUNCTION app_private.guard_published_catalog_row('market');
CREATE TRIGGER dishes_guard_publication
BEFORE INSERT OR UPDATE OF status ON public.dishes
FOR EACH ROW EXECUTE FUNCTION app_private.guard_published_catalog_row('dish');

CREATE FUNCTION app_private.guard_available_market_product()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
BEGIN
  IF NEW.availability IS TRUE AND EXISTS (
    SELECT 1 FROM public.markets market WHERE market.id = NEW.market_id AND market.status = 'published'
  ) THEN
    PERFORM app_private.assert_primary_category('product', NEW.product_id);
  END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER market_products_guard_publication
BEFORE INSERT OR UPDATE OF availability, product_id, market_id ON public.market_products
FOR EACH ROW EXECUTE FUNCTION app_private.guard_available_market_product();

CREATE FUNCTION app_private.assert_category_owner_if_published(entity_kind text, entity_uuid uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
DECLARE owner_is_public boolean := false;
BEGIN
  CASE entity_kind
    WHEN 'restaurant' THEN SELECT status = 'published' INTO owner_is_public FROM public.restaurants WHERE id = entity_uuid;
    WHEN 'recipe' THEN SELECT status = 'published' INTO owner_is_public FROM public.recipes WHERE id = entity_uuid;
    WHEN 'market' THEN SELECT status = 'published' INTO owner_is_public FROM public.markets WHERE id = entity_uuid;
    WHEN 'dish' THEN SELECT status = 'published' INTO owner_is_public FROM public.dishes WHERE id = entity_uuid;
    WHEN 'product' THEN
      SELECT EXISTS (SELECT 1 FROM public.market_products mp JOIN public.markets market ON market.id = mp.market_id
        WHERE mp.product_id = entity_uuid AND mp.availability IS TRUE AND market.status = 'published')
        INTO owner_is_public;
    ELSE RAISE EXCEPTION 'Tipo de contenido no válido';
  END CASE;
  IF coalesce(owner_is_public, false) THEN
    PERFORM app_private.assert_primary_category(entity_kind, entity_uuid);
  END IF;
END;
$function$;

CREATE FUNCTION app_private.guard_primary_category_after_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
DECLARE entity_kind text; old_owner uuid; new_owner uuid;
BEGIN
  CASE TG_TABLE_NAME
    WHEN 'restaurant_categories' THEN entity_kind := 'restaurant';
    WHEN 'dish_categories' THEN entity_kind := 'dish';
    WHEN 'recipe_categories' THEN entity_kind := 'recipe';
    WHEN 'market_categories' THEN entity_kind := 'market';
    WHEN 'product_categories' THEN entity_kind := 'product';
    ELSE RAISE EXCEPTION 'Puente de categorías no reconocido';
  END CASE;
  IF TG_OP <> 'INSERT' THEN
    CASE entity_kind
      WHEN 'restaurant' THEN old_owner := OLD.restaurant_id;
      WHEN 'dish' THEN old_owner := OLD.dish_id;
      WHEN 'recipe' THEN old_owner := OLD.recipe_id;
      WHEN 'market' THEN old_owner := OLD.market_id;
      WHEN 'product' THEN old_owner := OLD.product_id;
    END CASE;
  END IF;
  IF TG_OP <> 'DELETE' THEN
    CASE entity_kind
      WHEN 'restaurant' THEN new_owner := NEW.restaurant_id;
      WHEN 'dish' THEN new_owner := NEW.dish_id;
      WHEN 'recipe' THEN new_owner := NEW.recipe_id;
      WHEN 'market' THEN new_owner := NEW.market_id;
      WHEN 'product' THEN new_owner := NEW.product_id;
    END CASE;
  END IF;
  IF old_owner IS NOT NULL THEN PERFORM app_private.assert_category_owner_if_published(entity_kind, old_owner); END IF;
  IF new_owner IS NOT NULL AND new_owner IS DISTINCT FROM old_owner THEN
    PERFORM app_private.assert_category_owner_if_published(entity_kind, new_owner);
  END IF;
  RETURN NULL;
END;
$function$;

CREATE CONSTRAINT TRIGGER restaurant_categories_primary_check
AFTER INSERT OR UPDATE OR DELETE ON public.restaurant_categories
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION app_private.guard_primary_category_after_change();
CREATE CONSTRAINT TRIGGER dish_categories_primary_check
AFTER INSERT OR UPDATE OR DELETE ON public.dish_categories
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION app_private.guard_primary_category_after_change();
CREATE CONSTRAINT TRIGGER recipe_categories_primary_check
AFTER INSERT OR UPDATE OR DELETE ON public.recipe_categories
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION app_private.guard_primary_category_after_change();
CREATE CONSTRAINT TRIGGER market_categories_primary_check
AFTER INSERT OR UPDATE OR DELETE ON public.market_categories
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION app_private.guard_primary_category_after_change();
CREATE CONSTRAINT TRIGGER product_categories_primary_check
AFTER INSERT OR UPDATE OR DELETE ON public.product_categories
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION app_private.guard_primary_category_after_change();

CREATE FUNCTION app_private.assert_recipe_steps_if_published(recipe_uuid uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
BEGIN
  IF EXISTS (SELECT 1 FROM public.recipes WHERE id = recipe_uuid AND status = 'published') AND (
    NOT EXISTS (SELECT 1 FROM public.recipe_steps WHERE recipe_id = recipe_uuid) OR
    (SELECT min(step_number) FROM public.recipe_steps WHERE recipe_id = recipe_uuid) <> 1 OR
    (SELECT max(step_number) FROM public.recipe_steps WHERE recipe_id = recipe_uuid) <>
    (SELECT count(*) FROM public.recipe_steps WHERE recipe_id = recipe_uuid)
  ) THEN
    RAISE EXCEPTION 'Una receta publicada debe conservar pasos consecutivos desde el número uno';
  END IF;
END;
$function$;

CREATE FUNCTION app_private.guard_recipe_steps_after_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
BEGIN
  IF TG_OP <> 'INSERT' THEN PERFORM app_private.assert_recipe_steps_if_published(OLD.recipe_id); END IF;
  IF TG_OP <> 'DELETE' THEN PERFORM app_private.assert_recipe_steps_if_published(NEW.recipe_id); END IF;
  RETURN NULL;
END;
$function$;

CREATE CONSTRAINT TRIGGER recipe_steps_sequence_check
AFTER INSERT OR UPDATE OR DELETE ON public.recipe_steps
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION app_private.guard_recipe_steps_after_change();

CREATE FUNCTION app_private.hours_intervals_overlap(
  candidate_weekday integer, candidate_open time, candidate_close time,
  existing_weekday integer, existing_open time, existing_close time
)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path = pg_catalog
AS $function$
DECLARE candidate_start numeric; candidate_end numeric; existing_start numeric; existing_end numeric;
        week_seconds constant numeric := 604800; day_seconds constant numeric := 86400; week_shift integer;
BEGIN
  candidate_start := candidate_weekday * day_seconds + extract(epoch FROM candidate_open);
  candidate_end := candidate_weekday * day_seconds + extract(epoch FROM candidate_close)
    + CASE WHEN candidate_close <= candidate_open THEN day_seconds ELSE 0 END;
  existing_start := existing_weekday * day_seconds + extract(epoch FROM existing_open);
  existing_end := existing_weekday * day_seconds + extract(epoch FROM existing_close)
    + CASE WHEN existing_close <= existing_open THEN day_seconds ELSE 0 END;
  FOR week_shift IN -1..1 LOOP
    IF candidate_start < existing_end + week_shift * week_seconds AND
       candidate_end > existing_start + week_shift * week_seconds THEN
      RETURN true;
    END IF;
  END LOOP;
  RETURN false;
END;
$function$;

CREATE FUNCTION app_private.guard_restaurant_hours_overlap()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.restaurant_id::text || ':hours', 0));
  IF NEW.is_closed IS FALSE AND EXISTS (
    SELECT 1 FROM public.restaurant_hours other
     WHERE other.restaurant_id = NEW.restaurant_id AND other.id <> NEW.id AND other.is_closed IS FALSE
       AND app_private.hours_intervals_overlap(NEW.weekday, NEW.opens_at, NEW.closes_at,
         other.weekday, other.opens_at, other.closes_at)
  ) THEN RAISE EXCEPTION 'Las franjas horarias del restaurante se superponen'; END IF;
  RETURN NEW;
END;
$function$;

CREATE FUNCTION app_private.guard_market_hours_overlap()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.market_id::text || ':hours', 0));
  IF NEW.is_closed IS FALSE AND EXISTS (
    SELECT 1 FROM public.market_hours other
     WHERE other.market_id = NEW.market_id AND other.id <> NEW.id AND other.is_closed IS FALSE
       AND app_private.hours_intervals_overlap(NEW.weekday, NEW.opens_at, NEW.closes_at,
         other.weekday, other.opens_at, other.closes_at)
  ) THEN RAISE EXCEPTION 'Las franjas horarias del mercado se superponen'; END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER restaurant_hours_no_overlap BEFORE INSERT OR UPDATE ON public.restaurant_hours
FOR EACH ROW EXECUTE FUNCTION app_private.guard_restaurant_hours_overlap();
CREATE TRIGGER market_hours_no_overlap BEFORE INSERT OR UPDATE ON public.market_hours
FOR EACH ROW EXECUTE FUNCTION app_private.guard_market_hours_overlap();

CREATE FUNCTION app_private.queue_catalog_image_cleanup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private, storage
AS $function$
DECLARE old_path text := OLD.storage_path; old_bucket text;
BEGIN
  IF old_path IS NOT NULL AND (TG_OP = 'DELETE' OR NEW.storage_path IS DISTINCT FROM old_path) THEN
    SELECT object.bucket_id INTO old_bucket FROM storage.objects object
     WHERE object.name = old_path AND object.bucket_id IN ('catalog-staging', 'catalog-public')
     LIMIT 1;
    IF old_bucket IS NULL THEN
      old_bucket := CASE WHEN OLD.moderation_status = 'approved' THEN 'catalog-public' ELSE 'catalog-staging' END;
    END IF;
    INSERT INTO public.storage_cleanup_jobs (bucket, storage_path, reason)
    VALUES (old_bucket, old_path, 'catalog_image_replaced_or_deleted');
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER restaurant_images_queue_cleanup BEFORE UPDATE OF storage_path OR DELETE
ON public.restaurant_images FOR EACH ROW EXECUTE FUNCTION app_private.queue_catalog_image_cleanup();
CREATE TRIGGER restaurant_dish_images_queue_cleanup BEFORE UPDATE OF storage_path OR DELETE
ON public.restaurant_dish_images FOR EACH ROW EXECUTE FUNCTION app_private.queue_catalog_image_cleanup();
CREATE TRIGGER recipe_images_queue_cleanup BEFORE UPDATE OF storage_path OR DELETE
ON public.recipe_images FOR EACH ROW EXECUTE FUNCTION app_private.queue_catalog_image_cleanup();
CREATE TRIGGER market_images_queue_cleanup BEFORE UPDATE OF storage_path OR DELETE
ON public.market_images FOR EACH ROW EXECUTE FUNCTION app_private.queue_catalog_image_cleanup();

CREATE FUNCTION app_private.guard_catalog_image_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
DECLARE image_limit integer; image_count integer; parent_uuid uuid;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.storage_path IS NOT DISTINCT FROM OLD.storage_path THEN RETURN NEW; END IF;
  IF NEW.storage_path IS NULL THEN RETURN NEW; END IF;
  SELECT max_photos_per_entity INTO image_limit FROM app_private.runtime_limits WHERE singleton;
  IF image_limit IS NULL THEN RAISE EXCEPTION 'El máximo de fotos por contenido debe configurarse antes de cargar imágenes'; END IF;
  CASE TG_TABLE_NAME
    WHEN 'restaurant_images' THEN parent_uuid := NEW.restaurant_id;
    WHEN 'restaurant_dish_images' THEN parent_uuid := NEW.restaurant_dish_id;
    WHEN 'recipe_images' THEN parent_uuid := NEW.recipe_id;
    WHEN 'market_images' THEN parent_uuid := NEW.market_id;
    ELSE RAISE EXCEPTION 'Tabla de imágenes no reconocida';
  END CASE;
  PERFORM pg_advisory_xact_lock(hashtextextended(parent_uuid::text || ':catalog-images', 0));
  IF TG_TABLE_NAME = 'restaurant_images' THEN
    SELECT count(*) INTO image_count FROM public.restaurant_images WHERE restaurant_id = parent_uuid
      AND (TG_OP = 'INSERT' OR id <> NEW.id);
  ELSIF TG_TABLE_NAME = 'restaurant_dish_images' THEN
    SELECT count(*) INTO image_count FROM public.restaurant_dish_images WHERE restaurant_dish_id = parent_uuid
      AND (TG_OP = 'INSERT' OR id <> NEW.id);
  ELSIF TG_TABLE_NAME = 'recipe_images' THEN
    SELECT count(*) INTO image_count FROM public.recipe_images WHERE recipe_id = parent_uuid
      AND (TG_OP = 'INSERT' OR id <> NEW.id);
  ELSE
    SELECT count(*) INTO image_count FROM public.market_images WHERE market_id = parent_uuid
      AND (TG_OP = 'INSERT' OR id <> NEW.id);
  END IF;
  IF image_count >= image_limit THEN RAISE EXCEPTION 'El contenido alcanzó el máximo de fotografías'; END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER restaurant_images_count_guard BEFORE INSERT OR UPDATE OF storage_path ON public.restaurant_images
FOR EACH ROW EXECUTE FUNCTION app_private.guard_catalog_image_count();
CREATE TRIGGER restaurant_dish_images_count_guard BEFORE INSERT OR UPDATE OF storage_path ON public.restaurant_dish_images
FOR EACH ROW EXECUTE FUNCTION app_private.guard_catalog_image_count();
CREATE TRIGGER recipe_images_count_guard BEFORE INSERT OR UPDATE OF storage_path ON public.recipe_images
FOR EACH ROW EXECUTE FUNCTION app_private.guard_catalog_image_count();
CREATE TRIGGER market_images_count_guard BEFORE INSERT OR UPDATE OF storage_path ON public.market_images
FOR EACH ROW EXECUTE FUNCTION app_private.guard_catalog_image_count();

CREATE FUNCTION public.published_review_photo_path(photo_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
  SELECT image.storage_path
    FROM public.review_images image
    JOIN public.reviews review ON review.id = image.review_id
   WHERE image.id = photo_id AND image.moderation_status = 'published'
     AND image.storage_path IS NOT NULL AND review.status = 'published'
     AND review.deleted_at IS NULL
$function$;

-- Public projection omits internal user IDs and moderation actor metadata.
CREATE VIEW public.public_reviews WITH (security_barrier = true) AS
SELECT review.id AS review_key, restaurant.slug AS restaurant_slug, restaurant.name AS restaurant_name,
       review.rating, review.body, review.created_at, profile.display_name, profile.avatar_path
  FROM public.reviews review
  JOIN public.restaurants restaurant ON restaurant.id = review.restaurant_id
  LEFT JOIN public.public_profiles profile ON profile.user_id = review.user_id
 WHERE review.status = 'published' AND review.deleted_at IS NULL AND restaurant.status = 'published';
COMMENT ON COLUMN public.public_reviews.review_key IS
  'Opaque public reference used to submit a report; never a user or moderator identifier.';

CREATE FUNCTION public.can_read_review(target_review_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $function$
  SELECT EXISTS (SELECT 1 FROM public.reviews review
    WHERE review.id = target_review_id AND review.deleted_at IS NULL
      AND (review.status = 'published' OR review.user_id = auth.uid() OR public.is_admin()))
$function$;

CREATE FUNCTION public.can_read_review_photo(target_photo_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $function$
  SELECT EXISTS (SELECT 1 FROM public.review_images image
    JOIN public.reviews review ON review.id = image.review_id
    WHERE image.id = target_photo_id AND review.deleted_at IS NULL AND
      (public.is_admin() OR (review.status = 'published' AND image.moderation_status = 'published') OR
       (review.user_id = auth.uid() AND image.moderation_status = 'pending')))
$function$;

CREATE FUNCTION public.can_read_own_pending_review_photo_path(target_path text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $function$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.review_images image JOIN public.reviews review ON review.id = image.review_id
     WHERE image.storage_path = target_path AND image.moderation_status = 'pending'
       AND image.deleted_at IS NULL AND review.user_id = auth.uid()
       AND review.status = 'pending' AND review.deleted_at IS NULL)
$function$;

CREATE FUNCTION public.can_upload_own_pending_review_photo_path(target_path text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, storage, app_private
AS $function$
  SELECT auth.uid() IS NOT NULL
    AND EXISTS (SELECT 1 FROM app_private.runtime_limits limits
      WHERE limits.singleton AND limits.max_upload_bytes IS NOT NULL
        AND limits.max_image_width_px IS NOT NULL AND limits.max_image_height_px IS NOT NULL
        AND limits.max_photos_per_review IS NOT NULL AND limits.max_photo_uploads_per_window IS NOT NULL
        AND limits.rate_window_seconds IS NOT NULL)
    AND EXISTS (SELECT 1 FROM storage.buckets bucket
      WHERE bucket.id = 'review-media' AND bucket.public IS FALSE
        AND bucket.file_size_limit IS NOT NULL
        AND bucket.file_size_limit = (SELECT limits.max_upload_bytes
          FROM app_private.runtime_limits limits WHERE limits.singleton)
        AND cardinality(bucket.allowed_mime_types) = 3
        AND bucket.allowed_mime_types @> ARRAY['image/jpeg','image/png','image/webp']::text[]
        AND ARRAY['image/jpeg','image/png','image/webp']::text[] @> bucket.allowed_mime_types)
    AND public.can_read_own_pending_review_photo_path(target_path)
$function$;

CREATE FUNCTION public.prepare_account_deletion(actor_user_id uuid, target_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
DECLARE review_row record; avatar_value text; avatar_bucket text;
BEGIN
  IF actor_user_id IS NULL OR target_user_id IS NULL OR
     (actor_user_id <> target_user_id AND NOT app_private.actor_is_admin(actor_user_id)) THEN
    RAISE EXCEPTION 'La baja solo puede solicitarla la persona titular o una cuenta administradora';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = target_user_id) THEN
    RAISE EXCEPTION 'La cuenta no existe';
  END IF;
  SELECT avatar_path INTO avatar_value FROM public.public_profiles WHERE user_id = target_user_id FOR UPDATE;
  IF avatar_value IS NOT NULL THEN
    SELECT object.bucket_id INTO avatar_bucket FROM storage.objects object
     WHERE object.name = avatar_value AND object.bucket_id IN ('catalog-staging', 'catalog-public') LIMIT 1;
    IF avatar_bucket IS NOT NULL THEN
      INSERT INTO public.storage_cleanup_jobs (bucket, storage_path, reason)
      VALUES (avatar_bucket, avatar_value, 'account_avatar_removed');
    END IF;
  END IF;
  FOR review_row IN SELECT id FROM public.reviews WHERE user_id = target_user_id AND deleted_at IS NULL
  LOOP
    PERFORM app_private.remove_review_images(review_row.id, actor_user_id, 'account_deletion');
    DELETE FROM public.review_dishes WHERE review_id = review_row.id;
    UPDATE public.reviews
       SET user_id = NULL, rating = NULL, body = NULL, status = 'hidden', deleted_at = clock_timestamp(), deleted_by = NULL
     WHERE id = review_row.id;
  END LOOP;
  DELETE FROM public.favorites WHERE user_id = target_user_id;
  UPDATE public.review_reports
     SET reporter_user_id = NULL, details = NULL
   WHERE reporter_user_id = target_user_id;
  DELETE FROM public.public_profiles WHERE user_id = target_user_id;
  UPDATE public.profiles
     SET first_name = 'Cuenta', last_name = 'eliminada', updated_at = clock_timestamp()
   WHERE id = target_user_id;
  INSERT INTO public.admin_audit_log (actor_id, action, entity_type, entity_id)
  VALUES (CASE WHEN actor_user_id = target_user_id THEN NULL ELSE actor_user_id END,
          'account_deletion_prepared', 'profile', target_user_id);
END;
$function$;

CREATE FUNCTION public.search_public_catalog(query_text text, requested_type text DEFAULT NULL)
RETURNS TABLE(content_type text, content_id uuid, slug text, title text, excerpt text, image_path text, relevance real)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $function$
  WITH q AS (SELECT websearch_to_tsquery('spanish'::regconfig, nullif(btrim(query_text), '')) AS tsq),
  hits AS (
    SELECT 'restaurant'::text AS content_type, r.id AS content_id, r.slug, r.name AS title,
           left(coalesce(r.description, ''), 240) AS excerpt,
           (SELECT image.storage_path FROM public.restaurant_images image WHERE image.restaurant_id = r.id
             AND image.is_cover AND image.moderation_status = 'approved' ORDER BY image.sort_order LIMIT 1) AS image_path,
           ts_rank_cd(r.search_vector, q.tsq) AS relevance
      FROM public.restaurants r CROSS JOIN q
     WHERE r.status = 'published' AND q.tsq IS NOT NULL AND (
       r.search_vector @@ q.tsq OR EXISTS (
         SELECT 1 FROM public.restaurant_dishes rd JOIN public.dishes d ON d.id = rd.dish_id
          WHERE rd.restaurant_id = r.id AND rd.is_available IS TRUE AND d.status = 'published'
            AND (rd.search_vector @@ q.tsq OR d.search_vector @@ q.tsq OR EXISTS (
              SELECT 1 FROM public.restaurant_dish_ingredients rdi JOIN public.ingredients i ON i.id = rdi.ingredient_id
               WHERE rdi.restaurant_dish_id = rd.id AND i.search_vector @@ q.tsq))
       ) OR EXISTS (
         SELECT 1 FROM public.restaurant_categories bridge JOIN public.categories c ON c.id = bridge.category_id
          WHERE bridge.restaurant_id = r.id AND c.is_active AND c.search_vector @@ q.tsq
       ) OR EXISTS (
         SELECT 1 FROM public.restaurant_tags bridge JOIN public.tags t ON t.id = bridge.tag_id
          WHERE bridge.restaurant_id = r.id AND t.is_active AND t.search_vector @@ q.tsq
       ))
    UNION ALL
    SELECT 'dish', d.id, d.slug, d.name, left(coalesce(d.description, ''), 240), NULL::text,
           ts_rank_cd(d.search_vector, q.tsq)
      FROM public.dishes d CROSS JOIN q
     WHERE d.status = 'published' AND q.tsq IS NOT NULL AND (
       d.search_vector @@ q.tsq OR EXISTS (SELECT 1 FROM public.dish_categories bridge
         JOIN public.categories c ON c.id = bridge.category_id
         WHERE bridge.dish_id = d.id AND c.is_active AND c.search_vector @@ q.tsq))
       AND EXISTS (SELECT 1 FROM public.restaurant_dishes rd JOIN public.restaurants r ON r.id = rd.restaurant_id
                    WHERE rd.dish_id = d.id AND rd.is_available IS TRUE AND r.status = 'published')
    UNION ALL
    SELECT 'recipe', r.id, r.slug, r.name, left(r.description, 240),
           (SELECT image.storage_path FROM public.recipe_images image WHERE image.recipe_id = r.id
             AND image.is_cover AND image.moderation_status = 'approved' ORDER BY image.sort_order LIMIT 1),
           ts_rank_cd(r.search_vector, q.tsq)
      FROM public.recipes r CROSS JOIN q
     WHERE r.status = 'published' AND q.tsq IS NOT NULL AND (
       r.search_vector @@ q.tsq OR EXISTS (SELECT 1 FROM public.recipe_steps s WHERE s.recipe_id = r.id AND s.search_vector @@ q.tsq)
       OR EXISTS (SELECT 1 FROM public.recipe_ingredients ri JOIN public.ingredients i ON i.id = ri.ingredient_id
                   WHERE ri.recipe_id = r.id AND i.search_vector @@ q.tsq)
       OR EXISTS (SELECT 1 FROM public.recipe_categories bridge JOIN public.categories c ON c.id = bridge.category_id
                   WHERE bridge.recipe_id = r.id AND c.is_active AND c.search_vector @@ q.tsq)
       OR EXISTS (SELECT 1 FROM public.recipe_tags bridge JOIN public.tags t ON t.id = bridge.tag_id
                   WHERE bridge.recipe_id = r.id AND t.is_active AND t.search_vector @@ q.tsq))
    UNION ALL
    SELECT 'ingredient', i.id, NULL::text, i.name, left(coalesce(i.description, ''), 240), NULL::text,
           ts_rank_cd(i.search_vector, q.tsq)
      FROM public.ingredients i CROSS JOIN q WHERE q.tsq IS NOT NULL AND i.search_vector @@ q.tsq
    UNION ALL
    SELECT 'market', m.id, m.slug, m.name, left(m.description, 240),
           (SELECT image.storage_path FROM public.market_images image WHERE image.market_id = m.id
             AND image.is_cover AND image.moderation_status = 'approved' ORDER BY image.sort_order LIMIT 1),
           ts_rank_cd(m.search_vector, q.tsq)
      FROM public.markets m CROSS JOIN q
     WHERE m.status = 'published' AND q.tsq IS NOT NULL AND (
       m.search_vector @@ q.tsq OR EXISTS (
         SELECT 1 FROM public.market_products mp JOIN public.products p ON p.id = mp.product_id
          WHERE mp.market_id = m.id AND mp.availability IS TRUE AND (p.search_vector @@ q.tsq OR EXISTS (
            SELECT 1 FROM public.product_ingredients pi JOIN public.ingredients i ON i.id = pi.ingredient_id
             WHERE pi.product_id = p.id AND pi.status = 'verified' AND i.search_vector @@ q.tsq))
       ) OR EXISTS (SELECT 1 FROM public.market_categories bridge JOIN public.categories c ON c.id = bridge.category_id
                     WHERE bridge.market_id = m.id AND c.is_active AND c.search_vector @@ q.tsq)
       OR EXISTS (SELECT 1 FROM public.market_tags bridge JOIN public.tags t ON t.id = bridge.tag_id
                   WHERE bridge.market_id = m.id AND t.is_active AND t.search_vector @@ q.tsq))
    UNION ALL
    SELECT 'product', p.id, p.slug, p.name, left(coalesce(p.description, ''), 240), NULL::text,
           ts_rank_cd(p.search_vector, q.tsq)
      FROM public.products p CROSS JOIN q
     WHERE q.tsq IS NOT NULL AND (
       p.search_vector @@ q.tsq OR EXISTS (SELECT 1 FROM public.product_ingredients pi
         JOIN public.ingredients i ON i.id = pi.ingredient_id
         WHERE pi.product_id = p.id AND pi.status = 'verified' AND i.search_vector @@ q.tsq)
       OR EXISTS (SELECT 1 FROM public.product_categories bridge JOIN public.categories c ON c.id = bridge.category_id
         WHERE bridge.product_id = p.id AND c.is_active AND c.search_vector @@ q.tsq))
       AND EXISTS (SELECT 1 FROM public.market_products mp JOIN public.markets m ON m.id = mp.market_id
        WHERE mp.product_id = p.id AND mp.availability IS TRUE AND m.status = 'published')
  )
  SELECT h.content_type, h.content_id, h.slug, h.title, h.excerpt, h.image_path, h.relevance
    FROM hits h
   WHERE requested_type IS NULL OR requested_type = '' OR h.content_type = requested_type
   ORDER BY h.relevance DESC, h.title
$function$;

CREATE FUNCTION public.search_nearby_public_catalog(
  longitude_value double precision,
  latitude_value double precision,
  radius_meters double precision,
  requested_type text DEFAULT NULL,
  result_limit integer DEFAULT 50
)
RETURNS TABLE(content_type text, content_id uuid, slug text, title text, distance_meters double precision)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, extensions
AS $function$
DECLARE center_point extensions.geography; max_radius_meters double precision;
BEGIN
  SELECT limits.max_search_radius_meters INTO max_radius_meters
    FROM app_private.runtime_limits limits WHERE limits.singleton;
  IF max_radius_meters IS NULL OR max_radius_meters <= 0 THEN
    RAISE EXCEPTION 'El radio geográfico máximo debe definirse antes de habilitar la búsqueda';
  END IF;
  IF longitude_value IS NULL OR latitude_value IS NULL OR
     longitude_value NOT BETWEEN -180 AND 180 OR latitude_value NOT BETWEEN -90 AND 90 OR
     radius_meters IS NULL OR radius_meters <= 0 OR radius_meters > max_radius_meters OR
     result_limit IS NULL OR result_limit <= 0 OR result_limit > 500 OR
     requested_type NOT IN ('restaurant', 'market') AND requested_type IS NOT NULL THEN
    RAISE EXCEPTION 'Parámetros geográficos no válidos';
  END IF;
  center_point := ST_SetSRID(ST_MakePoint(longitude_value, latitude_value), 4326)::extensions.geography;
  RETURN QUERY
    SELECT nearby.content_type, nearby.content_id, nearby.slug, nearby.title, nearby.distance_meters
      FROM (
        SELECT 'restaurant'::text, restaurant.id, restaurant.slug, restaurant.name,
               ST_Distance(restaurant.location, center_point)
          FROM public.restaurants restaurant
         WHERE restaurant.status = 'published' AND restaurant.location IS NOT NULL
           AND (requested_type IS NULL OR requested_type = 'restaurant')
           AND ST_DWithin(restaurant.location, center_point, radius_meters)
        UNION ALL
        SELECT 'market'::text, market.id, market.slug, market.name,
               ST_Distance(market.location, center_point)
          FROM public.markets market
         WHERE market.status = 'published' AND market.location IS NOT NULL
           AND (requested_type IS NULL OR requested_type = 'market')
           AND ST_DWithin(market.location, center_point, radius_meters)
      ) AS nearby(content_type, content_id, slug, title, distance_meters)
     ORDER BY nearby.distance_meters, nearby.title
     LIMIT result_limit;
END;
$function$;
COMMENT ON FUNCTION public.search_nearby_public_catalog(double precision, double precision, double precision, text, integer) IS
  'SECURITY DEFINER para encapsular PostGIS sin conceder USAGE sobre extensiones; solo funciona con max_search_radius_meters configurado y devuelve entidades publicadas dentro de ese límite.';

-- Close PostgreSQL's default EXECUTE window only for functions owned by this project.
REVOKE ALL ON FUNCTION app_private.set_updated_at() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION app_private.handle_new_auth_user() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION app_private.actor_is_admin(uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION app_private.assert_primary_category(text, uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION app_private.guard_price_observation() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION app_private.prevent_price_history_delete() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION app_private.record_abuse_event(uuid, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION app_private.remove_review_images(uuid, uuid, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION app_private.guard_published_catalog_row() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION app_private.guard_available_market_product() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION app_private.assert_category_owner_if_published(text, uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION app_private.guard_primary_category_after_change() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION app_private.assert_recipe_steps_if_published(uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION app_private.guard_recipe_steps_after_change() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION app_private.hours_intervals_overlap(integer, time, time, integer, time, time) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION app_private.guard_restaurant_hours_overlap() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION app_private.guard_market_hours_overlap() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION app_private.queue_catalog_image_cleanup() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION app_private.guard_catalog_image_count() FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.assign_admin(uuid, uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.submit_review(uuid, uuid, smallint, text, uuid[]) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.delete_own_review(uuid, uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.publish_review(uuid, uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.reject_review(uuid, uuid, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.withdraw_review(uuid, uuid, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.submit_review_report(uuid, uuid, text, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.resolve_review_report(uuid, uuid, text, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.request_review_photo_upload(uuid, uuid, text, bigint, integer, integer, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.verify_review_photo_upload(uuid, text, bigint, integer, integer) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.reject_unverified_review_photo(uuid, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.approve_review_photo(uuid, uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.reject_review_photo(uuid, uuid, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.publish_review_photo(uuid, uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.withdraw_review_photo(uuid, uuid, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.publish_catalog_content(uuid, text, uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.published_review_photo_path(uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.can_read_review(uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.can_read_review_photo(uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.can_read_own_pending_review_photo_path(text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.can_upload_own_pending_review_photo_path(text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.prepare_account_deletion(uuid, uuid) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.search_public_catalog(text, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.search_nearby_public_catalog(double precision, double precision, double precision, text, integer) FROM PUBLIC, anon, authenticated, service_role;

COMMIT;

