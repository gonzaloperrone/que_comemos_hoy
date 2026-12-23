BEGIN;

CREATE TABLE public.restaurant_dishes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants (id) ON DELETE CASCADE,
  dish_id uuid NOT NULL REFERENCES public.dishes (id) ON DELETE RESTRICT,
  description text,
  is_available boolean,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT restaurant_dishes_restaurant_dish_uq UNIQUE (restaurant_id, dish_id)
);

CREATE TABLE public.market_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  market_id uuid NOT NULL REFERENCES public.markets (id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products (id) ON DELETE RESTRICT,
  availability boolean,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT market_products_market_product_uq UNIQUE (market_id, product_id)
);

CREATE TABLE public.recipe_ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES public.recipes (id) ON DELETE CASCADE,
  ingredient_id uuid NOT NULL REFERENCES public.ingredients (id) ON DELETE RESTRICT,
  quantity_value numeric(12, 4) CHECK (quantity_value IS NULL OR quantity_value >= 0),
  quantity_text text,
  unit text,
  sort_order integer NOT NULL CHECK (sort_order >= 0),
  CONSTRAINT recipe_ingredients_quantity_xor CHECK (quantity_value IS NULL OR quantity_text IS NULL),
  CONSTRAINT recipe_ingredients_recipe_ingredient_uq UNIQUE (recipe_id, ingredient_id),
  CONSTRAINT recipe_ingredients_recipe_order_uq UNIQUE (recipe_id, sort_order)
);

CREATE TABLE public.recipe_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES public.recipes (id) ON DELETE CASCADE,
  step_number integer NOT NULL CHECK (step_number > 0),
  instruction text NOT NULL CHECK (btrim(instruction) <> ''),
  CONSTRAINT recipe_steps_order_uq UNIQUE (recipe_id, step_number)
);

CREATE TABLE public.restaurant_dish_ingredients (
  restaurant_dish_id uuid NOT NULL REFERENCES public.restaurant_dishes (id) ON DELETE CASCADE,
  ingredient_id uuid NOT NULL REFERENCES public.ingredients (id) ON DELETE RESTRICT,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  PRIMARY KEY (restaurant_dish_id, ingredient_id)
);

CREATE TABLE public.recipe_dishes (
  recipe_id uuid NOT NULL REFERENCES public.recipes (id) ON DELETE CASCADE,
  dish_id uuid NOT NULL REFERENCES public.dishes (id) ON DELETE RESTRICT,
  relation_type text,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  PRIMARY KEY (recipe_id, dish_id)
);

CREATE TABLE public.product_ingredients (
  product_id uuid NOT NULL REFERENCES public.products (id) ON DELETE CASCADE,
  ingredient_id uuid NOT NULL REFERENCES public.ingredients (id) ON DELETE RESTRICT,
  match_type text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified')),
  verified_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  verified_at timestamptz,
  PRIMARY KEY (product_id, ingredient_id),
  CONSTRAINT product_ingredients_verification_consistent CHECK (
    (status = 'pending' AND verified_at IS NULL) OR
    (status = 'verified' AND verified_at IS NOT NULL)
  )
);

-- Explicit category bridges guarantee real FKs and enforce the category scope.
CREATE TABLE public.restaurant_categories (
  restaurant_id uuid NOT NULL REFERENCES public.restaurants (id) ON DELETE CASCADE,
  category_id uuid NOT NULL,
  scope text NOT NULL DEFAULT 'restaurant' CHECK (scope = 'restaurant'),
  is_primary boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  PRIMARY KEY (restaurant_id, category_id),
  FOREIGN KEY (category_id, scope) REFERENCES public.categories (id, scope) ON DELETE RESTRICT
);
CREATE UNIQUE INDEX restaurant_categories_one_primary_uq
  ON public.restaurant_categories (restaurant_id) WHERE is_primary;

CREATE TABLE public.dish_categories (
  dish_id uuid NOT NULL REFERENCES public.dishes (id) ON DELETE CASCADE,
  category_id uuid NOT NULL,
  scope text NOT NULL DEFAULT 'dish' CHECK (scope = 'dish'),
  is_primary boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  PRIMARY KEY (dish_id, category_id),
  FOREIGN KEY (category_id, scope) REFERENCES public.categories (id, scope) ON DELETE RESTRICT
);
CREATE UNIQUE INDEX dish_categories_one_primary_uq
  ON public.dish_categories (dish_id) WHERE is_primary;

