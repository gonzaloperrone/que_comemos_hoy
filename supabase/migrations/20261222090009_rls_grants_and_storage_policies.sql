BEGIN;

-- Enable RLS only on Qué comemos hoy tables; Supabase-managed tables are not changed here.
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dishes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.markets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_dishes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_dish_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_dishes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dish_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_dish_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_sale_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.market_product_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_dish_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_dishes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.storage_cleanup_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_private.runtime_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_private.abuse_events ENABLE ROW LEVEL SECURITY;

-- Clear only project-owned table/view ACLs, including default Supabase role grants.
REVOKE ALL PRIVILEGES ON TABLE
  public.profiles, public.public_profiles, public.user_roles, public.categories,
  public.tags, public.ingredients, public.dishes, public.products, public.restaurants,
  public.recipes, public.markets, public.restaurant_dishes, public.market_products,
  public.recipe_ingredients, public.recipe_steps, public.restaurant_dish_ingredients,
  public.recipe_dishes, public.product_ingredients, public.restaurant_categories,
  public.dish_categories, public.recipe_categories, public.market_categories,
  public.product_categories, public.restaurant_tags, public.recipe_tags, public.market_tags,
  public.restaurant_hours, public.market_hours, public.restaurant_contacts, public.market_contacts,
  public.restaurant_images, public.restaurant_dish_images, public.recipe_images, public.market_images,
  public.market_sale_units, public.market_product_prices, public.restaurant_dish_prices,
  public.recommendations, public.reviews, public.review_dishes, public.review_images,
  public.review_reports, public.favorites, public.admin_audit_log, public.storage_cleanup_jobs,
  public.current_market_product_prices, public.current_restaurant_dish_prices, public.public_reviews
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL PRIVILEGES ON TABLE app_private.runtime_limits, app_private.abuse_events
  FROM PUBLIC, anon, authenticated, service_role;
GRANT USAGE ON SCHEMA app_private TO service_role;
GRANT SELECT, UPDATE ON TABLE app_private.runtime_limits TO service_role;
GRANT SELECT, UPDATE ON TABLE public.storage_cleanup_jobs TO service_role;

-- Safe public catalog reads. Every row policy excludes drafts and archived records.
GRANT SELECT ON public.categories, public.tags, public.ingredients,
  public.dishes, public.products, public.restaurants, public.recipes, public.markets,
  public.restaurant_categories, public.dish_categories, public.recipe_categories,
  public.market_categories, public.product_categories, public.restaurant_tags,
  public.recipe_tags, public.market_tags, public.restaurant_dishes, public.market_products,
  public.recipe_ingredients, public.recipe_steps, public.restaurant_dish_ingredients,
  public.recipe_dishes, public.product_ingredients, public.restaurant_hours, public.market_hours,
  public.restaurant_contacts, public.market_contacts, public.restaurant_images,
  public.restaurant_dish_images, public.recipe_images, public.market_images,
  public.recommendations, public.market_sale_units, public.review_dishes TO anon, authenticated;

GRANT SELECT (display_name, avatar_path) ON public.public_profiles TO anon;
GRANT SELECT (display_name, avatar_path), INSERT (user_id, display_name, avatar_path),
  UPDATE (display_name, avatar_path) ON public.public_profiles TO authenticated;
GRANT SELECT ON public.profiles, public.user_roles TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.favorites TO authenticated;
GRANT SELECT ON public.review_reports, public.admin_audit_log TO authenticated;
GRANT SELECT (id, restaurant_id, rating, body, status, created_at, moderated_at, deleted_at)
  ON public.reviews TO authenticated;
GRANT SELECT (id, review_id, storage_path, alt_text, moderation_status, sort_order, created_at, deleted_at)
  ON public.review_images TO anon, authenticated;
GRANT SELECT ON public.public_reviews TO anon, authenticated;

