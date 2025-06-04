export type UserRole = 'admin' | 'moderator' | 'alumni' | 'student';

export type User = {
  id: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  isVerified: boolean;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
};

export type Gender = 'male' | 'female' | 'other';
export type Degree = 'bachelor' | 'master' | 'phd';
export type MembershipStatus = 'active' | 'inactive' | 'pending';
export type MembershipType = 'regular' | 'honorary' | 'lifetime';

export type Address = {
  street?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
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
  userId: string;
  
  // Personal Information
  firstName: string;
  lastName: string;
  maidenName?: string;
  gender?: Gender;
  birthDate?: Date;
  nationality?: string;
  
  // Contact Information
  phoneNumber?: string;
  mobileNumber?: string;
  address?: Address;
  
  // Education Information
  studentNumber?: string;
  faculty?: string;
  department?: string;
  program?: string;
  enrollmentYear?: number;
  graduationYear?: number;
  degree?: Degree;
  gpa?: number;
  
  // Professional Information
  currentJob?: Job;
  linkedinUrl?: string;
  website?: string;
  
  // Association Information
  membershipStatus: MembershipStatus;
  membershipStartDate?: Date;
  membershipEndDate?: Date;
  membershipType: MembershipType;
  
  // Profile
  profilePhoto?: string;
  bio?: string;
  skills?: string[];
  interests?: string[];
  
  createdAt: Date;
  updatedAt: Date;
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