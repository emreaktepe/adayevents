export interface Alumni {
  id: string;
  user_id?: string;
  first_name: string;
  last_name: string;
  maiden_name?: string;
  gender?: 'male' | 'female' | 'other';
  birth_date?: string;
  nationality?: string;
  tc_no?: string;
  phone_number?: string;
  mobile_number?: string;
  address?: any;
  student_number?: string;
  faculty?: string;
  department?: string;
  program?: string;
  enrollment_year?: number;
  graduation_year?: number;
  degree?: 'bachelor' | 'master' | 'phd';
  gpa?: number;
  diploma_number?: string;
  current_job?: any; // JSONB field for current job information
  linkedin_url?: string;
  website?: string;
  membership_status: 'active' | 'inactive' | 'pending';
  membership_start_date?: string;
  membership_end_date?: string;
  membership_type: 'regular' | 'honorary' | 'lifetime';
  profile_photo?: string;
  bio?: string;
  skills?: string[];
  interests?: string[];
  created_at: string;
  updated_at: string;
  instagram_url?: string;
  twitter_url?: string;
  youtube_url?: string;
  preferences?: string[];
  contributions?: string[];
  other_info?: string;
  member_id?: string;
  onboarding_status?: 'not_started' | 'in_progress' | 'completed' | 'pending_approval';
  onboarding_started_at?: string;
  onboarding_completed_at?: string;
  admin_approval_status?: 'pending' | 'approved' | 'rejected' | 'under_review';
  admin_approval_date?: string;
  approved_by?: string;
  rejection_reason?: string;
  profile_completion_percentage?: number;
  reference_member_id?: string;
  reference_verified?: boolean;
  reference_verified_at?: string;
  // Communication and legal consents
  communication_preferences?: string[];
  kvkk_accepted?: boolean;
  terms_conditions_accepted?: boolean;
  privacy_policy_accepted?: boolean;
  /**
   * true → Sisteme excel ile aktarılmış mevcut üye. Giriş aidatından muaftır,
   *        sadece yıllık aidat öder.
   * false → Onboarding ile katılan yeni üye. İlk yıl giriş aidatı,
   *         sonraki yıllar yıllık aidat öder.
   */
  is_legacy_member?: boolean;
  /** DERBİS (Dernekler Bilgi Sistemi) kayıt durumu — yapıldı/yapılmadı. */
  derbis_registered?: boolean;
  /** DERBİS kaydının yapıldığı tarih. */
  derbis_registered_at?: string | null;
  /** DERBİS kaydı için admin notu (opsiyonel). */
  derbis_notes?: string | null;
}

export interface Achievement {
  id: string;
  alumni_id: string;
  achievement_type: string;
  title: string;
  description?: string;
  organization?: string;
  date_received?: string;
  certificate_path?: string;
  verification_status: string;
  is_featured: boolean;
  created_at: string;
}

export interface Address {
  id: string;
  alumni_id: string;
  address_type: 'home' | 'work' | 'mailing' | 'other';
  is_primary: boolean;
  street_address?: string;
  apartment?: string;
  city?: string;
  state_province?: string;
  postal_code?: string;
  country: string;
  created_at: string;
  updated_at: string;
}

export interface AdminNote {
  id: string;
  alumni_id: string;
  admin_id: string;
  note_type: 'general' | 'approval' | 'rejection' | 'follow_up';
  note: string;
  is_internal: boolean;
  created_at: string;
}

export interface AlumniEducation {
  id: string;
  alumni_id: string;
  program?: string;
  university?: string;
  faculty?: string;
  department?: string;
  degree?: string;
  start_year?: number;
  graduation_year?: number;
  location?: string;
  description?: string;
  created_at: string;
}

export interface AlumniJob {
  id: string;
  alumni_id: string;
  title?: string;
  company?: string;
  department?: string;
  type?: string;
  status?: string;
  start_date?: string;
  end_date?: string;
  location?: string;
  description?: string;
  created_at: string;
}

