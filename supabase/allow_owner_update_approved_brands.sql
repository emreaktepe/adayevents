-- Marka sahiplerinin onaylı markalarını güncelleyebilmesi için RLS genişletmesi
-- (Hassas alan kısıtları uygulama katmanında brandService.updateOwnBrand ile yönetilir)

DROP POLICY IF EXISTS "Users can update own pending brands" ON public.bilgili_brands;
DROP POLICY IF EXISTS "Users can update own brands" ON public.bilgili_brands;

CREATE POLICY "Users can update own brands"
  ON public.bilgili_brands FOR UPDATE
  TO authenticated
  USING (
    (user_id = auth.uid() AND status IN ('draft', 'pending_review', 'rejected', 'approved'))
    OR public.is_admin(auth.uid())
  )
  WITH CHECK (
    (user_id = auth.uid() AND status IN ('draft', 'pending_review', 'rejected', 'approved'))
    OR public.is_admin(auth.uid())
  );
