-- Pop-up red gerekçesi (kullanıcıya gösterilir)
ALTER TABLE public.bilgili_brands
  ADD COLUMN IF NOT EXISTS popup_rejection_reason text;

COMMENT ON COLUMN public.bilgili_brands.popup_rejection_reason IS 'Pop-up başvurusu red gerekçesi — marka sahibine gösterilir';
