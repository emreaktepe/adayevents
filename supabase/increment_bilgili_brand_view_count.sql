-- Güvenli görüntülenme sayacı (herkes okuyabilir, PATCH RLS gerektirmez)
CREATE OR REPLACE FUNCTION public.increment_bilgili_brand_view_count(brand_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.bilgili_brands
  SET view_count = view_count + 1
  WHERE id = brand_id
    AND status = 'approved';
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_bilgili_brand_view_count(uuid) TO anon, authenticated;
