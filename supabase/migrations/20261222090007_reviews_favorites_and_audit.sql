BEGIN;

CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants (id) ON DELETE RESTRICT,
  user_id uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  rating smallint CHECK (rating IS NULL OR rating BETWEEN 1 AND 5),
  body text CHECK (body IS NULL OR btrim(body) <> ''),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'published', 'rejected', 'hidden')),
  created_at timestamptz NOT NULL DEFAULT now(),
  moderated_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  moderated_at timestamptz,
  deleted_at timestamptz,
  deleted_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  CHECK (deleted_at IS NULL OR (user_id IS NULL AND rating IS NULL AND body IS NULL AND status = 'hidden')),
  CHECK ((status = 'pending' AND moderated_at IS NULL) OR
         (status <> 'pending' AND moderated_at IS NOT NULL) OR deleted_at IS NOT NULL)
);
CREATE UNIQUE INDEX reviews_one_live_per_user_restaurant_uq
  ON public.reviews (user_id, restaurant_id)
  WHERE deleted_at IS NULL AND user_id IS NOT NULL;
CREATE INDEX reviews_public_restaurant_date_idx
  ON public.reviews (restaurant_id, created_at DESC)
  WHERE status = 'published' AND deleted_at IS NULL;
CREATE INDEX reviews_user_date_idx ON public.reviews (user_id, created_at DESC)
  WHERE user_id IS NOT NULL;

CREATE TABLE public.review_dishes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id uuid NOT NULL REFERENCES public.reviews (id) ON DELETE RESTRICT,
  restaurant_dish_id uuid NOT NULL REFERENCES public.restaurant_dishes (id) ON DELETE RESTRICT,
  CONSTRAINT review_dishes_review_dish_uq UNIQUE (review_id, restaurant_dish_id)
);
CREATE INDEX review_dishes_restaurant_dish_idx ON public.review_dishes (restaurant_dish_id);

CREATE TABLE public.review_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id uuid NOT NULL REFERENCES public.reviews (id) ON DELETE RESTRICT,
  storage_path text UNIQUE,
  alt_text text,
  origin_type text CHECK (origin_type IS NULL OR origin_type IN ('own', 'licensed', 'other')),
  source_url text,
  credit text,
  rights_reference text,
  verified_mime_type text,
  verified_size_bytes bigint CHECK (verified_size_bytes IS NULL OR verified_size_bytes > 0),
  verified_width_px integer CHECK (verified_width_px IS NULL OR verified_width_px > 0),
  verified_height_px integer CHECK (verified_height_px IS NULL OR verified_height_px > 0),
  file_verified_at timestamptz,
  moderation_status text NOT NULL DEFAULT 'pending'
    CHECK (moderation_status IN ('pending', 'approved', 'published', 'rejected', 'withdrawn')),
  moderated_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  moderated_at timestamptz,
  deleted_at timestamptz,
  deleted_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  retention_reason text,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (origin_type IS NULL OR origin_type = 'own' OR rights_reference IS NOT NULL),
  CHECK ((file_verified_at IS NULL AND verified_mime_type IS NULL AND verified_size_bytes IS NULL
          AND verified_width_px IS NULL AND verified_height_px IS NULL) OR
         (file_verified_at IS NOT NULL AND verified_mime_type IS NOT NULL
          AND verified_mime_type IN ('image/jpeg', 'image/png', 'image/webp')
          AND verified_size_bytes IS NOT NULL AND verified_width_px IS NOT NULL AND verified_height_px IS NOT NULL)),
  CHECK ((moderation_status = 'pending' AND moderated_at IS NULL) OR
         (moderation_status <> 'pending' AND moderated_at IS NOT NULL)),
  CHECK (deleted_at IS NULL OR (storage_path IS NULL AND alt_text IS NULL AND origin_type IS NULL
         AND source_url IS NULL AND credit IS NULL AND rights_reference IS NULL
         AND verified_mime_type IS NULL AND verified_size_bytes IS NULL AND verified_width_px IS NULL
         AND verified_height_px IS NULL AND file_verified_at IS NULL))
);
CREATE INDEX review_images_review_order_idx ON public.review_images (review_id, sort_order);

CREATE TABLE public.review_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id uuid NOT NULL REFERENCES public.reviews (id) ON DELETE RESTRICT,
  reporter_user_id uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  reason text NOT NULL CHECK (btrim(reason) <> ''),
  details text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'dismissed', 'actioned')),
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  resolution text,
    CHECK ((status = 'pending' AND reviewed_at IS NULL AND reviewed_by IS NULL) OR
           (status <> 'pending' AND reviewed_at IS NOT NULL AND reviewed_by IS NOT NULL))
);
CREATE INDEX review_reports_review_date_idx ON public.review_reports (review_id, created_at DESC);
CREATE INDEX review_reports_reporter_date_idx
  ON public.review_reports (reporter_user_id, created_at DESC) WHERE reporter_user_id IS NOT NULL;
