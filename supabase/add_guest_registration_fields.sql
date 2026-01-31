-- Add guest registration fields to event_registrations table
-- This allows non-logged-in users to register for public events

ALTER TABLE public.event_registrations 
ADD COLUMN IF NOT EXISTS name text,
ADD COLUMN IF NOT EXISTS email text,
ADD COLUMN IF NOT EXISTS phone text,
ADD COLUMN IF NOT EXISTS organization text,
ADD COLUMN IF NOT EXISTS dietary_restrictions text;

-- Remove the unique constraint that requires both event_id and user_id
-- because guests won't have user_id
ALTER TABLE public.event_registrations 
DROP CONSTRAINT IF EXISTS event_registrations_event_id_user_id_key;

-- Add a new constraint that ensures either user_id is provided (logged in user) 
-- or guest info is provided (name and email for guests)
ALTER TABLE public.event_registrations 
ADD CONSTRAINT check_user_or_guest 
CHECK (
  user_id IS NOT NULL OR 
  (name IS NOT NULL AND email IS NOT NULL)
);

-- Add a unique constraint for guest registrations based on event_id and email
-- This prevents the same email from registering twice for the same event
CREATE UNIQUE INDEX IF NOT EXISTS idx_event_registrations_guest_unique
ON public.event_registrations(event_id, email)
WHERE user_id IS NULL;

-- Add a unique constraint for logged-in users (existing functionality)
CREATE UNIQUE INDEX IF NOT EXISTS idx_event_registrations_user_unique
ON public.event_registrations(event_id, user_id)
WHERE user_id IS NOT NULL;

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_event_registrations_email 
ON public.event_registrations(email);

CREATE INDEX IF NOT EXISTS idx_event_registrations_name 
ON public.event_registrations(name);
