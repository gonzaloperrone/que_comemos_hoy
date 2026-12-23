BEGIN;

-- Individually link external media to catalog records. This does not download
-- or embed Instagram content; the public UI can open the original URL.
CREATE TABLE public.content_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid REFERENCES public.restaurants (id) ON DELETE CASCADE,
  recipe_id uuid REFERENCES public.recipes (id) ON DELETE CASCADE,
  market_id uuid REFERENCES public.markets (id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('instagram_reel', 'youtube_video', 'tiktok_video', 'other')),
  url text NOT NULL CHECK (url ~ '^https://'),
  label text NOT NULL DEFAULT 'Ver contenido',
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT content_links_one_parent CHECK (num_nonnulls(restaurant_id, recipe_id, market_id) = 1)
);
CREATE INDEX content_links_restaurant_idx ON public.content_links (restaurant_id, sort_order) WHERE restaurant_id IS NOT NULL;
CREATE INDEX content_links_recipe_idx ON public.content_links (recipe_id, sort_order) WHERE recipe_id IS NOT NULL;
CREATE INDEX content_links_market_idx ON public.content_links (market_id, sort_order) WHERE market_id IS NOT NULL;
CREATE TRIGGER content_links_set_updated_at
  BEFORE UPDATE ON public.content_links
  FOR EACH ROW EXECUTE FUNCTION app_private.set_updated_at();

ALTER TABLE public.content_links ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.content_links FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.content_links TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.content_links TO authenticated;
CREATE POLICY content_links_public_or_admin_read ON public.content_links
  FOR SELECT TO anon, authenticated USING (
    public.is_admin() OR
    (restaurant_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND r.status = 'published')) OR
    (recipe_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.recipes r WHERE r.id = recipe_id AND r.status = 'published')) OR
    (market_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.markets m WHERE m.id = market_id AND m.status = 'published'))
  );
CREATE POLICY content_links_admin_manage ON public.content_links
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Upload limits intentionally remain NULL. The API fails closed until the owner
-- approves exact size, dimension, per-entity and rate limits and configures them
-- in app_private.runtime_limits. This migration must not silently enable uploads.