-- Admin content writes are guarded twice: RLS here and publication validation triggers in 0008.
DO $block$
DECLARE relation_name text;
BEGIN
  FOREACH relation_name IN ARRAY ARRAY[
    'categories', 'tags', 'ingredients', 'dishes', 'products', 'restaurants', 'recipes', 'markets',
    'restaurant_categories', 'dish_categories', 'recipe_categories', 'market_categories', 'product_categories',
    'restaurant_tags', 'recipe_tags', 'market_tags', 'restaurant_dishes', 'market_products',
    'recipe_ingredients', 'recipe_steps', 'restaurant_dish_ingredients', 'recipe_dishes', 'product_ingredients',
    'restaurant_hours', 'market_hours', 'restaurant_contacts', 'market_contacts', 'restaurant_images',
    'restaurant_dish_images', 'recipe_images', 'market_images', 'recommendations'
  ] LOOP
    EXECUTE format('GRANT INSERT, UPDATE ON public.%I TO authenticated', relation_name);
    EXECUTE format('CREATE POLICY admin_manage ON public.%I FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())', relation_name);
  END LOOP;
  FOREACH relation_name IN ARRAY ARRAY[
    'categories', 'tags', 'ingredients', 'restaurant_dishes', 'market_products',
    'recipe_ingredients', 'recipe_steps', 'restaurant_dish_ingredients', 'recipe_dishes',
    'product_ingredients', 'restaurant_categories', 'dish_categories', 'recipe_categories',
    'market_categories', 'product_categories', 'restaurant_tags', 'recipe_tags', 'market_tags',
    'restaurant_hours', 'market_hours', 'restaurant_contacts', 'market_contacts',
    'restaurant_images', 'restaurant_dish_images', 'recipe_images', 'market_images'
  ] LOOP
    EXECUTE format('GRANT DELETE ON public.%I TO authenticated', relation_name);
  END LOOP;
END;
$block$;

GRANT SELECT, INSERT, UPDATE ON public.market_product_prices, public.restaurant_dish_prices,
  public.market_sale_units TO authenticated;
CREATE POLICY admin_manage ON public.market_product_prices
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY admin_manage ON public.restaurant_dish_prices
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY admin_manage ON public.market_sale_units
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY profiles_read_self ON public.profiles
  FOR SELECT TO authenticated USING (id = (SELECT auth.uid()));
CREATE POLICY profiles_update_self ON public.profiles
  FOR UPDATE TO authenticated USING (id = (SELECT auth.uid())) WITH CHECK (id = (SELECT auth.uid()));
CREATE POLICY public_profiles_read ON public.public_profiles
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY public_profiles_insert_self ON public.public_profiles
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY public_profiles_update_self ON public.public_profiles
  FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY roles_read_self_or_admin ON public.user_roles
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()) OR public.is_admin());

CREATE POLICY categories_read_active ON public.categories
  FOR SELECT TO anon, authenticated USING (is_active OR public.is_admin());
CREATE POLICY tags_read_active ON public.tags
  FOR SELECT TO anon, authenticated USING (is_active OR public.is_admin());
CREATE POLICY ingredients_read_catalog ON public.ingredients
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY dishes_read_published ON public.dishes
  FOR SELECT TO anon, authenticated USING (status = 'published' OR public.is_admin());
CREATE POLICY products_read_available ON public.products
  FOR SELECT TO anon, authenticated USING (
    public.is_admin() OR EXISTS (SELECT 1 FROM public.market_products mp
      JOIN public.markets m ON m.id = mp.market_id
      WHERE mp.product_id = products.id AND mp.availability IS TRUE AND m.status = 'published')
  );
CREATE POLICY restaurants_read_published ON public.restaurants
  FOR SELECT TO anon, authenticated USING (status = 'published' OR public.is_admin());
CREATE POLICY recipes_read_published ON public.recipes
  FOR SELECT TO anon, authenticated USING (status = 'published' OR public.is_admin());
CREATE POLICY markets_read_published ON public.markets
  FOR SELECT TO anon, authenticated USING (status = 'published' OR public.is_admin());

CREATE POLICY restaurant_categories_read ON public.restaurant_categories
  FOR SELECT TO anon, authenticated USING (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.restaurants parent WHERE parent.id = restaurant_id AND parent.status = 'published'));
CREATE POLICY dish_categories_read ON public.dish_categories
  FOR SELECT TO anon, authenticated USING (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.dishes parent WHERE parent.id = dish_id AND parent.status = 'published'));
CREATE POLICY recipe_categories_read ON public.recipe_categories
  FOR SELECT TO anon, authenticated USING (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.recipes parent WHERE parent.id = recipe_id AND parent.status = 'published'));
CREATE POLICY market_categories_read ON public.market_categories
  FOR SELECT TO anon, authenticated USING (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.markets parent WHERE parent.id = market_id AND parent.status = 'published'));
CREATE POLICY product_categories_read ON public.product_categories
  FOR SELECT TO anon, authenticated USING (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.market_products mp JOIN public.markets market ON market.id = mp.market_id
     WHERE mp.product_id = product_categories.product_id AND mp.availability IS TRUE AND market.status = 'published'));
CREATE POLICY restaurant_tags_read ON public.restaurant_tags
  FOR SELECT TO anon, authenticated USING (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.restaurants parent WHERE parent.id = restaurant_id AND parent.status = 'published'));
