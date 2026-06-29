export type BrandStatus = 'draft' | 'pending_review' | 'approved' | 'rejected' | 'suspended';
export type BrandPaymentStatus = 'pending' | 'submitted' | 'verified' | 'rejected' | 'not_required';
export type CampaignVisibility = 'members_only' | 'public';
export type CampaignStatus = 'draft' | 'active' | 'expired';

export const BRAND_CATEGORIES: { value: string; label: string }[] = [
  { value: 'moda', label: 'Moda & Aksesuar' },
  { value: 'el-sanatlari', label: 'El Sanatları & Tasarım' },
  { value: 'guzellik', label: 'Güzellik & Bakım' },
  { value: 'gida', label: 'Gıda & İçecek' },
  { value: 'ev-yasam', label: 'Ev & Yaşam' },
  { value: 'hizmet', label: 'Hizmet' },
  { value: 'diger', label: 'Diğer' },
];

export interface Brand {
  id: string;
  user_id: string;
  slug: string;
  name: string;
  tagline?: string | null;
  description?: string | null;
  logo_url?: string | null;
  cover_image_url?: string | null;
  category: string;
  tags?: string[];
  website_url?: string | null;
  instagram?: string | null;
  linkedin?: string | null;
  twitter?: string | null;
  tiktok?: string | null;
  trade_chamber?: string | null;
  trade_registry_no?: string | null;
  founder_name?: string | null;
  show_founder_name?: boolean;
  listing_fee?: number | null;
  receipt_file_path?: string | null;
  payment_status: BrandPaymentStatus;
  status: BrandStatus;
  admin_notes?: string | null;
  rejection_reason?: string | null;
  approved_by?: string | null;
  approved_at?: string | null;
  is_featured: boolean;
  view_count: number;
  created_at: string;
  updated_at: string;
  published_at?: string | null;
}

export interface BrandReviewApplicant {
  email: string;
  full_name: string | null;
  phone: string | null;
}

export type BrandPendingReview = Brand & { applicant: BrandReviewApplicant | null };

export type BrandPublic = Omit<Brand, 'trade_registry_no' | 'admin_notes' | 'receipt_file_path'>;

export interface BrandGalleryItem {
  id: string;
  brand_id: string;
  image_url: string;
  storage_path: string;
  sort_order: number;
  caption?: string | null;
  created_at: string;
}

export interface BrandProduct {
  id: string;
  brand_id: string;
  title: string;
  description?: string | null;
  image_url?: string | null;
  price_display?: string | null;
  sales_url?: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface BrandSalesChannel {
  id: string;
  brand_id: string;
  label: string;
  url: string;
  sort_order: number;
  created_at: string;
}

export interface BrandCampaign {
  id: string;
  brand_id: string;
  title: string;
  description?: string | null;
  discount_code?: string | null;
  valid_until?: string | null;
  event_id?: string | null;
  visibility: CampaignVisibility;
  status: CampaignStatus;
  created_at: string;
  updated_at: string;
}

export interface PlatformSettings {
  id: string;
  brand_applications_open: boolean;
  membership_applications_open: boolean;
  brand_listing_fee_enabled: boolean;
  brand_listing_fee: number;
  receipt_note?: string | null;
  active_popup_campaign_title?: string | null;
  active_popup_event_id?: string | null;
  popup_campaign_active?: boolean;
  popup_cta_visible?: boolean;
  popup_brand_applications_open?: boolean;
  popup_brand_event_id?: string | null;
  popup_public_event_id?: string | null;
  popup_brand_event_active?: boolean;
  popup_public_event_active?: boolean;
  popup_campaign_dates?: string | null;
  updated_at: string;
}

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  id: '',
  brand_applications_open: true,
  membership_applications_open: true,
  brand_listing_fee_enabled: false,
  brand_listing_fee: 2500,
  receipt_note: null,
  active_popup_campaign_title: 'A DAY Events Pop-Up Market',
  active_popup_event_id: null,
  popup_campaign_active: false,
  popup_cta_visible: false,
  popup_brand_applications_open: false,
  popup_brand_event_id: null,
  popup_public_event_id: null,
  popup_brand_event_active: false,
  popup_public_event_active: false,
  popup_campaign_dates: null,
  updated_at: new Date().toISOString(),
};

export interface BrandApplicationInput {
  name: string;
  tagline?: string;
  description: string;
  category: string;
  tags?: string[];
  website_url?: string;
  instagram?: string;
  linkedin?: string;
  twitter?: string;
  tiktok?: string;
  trade_chamber?: string;
  trade_registry_no?: string;
  founder_name?: string;
  logoFile?: File | null;
  coverFile?: File | null;
  receiptFile?: File | null;
}

export interface BrandOwnerUpdateInput {
  name?: string;
  tagline?: string;
  description?: string;
  category?: string;
  website_url?: string;
  instagram?: string;
  linkedin?: string;
  twitter?: string;
  tiktok?: string;
  trade_chamber?: string;
  trade_registry_no?: string;
  founder_name?: string;
  show_founder_name?: boolean;
  logoFile?: File | null;
  coverFile?: File | null;
  resubmit?: boolean;
}

export const BRAND_GALLERY_MAX = 10;
