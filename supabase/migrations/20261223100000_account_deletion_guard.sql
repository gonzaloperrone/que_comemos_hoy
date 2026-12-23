BEGIN;

-- Auth deletion and project-owned privacy cleanup must share one transaction.
-- Supabase Auth invokes this BEFORE DELETE trigger as part of deleteUser().
CREATE FUNCTION app_private.guard_and_prepare_account_deletion()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private, auth
AS $function$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.user_roles role_row
     WHERE role_row.user_id = OLD.id AND role_row.role = 'admin'
  ) THEN
    -- Serialize administrator deletions so two concurrent requests cannot each
    -- observe the other as the final remaining administrator.
    PERFORM pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended('que_comemos_hoy.active_admin_deletion_guard', 0)
    );

    IF NOT EXISTS (
      SELECT 1
        FROM public.user_roles role_row
        JOIN auth.users auth_user ON auth_user.id = role_row.user_id
       WHERE role_row.role = 'admin'
         AND role_row.user_id <> OLD.id
         AND auth_user.confirmed_at IS NOT NULL
         AND (auth_user.banned_until IS NULL OR auth_user.banned_until <= pg_catalog.now())
         AND auth_user.deleted_at IS NULL
    ) THEN
      RAISE EXCEPTION USING
        ERRCODE = 'P0001',
        MESSAGE = 'account_deletion_last_admin';
    END IF;
  END IF;

  -- Reuse the already-reviewed cleanup procedure: it queues private photo
  -- removal, anonymizes reviews/reports, removes favorites/public profile data,
  -- preserves catalog content and writes a minimal audit event. Because this
  -- runs inside the Auth DELETE transaction, either both operations commit or
  -- neither does.
  PERFORM public.prepare_account_deletion(OLD.id, OLD.id);
  RETURN OLD;
END;
$function$;

REVOKE ALL ON FUNCTION app_private.guard_and_prepare_account_deletion()
  FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER qch_guard_auth_user_deletion
BEFORE DELETE ON auth.users
FOR EACH ROW
EXECUTE FUNCTION app_private.guard_and_prepare_account_deletion();

COMMENT ON FUNCTION app_private.guard_and_prepare_account_deletion() IS
  'Transactional account deletion guard: protects the final active administrator and invokes project privacy cleanup before Auth cascades.';

COMMIT;
