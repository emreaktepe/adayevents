-- Debug function step by step
-- Run this in Supabase SQL Editor to see what's happening

-- Step 1: Check if we can find the registrations
SELECT 'Step 1: Check registrations' as step;
SELECT 
  id,
  event_id,
  user_id,
  name,
  email
FROM event_registrations
WHERE id::TEXT = '6d19a6e6-c48f-4afd-99bf-c8b7ee3f856c'
  AND event_id = '00284cd6-b8f0-4fe0-80a5-14e5033ec6af'::UUID;

-- Step 2: Check user for that registration
SELECT 'Step 2: Check user' as step;
SELECT 
  u.id,
  u.email
FROM event_registrations er
JOIN users u ON er.user_id = u.id
WHERE er.id::TEXT = '6d19a6e6-c48f-4afd-99bf-c8b7ee3f856c'
  AND er.event_id = '00284cd6-b8f0-4fe0-80a5-14e5033ec6af'::UUID;

-- Step 3: Check alumni for that user
SELECT 'Step 3: Check alumni' as step;
SELECT 
  a.id,
  a.user_id,
  a.first_name,
  a.last_name
FROM event_registrations er
JOIN users u ON er.user_id = u.id
JOIN alumni a ON a.user_id = u.id
WHERE er.id::TEXT = '6d19a6e6-c48f-4afd-99bf-c8b7ee3f856c'
  AND er.event_id = '00284cd6-b8f0-4fe0-80a5-14e5033ec6af'::UUID;

-- Step 4: Create a simple test function
CREATE OR REPLACE FUNCTION test_single_recipient(
  event_id UUID,
  recipient_id TEXT
)
RETURNS JSON
LANGUAGE plpgsql
AS $$
DECLARE
  registration_record RECORD;
  user_record RECORD;
  alumni_record RECORD;
  result JSON;
BEGIN
  -- Get registration
  SELECT 
    id,
    user_id,
    name,
    email
  INTO registration_record
  FROM event_registrations
  WHERE id::TEXT = recipient_id
    AND event_id = test_single_recipient.event_id;

  IF NOT FOUND THEN
    RETURN json_build_object('error', 'Registration not found', 'recipient_id', recipient_id);
  END IF;

  -- Get user if user_id exists
  IF registration_record.user_id IS NOT NULL THEN
    SELECT 
      id,
      email
    INTO user_record
    FROM users 
    WHERE id = registration_record.user_id;

    IF NOT FOUND THEN
      RETURN json_build_object('error', 'User not found', 'user_id', registration_record.user_id);
    END IF;

    -- Get alumni if exists
    SELECT 
      id,
      user_id,
      first_name,
      last_name
    INTO alumni_record
    FROM alumni 
    WHERE user_id = registration_record.user_id;

    RETURN json_build_object(
      'success', true,
      'registration', registration_record,
      'user', user_record,
      'alumni', alumni_record,
      'final_email', user_record.email,
      'final_name', 
        CASE 
          WHEN alumni_record.first_name IS NOT NULL THEN 
            alumni_record.first_name || ' ' || alumni_record.last_name
          ELSE 
            user_record.email
        END
    );
  ELSE
    -- Guest registration
    RETURN json_build_object(
      'success', true,
      'registration', registration_record,
      'final_email', registration_record.email,
      'final_name', COALESCE(registration_record.name, 'Misafir Katılımcı')
    );
  END IF;
END;
$$;

-- Step 5: Test the single recipient function
SELECT 'Step 5: Test single recipient function' as step;
SELECT test_single_recipient(
  '00284cd6-b8f0-4fe0-80a5-14e5033ec6af'::UUID,
  '6d19a6e6-c48f-4afd-99bf-c8b7ee3f856c'
);


