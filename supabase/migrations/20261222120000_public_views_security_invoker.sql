BEGIN;

-- SECURITY INVOKER makes grants and RLS on the underlying relations apply.
-- Keep the public projection narrow: this helper returns only a display name
-- and avatar for an already-published review, never the profile/user key.
CREATE OR REPLACE FUNCTION public.public_review_author(target_review_id uuid)
RETURNS TABLE (display_name text, avatar_path text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
  SELECT profile.display_name, profile.avatar_path
    FROM (
      SELECT review.user_id
        FROM public.reviews AS review
        JOIN public.restaurants AS restaurant ON restaurant.id = review.restaurant_id
       WHERE review.id = target_review_id
         AND review.status = 'published'
         AND review.deleted_at IS NULL
         AND restaurant.status = 'published'
    ) AS visible_review
    LEFT JOIN public.public_profiles AS profile ON profile.user_id = visible_review.user_id;
$function$;

REVOKE ALL ON FUNCTION public.public_review_author(uuid)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.public_review_author(uuid) TO anon, authenticated;

-- Preserve the public_reviews column contract while avoiding a grant on
-- public_profiles.user_id, which would expose the user-to-profile mapping.
CREATE OR REPLACE VIEW public.public_reviews AS
SELECT review.id AS review_key,
       restaurant.slug AS restaurant_slug,
       restaurant.name AS restaurant_name,
       review.rating,
       review.body,
       review.created_at,
       author.display_name,
       author.avatar_path
  FROM public.reviews AS review
  JOIN public.restaurants AS restaurant ON restaurant.id = review.restaurant_id
  LEFT JOIN LATERAL public.public_review_author(review.id) AS author ON true
 WHERE review.status = 'published'
   AND review.deleted_at IS NULL
   AND restaurant.status = 'published';

ALTER VIEW public.public_reviews
  SET (security_invoker = true, security_barrier = true);

-- The invoker must be able to read only the columns used by the public review
-- projection. RLS still limits anon to published reviews; authenticated users
-- retain the already documented owner/admin visibility on the base table.
GRANT SELECT (id, restaurant_id, rating, body, status, created_at, deleted_at)
  ON public.reviews TO anon;

-- Price views must see underlying price rows through RLS. These column grants
-- omit actor/audit fields; the added policies below expose only the current
-- published observation, never historical rows.
-- 0009 granted table-level SELECT to authenticated for administrative access.
-- Remove that broad grant so the new public-row policy cannot expose actor or
-- withdrawal metadata; retain INSERT/UPDATE and grant the view's columns only.
REVOKE SELECT ON public.market_product_prices, public.restaurant_dish_prices
  FROM authenticated;
GRANT SELECT (id, market_product_id, amount, currency, observed_at, sale_quantity,
              sale_unit, source_label, source_url, published_at, status)
  ON public.market_product_prices TO anon, authenticated;
GRANT SELECT (id, restaurant_dish_id, amount, currency, observed_at, unit,
              source_label, source_url, published_at, status)
  ON public.restaurant_dish_prices TO anon, authenticated;

CREATE FUNCTION public.can_read_current_market_product_price(target_price_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
  SELECT EXISTS (
    SELECT 1
      FROM public.market_product_prices AS price
      JOIN public.market_products AS market_product
        ON market_product.id = price.market_product_id
      JOIN public.markets AS market ON market.id = market_product.market_id
     WHERE price.id = target_price_id
       AND price.published_at IS NOT NULL
       AND price.status = 'published'
       AND market_product.availability IS TRUE
       AND market.status = 'published'
       AND NOT EXISTS (
         SELECT 1
           FROM public.market_product_prices AS newer
          WHERE newer.market_product_id = price.market_product_id
            AND newer.published_at IS NOT NULL
            AND (newer.published_at, newer.recorded_at, newer.id) >
                (price.published_at, price.recorded_at, price.id)
       )
  );
$function$;

CREATE FUNCTION public.can_read_current_restaurant_dish_price(target_price_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
  SELECT EXISTS (
    SELECT 1
      FROM public.restaurant_dish_prices AS price
      JOIN public.restaurant_dishes AS restaurant_dish
        ON restaurant_dish.id = price.restaurant_dish_id
      JOIN public.restaurants AS restaurant
        ON restaurant.id = restaurant_dish.restaurant_id
      JOIN public.dishes AS dish ON dish.id = restaurant_dish.dish_id
     WHERE price.id = target_price_id
       AND price.published_at IS NOT NULL
       AND price.status = 'published'
       AND restaurant_dish.is_available IS TRUE
       AND restaurant.status = 'published'
       AND dish.status = 'published'
       AND NOT EXISTS (
         SELECT 1
           FROM public.restaurant_dish_prices AS newer
          WHERE newer.restaurant_dish_id = price.restaurant_dish_id
            AND newer.published_at IS NOT NULL
            AND (newer.published_at, newer.recorded_at, newer.id) >
                (price.published_at, price.recorded_at, price.id)
       )
  );
$function$;

-- Recreate both price views with explicit source columns. The helper performs
-- the original three-key publication ordering as its owner, so the invoker
-- never needs SELECT on recorded_at (audit metadata) or any price.* expansion.
CREATE OR REPLACE VIEW public.current_market_product_prices AS
WITH current_prices AS (
  SELECT price.id,
         price.market_product_id,
         price.amount,
         price.currency,
         price.observed_at,
         price.sale_quantity,
         price.sale_unit,
         price.source_label,
         price.source_url,
         price.published_at,
         price.status
    FROM public.market_product_prices AS price
   WHERE price.published_at IS NOT NULL
     AND price.status = 'published'
     AND public.can_read_current_market_product_price(price.id)
)
SELECT market.slug AS market_slug,
       market.name AS market_name,
       product.slug AS product_slug,
       product.name AS product_name,
       current_prices.amount,
       current_prices.currency,
       current_prices.observed_at,
       current_prices.sale_quantity,
       current_prices.sale_unit,
       current_prices.source_label,
       current_prices.source_url,
       current_prices.published_at
  FROM current_prices
  JOIN public.market_products AS market_product ON market_product.id = current_prices.market_product_id
  JOIN public.markets AS market ON market.id = market_product.market_id
  JOIN public.products AS product ON product.id = market_product.product_id
 WHERE market.status = 'published'
   AND market_product.availability IS TRUE;

CREATE OR REPLACE VIEW public.current_restaurant_dish_prices AS
WITH current_prices AS (
  SELECT price.id,
         price.restaurant_dish_id,
         price.amount,
         price.currency,
         price.observed_at,
         price.unit,
         price.source_label,
         price.source_url,
         price.published_at,
         price.status
    FROM public.restaurant_dish_prices AS price
   WHERE price.published_at IS NOT NULL
     AND price.status = 'published'
     AND public.can_read_current_restaurant_dish_price(price.id)
)
SELECT restaurant.slug AS restaurant_slug,
       restaurant.name AS restaurant_name,
       dish.slug AS dish_slug,
       dish.name AS dish_name,
       current_prices.amount,
       current_prices.currency,
       current_prices.observed_at,
       current_prices.unit,
       current_prices.source_label,
       current_prices.source_url,
       current_prices.published_at
  FROM current_prices
  JOIN public.restaurant_dishes AS restaurant_dish ON restaurant_dish.id = current_prices.restaurant_dish_id
  JOIN public.restaurants AS restaurant ON restaurant.id = restaurant_dish.restaurant_id
  JOIN public.dishes AS dish ON dish.id = restaurant_dish.dish_id
 WHERE restaurant.status = 'published'
   AND dish.status = 'published'
   AND restaurant_dish.is_available IS TRUE;

ALTER VIEW public.current_market_product_prices
  SET (security_invoker = true, security_barrier = true);
ALTER VIEW public.current_restaurant_dish_prices
  SET (security_invoker = true, security_barrier = true);

REVOKE ALL ON FUNCTION public.can_read_current_market_product_price(uuid)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.can_read_current_restaurant_dish_price(uuid)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_read_current_market_product_price(uuid)
  TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.can_read_current_restaurant_dish_price(uuid)
  TO anon, authenticated;

-- Keep the existing admin_manage policies. These additive SELECT policies
-- admit only the exact latest published price and do not make history public.
CREATE POLICY current_public_price_read ON public.market_product_prices
  FOR SELECT TO anon, authenticated
  USING (public.can_read_current_market_product_price(id));
CREATE POLICY current_public_price_read ON public.restaurant_dish_prices
  FOR SELECT TO anon, authenticated
  USING (public.can_read_current_restaurant_dish_price(id));

COMMIT;
