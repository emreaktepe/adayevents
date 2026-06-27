-- Kullanıcı hesap silme talepleri
-- Run once in Supabase SQL editor.

CREATE TABLE IF NOT EXISTS public.user_deletion_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled', 'completed')),
  request_type text NOT NULL DEFAULT 'self_requested'
    CHECK (request_type IN ('self_requested', 'admin_manual')),
  reason text,
  requested_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  processed_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  admin_notes text,
  admin_confirmed_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_user_deletion_requests_one_pending
  ON public.user_deletion_requests (user_id)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_user_deletion_requests_status
  ON public.user_deletion_requests (status);

CREATE INDEX IF NOT EXISTS idx_user_deletion_requests_user_id
  ON public.user_deletion_requests (user_id);

COMMENT ON TABLE public.user_deletion_requests IS 'Kullanıcı hesap silme talepleri — admin onayı sonrası tam silme';

CREATE OR REPLACE FUNCTION public.set_user_deletion_requests_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS user_deletion_requests_updated_at ON public.user_deletion_requests;
CREATE TRIGGER user_deletion_requests_updated_at
  BEFORE UPDATE ON public.user_deletion_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_user_deletion_requests_updated_at();

ALTER TABLE public.user_deletion_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own deletion requests" ON public.user_deletion_requests;
CREATE POLICY "Users can view own deletion requests"
  ON public.user_deletion_requests FOR SELECT
  USING (
    auth.uid() = user_id
    OR public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "Users can insert own deletion requests" ON public.user_deletion_requests;
CREATE POLICY "Users can insert own deletion requests"
  ON public.user_deletion_requests FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'pending'
    AND request_type = 'self_requested'
    AND NOT EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid()
        AND u.role IN ('admin', 'moderator')
    )
  );

DROP POLICY IF EXISTS "Users can cancel own pending deletion requests" ON public.user_deletion_requests;
CREATE POLICY "Users can cancel own pending deletion requests"
  ON public.user_deletion_requests FOR UPDATE
  USING (
    auth.uid() = user_id
    AND status = 'pending'
  )
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'cancelled'
  );

GRANT SELECT, INSERT, UPDATE ON public.user_deletion_requests TO authenticated;

-- Kullanıcı: silme talebi oluştur
CREATE OR REPLACE FUNCTION public.create_user_deletion_request(p_reason text DEFAULT NULL)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_role text;
  v_request_id uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Oturum açmanız gerekiyor';
  END IF;

  SELECT role INTO v_role FROM public.users WHERE id = v_user_id;
  IF v_role IS NULL THEN
    RAISE EXCEPTION 'Kullanıcı kaydı bulunamadı';
  END IF;

  IF v_role IN ('admin', 'moderator') THEN
    RAISE EXCEPTION 'Yönetici hesapları silme talebi oluşturamaz';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.user_deletion_requests
    WHERE user_id = v_user_id AND status = 'pending'
  ) THEN
    RAISE EXCEPTION 'Zaten bekleyen bir silme talebiniz var';
  END IF;

  INSERT INTO public.user_deletion_requests (user_id, status, request_type, reason)
  VALUES (v_user_id, 'pending', 'self_requested', NULLIF(trim(p_reason), ''))
  RETURNING id INTO v_request_id;

  RETURN v_request_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_user_deletion_request(text) TO authenticated;

-- Kullanıcı: bekleyen talebi iptal et
CREATE OR REPLACE FUNCTION public.cancel_user_deletion_request(p_request_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Oturum açmanız gerekiyor';
  END IF;

  UPDATE public.user_deletion_requests
  SET status = 'cancelled', updated_at = now()
  WHERE id = p_request_id
    AND user_id = v_user_id
    AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'İptal edilecek bekleyen talep bulunamadı';
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.cancel_user_deletion_request(uuid) TO authenticated;

-- Admin: talebi reddet
CREATE OR REPLACE FUNCTION public.reject_user_deletion_request(
  p_request_id uuid,
  p_notes text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Bu işlem için admin yetkisi gerekli';
  END IF;

  UPDATE public.user_deletion_requests
  SET
    status = 'rejected',
    processed_at = now(),
    processed_by = auth.uid(),
    admin_notes = NULLIF(trim(p_notes), ''),
    updated_at = now()
  WHERE id = p_request_id
    AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reddedilecek bekleyen talep bulunamadı';
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.reject_user_deletion_request(uuid, text) TO authenticated;

-- Admin: bekleyen talep sayısı
CREATE OR REPLACE FUNCTION public.count_pending_deletion_requests()
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)::integer
  FROM public.user_deletion_requests
  WHERE status = 'pending';
$$;

GRANT EXECUTE ON FUNCTION public.count_pending_deletion_requests() TO authenticated;
