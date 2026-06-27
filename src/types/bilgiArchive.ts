export type BilgiArchiveStatus = 'pending_review' | 'approved' | 'rejected';
export type BilgiArchiveSource = 'user' | 'admin';

export const ARCHIVE_MAX_USER_ITEMS = 15;

export type ArchiveViewMode = 'carousel' | 'mosaic' | 'list' | 'gallery';

export const ARCHIVE_VIEW_MODE_STORAGE_KEY = 'bilgi-arsiv-view-mode';

export interface BilgiArchiveItem {
  id: string;
  alumni_id: string | null;
  user_id: string;
  image_url: string;
  storage_path: string;
  caption?: string | null;
  academic_year?: number | null;
  tags?: string[];
  contributor_name: string;
  graduation_year?: number | null;
  faculty?: string | null;
  department?: string | null;
  consent_for_project: boolean;
  show_on_profile: boolean;
  status: BilgiArchiveStatus;
  source: BilgiArchiveSource;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  rejection_reason?: string | null;
  sort_order: number;
  created_at: string;
}

export interface BilgiArchiveUploadInput {
  file: File;
  caption?: string;
  academicYear?: number;
  tags?: string[];
  showOnProfile?: boolean;
  consentForProject: boolean;
}

export interface BilgiArchiveUpdateInput {
  caption?: string;
  academicYear?: number | null;
  tags?: string[];
  showOnProfile?: boolean;
}

export interface BilgiArchiveFilters {
  status?: BilgiArchiveStatus | 'all';
  graduationYear?: string;
  faculty?: string;
  search?: string;
  tag?: string;
}

export interface BilgiArchivePublicFilters {
  graduationYear?: string;
  faculty?: string;
  search?: string;
}

export interface AdminBulkArchiveInput {
  files: File[];
  contributorName: string;
  graduationYear?: number;
  faculty?: string;
  department?: string;
  caption?: string;
  academicYear?: number;
  tags?: string[];
}

export const ARCHIVE_STATUS_LABELS: Record<BilgiArchiveStatus, string> = {
  pending_review: 'Beklemede',
  approved: 'Onaylandı',
  rejected: 'Reddedildi',
};

export const ARCHIVE_STATUS_COLORS: Record<BilgiArchiveStatus, string> = {
  pending_review: 'bg-amber-100 text-amber-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
};
