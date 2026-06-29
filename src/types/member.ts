export type MemberOnboardingStatus = 'not_started' | 'completed';
export type MemberApprovalStatus = 'pending' | 'approved' | 'rejected';
export type MembershipStatus = 'active' | 'inactive' | 'pending';

export interface Member {
  id: string;
  user_id: string;
  full_name: string;
  phone?: string | null;
  city?: string | null;
  bio?: string | null;
  onboarding_status: MemberOnboardingStatus;
  admin_approval_status: MemberApprovalStatus;
  membership_status: MembershipStatus;
  admin_notes?: string | null;
  rejection_reason?: string | null;
  approved_by?: string | null;
  approved_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface MemberProfileInput {
  full_name: string;
  phone?: string;
  city?: string;
  bio?: string;
}
