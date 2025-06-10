-- Drop existing policies
DROP POLICY IF EXISTS "Users can view their own data" ON public.users;
DROP POLICY IF EXISTS "Users can update their own data" ON public.users;
DROP POLICY IF EXISTS "Admins can view all user data" ON public.users;
DROP POLICY IF EXISTS "Admins can update all user data" ON public.users;
DROP POLICY IF EXISTS "Users can view their own alumni profile" ON public.alumni;
DROP POLICY IF EXISTS "Users can update their own alumni profile" ON public.alumni;
DROP POLICY IF EXISTS "Admins can view all alumni profiles" ON public.alumni;
DROP POLICY IF EXISTS "Admins can update all alumni profiles" ON public.alumni;
DROP POLICY IF EXISTS "Anyone can view events" ON public.events;
DROP POLICY IF EXISTS "Only admins can create events" ON public.events;
DROP POLICY IF EXISTS "Only admins can update events" ON public.events;
DROP POLICY IF EXISTS "Only admins can delete events" ON public.events;
DROP POLICY IF EXISTS "Anyone can view job postings" ON public.job_postings;
DROP POLICY IF EXISTS "Only admins can create job postings" ON public.job_postings;
DROP POLICY IF EXISTS "Only admins can update job postings" ON public.job_postings;
DROP POLICY IF EXISTS "Only admins can delete job postings" ON public.job_postings;
DROP POLICY IF EXISTS "Anyone can view companies" ON public.companies;
DROP POLICY IF EXISTS "Only admins can manage companies" ON public.companies;
DROP POLICY IF EXISTS "Anyone can view news" ON public.news;
DROP POLICY IF EXISTS "Only admins can manage news" ON public.news;
DROP POLICY IF EXISTS "Anyone can view forums" ON public.forums;
DROP POLICY IF EXISTS "Authenticated users can create forums" ON public.forums;
DROP POLICY IF EXISTS "Users can update their own forums" ON public.forums;
DROP POLICY IF EXISTS "Users can delete their own forums" ON public.forums;
DROP POLICY IF EXISTS "Anyone can view forum replies" ON public.forum_replies;
DROP POLICY IF EXISTS "Authenticated users can create forum replies" ON public.forum_replies;
DROP POLICY IF EXISTS "Users can update their own forum replies" ON public.forum_replies;
DROP POLICY IF EXISTS "Users can delete their own forum replies" ON public.forum_replies;
DROP POLICY IF EXISTS "Users can view their own messages" ON public.messages;
DROP POLICY IF EXISTS "Users can create messages" ON public.messages;
DROP POLICY IF EXISTS "Users can update their own messages" ON public.messages;
DROP POLICY IF EXISTS "Users can delete their own messages" ON public.messages;
DROP POLICY IF EXISTS "Users can view their own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can update their own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can view their own achievements" ON public.achievements;
DROP POLICY IF EXISTS "Only admins can manage achievements" ON public.achievements;
DROP POLICY IF EXISTS "Users can view their own addresses" ON public.addresses;
DROP POLICY IF EXISTS "Users can manage their own addresses" ON public.addresses;
DROP POLICY IF EXISTS "Only admins can view admin notes" ON public.admin_notes;
DROP POLICY IF EXISTS "Only admins can manage admin notes" ON public.admin_notes;
DROP POLICY IF EXISTS "Users can view their own education" ON public.alumni_education;
DROP POLICY IF EXISTS "Users can manage their own education" ON public.alumni_education;
DROP POLICY IF EXISTS "Users can view their own jobs" ON public.alumni_jobs;
DROP POLICY IF EXISTS "Users can manage their own jobs" ON public.alumni_jobs;
DROP POLICY IF EXISTS "Users can view their own application documents" ON public.application_documents;
DROP POLICY IF EXISTS "Users can manage their own application documents" ON public.application_documents;
DROP POLICY IF EXISTS "Users can view their own application timeline" ON public.application_timeline;
DROP POLICY IF EXISTS "Only admins can manage application timeline" ON public.application_timeline;
DROP POLICY IF EXISTS "Users can view their own communication preferences" ON public.communication_preferences;
DROP POLICY IF EXISTS "Users can manage their own communication preferences" ON public.communication_preferences;
DROP POLICY IF EXISTS "Users can view their own donations" ON public.donations;
DROP POLICY IF EXISTS "Users can create donations" ON public.donations;
DROP POLICY IF EXISTS "Only admins can update donation status" ON public.donations;
DROP POLICY IF EXISTS "Users can view their own event registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Users can create event registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Users can update their own event registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Users can delete their own event registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Users can view their own membership payments" ON public.membership_payments;
DROP POLICY IF EXISTS "Users can create membership payments" ON public.membership_payments;
DROP POLICY IF EXISTS "Only admins can update payment status" ON public.membership_payments;
DROP POLICY IF EXISTS "Users can view their own mentorships" ON public.mentorship;
DROP POLICY IF EXISTS "Users can create mentorships as mentor" ON public.mentorship;
DROP POLICY IF EXISTS "Users can update their own mentorships" ON public.mentorship;
DROP POLICY IF EXISTS "Users can delete their own mentorships" ON public.mentorship;
DROP POLICY IF EXISTS "Users can view their own onboarding steps" ON public.onboarding_steps;
DROP POLICY IF EXISTS "Users can create their own onboarding steps" ON public.onboarding_steps;
DROP POLICY IF EXISTS "Users can update their own onboarding steps" ON public.onboarding_steps;
DROP POLICY IF EXISTS "Users can delete their own onboarding steps" ON public.onboarding_steps;
DROP POLICY IF EXISTS "Admins can view all onboarding steps" ON public.onboarding_steps;
DROP POLICY IF EXISTS "Admins can update all onboarding steps" ON public.onboarding_steps;
DROP POLICY IF EXISTS "Admins can delete all onboarding steps" ON public.onboarding_steps;

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alumni ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_postings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forum_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alumni_education ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alumni_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_timeline ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.communication_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentorship ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.onboarding_steps ENABLE ROW LEVEL SECURITY;