CREATE POLICY recipe_tags_read ON public.recipe_tags
  FOR SELECT TO anon, authenticated USING (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.recipes parent WHERE parent.id = recipe_id AND parent.status = 'published'));
CREATE POLICY market_tags_read ON public.market_tags
  FOR SELECT TO anon, authenticated USING (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.markets parent WHERE parent.id = market_id AND parent.status = 'published'));
CREATE POLICY restaurant_dishes_read ON public.restaurant_dishes
  FOR SELECT TO anon, authenticated USING (public.is_admin() OR
    (is_available IS TRUE AND EXISTS (SELECT 1 FROM public.restaurants parent
      WHERE parent.id = restaurant_id AND parent.status = 'published') AND
     EXISTS (SELECT 1 FROM public.dishes dish WHERE dish.id = dish_id AND dish.status = 'published')));
CREATE POLICY market_products_read ON public.market_products
  FOR SELECT TO anon, authenticated USING (public.is_admin() OR
    (availability IS TRUE AND EXISTS (SELECT 1 FROM public.markets parent
      WHERE parent.id = market_id AND parent.status = 'published')));
CREATE POLICY recipe_ingredients_read ON public.recipe_ingredients
  FOR SELECT TO anon, authenticated USING (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.recipes parent WHERE parent.id = recipe_id AND parent.status = 'published'));
CREATE POLICY recipe_steps_read ON public.recipe_steps
  FOR SELECT TO anon, authenticated USING (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.recipes parent WHERE parent.id = recipe_id AND parent.status = 'published'));
CREATE POLICY restaurant_dish_ingredients_read ON public.restaurant_dish_ingredients
  FOR SELECT TO anon, authenticated USING (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.restaurant_dishes rd JOIN public.restaurants parent ON parent.id = rd.restaurant_id
      JOIN public.dishes dish ON dish.id = rd.dish_id
     WHERE rd.id = restaurant_dish_id AND rd.is_available IS TRUE
       AND parent.status = 'published' AND dish.status = 'published'));
CREATE POLICY recipe_dishes_read ON public.recipe_dishes
  FOR SELECT TO anon, authenticated USING (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.recipes parent WHERE parent.id = recipe_id AND parent.status = 'published'));
CREATE POLICY product_ingredients_read_verified ON public.product_ingredients
  FOR SELECT TO anon, authenticated USING (public.is_admin() OR (status = 'verified' AND EXISTS (
    SELECT 1 FROM public.market_products mp JOIN public.markets market ON market.id = mp.market_id
     WHERE mp.product_id = product_ingredients.product_id AND mp.availability IS TRUE AND market.status = 'published')));

CREATE POLICY restaurant_hours_read ON public.restaurant_hours
  FOR SELECT TO anon, authenticated USING (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.restaurants parent WHERE parent.id = restaurant_id AND parent.status = 'published'));
CREATE POLICY market_hours_read ON public.market_hours
  FOR SELECT TO anon, authenticated USING (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.markets parent WHERE parent.id = market_id AND parent.status = 'published'));
CREATE POLICY restaurant_contacts_read ON public.restaurant_contacts
  FOR SELECT TO anon, authenticated USING (public.is_admin() OR (is_public AND EXISTS (
    SELECT 1 FROM public.restaurants parent WHERE parent.id = restaurant_id AND parent.status = 'published')));
CREATE POLICY market_contacts_read ON public.market_contacts
  FOR SELECT TO anon, authenticated USING (public.is_admin() OR (is_public AND EXISTS (
    SELECT 1 FROM public.markets parent WHERE parent.id = market_id AND parent.status = 'published')));
CREATE POLICY restaurant_images_read ON public.restaurant_images
  FOR SELECT TO anon, authenticated USING (moderation_status = 'approved' AND (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.restaurants parent WHERE parent.id = restaurant_id AND parent.status = 'published')));
CREATE POLICY restaurant_dish_images_read ON public.restaurant_dish_images
  FOR SELECT TO anon, authenticated USING (moderation_status = 'approved' AND (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.restaurant_dishes rd JOIN public.restaurants parent ON parent.id = rd.restaurant_id
     WHERE rd.id = restaurant_dish_id AND rd.is_available IS TRUE AND parent.status = 'published')));
CREATE POLICY recipe_images_read ON public.recipe_images
  FOR SELECT TO anon, authenticated USING (moderation_status = 'approved' AND (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.recipes parent WHERE parent.id = recipe_id AND parent.status = 'published')));
