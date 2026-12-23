BEGIN;

-- Controlled unit catalog intentionally starts empty: a market price cannot
-- be published until the approved unit list is configured.
CREATE TABLE public.market_sale_units (
  code text PRIMARY KEY CHECK (code ~ '^[a-z][a-z0-9_]{0,31}$'),
  display_name text NOT NULL CHECK (btrim(display_name) <> ''),
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.market_product_prices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  market_product_id uuid NOT NULL REFERENCES public.market_products (id) ON DELETE RESTRICT,
  amount numeric(12, 2) NOT NULL CHECK (amount >= 0),
  currency text NOT NULL DEFAULT 'UYU' CHECK (currency ~ '^[A-Z]{3}$'),
  observed_at date NOT NULL,
  sale_quantity numeric(12, 4),
  sale_unit text REFERENCES public.market_sale_units (code) ON DELETE RESTRICT,
  source_label text,
  source_url text,
  recorded_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'withdrawn')),
  recorded_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  withdrawn_at timestamptz,
  withdrawn_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  CHECK (sale_quantity IS NULL OR sale_quantity > 0),
  CHECK (source_url IS NULL OR source_url ~ '^https://'),
  CHECK (
    (status = 'draft' AND published_at IS NULL AND withdrawn_at IS NULL) OR
    (status = 'published' AND published_at IS NOT NULL AND withdrawn_at IS NULL
      AND sale_quantity IS NOT NULL AND sale_unit IS NOT NULL AND recorded_by IS NOT NULL) OR
    (status = 'withdrawn' AND published_at IS NOT NULL AND withdrawn_at IS NOT NULL)
  )
);

CREATE TABLE public.restaurant_dish_prices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_dish_id uuid NOT NULL REFERENCES public.restaurant_dishes (id) ON DELETE RESTRICT,
  amount numeric(12, 2) NOT NULL CHECK (amount >= 0),
  currency text NOT NULL DEFAULT 'UYU' CHECK (currency ~ '^[A-Z]{3}$'),
  observed_at date NOT NULL,
  unit text,
  source_label text,
  source_url text,
  recorded_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'withdrawn')),
  recorded_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  withdrawn_at timestamptz,
  withdrawn_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  CHECK (source_url IS NULL OR source_url ~ '^https://'),
  CHECK (
    (status = 'draft' AND published_at IS NULL AND withdrawn_at IS NULL) OR
    (status = 'published' AND published_at IS NOT NULL AND withdrawn_at IS NULL
      AND recorded_by IS NOT NULL) OR
    (status = 'withdrawn' AND published_at IS NOT NULL AND withdrawn_at IS NOT NULL)
  )
);

CREATE TABLE public.recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants (id) ON DELETE RESTRICT,
  title text NOT NULL CHECK (btrim(title) <> ''),
  editorial_text text NOT NULL CHECK (btrim(editorial_text) <> ''),
  visited_at date,
  published_at timestamptz,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'withdrawn')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((status = 'published' AND published_at IS NOT NULL) OR
         (status <> 'published'))
);

CREATE INDEX market_product_prices_history_idx
  ON public.market_product_prices (market_product_id, published_at DESC, recorded_at DESC, id DESC)
  WHERE published_at IS NOT NULL;
CREATE INDEX restaurant_dish_prices_history_idx
  ON public.restaurant_dish_prices (restaurant_dish_id, published_at DESC, recorded_at DESC, id DESC)
  WHERE published_at IS NOT NULL;
CREATE INDEX market_product_prices_status_idx ON public.market_product_prices (status);
CREATE INDEX restaurant_dish_prices_status_idx ON public.restaurant_dish_prices (status);
CREATE INDEX recommendations_published_idx
  ON public.recommendations (published_at DESC) WHERE status = 'published';

-- Rank all rows that were ever published, including ones later withdrawn.
-- Filtering withdrawn rows before ranking would incorrectly resurrect an old price.
CREATE VIEW public.current_market_product_prices
WITH (security_barrier = true)
AS
WITH ranked AS (
  SELECT price.*,
         row_number() OVER (
           PARTITION BY price.market_product_id
           ORDER BY price.published_at DESC, price.recorded_at DESC, price.id DESC
         ) AS publication_rank
    FROM public.market_product_prices AS price
   WHERE price.published_at IS NOT NULL
)
SELECT market.slug AS market_slug,
       market.name AS market_name,
       product.slug AS product_slug,
       product.name AS product_name,
       ranked.amount,
       ranked.currency,
       ranked.observed_at,
       ranked.sale_quantity,
       ranked.sale_unit,
       ranked.source_label,
       ranked.source_url,
       ranked.published_at
  FROM ranked
  JOIN public.market_products AS market_product ON market_product.id = ranked.market_product_id
  JOIN public.markets AS market ON market.id = market_product.market_id
  JOIN public.products AS product ON product.id = market_product.product_id
 WHERE ranked.publication_rank = 1
   AND ranked.status = 'published'
   AND market.status = 'published'
   AND market_product.availability IS TRUE;

CREATE VIEW public.current_restaurant_dish_prices
WITH (security_barrier = true)
AS
WITH ranked AS (
  SELECT price.*,
         row_number() OVER (
           PARTITION BY price.restaurant_dish_id
           ORDER BY price.published_at DESC, price.recorded_at DESC, price.id DESC
         ) AS publication_rank
    FROM public.restaurant_dish_prices AS price
   WHERE price.published_at IS NOT NULL
)
SELECT restaurant.slug AS restaurant_slug,
       restaurant.name AS restaurant_name,
       dish.slug AS dish_slug,
       dish.name AS dish_name,
       ranked.amount,
       ranked.currency,
       ranked.observed_at,
       ranked.unit,
       ranked.source_label,
       ranked.source_url,
       ranked.published_at
  FROM ranked
  JOIN public.restaurant_dishes AS restaurant_dish ON restaurant_dish.id = ranked.restaurant_dish_id
  JOIN public.restaurants AS restaurant ON restaurant.id = restaurant_dish.restaurant_id
  JOIN public.dishes AS dish ON dish.id = restaurant_dish.dish_id
 WHERE ranked.publication_rank = 1
   AND ranked.status = 'published'
   AND restaurant.status = 'published'
   AND dish.status = 'published'
   AND restaurant_dish.is_available IS TRUE;

COMMENT ON VIEW public.current_market_product_prices IS
  'Security-barrier projection. Base history is not granted to public roles. A withdrawn latest publication yields no current row; older prices are never selected as fallback.';
COMMENT ON VIEW public.current_restaurant_dish_prices IS
  'Security-barrier projection. Base history is not granted to public roles. A withdrawn latest publication yields no current row; older prices are never selected as fallback.';

COMMIT;
