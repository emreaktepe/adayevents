-- Fix RLS policies for event_registrations so admins/moderators can view all registrations
-- Run this once in the Supabase SQL editor

-- Make sure RLS is enabled
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;

-- Helper avoids recursive RLS checks when policies need to know the current user's role.
CREATE OR REPLACE FUNCTION public.is_admin_or_moderator(check_user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users
    WHERE id = check_user_id
      AND role IN ('admin', 'moderator')
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_admin_or_moderator(uuid) TO anon, authenticated;

-- ============================================================
-- IMPORTANT: reset all policies on public.users.
-- A policy on users must NOT query users again, otherwise auth init fails with:
-- 42P17 infinite recursion detected in policy for relation "users"
-- ============================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  policy_record record;
BEGIN
  FOR policy_record IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'users'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.users', policy_record.policyname);
  END LOOP;
END $$;

CREATE POLICY "Users can view their own data"
ON public.users
FOR SELECT
USING (auth.uid() = id);

CREATE POLICY "Admins and moderators can view users"
ON public.users
FOR SELECT
USING (public.is_admin_or_moderator(auth.uid()));

CREATE POLICY "Users can update their own data"
ON public.users
FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert their own data"
ON public.users
FOR INSERT
WITH CHECK (auth.uid() = id);

-- Drop existing policies (if any) so we can recreate cleanly
DROP POLICY IF EXISTS "Users can view their own registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Users can register for events" ON public.event_registrations;
DROP POLICY IF EXISTS "Admins and moderators can manage registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Users can update their own registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Users can delete their own registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Anyone can register for public events" ON public.event_registrations;

-- SELECT: users can see their own registrations; admins/moderators can see ALL
CREATE POLICY "Users can view their own registrations"
ON public.event_registrations
FOR SELECT
USING (
  auth.uid() = user_id
  OR public.is_admin_or_moderator(auth.uid())
);

-- INSERT: logged-in users can register for themselves; guests (user_id IS NULL) can also register
CREATE POLICY "Anyone can register for public events"
ON public.event_registrations
FOR INSERT
WITH CHECK (
  (auth.uid() IS NOT NULL AND auth.uid() = user_id)
  OR (user_id IS NULL AND name IS NOT NULL AND email IS NOT NULL)
);

-- UPDATE: users can update their own registrations; admins/moderators can update any
CREATE POLICY "Users can update their own registrations"
ON public.event_registrations
FOR UPDATE
USING (
  auth.uid() = user_id
  OR public.is_admin_or_moderator(auth.uid())
)
WITH CHECK (
  auth.uid() = user_id
  OR public.is_admin_or_moderator(auth.uid())
);

-- DELETE: users can cancel their own registrations; admins/moderators can delete any
CREATE POLICY "Users can delete their own registrations"
ON public.event_registrations
FOR DELETE
USING (
  auth.uid() = user_id
  OR public.is_admin_or_moderator(auth.uid())
);
