-- Destructive-path integration test with synthetic users only.
-- Run only after 20261223100000_account_deletion_guard.sql is installed.
-- Requires SQL Editor/postgres privileges. The transaction rolls all fixtures back.
-- Do not run the last-admin case on a database that already has an administrator;
-- the precondition below refuses to make any changes in that situation.
BEGIN;

DO $test$
DECLARE
  deleting_user_id uuid := gen_random_uuid();
  restaurant_id_value uuid;
  review_id_value uuid;
  photo_path_value text := 'account-deletion-test/' || gen_random_uuid()::text || '.webp';
  administrator_id uuid := gen_random_uuid();
BEGIN
  IF EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') THEN
    RAISE EXCEPTION 'Prueba de último administrador omitida: requiere una base aislada sin admins preexistentes';
  END IF;

  INSERT INTO public.restaurants (name, slug, description, status)
  VALUES ('Fixture de eliminación', 'account-deletion-' || gen_random_uuid()::text,
          'Contenido sintético temporal para una prueba transaccional.', 'draft')
  RETURNING id INTO restaurant_id_value;

  INSERT INTO auth.users (
    id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  ) VALUES (
    deleting_user_id, 'authenticated', 'authenticated',
    deleting_user_id::text || '@invalid.example', '', clock_timestamp(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"first_name":"Prueba","last_name":"Temporal"}'::jsonb,
    clock_timestamp(), clock_timestamp()
  );

  INSERT INTO public.reviews (restaurant_id, user_id, rating, body, status)
  VALUES (restaurant_id_value, deleting_user_id, 4, 'Texto temporal que debe anonimizarse.', 'pending')
  RETURNING id INTO review_id_value;

  INSERT INTO public.review_images (review_id, storage_path, alt_text, origin_type)
  VALUES (review_id_value, photo_path_value, 'Foto temporal', 'own');

  INSERT INTO public.favorites (user_id, restaurant_id)
  VALUES (deleting_user_id, restaurant_id_value);

  DELETE FROM auth.users WHERE id = deleting_user_id;

  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = deleting_user_id) OR
     EXISTS (SELECT 1 FROM public.public_profiles WHERE user_id = deleting_user_id) OR
     EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = deleting_user_id) OR
     EXISTS (SELECT 1 FROM public.favorites WHERE user_id = deleting_user_id) THEN
    RAISE EXCEPTION 'La baja dejó perfil, perfil público, rol o favoritos personales';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.reviews
     WHERE id = review_id_value AND user_id IS NULL AND rating IS NULL AND body IS NULL
       AND status = 'hidden' AND deleted_at IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'La reseña debe conservar solo metadatos y quedar oculta/anonimizada';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.review_images
     WHERE review_id = review_id_value AND storage_path IS NULL AND deleted_at IS NOT NULL
       AND alt_text IS NULL AND source_url IS NULL AND credit IS NULL AND rights_reference IS NULL
  ) OR NOT EXISTS (
    SELECT 1 FROM public.storage_cleanup_jobs
     WHERE bucket = 'review-media' AND storage_path = photo_path_value
       AND reason = 'account_deletion' AND completed_at IS NULL
  ) THEN
    RAISE EXCEPTION 'La foto debe quedar retirada y su borrado físico encolado';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.restaurants WHERE id = restaurant_id_value AND status = 'draft'
  ) THEN
    RAISE EXCEPTION 'La eliminación de cuenta no debe borrar contenido gastronómico';
  END IF;

  -- Verify the last-admin guard only in an isolated database with no existing admins.
  INSERT INTO auth.users (
    id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  ) VALUES (
    administrator_id, 'authenticated', 'authenticated',
    administrator_id::text || '@invalid.example', '', clock_timestamp(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"first_name":"Admin","last_name":"Temporal"}'::jsonb,
    clock_timestamp(), clock_timestamp()
  );
  UPDATE public.user_roles SET role = 'admin' WHERE user_id = administrator_id;

  BEGIN
    DELETE FROM auth.users WHERE id = administrator_id;
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'test_expected_last_admin_block';
  EXCEPTION WHEN SQLSTATE 'P0001' THEN
    IF SQLERRM <> 'account_deletion_last_admin' THEN RAISE; END IF;
  END;

  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = administrator_id) OR
     NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = administrator_id AND role = 'admin') THEN
    RAISE EXCEPTION 'El bloqueo de última administradora no debe borrar ni degradar la cuenta';
  END IF;
END;
$test$;

ROLLBACK;
