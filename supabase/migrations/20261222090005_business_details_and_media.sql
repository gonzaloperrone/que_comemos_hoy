BEGIN;

CREATE TABLE public.restaurant_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants (id) ON DELETE CASCADE,
  weekday smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  is_closed boolean NOT NULL DEFAULT false,
  opens_at time,
  closes_at time,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  CONSTRAINT restaurant_hours_times_consistent CHECK (
    (is_closed AND opens_at IS NULL AND closes_at IS NULL) OR
    (NOT is_closed AND opens_at IS NOT NULL AND closes_at IS NOT NULL AND opens_at <> closes_at)
  )
);

CREATE TABLE public.market_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id uuid NOT NULL REFERENCES public.markets (id) ON DELETE CASCADE,
  weekday smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  is_closed boolean NOT NULL DEFAULT false,
  opens_at time,
  closes_at time,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  CONSTRAINT market_hours_times_consistent CHECK (
    (is_closed AND opens_at IS NULL AND closes_at IS NULL) OR
    (NOT is_closed AND opens_at IS NOT NULL AND closes_at IS NOT NULL AND opens_at <> closes_at)
  )
);

CREATE TABLE public.restaurant_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants (id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('phone', 'whatsapp', 'instagram', 'website', 'directions')),
  value text NOT NULL CHECK (btrim(value) <> ''),
  is_public boolean NOT NULL DEFAULT false,
  verified_at timestamptz,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT restaurant_contacts_value_uq UNIQUE (restaurant_id, kind, value)
);

CREATE TABLE public.market_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id uuid NOT NULL REFERENCES public.markets (id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('phone', 'whatsapp', 'instagram', 'website', 'directions')),
  value text NOT NULL CHECK (btrim(value) <> ''),
  is_public boolean NOT NULL DEFAULT false,
  verified_at timestamptz,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT market_contacts_value_uq UNIQUE (market_id, kind, value)
);

CREATE TABLE public.restaurant_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants (id) ON DELETE CASCADE,
  storage_path text NOT NULL UNIQUE,
  alt_text text NOT NULL CHECK (btrim(alt_text) <> ''),
  origin_type text NOT NULL CHECK (origin_type IN ('own', 'licensed', 'other')),
  source_url text,
  credit text,
  rights_reference text,
  moderation_status text NOT NULL DEFAULT 'pending'
    CHECK (moderation_status IN ('pending', 'approved', 'rejected')),
  moderated_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  moderated_at timestamptz,
  is_cover boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (origin_type = 'own' OR rights_reference IS NOT NULL),
  CHECK ((moderation_status = 'pending' AND moderated_at IS NULL) OR
         (moderation_status <> 'pending' AND moderated_at IS NOT NULL))
);
CREATE UNIQUE INDEX restaurant_images_one_cover_uq
  ON public.restaurant_images (restaurant_id) WHERE is_cover;

CREATE TABLE public.restaurant_dish_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_dish_id uuid NOT NULL REFERENCES public.restaurant_dishes (id) ON DELETE CASCADE,
  storage_path text NOT NULL UNIQUE,
  alt_text text NOT NULL CHECK (btrim(alt_text) <> ''),
  origin_type text NOT NULL CHECK (origin_type IN ('own', 'licensed', 'other')),
  source_url text,
  credit text,
  rights_reference text,
  moderation_status text NOT NULL DEFAULT 'pending'
    CHECK (moderation_status IN ('pending', 'approved', 'rejected')),
  moderated_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  moderated_at timestamptz,
  is_cover boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (origin_type = 'own' OR rights_reference IS NOT NULL),
  CHECK ((moderation_status = 'pending' AND moderated_at IS NULL) OR
         (moderation_status <> 'pending' AND moderated_at IS NOT NULL))
);
CREATE UNIQUE INDEX restaurant_dish_images_one_cover_uq
  ON public.restaurant_dish_images (restaurant_dish_id) WHERE is_cover;

CREATE TABLE public.recipe_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES public.recipes (id) ON DELETE CASCADE,
  storage_path text NOT NULL UNIQUE,
  alt_text text NOT NULL CHECK (btrim(alt_text) <> ''),
  origin_type text NOT NULL CHECK (origin_type IN ('own', 'licensed', 'other')),
  source_url text,
  credit text,
  rights_reference text,
  moderation_status text NOT NULL DEFAULT 'pending'
    CHECK (moderation_status IN ('pending', 'approved', 'rejected')),
  moderated_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  moderated_at timestamptz,
  is_cover boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (origin_type = 'own' OR rights_reference IS NOT NULL),
  CHECK ((moderation_status = 'pending' AND moderated_at IS NULL) OR
         (moderation_status <> 'pending' AND moderated_at IS NOT NULL))
);
CREATE UNIQUE INDEX recipe_images_one_cover_uq ON public.recipe_images (recipe_id) WHERE is_cover;

CREATE TABLE public.market_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id uuid NOT NULL REFERENCES public.markets (id) ON DELETE CASCADE,
  storage_path text NOT NULL UNIQUE,
  alt_text text NOT NULL CHECK (btrim(alt_text) <> ''),
  origin_type text NOT NULL CHECK (origin_type IN ('own', 'licensed', 'other')),
  source_url text,
  credit text,
  rights_reference text,
  moderation_status text NOT NULL DEFAULT 'pending'
    CHECK (moderation_status IN ('pending', 'approved', 'rejected')),
  moderated_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  moderated_at timestamptz,
  is_cover boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (origin_type = 'own' OR rights_reference IS NOT NULL),
  CHECK ((moderation_status = 'pending' AND moderated_at IS NULL) OR
         (moderation_status <> 'pending' AND moderated_at IS NOT NULL))
);
CREATE UNIQUE INDEX market_images_one_cover_uq ON public.market_images (market_id) WHERE is_cover;

CREATE INDEX restaurant_hours_parent_weekday_idx
  ON public.restaurant_hours (restaurant_id, weekday, sort_order);
CREATE INDEX market_hours_parent_weekday_idx ON public.market_hours (market_id, weekday, sort_order);
CREATE INDEX restaurant_contacts_public_idx
  ON public.restaurant_contacts (restaurant_id, sort_order) WHERE is_public;
CREATE INDEX market_contacts_public_idx
  ON public.market_contacts (market_id, sort_order) WHERE is_public;
CREATE INDEX restaurant_dish_images_parent_idx
  ON public.restaurant_dish_images (restaurant_dish_id, sort_order);
CREATE INDEX recipe_images_parent_idx ON public.recipe_images (recipe_id, sort_order);
CREATE INDEX market_images_parent_idx ON public.market_images (market_id, sort_order);

-- Client uploads remain blocked by Storage RLS until approved numeric limits
-- are configured. MIME allowlists are applied immediately.
INSERT INTO storage.buckets (id, name, public, allowed_mime_types)
VALUES
  ('catalog-staging', 'catalog-staging', false, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('catalog-public', 'catalog-public', true, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('review-media', 'review-media', false, ARRAY['image/jpeg', 'image/png', 'image/webp']);

COMMIT;
