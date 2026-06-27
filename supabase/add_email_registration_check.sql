-- Registration screen: check if email is already registered in auth.users
-- Run once in Supabase SQL editor.

CREATE OR REPLACE FUNCTION is_email_registered(p_email TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_normalized TEXT;
BEGIN
  v_normalized := lower(trim(COALESCE(p_email, '')));

  IF v_normalized = '' OR position('@' in v_normalized) = 0 THEN
    RETURN FALSE;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM auth.users
    WHERE lower(email) = v_normalized
  );
END;
$$;

GRANT EXECUTE ON FUNCTION is_email_registered(TEXT) TO anon;
GRANT EXECUTE ON FUNCTION is_email_registered(TEXT) TO authenticated;
