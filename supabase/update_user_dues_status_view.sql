-- user_dues_status view güncellemesi
-- - is_legacy_member: üye tipi filtresi (PostgREST .in() URL limiti sorununu önler)
-- - View içi ORDER BY kaldırıldı (sayfalama/sıralama client tarafında)

DROP VIEW IF EXISTS public.user_dues_status;

CREATE OR REPLACE VIEW public.user_dues_status AS
SELECT
    u.id AS user_id,
    a.id AS alumni_id,
    a.first_name,
    a.last_name,
    u.email,
    u.role,
    u.is_active,
    a.student_number,
    a.graduation_year,
    a.is_legacy_member,
    dp.id AS dues_period_id,
    dp.year AS dues_year,
    dp.amount AS dues_amount,
    dp.start_date AS period_start_date,
    dp.end_date AS period_end_date,
    pay.id AS payment_id,
    pay.amount AS paid_amount,
    pay.payment_date,
    pay.payment_method,
    pay.reference_number,
    pay.notes AS payment_notes,
    pay.receipt_file_path,
    COALESCE(pay.status, 'not_paid') AS payment_status,
    pay.approved_by,
    approver.email AS approved_by_email,
    pay.approved_at,
    pay.rejection_reason,
    CASE
        WHEN pay.status = 'approved' THEN 'paid'
        WHEN pay.status = 'pending' THEN 'pending'
        ELSE 'not_paid'
    END AS overall_status
FROM public.users u
INNER JOIN public.alumni a ON a.user_id = u.id
CROSS JOIN public.dues_periods dp
LEFT JOIN public.dues_payments pay ON pay.user_id = u.id AND pay.dues_period_id = dp.id
LEFT JOIN public.users approver ON approver.id = pay.approved_by
WHERE dp.is_active = true;

GRANT SELECT ON public.user_dues_status TO authenticated;
GRANT SELECT ON public.user_dues_status TO service_role;