CREATE POLICY market_images_read ON public.market_images
  FOR SELECT TO anon, authenticated USING (moderation_status = 'approved' AND (public.is_admin() OR EXISTS (
    SELECT 1 FROM public.markets parent WHERE parent.id = market_id AND parent.status = 'published')));
CREATE POLICY recommendations_read_published ON public.recommendations
  FOR SELECT TO anon, authenticated USING (status = 'published' OR public.is_admin());
CREATE POLICY market_sale_units_read_active ON public.market_sale_units
  FOR SELECT TO anon, authenticated USING (is_active OR public.is_admin());

-- Historical prices are private; only safe current-price views are readable by the public.
GRANT SELECT ON public.current_market_product_prices, public.current_restaurant_dish_prices TO anon, authenticated;
CREATE POLICY reviews_read_public_or_self ON public.reviews
  FOR SELECT TO anon, authenticated USING (
    (status = 'published' AND deleted_at IS NULL) OR
    (auth.uid() IS NOT NULL AND user_id = (SELECT auth.uid()) AND deleted_at IS NULL) OR public.is_admin());
CREATE POLICY review_dishes_read_public_or_owner ON public.review_dishes
  FOR SELECT TO anon, authenticated USING (public.can_read_review(review_id));
CREATE POLICY review_images_read_public_or_owner ON public.review_images
  FOR SELECT TO anon, authenticated USING (public.can_read_review_photo(id));

CREATE POLICY favorites_read_own ON public.favorites
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY favorites_insert_own ON public.favorites
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()) AND (
    (restaurant_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND r.status = 'published')) OR
    (recipe_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.recipes r WHERE r.id = recipe_id AND r.status = 'published')) OR
    (market_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.markets m WHERE m.id = market_id AND m.status = 'published'))));
CREATE POLICY favorites_delete_own ON public.favorites
  FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY review_reports_read_own_or_admin ON public.review_reports
  FOR SELECT TO authenticated USING (reporter_user_id = (SELECT auth.uid()) OR public.is_admin());
CREATE POLICY admin_audit_read_admin ON public.admin_audit_log
  FOR SELECT TO authenticated USING (public.is_admin());

-- Privileged RPCs use service_role; catalog CRUD uses an authenticated admin session plus RLS.
-- Never ship the service_role key to a browser. SECURITY DEFINER RPCs validate actor IDs internally.
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.search_public_catalog(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.search_nearby_public_catalog(double precision, double precision, double precision, text, integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.can_read_review(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.can_read_review_photo(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.can_read_own_pending_review_photo_path(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_upload_own_pending_review_photo_path(text) TO authenticated;

GRANT EXECUTE ON FUNCTION public.assign_admin(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.submit_review(uuid, uuid, smallint, text, uuid[]) TO service_role;
GRANT EXECUTE ON FUNCTION public.delete_own_review(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.publish_review(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.reject_review(uuid, uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.withdraw_review(uuid, uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.submit_review_report(uuid, uuid, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.resolve_review_report(uuid, uuid, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.request_review_photo_upload(uuid, uuid, text, bigint, integer, integer, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.verify_review_photo_upload(uuid, text, bigint, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.reject_unverified_review_photo(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.approve_review_photo(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.reject_review_photo(uuid, uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.publish_review_photo(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.withdraw_review_photo(uuid, uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.publish_catalog_content(uuid, text, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.published_review_photo_path(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.prepare_account_deletion(uuid, uuid) TO service_role;

-- Supabase owns storage.objects; assert its existing RLS instead of changing its table ACL or RLS setting.
DO $storage_check$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_class relation
      JOIN pg_namespace namespace ON namespace.oid = relation.relnamespace
      WHERE namespace.nspname = 'storage' AND relation.relname = 'objects'
        AND relation.relrowsecurity) THEN
    RAISE EXCEPTION 'Supabase Storage debe tener RLS habilitado antes de instalar políticas de bucket';
  END IF;
END;
$storage_check$;

-- Review media is private. A user may upload only to their own reserved pending path.
-- Bucket-level byte caps are unset until product-approved limits are entered, so this policy denies uploads now.
CREATE POLICY review_media_upload_reserved_own ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'review-media'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND public.can_upload_own_pending_review_photo_path(name)
  );
CREATE POLICY review_media_read_own_pending ON storage.objects
  FOR SELECT TO authenticated USING (
    bucket_id = 'review-media' AND public.can_read_own_pending_review_photo_path(name)
  );
-- No direct client SELECT, UPDATE or DELETE policy exists for catalog-staging/catalog-public.
-- Public catalog objects are retrieved by their public URL; listing and mutation remain denied.

COMMIT;
