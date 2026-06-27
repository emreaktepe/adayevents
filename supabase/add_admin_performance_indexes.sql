-- Admin panel sorgu performansı için ek indeksler

CREATE INDEX IF NOT EXISTS idx_application_documents_alumni_id
  ON public.application_documents (alumni_id);

CREATE INDEX IF NOT EXISTS idx_dues_payments_user_created
  ON public.dues_payments (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_alumni_admin_approval_status_created
  ON public.alumni (admin_approval_status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_alumni_user_id
  ON public.alumni (user_id);

CREATE INDEX IF NOT EXISTS idx_job_postings_status_created
  ON public.job_postings (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_job_applications_applied_at
  ON public.job_applications (applied_at DESC);

CREATE INDEX IF NOT EXISTS idx_bilgili_brands_status_created
  ON public.bilgili_brands (status, created_at DESC);

-- user_dues_status bir view olduğu için indeks alt tablolara eklenir
CREATE INDEX IF NOT EXISTS idx_dues_payments_user_period
  ON public.dues_payments (user_id, dues_period_id);

CREATE INDEX IF NOT EXISTS idx_dues_periods_active_year
  ON public.dues_periods (is_active, year);
