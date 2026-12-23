BEGIN;

CREATE TABLE public.restaurants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (btrim(name) <> ''),
  slug text NOT NULL UNIQUE CHECK (btrim(slug) <> ''),
  description text NOT NULL CHECK (btrim(description) <> ''),
  address text,
  neighborhood text,
  city text,
  department text,
  location extensions.geography(Point, 4326),
  price_level smallint CHECK (price_level BETWEEN 1 AND 4),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (btrim(name) <> ''),
  slug text NOT NULL UNIQUE CHECK (btrim(slug) <> ''),
  description text NOT NULL CHECK (btrim(description) <> ''),
  prep_minutes integer CHECK (prep_minutes IS NULL OR prep_minutes >= 0),
  cook_minutes integer CHECK (cook_minutes IS NULL OR cook_minutes >= 0),
  difficulty text CHECK (difficulty IS NULL OR difficulty IN ('easy', 'medium', 'hard')),
  servings integer CHECK (servings IS NULL OR servings > 0),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.markets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (btrim(name) <> ''),
  slug text NOT NULL UNIQUE CHECK (btrim(slug) <> ''),
  description text NOT NULL CHECK (btrim(description) <> ''),
  address text,
  neighborhood text,
  city text,
  department text,
  location extensions.geography(Point, 4326),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX restaurants_location_gist_idx ON public.restaurants USING gist (location);
CREATE INDEX markets_location_gist_idx ON public.markets USING gist (location);
CREATE INDEX restaurants_status_name_idx ON public.restaurants (status, name);
CREATE INDEX recipes_status_name_idx ON public.recipes (status, name);
CREATE INDEX markets_status_name_idx ON public.markets (status, name);

COMMENT ON COLUMN public.restaurants.location IS
  'PostGIS geography(Point,4326); coordinates are WGS84 and points use longitude, latitude order.';
COMMENT ON COLUMN public.markets.location IS
  'PostGIS geography(Point,4326); coordinates are WGS84 and points use longitude, latitude order.';

COMMIT;