CREATE TABLE public.recipe_categories (
  recipe_id uuid NOT NULL REFERENCES public.recipes (id) ON DELETE CASCADE,
  category_id uuid NOT NULL,
  scope text NOT NULL DEFAULT 'recipe' CHECK (scope = 'recipe'),
  is_primary boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  PRIMARY KEY (recipe_id, category_id),
  FOREIGN KEY (category_id, scope) REFERENCES public.categories (id, scope) ON DELETE RESTRICT
);
CREATE UNIQUE INDEX recipe_categories_one_primary_uq
  ON public.recipe_categories (recipe_id) WHERE is_primary;

CREATE TABLE public.market_categories (
  market_id uuid NOT NULL REFERENCES public.markets (id) ON DELETE CASCADE,
  category_id uuid NOT NULL,
  scope text NOT NULL DEFAULT 'market' CHECK (scope = 'market'),
  is_primary boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  PRIMARY KEY (market_id, category_id),
  FOREIGN KEY (category_id, scope) REFERENCES public.categories (id, scope) ON DELETE RESTRICT
);
CREATE UNIQUE INDEX market_categories_one_primary_uq
  ON public.market_categories (market_id) WHERE is_primary;

CREATE TABLE public.product_categories (
  product_id uuid NOT NULL REFERENCES public.products (id) ON DELETE CASCADE,
  category_id uuid NOT NULL,
  scope text NOT NULL DEFAULT 'product' CHECK (scope = 'product'),
  is_primary boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  PRIMARY KEY (product_id, category_id),
  FOREIGN KEY (category_id, scope) REFERENCES public.categories (id, scope) ON DELETE RESTRICT
);
CREATE UNIQUE INDEX product_categories_one_primary_uq
  ON public.product_categories (product_id) WHERE is_primary;

CREATE TABLE public.restaurant_tags (
  restaurant_id uuid NOT NULL REFERENCES public.restaurants (id) ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES public.tags (id) ON DELETE RESTRICT,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  PRIMARY KEY (restaurant_id, tag_id)
);
CREATE TABLE public.recipe_tags (
  recipe_id uuid NOT NULL REFERENCES public.recipes (id) ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES public.tags (id) ON DELETE RESTRICT,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  PRIMARY KEY (recipe_id, tag_id)
);
CREATE TABLE public.market_tags (
  market_id uuid NOT NULL REFERENCES public.markets (id) ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES public.tags (id) ON DELETE RESTRICT,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  PRIMARY KEY (market_id, tag_id)
);

CREATE INDEX restaurant_dishes_dish_idx ON public.restaurant_dishes (dish_id);
CREATE INDEX market_products_product_idx ON public.market_products (product_id);
CREATE INDEX recipe_ingredients_ingredient_idx ON public.recipe_ingredients (ingredient_id);
CREATE INDEX recipe_dishes_dish_idx ON public.recipe_dishes (dish_id);
CREATE INDEX restaurant_dish_ingredients_ingredient_idx
  ON public.restaurant_dish_ingredients (ingredient_id);
CREATE INDEX product_ingredients_ingredient_verified_idx
  ON public.product_ingredients (ingredient_id) WHERE status = 'verified';
CREATE INDEX restaurant_categories_category_idx ON public.restaurant_categories (category_id);
CREATE INDEX dish_categories_category_idx ON public.dish_categories (category_id);
CREATE INDEX recipe_categories_category_idx ON public.recipe_categories (category_id);
CREATE INDEX market_categories_category_idx ON public.market_categories (category_id);
CREATE INDEX product_categories_category_idx ON public.product_categories (category_id);
CREATE INDEX restaurant_tags_tag_idx ON public.restaurant_tags (tag_id);
CREATE INDEX recipe_tags_tag_idx ON public.recipe_tags (tag_id);
CREATE INDEX market_tags_tag_idx ON public.market_tags (tag_id);

COMMIT;
