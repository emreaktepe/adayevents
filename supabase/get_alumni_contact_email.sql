-- Mezun iletişim e-postası: contact_info_visible=true iken authenticated kullanıcıya döner
-- Run once in Supabase SQL editor.

CREATE OR REPLACE FUNCTION public.get_alumni_contact_email(p_alumni_user_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email text;
  v_visible boolean;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT cp.contact_info_visible INTO v_visible
  FROM public.communication_preferences cp
  WHERE cp.user_id = p_alumni_user_id;

  IF v_visible IS NOT TRUE THEN
    RETURN NULL;
  END IF;

  SELECT u.email INTO v_email
  FROM auth.users u
  WHERE u.id = p_alumni_user_id;

  RETURN v_email;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_alumni_contact_email(uuid) TO authenticated;
