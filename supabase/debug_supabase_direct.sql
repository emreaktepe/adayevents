-- Direct Supabase debugging - Run this in Supabase SQL Editor
-- This will show us EXACTLY what's happening

-- 1. Check event_registrations table
SELECT 'Event Registrations:' as debug_step;
SELECT 
  id,
  event_id,
  user_id,
  name,
  email,
  created_at
FROM event_registrations 
WHERE event_id = '00284cd6-b8f0-4fe0-80a5-14e5033ec6af'::UUID
ORDER BY created_at;

-- 2. Check specific registration IDs
SELECT 'Specific Registration IDs:' as debug_step;
SELECT 
  id,
  event_id,
  user_id,
  name,
  email
FROM event_registrations 
WHERE id::TEXT IN ('6d19a6e6-c48f-4afd-99bf-c8b7ee3f856c', 'd42864d8-24a2-4910-9f45-c7c73ff1daad');

-- 3. Check users table for those user_ids
SELECT 'Users for those registrations:' as debug_step;
SELECT DISTINCT
  u.id,
  u.email,
  er.id as registration_id
FROM event_registrations er
JOIN users u ON er.user_id = u.id
WHERE er.id::TEXT IN ('6d19a6e6-c48f-4afd-99bf-c8b7ee3f856c', 'd42864d8-24a2-4910-9f45-c7c73ff1daad');

-- 4. Check alumni table
SELECT 'Alumni for those users:' as debug_step;
SELECT DISTINCT
  a.id,
  a.user_id,
  a.first_name,
  a.last_name,
  u.email,
  er.id as registration_id
FROM event_registrations er
JOIN users u ON er.user_id = u.id
JOIN alumni a ON a.user_id = u.id
WHERE er.id::TEXT IN ('6d19a6e6-c48f-4afd-99bf-c8b7ee3f856c', 'd42864d8-24a2-4910-9f45-c7c73ff1daad');

-- 5. Test the function with debug
SELECT 'Function Test:' as debug_step;
SELECT send_event_emails(
  '00284cd6-b8f0-4fe0-80a5-14e5033ec6af'::UUID,
  ARRAY['6d19a6e6-c48f-4afd-99bf-c8b7ee3f856c', 'd42864d8-24a2-4910-9f45-c7c73ff1daad'],
  'Test Subject',
  'Test Content',
  'event_notification'
);


