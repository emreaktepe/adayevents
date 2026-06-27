-- Sistem Kullanıcıları: henüz onaya çıkmamış kayıtlar.
-- 1) Alumni kaydı yok (onboarding / email onayı bekleyen)
-- 2) Reddedilmiş — yeniden başvuru bekleyen
-- pending / under_review / approved → Dashboard'dan takip edilir, bu listede YOK.

DROP FUNCTION IF EXISTS public.get_onboarding_users(text, text, boolean, boolean, timestamptz, int, int);
DROP FUNCTION IF EXISTS public.get_onboarding_users(text, text, boolean, boolean, timestamptz, text, int, int);
DROP FUNCTION IF EXISTS public.count_onboarding_users(text, text, boolean, boolean, timestamptz);
DROP FUNCTION IF EXISTS public.count_onboarding_users(text, text, boolean, boolean, timestamptz, text);

CREATE OR REPLACE FUNCTION public.get_onboarding_users(
  p_search text DEFAULT NULL,
  p_role text DEFAULT NULL,
  p_is_active boolean DEFAULT NULL,
  p_is_verified boolean DEFAULT NULL,
  p_created_since timestamptz DEFAULT NULL,
  p_pipeline_status text DEFAULT NULL,
  p_limit int DEFAULT 50,
  p_offset int DEFAULT 0
)
RETURNS SETOF public.users
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT pipeline_users.*
  FROM (
    SELECT DISTINCT ON (u.id) u.*
    FROM public.users u
    LEFT JOIN LATERAL (
      SELECT a.id, a.admin_approval_status
      FROM public.alumni a
      WHERE a.user_id = u.id
      ORDER BY a.created_at DESC
      LIMIT 1
    ) latest_alumni ON true
    WHERE (
        latest_alumni.id IS NULL
        OR latest_alumni.admin_approval_status = 'rejected'
      )
      AND (
        p_pipeline_status IS NULL
        OR p_pipeline_status = 'all'
        OR (
          p_pipeline_status = 'email_pending'
          AND latest_alumni.id IS NULL
          AND u.is_verified = false
        )
        OR (
          p_pipeline_status = 'onboarding_pending'
          AND latest_alumni.id IS NULL
          AND u.is_verified = true
        )
        OR (
          p_pipeline_status = 'rejected_reapply'
          AND latest_alumni.admin_approval_status = 'rejected'
        )
      )
      AND (p_role IS NULL OR p_role = 'all' OR u.role = p_role)
      AND (p_is_active IS NULL OR u.is_active = p_is_active)
      AND (p_is_verified IS NULL OR u.is_verified = p_is_verified)
      AND (p_created_since IS NULL OR u.created_at >= p_created_since)
      AND (
        p_search IS NULL
        OR p_search = ''
        OR u.email ILIKE '%' || p_search || '%'
      )
    ORDER BY u.id
  ) pipeline_users
  ORDER BY pipeline_users.created_at DESC
  LIMIT GREATEST(p_limit, 1)
  OFFSET GREATEST(p_offset, 0);
$$;

CREATE OR REPLACE FUNCTION public.count_onboarding_users(
  p_search text DEFAULT NULL,
  p_role text DEFAULT NULL,
  p_is_active boolean DEFAULT NULL,
  p_is_verified boolean DEFAULT NULL,
  p_created_since timestamptz DEFAULT NULL,
  p_pipeline_status text DEFAULT NULL
)
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)::bigint
  FROM (
    SELECT DISTINCT u.id
    FROM public.users u
    LEFT JOIN LATERAL (
      SELECT a.id, a.admin_approval_status
      FROM public.alumni a
      WHERE a.user_id = u.id
      ORDER BY a.created_at DESC
      LIMIT 1
    ) latest_alumni ON true
    WHERE (
        latest_alumni.id IS NULL
        OR latest_alumni.admin_approval_status = 'rejected'
      )
      AND (
        p_pipeline_status IS NULL
        OR p_pipeline_status = 'all'
        OR (
          p_pipeline_status = 'email_pending'
          AND latest_alumni.id IS NULL
          AND u.is_verified = false
        )
        OR (
          p_pipeline_status = 'onboarding_pending'
          AND latest_alumni.id IS NULL
          AND u.is_verified = true
        )
        OR (
          p_pipeline_status = 'rejected_reapply'
          AND latest_alumni.admin_approval_status = 'rejected'
        )
      )
      AND (p_role IS NULL OR p_role = 'all' OR u.role = p_role)
      AND (p_is_active IS NULL OR u.is_active = p_is_active)
      AND (p_is_verified IS NULL OR u.is_verified = p_is_verified)
      AND (p_created_since IS NULL OR u.created_at >= p_created_since)
      AND (
        p_search IS NULL
        OR p_search = ''
        OR u.email ILIKE '%' || p_search || '%'
      )
  ) pipeline_users;
$$;

GRANT EXECUTE ON FUNCTION public.get_onboarding_users(text, text, boolean, boolean, timestamptz, text, int, int) TO authenticated;
GRANT EXECUTE ON FUNCTION public.count_onboarding_users(text, text, boolean, boolean, timestamptz, text) TO authenticated;
