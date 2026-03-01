-- Migration: Add receipt_file_path to dues_payments
-- Description: Ödeme dekontu dosya yolunu saklamak için yeni kolon ekleme
-- Date: 2026-02-02

-- 1. dues_payments tablosuna receipt_file_path kolonu ekle
ALTER TABLE public.dues_payments 
ADD COLUMN IF NOT EXISTS receipt_file_path TEXT;

-- 2. Kolon için yorum ekle
COMMENT ON COLUMN public.dues_payments.receipt_file_path IS 'Ödeme dekontu dosya yolu (Supabase Storage graduation-documents bucket içinde)';

-- 3. user_dues_status view'ına receipt_file_path alanını ekle (view'ı yeniden oluştur)
-- Önce mevcut view'ı düşür
DROP VIEW IF EXISTS public.user_dues_status;

-- View'ı receipt_file_path ile yeniden oluştur
CREATE OR REPLACE VIEW public.user_dues_status AS
SELECT 
    u.id as user_id,
    a.id as alumni_id,
    a.first_name,
    a.last_name,
    u.email,
    a.student_number,
    a.graduation_year,
    dp.id as dues_period_id,
    dp.year as dues_year,
    dp.amount as dues_amount,
    pay.id as payment_id,
    pay.amount as paid_amount,
    pay.payment_date,
    pay.payment_method,
    pay.reference_number,
    pay.notes as payment_notes,
    pay.receipt_file_path,
    COALESCE(pay.status, 'not_paid') as payment_status,
    pay.approved_by,
    approver.email as approved_by_email,
    pay.approved_at,
    pay.rejection_reason,
    CASE 
        WHEN pay.status = 'approved' THEN 'paid'
        WHEN pay.status = 'pending' THEN 'pending'
        ELSE 'not_paid'
    END as overall_status,
    pay.amount as amount,
    pay.notes
FROM public.users u
INNER JOIN public.alumni a ON a.user_id = u.id
CROSS JOIN public.dues_periods dp
LEFT JOIN public.dues_payments pay ON pay.user_id = u.id AND pay.dues_period_id = dp.id
LEFT JOIN public.users approver ON approver.id = pay.approved_by
WHERE dp.is_active = true
ORDER BY dp.year DESC, a.last_name, a.first_name;

-- 4. View için yetkilendirme
GRANT SELECT ON public.user_dues_status TO authenticated;
GRANT SELECT ON public.user_dues_status TO service_role;

-- Başarılı mesajı
DO $$
BEGIN
    RAISE NOTICE 'Migration completed: receipt_file_path column added to dues_payments and user_dues_status view updated.';
END $$;
