-- Her kullanıcı için en fazla 1 bekleyen marka başvurusu
CREATE UNIQUE INDEX IF NOT EXISTS idx_brands_one_pending_per_user
  ON public.brands (user_id)
  WHERE status = 'pending_review';
