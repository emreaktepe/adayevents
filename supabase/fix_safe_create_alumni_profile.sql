-- safe_create_alumni_profile fonksiyonunu education_level yerine degree kullanacak şekilde güncelle

-- Önce eski versiyonları sil (JSON ve JSONB)
DROP FUNCTION IF EXISTS safe_create_alumni_profile(UUID, JSON);
DROP FUNCTION IF EXISTS safe_create_alumni_profile(UUID, JSONB);

-- Yeni JSONB versiyonunu oluştur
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
BEGIN
  -- Generate unique member_id
  v_member_id := 'BM' || 
                 TO_CHAR(CURRENT_DATE, 'YY') || 
                 LPAD(
                   (SELECT COALESCE(MAX(CAST(SUBSTRING(member_id FROM 5) AS INTEGER)), 0) + 1
                    FROM alumni 
                    WHERE member_id LIKE 'BM' || TO_CHAR(CURRENT_DATE, 'YY') || '%')::TEXT,
                   4, '0'
                 );

  -- Insert alumni profile with degree field (not education_level)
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
    p_profile_data->>'tc_no',
    p_profile_data->'current_job',
    p_profile_data->>'faculty',
    p_profile_data->>'degree',  -- degree field kullanıyoruz
    p_profile_data->>'department',
    (p_profile_data->>'graduation_year')::INTEGER,
    (p_profile_data->>'reference_member_ids')::JSONB,  -- TEXT'ten JSONB'ye cast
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

  -- Return success result
  v_result := jsonb_build_object(
    'success', true,
    'alumni_id', v_alumni_id,
    'member_id', v_member_id,
    'message', 'Alumni profile created successfully'
  );

  RETURN v_result;

EXCEPTION
  WHEN OTHERS THEN
    -- Return error result
    RAISE NOTICE 'Error in safe_create_alumni_profile: %', SQLERRM;
    v_result := jsonb_build_object(
      'success', false,
      'error', SQLERRM,
      'message', 'Failed to create alumni profile'
    );
    RETURN v_result;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION safe_create_alumni_profile(UUID, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION safe_create_alumni_profile(UUID, JSONB) TO anon;

-- Add comment
COMMENT ON FUNCTION safe_create_alumni_profile(UUID, JSONB) IS 
'Safely creates an alumni profile with automatic member_id generation. Uses degree field instead of education_level.';