CREATE UNIQUE INDEX review_reports_one_pending_per_reporter_uq
  ON public.review_reports (review_id, reporter_user_id)
  WHERE status = 'pending' AND reporter_user_id IS NOT NULL;

CREATE TABLE public.favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  restaurant_id uuid REFERENCES public.restaurants (id) ON DELETE CASCADE,
  recipe_id uuid REFERENCES public.recipes (id) ON DELETE CASCADE,
  market_id uuid REFERENCES public.markets (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(restaurant_id, recipe_id, market_id) = 1)
);
CREATE UNIQUE INDEX favorites_user_restaurant_uq
  ON public.favorites (user_id, restaurant_id) WHERE restaurant_id IS NOT NULL;
CREATE UNIQUE INDEX favorites_user_recipe_uq
  ON public.favorites (user_id, recipe_id) WHERE recipe_id IS NOT NULL;
CREATE UNIQUE INDEX favorites_user_market_uq
  ON public.favorites (user_id, market_id) WHERE market_id IS NOT NULL;

CREATE TABLE public.admin_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  action text NOT NULL CHECK (btrim(action) <> ''),
  entity_type text NOT NULL CHECK (btrim(entity_type) <> ''),
  entity_id uuid,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  details jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(details) = 'object' AND octet_length(details::text) <= 4096)
);
CREATE INDEX admin_audit_log_entity_date_idx
  ON public.admin_audit_log (entity_type, entity_id, occurred_at DESC);
CREATE INDEX admin_audit_log_actor_date_idx
  ON public.admin_audit_log (actor_id, occurred_at DESC) WHERE actor_id IS NOT NULL;

CREATE TABLE public.storage_cleanup_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket text NOT NULL CHECK (bucket IN ('catalog-staging', 'catalog-public', 'review-media')),
  storage_path text,
  reason text NOT NULL CHECK (btrim(reason) <> ''),
  queued_at timestamptz NOT NULL DEFAULT now(),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  last_error text CHECK (last_error IS NULL OR length(last_error) <= 500),
  completed_at timestamptz,
  CHECK ((completed_at IS NULL AND storage_path IS NOT NULL) OR
         (completed_at IS NOT NULL AND storage_path IS NULL))
);
CREATE INDEX storage_cleanup_jobs_pending_idx
  ON public.storage_cleanup_jobs (queued_at) WHERE completed_at IS NULL;

-- Approved numerical abuse/upload limits are not yet defined in DATABASE.md.
-- NULL values intentionally make mutation/upload RPCs fail closed until approved.
CREATE TABLE app_private.runtime_limits (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  max_upload_bytes bigint CHECK (max_upload_bytes IS NULL OR max_upload_bytes > 0),
  max_image_width_px integer CHECK (max_image_width_px IS NULL OR max_image_width_px > 0),
  max_image_height_px integer CHECK (max_image_height_px IS NULL OR max_image_height_px > 0),
  max_photos_per_review integer CHECK (max_photos_per_review IS NULL OR max_photos_per_review > 0),
  max_photos_per_entity integer CHECK (max_photos_per_entity IS NULL OR max_photos_per_entity > 0),
  max_photo_uploads_per_window integer CHECK (max_photo_uploads_per_window IS NULL OR max_photo_uploads_per_window > 0),
  max_reviews_per_window integer CHECK (max_reviews_per_window IS NULL OR max_reviews_per_window > 0),
  max_review_characters integer CHECK (max_review_characters IS NULL OR max_review_characters > 0),
  max_reports_per_window integer CHECK (max_reports_per_window IS NULL OR max_reports_per_window > 0),
  max_report_characters integer CHECK (max_report_characters IS NULL OR max_report_characters > 0),
  max_search_radius_meters double precision CHECK (max_search_radius_meters IS NULL OR max_search_radius_meters > 0),
  rate_window_seconds integer CHECK (rate_window_seconds IS NULL OR rate_window_seconds > 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL
);
INSERT INTO app_private.runtime_limits (singleton) VALUES (true);
REVOKE ALL ON app_private.runtime_limits FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE ON app_private.runtime_limits TO service_role;

CREATE TABLE app_private.abuse_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  action text NOT NULL CHECK (action IN ('review', 'report', 'review_photo')),
  occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX abuse_events_user_action_time_idx
  ON app_private.abuse_events (user_id, action, occurred_at DESC);
REVOKE ALL ON app_private.abuse_events FROM PUBLIC, anon, authenticated;

COMMIT;
