export type DeletionRequestStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'cancelled'
  | 'completed';

export type DeletionRequestType = 'self_requested' | 'admin_manual';

export interface UserDeletionRequest {
  id: string;
  user_id: string;
  status: DeletionRequestStatus;
  request_type: DeletionRequestType;
  reason: string | null;
  requested_at: string;
  processed_at: string | null;
  processed_by: string | null;
  admin_notes: string | null;
  admin_confirmed_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface PendingDeletionRequest extends UserDeletionRequest {
  user_email?: string;
  user_role?: string;
  alumni_first_name?: string | null;
  alumni_last_name?: string | null;
  alumni_member_id?: string | null;
}
