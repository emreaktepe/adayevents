export type UserRole = 'admin' | 'moderator' | 'alumni' | 'student';

export type User = {
  id: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  is_verified: boolean;
  verification_token?: string | null;
  reset_password_token?: string | null;
  reset_password_expires?: string | null;
  last_login?: string | null;
  created_at: string;
  updated_at: string;
};

export type Gender = 'male' | 'female' | 'other';
export type Degree = 'bachelor' | 'master' | 'phd';
export type MembershipStatus = 'active' | 'inactive' | 'pending';
export type MembershipType = 'regular' | 'honorary' | 'lifetime';

export type Address = {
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
};

export type Job = {
  title?: string;
  company?: string;
  industry?: string;
  startDate?: Date;
  location?: string;
};

export type Alumni = {
  id: string;
  user_id?: string;
  first_name: string;
  last_name: string;
  maiden_name?: string;
  gender?: Gender;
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
  degree?: Degree;
  gpa?: number;
  diploma_number?: string;
  current_job?: any;
  linkedin_url?: string;
  website?: string;
  membership_status: MembershipStatus;
  membership_start_date?: string;
  membership_end_date?: string;
  membership_type: MembershipType;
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
  is_legacy_member?: boolean;
  derbis_registered?: boolean;
  derbis_registered_at?: string | null;
  derbis_notes?: string | null;
};

export type EventType = 'webinar' | 'networking' | 'workshop' | 'social' | 'career';
export type EventLocationtype = 'physical' | 'online' | 'hybrid';
export type EventStatus = 'draft' | 'published' | 'cancelled' | 'completed';

export type EventAgendaItem = {
  time: string;
  title: string;
  speaker: string;
};

export type EventLocation = {
  type: EventLocationtype;
  venue?: string;
  address?: Address;
  onlineLink?: string;
};

export type Event = {
  id: string;
  title: string;
  description: string;
  type: EventType;
  category?: string;
  startDate: Date;
  endDate: Date;
  location: EventLocation;
  capacity?: number;
  registrationDeadline?: Date;
  price?: number;
  currency?: string;
  coverImage?: string;
  organizers: string[]; // User IDs
  sponsors?: string[];
  agenda?: EventAgendaItem[];
  status: EventStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type NewsCategory = 'announcement' | 'achievement' | 'news' | 'interview';
export type NewsStatus = 'draft' | 'published' | 'archived';

export type News = {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  author: string; // User ID
  category: NewsCategory;
  tags?: string[];
  featuredImage?: string;
  gallery?: string[];
  status: NewsStatus;
  publishedAt?: Date;
  viewCount: number;
  createdAt: Date;
  updatedAt: Date;
};

export type WorkType = 'full-time' | 'part-time' | 'internship' | 'freelance';
export type WorkModel = 'office' | 'remote' | 'hybrid';
export type ExperienceLevel = 'entry' | 'mid' | 'senior' | 'executive';
export type SalaryPeriod = 'hourly' | 'monthly' | 'yearly';
export type JobStatus = 'active' | 'closed' | 'draft';

export type Salary = {
  min?: number;
  max?: number;
  currency?: string;
  period?: SalaryPeriod;
};

export type JobPosting = {
  id: string;
  title: string;
  company: string;
  companyId?: string;
  description: string;
  requirements?: string;
  responsibilities?: string;
  location: string;
  workType: WorkType;
  workModel: WorkModel;
  experienceLevel: ExperienceLevel;
  salary?: Salary;
  benefits?: string[];
  applicationDeadline?: Date;
  applicationEmail?: string;
  applicationUrl?: string;
  postedBy: string; // User ID
  status: JobStatus;
  viewCount: number;
  applicationCount: number;
  createdAt: Date;
  updatedAt: Date;
};

export type Achievement = {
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
};

export type PodcastCategory = 'career' | 'technology' | 'business' | 'education' | 'lifestyle' | 'interview';
export type PodcastStatus = 'draft' | 'published' | 'archived';

export type PodcastHost = {
  name: string;
  bio?: string;
  avatar?: string;
  linkedin?: string;
  twitter?: string;
};

export type Podcast = {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: PodcastCategory;
  hosts: PodcastHost[];
  guests?: string[];
  duration: number; // in minutes
  audioUrl: string;
  coverImage?: string;
  transcript?: string;
  tags?: string[];
  season?: number;
  episode: number;
  publishedAt?: Date;
  status: PodcastStatus;
  viewCount: number;
  downloadCount: number;
  createdAt: Date;
  updatedAt: Date;
};