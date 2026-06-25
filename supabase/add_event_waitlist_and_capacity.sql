-- Add 'waitlist' to event_registrations.attendance_status check constraint.
-- NOTE: this table has no "status" column; the actual column is attendance_status
-- (values: registered, attended, no_show, cancelled).
-- Run this once in the Supabase SQL editor.

-- Drop the old check constraint (name may vary, find and drop dynamically)
DO $$
DECLARE
  constraint_name text;
BEGIN
  SELECT con.conname INTO constraint_name
  FROM pg_constraint con
  JOIN pg_class rel ON rel.oid = con.conrelid
  JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
  WHERE nsp.nspname = 'public'
    AND rel.relname = 'event_registrations'
    AND con.contype = 'c'
    AND pg_get_constraintdef(con.oid) ILIKE '%attendance_status%';

  IF constraint_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.event_registrations DROP CONSTRAINT %I', constraint_name);
  END IF;
END $$;

ALTER TABLE public.event_registrations
ADD CONSTRAINT event_registrations_attendance_status_check
CHECK (attendance_status IN ('registered', 'waitlist', 'attended', 'no_show', 'cancelled'));

-- Helpful index for capacity checks (count of registered per event)
CREATE INDEX IF NOT EXISTS idx_event_registrations_event_status
ON public.event_registrations(event_id, attendance_status);

-- RLS only lets users see their own registrations, so clients cannot count
-- attendees themselves. These SECURITY DEFINER helpers expose only aggregate
-- counts (no personal data) to everyone.
CREATE OR REPLACE FUNCTION public.get_event_registration_counts()
RETURNS TABLE(event_id uuid, registered_count bigint, waitlist_count bigint)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    er.event_id,
    COUNT(*) FILTER (WHERE er.attendance_status = 'registered') AS registered_count,
    COUNT(*) FILTER (WHERE er.attendance_status = 'waitlist') AS waitlist_count
  FROM public.event_registrations er
  GROUP BY er.event_id;
$$;

GRANT EXECUTE ON FUNCTION public.get_event_registration_counts() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_event_registered_count(p_event_id uuid)
RETURNS integer
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COUNT(*)::integer
  FROM public.event_registrations
  WHERE event_id = p_event_id
    AND attendance_status = 'registered';
$$;

GRANT EXECUTE ON FUNCTION public.get_event_registered_count(uuid) TO anon, authenticated;