CREATE FUNCTION public.get_catalog_upload_limits()
RETURNS TABLE (
  max_upload_bytes bigint,
  max_image_width_px integer,
  max_image_height_px integer,
  max_photos_per_entity integer,
  max_photo_uploads_per_window integer,
  rate_window_seconds integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, app_private
AS $function$
  SELECT limits.max_upload_bytes, limits.max_image_width_px,
         limits.max_image_height_px, limits.max_photos_per_entity,
         limits.max_photo_uploads_per_window, limits.rate_window_seconds
    FROM app_private.runtime_limits limits
   WHERE limits.singleton;
$function$;
REVOKE ALL ON FUNCTION public.get_catalog_upload_limits() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_catalog_upload_limits() TO service_role;

CREATE TABLE app_private.catalog_upload_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  occurred_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON TABLE app_private.catalog_upload_events FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, INSERT, DELETE ON TABLE app_private.catalog_upload_events TO service_role;
GRANT USAGE, SELECT ON SEQUENCE app_private.catalog_upload_events_id_seq TO service_role;

CREATE FUNCTION public.reserve_catalog_photo_upload(target_actor_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
DECLARE upload_limit integer; window_size integer; current_count integer;
BEGIN
  IF NOT app_private.actor_is_admin(target_actor_id) THEN RAISE EXCEPTION 'Se requiere una cuenta administradora'; END IF;
  SELECT max_photo_uploads_per_window, rate_window_seconds
    INTO upload_limit, window_size FROM app_private.runtime_limits WHERE singleton;
  IF upload_limit IS NULL OR window_size IS NULL THEN RAISE EXCEPTION 'Los límites de carga no están configurados'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(target_actor_id::text || ':catalog-upload', 0));
  DELETE FROM app_private.catalog_upload_events
   WHERE actor_id = target_actor_id
     AND occurred_at < clock_timestamp() - make_interval(secs => window_size);
  SELECT count(*) INTO current_count FROM app_private.catalog_upload_events
   WHERE actor_id = target_actor_id
     AND occurred_at >= clock_timestamp() - make_interval(secs => window_size);
  IF current_count >= upload_limit THEN RAISE EXCEPTION 'Se alcanzó el límite temporal de cargas. Intentá más tarde.'; END IF;
  INSERT INTO app_private.catalog_upload_events (actor_id) VALUES (target_actor_id);
END;
$function$;
REVOKE ALL ON FUNCTION public.reserve_catalog_photo_upload(uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reserve_catalog_photo_upload(uuid) TO service_role;


-- Narrow, privileged audit writer. The service key is used only from server-only code;
-- actor identity is still validated against the current admin role in PostgreSQL.
CREATE FUNCTION public.record_admin_audit(
  target_actor_id uuid,
  target_action text,
  target_entity_type text,
  target_entity_id uuid,
  target_details jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
BEGIN
  IF NOT app_private.actor_is_admin(target_actor_id) THEN
    RAISE EXCEPTION 'Se requiere una cuenta administradora';
  END IF;
  IF nullif(btrim(target_action), '') IS NULL OR nullif(btrim(target_entity_type), '') IS NULL THEN
    RAISE EXCEPTION 'La acción y el tipo de entidad son obligatorios';
  END IF;
  IF target_details IS NULL OR jsonb_typeof(target_details) <> 'object' OR octet_length(target_details::text) > 4096 THEN
    RAISE EXCEPTION 'Los detalles de auditoría no son válidos';
  END IF;
  INSERT INTO public.admin_audit_log (actor_id, action, entity_type, entity_id, details)
  VALUES (target_actor_id, left(target_action, 120), left(target_entity_type, 80), target_entity_id, target_details);
END;
$function$;
REVOKE ALL ON FUNCTION public.record_admin_audit(uuid, text, text, uuid, jsonb) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.record_admin_audit(uuid, text, text, uuid, jsonb) TO service_role;

-- Controlled queue writer for cleanup failures. Direct INSERT on the queue stays revoked.
CREATE FUNCTION public.enqueue_catalog_storage_cleanup(
  target_actor_id uuid,
  target_bucket text,
  target_path text,
  target_reason text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
DECLARE cleanup_id uuid;
BEGIN
  IF NOT app_private.actor_is_admin(target_actor_id) THEN
    RAISE EXCEPTION 'Se requiere una cuenta administradora';
  END IF;
  IF target_bucket NOT IN ('catalog-staging', 'catalog-public', 'review-media') OR
     nullif(btrim(target_path), '') IS NULL OR nullif(btrim(target_reason), '') IS NULL THEN
    RAISE EXCEPTION 'Trabajo de limpieza no válido';
  END IF;
  INSERT INTO public.storage_cleanup_jobs (bucket, storage_path, reason)
  VALUES (target_bucket, target_path, left(target_reason, 160))
  RETURNING id INTO cleanup_id;
  RETURN cleanup_id;
END;
$function$;
REVOKE ALL ON FUNCTION public.enqueue_catalog_storage_cleanup(uuid, text, text, text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.enqueue_catalog_storage_cleanup(uuid, text, text, text) TO service_role;

-- Permanent catalog deletion is deliberately narrow and transactional.
-- It refuses to remove content with user/editorial references; FK constraints remain
-- the final safety barrier for dependencies added in future migrations.
CREATE FUNCTION public.admin_delete_archived_catalog_content(
  target_actor_id uuid,
  target_content_type text,
  target_content_id uuid
)
RETURNS TABLE (deleted boolean, blockers text[])
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
DECLARE
  item_status text;
  item_name text;
  item_slug text;
  found_blockers text[] := ARRAY[]::text[];
BEGIN
  IF NOT app_private.actor_is_admin(target_actor_id) THEN
    RAISE EXCEPTION 'Se requiere una cuenta administradora';
  END IF;

  IF target_content_type NOT IN ('restaurant', 'recipe', 'market') THEN
    RAISE EXCEPTION 'Tipo de contenido no permitido';
  END IF;

  IF target_content_type = 'restaurant' THEN
    SELECT status, name, slug INTO item_status, item_name, item_slug
      FROM public.restaurants WHERE id = target_content_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'No se encontró el restaurante'; END IF;
    IF item_status <> 'archived' THEN RAISE EXCEPTION 'Primero archivá el restaurante'; END IF;
    IF EXISTS (SELECT 1 FROM public.favorites WHERE restaurant_id = target_content_id) THEN found_blockers := array_append(found_blockers, 'favoritos de usuarios'); END IF;
    IF EXISTS (SELECT 1 FROM public.reviews WHERE restaurant_id = target_content_id) THEN found_blockers := array_append(found_blockers, 'reseñas asociadas'); END IF;
    IF EXISTS (SELECT 1 FROM public.recommendations WHERE restaurant_id = target_content_id) THEN found_blockers := array_append(found_blockers, 'recomendaciones editoriales'); END IF;
    IF EXISTS (SELECT 1 FROM public.restaurant_dishes WHERE restaurant_id = target_content_id) THEN found_blockers := array_append(found_blockers, 'platos y precios del menú'); END IF;
    IF EXISTS (SELECT 1 FROM public.restaurant_images WHERE restaurant_id = target_content_id) THEN found_blockers := array_append(found_blockers, 'fotografías asociadas'); END IF;
    IF cardinality(found_blockers) > 0 THEN RETURN QUERY SELECT false, found_blockers; RETURN; END IF;
    DELETE FROM public.restaurants WHERE id = target_content_id;
  ELSIF target_content_type = 'recipe' THEN
    SELECT status, name, slug INTO item_status, item_name, item_slug
      FROM public.recipes WHERE id = target_content_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'No se encontró la receta'; END IF;
    IF item_status <> 'archived' THEN RAISE EXCEPTION 'Primero archivá la receta'; END IF;
    IF EXISTS (SELECT 1 FROM public.favorites WHERE recipe_id = target_content_id) THEN found_blockers := array_append(found_blockers, 'favoritos de usuarios'); END IF;
    IF EXISTS (SELECT 1 FROM public.recipe_images WHERE recipe_id = target_content_id) THEN found_blockers := array_append(found_blockers, 'fotografías asociadas'); END IF;
    IF cardinality(found_blockers) > 0 THEN RETURN QUERY SELECT false, found_blockers; RETURN; END IF;
    DELETE FROM public.recipes WHERE id = target_content_id;
  ELSE
    SELECT status, name, slug INTO item_status, item_name, item_slug
      FROM public.markets WHERE id = target_content_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'No se encontró el mercado'; END IF;
    IF item_status <> 'archived' THEN RAISE EXCEPTION 'Primero archivá el mercado'; END IF;
    IF EXISTS (SELECT 1 FROM public.favorites WHERE market_id = target_content_id) THEN found_blockers := array_append(found_blockers, 'favoritos de usuarios'); END IF;
    IF EXISTS (SELECT 1 FROM public.market_products WHERE market_id = target_content_id) THEN found_blockers := array_append(found_blockers, 'productos o precios asociados'); END IF;
    IF EXISTS (SELECT 1 FROM public.market_images WHERE market_id = target_content_id) THEN found_blockers := array_append(found_blockers, 'fotografías asociadas'); END IF;
    IF cardinality(found_blockers) > 0 THEN RETURN QUERY SELECT false, found_blockers; RETURN; END IF;
    DELETE FROM public.markets WHERE id = target_content_id;
  END IF;

  INSERT INTO public.admin_audit_log (actor_id, action, entity_type, entity_id, details)
  VALUES (target_actor_id, 'permanent_delete', target_content_type, target_content_id,
          jsonb_build_object('name', item_name, 'slug', item_slug));
  RETURN QUERY SELECT true, ARRAY[]::text[];
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_delete_archived_catalog_content(uuid, text, uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_delete_archived_catalog_content(uuid, text, uuid) TO service_role;

COMMIT;
