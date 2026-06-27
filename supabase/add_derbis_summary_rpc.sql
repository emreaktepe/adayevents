-- DERBİS özet sayıları (admin dashboard metrik kartı)
-- getDerbisDeadlineInfo mantığıyla uyumlu: onay + 2 ay süre, 14 gün kritik eşiği

CREATE OR REPLACE FUNCTION public.get_derbis_summary()
RETURNS TABLE(
  registered bigint,
  pending bigint,
  urgent bigint,
  overdue bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    COUNT(*) FILTER (
      WHERE COALESCE(a.derbis_registered, false) OR COALESCE(a.is_legacy_member, false)
    )::bigint AS registered,
    COUNT(*) FILTER (
      WHERE NOT COALESCE(a.derbis_registered, false)
        AND NOT COALESCE(a.is_legacy_member, false)
        AND a.admin_approval_date IS NOT NULL
        AND (a.admin_approval_date + interval '2 months') > (now() + interval '14 days')
    )::bigint AS pending,
    COUNT(*) FILTER (
      WHERE NOT COALESCE(a.derbis_registered, false)
        AND NOT COALESCE(a.is_legacy_member, false)
        AND a.admin_approval_date IS NOT NULL
        AND (a.admin_approval_date + interval '2 months') >= now()
        AND (a.admin_approval_date + interval '2 months') <= (now() + interval '14 days')
    )::bigint AS urgent,
    COUNT(*) FILTER (
      WHERE NOT COALESCE(a.derbis_registered, false)
        AND NOT COALESCE(a.is_legacy_member, false)
        AND a.admin_approval_date IS NOT NULL
        AND (a.admin_approval_date + interval '2 months') < now()
    )::bigint AS overdue
  FROM public.alumni a
  WHERE a.admin_approval_status = 'approved';
$$;

GRANT EXECUTE ON FUNCTION public.get_derbis_summary() TO authenticated;
