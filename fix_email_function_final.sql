-- Fixed email sending function for Supabase - FINAL VERSION
-- Fixes the issue where recipient_ids from event_registrations are not resolved correctly

CREATE OR REPLACE FUNCTION send_event_emails(
  event_id UUID,
  recipient_ids TEXT[],
  email_subject TEXT DEFAULT NULL,
  email_content TEXT DEFAULT NULL,
  email_type TEXT DEFAULT 'event_notification'
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  event_record RECORD;
  recipient_id TEXT;
  registration_record RECORD;
  user_record RECORD;
  alumni_record RECORD;
  email_recipients JSON[] := '{}';
  recipient_json JSON;
  final_subject TEXT;
  result_json JSON;
BEGIN
  -- Get event details
  SELECT 
    id,
    title,
    description,
    start_date as date,
    location,
    venue
  INTO event_record 
  FROM events 
  WHERE id = event_id;
  
  IF NOT FOUND THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Event not found'
    );
  END IF;

  -- Generate subject if not provided
  IF email_subject IS NULL OR email_subject = '' THEN
    CASE email_type
      WHEN 'event_notification' THEN
        final_subject := '🎉 Yeni Etkinlik: ' || event_record.title;
      WHEN 'event_reminder' THEN
        final_subject := '⏰ Hatırlatma: ' || event_record.title;
      ELSE
        final_subject := '📅 ' || event_record.title || ' Hakkında';
    END CASE;
  ELSE
    final_subject := email_subject;
  END IF;

  -- Process each recipient ID (these are event_registrations IDs)
  FOREACH recipient_id IN ARRAY recipient_ids
  LOOP
    BEGIN
      -- Get the event registration record
      SELECT 
        id,
        user_id,
        name,
        email
      INTO registration_record
      FROM event_registrations
      WHERE id::TEXT = recipient_id
        AND event_id = send_event_emails.event_id;

      IF FOUND THEN
        
        IF registration_record.user_id IS NOT NULL THEN
          -- Registered user (alumni or regular user)
          -- Get user email
          SELECT email
          INTO user_record
          FROM auth.users
          WHERE id = registration_record.user_id;
          
          IF FOUND AND user_record.email IS NOT NULL THEN
            -- Try to get alumni info for display name
            SELECT first_name, last_name
            INTO alumni_record
            FROM alumni
            WHERE user_id = registration_record.user_id;
            
            -- Build recipient JSON
            recipient_json := json_build_object(
              'id', registration_record.id,
              'email', user_record.email,
              'name', COALESCE(
                alumni_record.first_name || ' ' || alumni_record.last_name,
                registration_record.name,
                user_record.email
              )
            );
            
            email_recipients := array_append(email_recipients, recipient_json);
            
            -- Create email log entry
            INSERT INTO email_logs (
              event_id,
              recipient_email,
              recipient_name,
              email_subject,
              email_type,
              status
            ) VALUES (
              send_event_emails.event_id,
              user_record.email,
              COALESCE(
                alumni_record.first_name || ' ' || alumni_record.last_name,
                registration_record.name,
                user_record.email
              ),
              final_subject,
              email_type,
              'pending'
            );
          END IF;
          
        ELSE
          -- Guest registration (no user_id)
          IF registration_record.email IS NOT NULL THEN
            recipient_json := json_build_object(
              'id', registration_record.id,
              'email', registration_record.email,
              'name', COALESCE(registration_record.name, 'Misafir Katılımcı')
            );
            
            email_recipients := array_append(email_recipients, recipient_json);
            
            -- Create email log entry
            INSERT INTO email_logs (
              event_id,
              recipient_email,
              recipient_name,
              email_subject,
              email_type,
              status
            ) VALUES (
              send_event_emails.event_id,
              registration_record.email,
              COALESCE(registration_record.name, 'Misafir Katılımcı'),
              final_subject,
              email_type,
              'pending'
            );
          END IF;
        END IF;
        
      END IF;
      
    EXCEPTION
      WHEN OTHERS THEN
        -- Log error but continue with other recipients
        RAISE NOTICE 'Error processing recipient %: %', recipient_id, SQLERRM;
        CONTINUE;
    END;
  END LOOP;

  -- Return result
  result_json := json_build_object(
    'success', true,
    'event', row_to_json(event_record),
    'recipients', email_recipients,
    'subject', final_subject,
    'content', email_content,
    'type', email_type
  );

  RETURN result_json;
  
EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION send_event_emails TO authenticated;
GRANT EXECUTE ON FUNCTION send_event_emails TO anon;

-- Test the function (optional - comment out in production)
-- SELECT send_event_emails(
--   'your-event-id'::UUID,
--   ARRAY['registration-id-1', 'registration-id-2']::TEXT[],
--   'Test Subject',
--   'Test Content',
--   'event_notification'
-- );

