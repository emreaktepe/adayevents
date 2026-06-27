-- Admin panel onboarding kullanıcı sorguları (performans)

CREATE OR REPLACE FUNCTION public.get_onboarding_users(
  p_search text DEFAULT NULL,
  p_role text DEFAULT NULL,
  p_limit int DEFAULT 50,
  p_offset int DEFAULT 0
)
RETURNS SETOF public.users
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT u.*
  FROM public.users u
  LEFT JOIN public.alumni a ON a.user_id = u.id
  WHERE a.id IS NULL
    AND (p_role IS NULL OR p_role = 'all' OR u.role = p_role)
    AND (
      p_search IS NULL
      OR p_search = ''
      OR u.email ILIKE '%' || p_search || '%'
    )
  ORDER BY u.created_at DESC
  LIMIT GREATEST(p_limit, 1)
  OFFSET GREATEST(p_offset, 0);
$$;

CREATE OR REPLACE FUNCTION public.count_onboarding_users(
  p_search text DEFAULT NULL,
  p_role text DEFAULT NULL
)
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)::bigint
  FROM public.users u
  LEFT JOIN public.alumni a ON a.user_id = u.id
  WHERE a.id IS NULL
    AND (p_role IS NULL OR p_role = 'all' OR u.role = p_role)
    AND (
      p_search IS NULL
      OR p_search = ''
      OR u.email ILIKE '%' || p_search || '%'
    );
$$;

GRANT EXECUTE ON FUNCTION public.get_onboarding_users(text, text, int, int) TO authenticated;
GRANT EXECUTE ON FUNCTION public.count_onboarding_users(text, text) TO authenticated;