// AlumniReference interface is removed - reference data is now stored directly in Alumni table

export interface ApplicationDocument {
  id: string;
  alumni_id: string;
  document_type: string;
  document_name: string;
  file_path: string;
  file_size?: number;
  mime_type?: string;
  upload_date: string;
  verification_status: 'pending' | 'verified' | 'rejected' | 'requires_update';
  verified_by?: string;
  verified_at?: string;
  rejection_reason?: string;
  is_required: boolean;
  metadata?: any;
}

export interface ApplicationTimeline {
  id: string;
  alumni_id: string;
  event_type: string;
  event_description?: string;
  event_data?: any;
  performed_by?: string;
  created_at: string;
}

export interface CommunicationPreference {
  id: string;
  alumni_id: string;
  email_notifications: boolean;
  sms_notifications: boolean;
  newsletter_subscription: boolean;
  event_notifications: boolean;
  job_notifications: boolean;
  alumni_directory_visible: boolean;
  contact_info_visible: boolean;
  profile_photo_visible: boolean;
  phone_number_visible: boolean;
  archive_visible_on_profile: boolean;
  profile_public: boolean;
  marketing_communications: boolean;
  data_processing_consent: boolean;
  terms_conditions_accepted: boolean;
  privacy_policy_accepted: boolean;
  consent_date: string;
  updated_at: string;
  directory_opt_out_at?: string | null;
}

export interface Company {
  id: string;
  name: string;
  industry?: string;
  description?: string;
  website?: string;
  logo?: string;
  address?: any;
  contact_email?: string;
  contact_phone?: string;
  alumni_employees?: string[];
  created_at: string;
  updated_at: string;
}

export interface Donation {
  id: string;
  donor_id?: string;
  amount: number;
  currency: string;
  type?: 'one-time' | 'recurring';
  purpose?: string;
  payment_method?: string;
  transaction_id?: string;
  status: 'pending' | 'completed' | 'failed';
  is_anonymous: boolean;
  receipt?: string;
  notes?: string;
  created_at: string;
}

export interface EventRegistration {
  id: string;
  event_id: string;
  user_id: string;
  registration_date: string;
  payment_status: 'pending' | 'completed' | 'cancelled';
  payment_method?: string;
  payment_date?: string;
  attendance_status: 'registered' | 'attended' | 'no-show';
  check_in_time?: string;
  feedback?: string;
  rating?: number;
  created_at: string;
}

export interface MembershipPayment {
  id: string;
  user_id: string;
  year: number;
  amount: number;
  currency: string;
  payment_date: string;
  payment_method?: string;
  transaction_id?: string;
  status: 'pending' | 'completed' | 'failed';
  invoice?: string;
  created_at: string;
}

export interface Mentorship {
  id: string;
  mentor_id: string;
  mentee_id: string;
  status: 'requested' | 'active' | 'completed' | 'cancelled';
  area?: string;
  goals?: string;
  start_date?: string;
  end_date?: string;
  meeting_frequency?: string;
  mentor_feedback?: string;
  mentee_feedback?: string;
  mentor_rating?: number;
  mentee_rating?: number;
  created_at: string;
  updated_at: string;
}

export interface OnboardingStep {
  id: string;
  alumni_id: string;
  step_name: string;
  step_order: number;
  is_required: boolean;
  is_completed: boolean;
  completed_at?: string;
  data?: any;
  estimated_time?: number; // Minutes to complete
  completion_points?: number; // Gamification points
  created_at: string;
  updated_at: string;
}

export interface Reference {
  id: string;
  alumni_id: string;
  reference_text: string;
  created_at: string;
}

export interface ProfileFormData {
  first_name: string;
  last_name: string;
  phone_number?: string;
  email?: string;
  onboarding_status?: 'not_started' | 'in_progress' | 'completed' | 'pending_approval';
  admin_approval_status?: 'pending' | 'approved' | 'rejected' | 'under_review';
}

export interface ProfileCompletionStatus {
  totalFields: number;
  completedFields: number;
  percentage: number;
}
