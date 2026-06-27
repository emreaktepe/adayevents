export type BilgiliBrandStatus = 'draft' | 'pending_review' | 'approved' | 'rejected' | 'suspended';
export type BilgiliBrandPaymentStatus = 'pending' | 'submitted' | 'verified' | 'rejected';
export type PopupApplicationStatus = 'none' | 'pending' | 'approved' | 'rejected';

export const BRAND_CATEGORIES: { value: string; label: string }[] = [
  { value: 'gida', label: 'Gıda & İçecek' },
  { value: 'moda', label: 'Moda & Aksesuar' },
  { value: 'teknoloji', label: 'Teknoloji' },
  { value: 'guzellik', label: 'Güzellik & Bakım' },
  { value: 'hizmet', label: 'Hizmet' },
  { value: 'el-sanatlari', label: 'El Sanatları & Tasarım' },
  { value: 'saglik', label: 'Sağlık & Wellness' },
  { value: 'egitim', label: 'Eğitim' },
  { value: 'diger', label: 'Diğer' },
];

export interface BilgiliBrand {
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
  founder_member_id?: string | null;
  show_founder_name?: boolean;
  graduation_year?: number | null;
  faculty?: string | null;
  department?: string | null;
  listing_fee?: number | null;
  receipt_file_path?: string | null;
  payment_status: BilgiliBrandPaymentStatus;
  status: BilgiliBrandStatus;
  admin_notes?: string | null;
  rejection_reason?: string | null;
  approved_by?: string | null;
  approved_at?: string | null;
  is_featured: boolean;
  popup_market_participant: boolean;
  popup_event_id?: string | null;
  popup_application_status: PopupApplicationStatus;
  popup_rejection_reason?: string | null;
  member_offer_title?: string | null;
  member_offer_description?: string | null;
  member_discount_code?: string | null;
  member_offer_valid_until?: string | null;
  view_count: number;
  created_at: string;
  updated_at: string;
  published_at?: string | null;
}

/** Public API — sicil no hariç */
export type BilgiliBrandPublic = Omit<BilgiliBrand, 'trade_registry_no' | 'admin_notes' | 'receipt_file_path'>;

/** Üye olmayan kullanıcıya gösterilen detay */
export type BilgiliBrandPublicDetail = Omit<
  BilgiliBrandPublic,
  'member_offer_title' | 'member_offer_description' | 'member_discount_code' | 'member_offer_valid_until'
>;

export interface BilgiliBrandSettings {
  id: string;
  listing_fee: number;
  receipt_note?: string | null;
  applications_open: boolean;
  popup_campaign_active: boolean;
  popup_cta_visible: boolean;
  popup_brand_applications_open: boolean;
  popup_brand_event_id?: string | null;
  popup_public_event_id?: string | null;
  popup_brand_event_active: boolean;
  popup_public_event_active: boolean;
  popup_campaign_title?: string | null;
  popup_campaign_dates?: string | null;
  updated_at: string;
}

export const DEFAULT_BRAND_SETTINGS: BilgiliBrandSettings = {
  id: '',
  listing_fee: 2500,
  receipt_note: null,
  applications_open: true,
  popup_campaign_active: false,
  popup_cta_visible: false,
  popup_brand_applications_open: false,
  popup_brand_event_id: null,
  popup_public_event_id: null,
  popup_brand_event_active: false,
  popup_public_event_active: false,
  popup_campaign_title: 'A Day Pop-Up Market',
  popup_campaign_dates: null,
  updated_at: new Date().toISOString(),
};

/** Marka sahibi dashboard güncellemesi */
export interface BrandOwnerUpdateInput {
  name?: string;
  tagline?: string;
  description: string;
  category: string;
  website_url?: string;
  instagram?: string;
  linkedin?: string;
  twitter?: string;
  tiktok?: string;
  trade_chamber?: string;
  trade_registry_no?: string;
  member_offer_title?: string;
  member_offer_description?: string;
  member_discount_code?: string;
  member_offer_valid_until?: string;
  show_founder_name?: boolean;
  logoFile?: File | null;
  coverFile?: File | null;
  /** Reddedilmiş markayı yeniden incelemeye gönder */
  resubmit?: boolean;
}

export const BRAND_GALLERY_MAX = 10;

export interface BilgiliBrandGalleryItem {
  id: string;
  brand_id: string;
  image_url: string;
  storage_path: string;
  sort_order: number;
  caption?: string | null;
  created_at: string;
}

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
  trade_registry_no: string;
  popup_market_participant: boolean;
  member_offer_title?: string;
  member_offer_description?: string;
  member_discount_code?: string;
  member_offer_valid_until?: string;
  logoFile?: File | null;
  coverFile?: File | null;
  receiptFile: File;
}

export interface PopupEventTemplate {
  campaignTitle: string;
  campaignDates?: string;
  start_date: string;
  end_date?: string;
  location?: string;
  venue?: string;
  image_url?: string;
  max_attendees?: number | null;
  price?: number | null;
  requires_receipt?: boolean;
}