-- Helper function for admin check - simplified to avoid auth.users table access
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean AS $$
BEGIN
  -- Direct email check from JWT without querying auth.users table  
  RETURN (auth.jwt() ->> 'email')::text IN (
    'admin@bilgi.edu.tr', 
    'emreaktepe25@gmail.com'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Users table policies - avoid infinite recursion by disabling RLS
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;

-- Alumni table policies
CREATE POLICY "Users can view their own alumni profile"
ON public.alumni FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own alumni profile"
ON public.alumni FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all alumni profiles"
ON public.alumni FOR SELECT
USING (public.is_admin());

CREATE POLICY "Admins can update all alumni profiles"
ON public.alumni FOR UPDATE
USING (public.is_admin());

-- Events table policies
CREATE POLICY "Anyone can view events"
ON public.events FOR SELECT
USING (true);

CREATE POLICY "Only admins can create events"
ON public.events FOR INSERT
WITH CHECK (public.is_admin());

CREATE POLICY "Only admins can update events"
ON public.events FOR UPDATE
USING (public.is_admin());

CREATE POLICY "Only admins can delete events"
ON public.events FOR DELETE
USING (public.is_admin());

-- Job Postings table policies
CREATE POLICY "Anyone can view job postings"
ON public.job_postings FOR SELECT
USING (true);

CREATE POLICY "Only admins can create job postings"
ON public.job_postings FOR INSERT
WITH CHECK (public.is_admin());

CREATE POLICY "Only admins can update job postings"
ON public.job_postings FOR UPDATE
USING (public.is_admin());

CREATE POLICY "Only admins can delete job postings"
ON public.job_postings FOR DELETE
USING (public.is_admin());

-- Companies table policies
CREATE POLICY "Anyone can view companies"
ON public.companies FOR SELECT
USING (true);

CREATE POLICY "Only admins can manage companies"
ON public.companies FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- News table policies
CREATE POLICY "Anyone can view news"
ON public.news FOR SELECT
USING (true);

CREATE POLICY "Only admins can manage news"
ON public.news FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- Forums table policies
CREATE POLICY "Anyone can view forums"
ON public.forums FOR SELECT
USING (true);

CREATE POLICY "Authenticated users can create forums"
ON public.forums FOR INSERT
WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Users can update their own forums"
ON public.forums FOR UPDATE
USING (auth.uid() = author_id);

CREATE POLICY "Users can delete their own forums"
ON public.forums FOR DELETE
USING (auth.uid() = author_id);

-- Forum Replies table policies
CREATE POLICY "Anyone can view forum replies"
ON public.forum_replies FOR SELECT
USING (true);

CREATE POLICY "Authenticated users can create forum replies"
ON public.forum_replies FOR INSERT
WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Users can update their own forum replies"
ON public.forum_replies FOR UPDATE
USING (auth.uid() = author_id);

CREATE POLICY "Users can delete their own forum replies"
ON public.forum_replies FOR DELETE
USING (auth.uid() = author_id);

-- Messages table policies
CREATE POLICY "Users can view their own messages"
ON public.messages FOR SELECT
USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

CREATE POLICY "Users can create messages"
ON public.messages FOR INSERT
WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Users can update their own messages"
ON public.messages FOR UPDATE
USING (auth.uid() = sender_id);

CREATE POLICY "Users can delete their own messages"
ON public.messages FOR DELETE
USING (auth.uid() = sender_id);

-- Notifications table policies
CREATE POLICY "Users can view their own notifications"
ON public.notifications FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications"
ON public.notifications FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all notifications"
ON public.notifications FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- Achievements table policies
CREATE POLICY "Users can view their own achievements"
ON public.achievements FOR SELECT
USING (auth.uid() = alumni_id);

CREATE POLICY "Only admins can manage achievements"
ON public.achievements FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- Addresses table policies
CREATE POLICY "Users can view their own addresses"
ON public.addresses FOR SELECT
USING (auth.uid() = alumni_id);

CREATE POLICY "Users can manage their own addresses"
ON public.addresses FOR ALL
USING (auth.uid() = alumni_id)
WITH CHECK (auth.uid() = alumni_id);

-- Admin Notes table policies
CREATE POLICY "Only admins can view admin notes"
ON public.admin_notes FOR SELECT
USING (public.is_admin());

CREATE POLICY "Only admins can manage admin notes"
ON public.admin_notes FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- Alumni Education table policies
CREATE POLICY "Users can view their own education"
ON public.alumni_education FOR SELECT
USING (auth.uid() = alumni_id);

CREATE POLICY "Users can manage their own education"
ON public.alumni_education FOR ALL
USING (auth.uid() = alumni_id)
WITH CHECK (auth.uid() = alumni_id);

-- Alumni Jobs table policies
CREATE POLICY "Users can view their own jobs"
ON public.alumni_jobs FOR SELECT
USING (auth.uid() = alumni_id);

CREATE POLICY "Users can manage their own jobs"
ON public.alumni_jobs FOR ALL
USING (auth.uid() = alumni_id)
WITH CHECK (auth.uid() = alumni_id);

-- Application Documents table policies
CREATE POLICY "Users can view their own application documents"
ON public.application_documents FOR SELECT
USING (auth.uid() = alumni_id);

CREATE POLICY "Users can manage their own application documents"
ON public.application_documents FOR ALL
USING (auth.uid() = alumni_id)
WITH CHECK (auth.uid() = alumni_id);

-- Application Timeline table policies
CREATE POLICY "Users can view their own application timeline"
ON public.application_timeline FOR SELECT
USING (auth.uid() = alumni_id);

CREATE POLICY "Only admins can manage application timeline"
ON public.application_timeline FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- Communication Preferences table policies
CREATE POLICY "Users can view their own communication preferences"
ON public.communication_preferences FOR SELECT
USING (auth.uid() = alumni_id);

CREATE POLICY "Users can manage their own communication preferences"
ON public.communication_preferences FOR ALL
USING (auth.uid() = alumni_id)
WITH CHECK (auth.uid() = alumni_id);

-- Donations table policies
CREATE POLICY "Users can view their own donations"
ON public.donations FOR SELECT
USING (auth.uid() = donor_id);

CREATE POLICY "Users can create donations"
ON public.donations FOR INSERT
WITH CHECK (auth.uid() = donor_id);

CREATE POLICY "Only admins can update donation status"
ON public.donations FOR UPDATE
USING (public.is_admin());

-- Event Registrations table policies
CREATE POLICY "Users can view their own event registrations"
ON public.event_registrations FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create event registrations"
ON public.event_registrations FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own event registrations"
ON public.event_registrations FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own event registrations"
ON public.event_registrations FOR DELETE
USING (auth.uid() = user_id);

-- Membership Payments table policies
CREATE POLICY "Users can view their own membership payments"
ON public.membership_payments FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create membership payments"
ON public.membership_payments FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Only admins can update payment status"
ON public.membership_payments FOR UPDATE
USING (public.is_admin());

-- Mentorship table policies
CREATE POLICY "Users can view their own mentorships"
ON public.mentorship FOR SELECT
USING (auth.uid() = mentor_id OR auth.uid() = mentee_id);

CREATE POLICY "Users can create mentorships as mentor"
ON public.mentorship FOR INSERT
WITH CHECK (auth.uid() = mentor_id);

CREATE POLICY "Users can update their own mentorships"
ON public.mentorship FOR UPDATE
USING (auth.uid() = mentor_id OR auth.uid() = mentee_id);

CREATE POLICY "Users can delete their own mentorships"
ON public.mentorship FOR DELETE
USING (auth.uid() = mentor_id OR auth.uid() = mentee_id);

-- Onboarding Steps table policies
CREATE POLICY "Users can view their own onboarding steps"
ON public.onboarding_steps FOR SELECT
USING (auth.uid() = alumni_id);

CREATE POLICY "Users can create their own onboarding steps"
ON public.onboarding_steps FOR INSERT
WITH CHECK (auth.uid() = alumni_id);

CREATE POLICY "Users can update their own onboarding steps"
ON public.onboarding_steps FOR UPDATE
USING (auth.uid() = alumni_id);

CREATE POLICY "Users can delete their own onboarding steps"
ON public.onboarding_steps FOR DELETE
USING (auth.uid() = alumni_id);

-- Admin policies for onboarding
CREATE POLICY "Admins can view all onboarding steps"
ON public.onboarding_steps FOR SELECT
USING (public.is_admin());

CREATE POLICY "Admins can update all onboarding steps"
ON public.onboarding_steps FOR UPDATE
USING (public.is_admin());

CREATE POLICY "Admins can delete all onboarding steps"
ON public.onboarding_steps FOR DELETE
USING (public.is_admin());

-- Reference functionality is now handled directly in the alumni table
-- via reference_member_id, reference_verified, and reference_verified_at columns 