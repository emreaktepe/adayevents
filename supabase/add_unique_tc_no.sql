-- Prevent duplicate membership registrations by TC Kimlik No.
-- Run once in Supabase SQL editor.

CREATE UNIQUE INDEX IF NOT EXISTS alumni_tc_no_unique_idx
  ON alumni (tc_no)
  WHERE tc_no IS NOT NULL AND btrim(tc_no) <> '';

CREATE OR REPLACE FUNCTION is_tc_no_available(
  p_tc_no TEXT,
  p_user_id UUID DEFAULT auth.uid()
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_normalized TEXT;
BEGIN
  v_normalized := regexp_replace(COALESCE(p_tc_no, ''), '\D', '', 'g');

  IF length(v_normalized) <> 11 THEN
    RETURN FALSE;
  END IF;

  RETURN NOT EXISTS (
    SELECT 1
    FROM alumni
    WHERE regexp_replace(COALESCE(tc_no, ''), '\D', '', 'g') = v_normalized
      AND user_id IS DISTINCT FROM p_user_id
  );
END;
$$;

GRANT EXECUTE ON FUNCTION is_tc_no_available(TEXT, UUID) TO authenticated;

CREATE OR REPLACE FUNCTION safe_create_alumni_profile(
  p_user_id UUID,
  p_profile_data JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_alumni_id UUID;
  v_member_id TEXT;
  v_result JSONB;
  v_tc_no TEXT;
BEGIN
  v_tc_no := regexp_replace(COALESCE(p_profile_data->>'tc_no', ''), '\D', '', 'g');

  IF length(v_tc_no) <> 11 THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'INVALID_TC',
      'message', 'Geçersiz TC Kimlik No'
    );
  END IF;

  IF NOT is_tc_no_available(v_tc_no, p_user_id) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'DUPLICATE_TC',
      'message', 'Bu TC Kimlik No ile kayıtlı bir üye zaten bulunmaktadır.'
    );
  END IF;

  v_member_id := 'BM' ||
                 TO_CHAR(CURRENT_DATE, 'YY') ||
                 LPAD(
                   (SELECT COALESCE(MAX(CAST(SUBSTRING(member_id FROM 5) AS INTEGER)), 0) + 1
                    FROM alumni
                    WHERE member_id LIKE 'BM' || TO_CHAR(CURRENT_DATE, 'YY') || '%')::TEXT,
                   4, '0'
                 );

  INSERT INTO alumni (
    user_id,
    member_id,
    first_name,
    last_name,
    phone_number,
    birth_date,
    gender,
    nationality,
    tc_no,
    current_job,
    faculty,
    degree,
    department,
    graduation_year,
    reference_member_ids,
    kvkk_accepted,
    terms_conditions_accepted,
    privacy_policy_accepted,
    membership_status,
    membership_type,
    admin_approval_status,
    onboarding_status,
    onboarding_completed_at,
    created_at,
    updated_at
  ) VALUES (
    p_user_id,
    v_member_id,
    p_profile_data->>'first_name',
    p_profile_data->>'last_name',
    p_profile_data->>'phone_number',
    (p_profile_data->>'birth_date')::DATE,
    p_profile_data->>'gender',
    p_profile_data->>'nationality',
    v_tc_no,
    p_profile_data->'current_job',
    p_profile_data->>'faculty',
    p_profile_data->>'degree',
    p_profile_data->>'department',
    (p_profile_data->>'graduation_year')::INTEGER,
    (p_profile_data->>'reference_member_ids')::JSONB,
    (p_profile_data->>'kvkk_accepted')::BOOLEAN,
    (p_profile_data->>'terms_conditions_accepted')::BOOLEAN,
    (p_profile_data->>'privacy_policy_accepted')::BOOLEAN,
    'pending',
    'regular',
    'pending',
    'completed',
    NOW(),
    NOW(),
    NOW()
  )
  RETURNING id INTO v_alumni_id;

  v_result := jsonb_build_object(
    'success', true,
    'alumni_id', v_alumni_id,
    'member_id', v_member_id,
    'message', 'Alumni profile created successfully'
  );

  RETURN v_result;

EXCEPTION
  WHEN unique_violation THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'DUPLICATE_TC',
      'message', 'Bu TC Kimlik No ile kayıtlı bir üye zaten bulunmaktadır.'
    );
  WHEN OTHERS THEN
    RAISE NOTICE 'Error in safe_create_alumni_profile: %', SQLERRM;
    RETURN jsonb_build_object(
      'success', false,
      'error', SQLERRM,
      'message', 'Failed to create alumni profile'
    );
END;
$$;

GRANT EXECUTE ON FUNCTION safe_create_alumni_profile(UUID, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION safe_create_alumni_profile(UUID, JSONB) TO anon;

-- Normalized TC check on direct INSERT/UPDATE (covers re-application updates too)
CREATE OR REPLACE FUNCTION check_alumni_tc_no_unique()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_normalized TEXT;
BEGIN
  v_normalized := regexp_replace(COALESCE(NEW.tc_no, ''), '\D', '', 'g');

  IF length(v_normalized) <> 11 THEN
    RETURN NEW;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM alumni
    WHERE regexp_replace(COALESCE(tc_no, ''), '\D', '', 'g') = v_normalized
      AND id IS DISTINCT FROM NEW.id
  ) THEN
    RAISE EXCEPTION 'DUPLICATE_TC: Bu TC Kimlik No ile kayıtlı bir üye zaten bulunmaktadır.'
      USING ERRCODE = '23505';
  END IF;

  NEW.tc_no := v_normalized;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS alumni_tc_no_unique_trigger ON alumni;
CREATE TRIGGER alumni_tc_no_unique_trigger
  BEFORE INSERT OR UPDATE OF tc_no ON alumni
  FOR EACH ROW
  EXECUTE FUNCTION check_alumni_tc_no_unique();
