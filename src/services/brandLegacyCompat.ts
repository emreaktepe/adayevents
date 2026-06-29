import { supabase } from '../lib/supabase';
import type { Brand, BrandCampaign, PlatformSettings } from '../types/brand';
import type {
  BilgiliBrand,
  BilgiliBrandGalleryItem,
  BilgiliBrandPublic,
  BilgiliBrandSettings,
  PopupApplicationStatus,
} from '../types/bilgiliBrand';
import { DEFAULT_BRAND_SETTINGS } from '../types/bilgiliBrand';
import { settingsService } from './settingsService';

export function shouldShowFounderName(brand: {
  show_founder_name?: boolean | null;
  founder_name?: string | null;
}): boolean {
  if (brand.show_founder_name === false) return false;
  return !!brand.founder_name?.trim();
}

function mapPopupStatus(status?: string | null): PopupApplicationStatus {
  if (!status) return 'none';
  if (status === 'pending') return 'pending';
  if (status === 'approved') return 'approved';
  if (status === 'rejected') return 'rejected';
  return 'none';
}

function formatEventDates(event: { start_date?: string; end_date?: string | null } | null): string | null {
  if (!event?.start_date) return null;
  const start = new Date(event.start_date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  if (!event.end_date) return start;
  const end = new Date(event.end_date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  return start === end ? start : `${start} – ${end}`;
}

export function mapPlatformToBilgiliSettings(
  ps: PlatformSettings,
  activeEvent?: {
    brand_applications_open?: boolean;
    start_date?: string;
    end_date?: string | null;
    status?: string;
  } | null
): BilgiliBrandSettings {
  const brandEventId = ps.popup_brand_event_id ?? ps.active_popup_event_id ?? null;
  const hasBrandEvent = !!brandEventId;
  const eventPublished = activeEvent?.status === 'published';
  const eventAppsOpen = !!activeEvent?.brand_applications_open;

  const campaignActive =
    !!ps.popup_campaign_active ||
    !!ps.popup_brand_event_active ||
    (hasBrandEvent && eventPublished);

  const popupBrandApplicationsOpen =
    !!ps.popup_brand_applications_open ||
    (campaignActive && hasBrandEvent && eventAppsOpen);

  const publicEventId = ps.popup_public_event_id ?? null;

  return {
    ...DEFAULT_BRAND_SETTINGS,
    id: ps.id,
    listing_fee: ps.brand_listing_fee,
    receipt_note: ps.receipt_note,
    applications_open: ps.brand_applications_open,
    popup_campaign_active: campaignActive,
    popup_cta_visible: ps.popup_cta_visible ?? campaignActive,
    popup_brand_applications_open: popupBrandApplicationsOpen,
    popup_brand_event_id: brandEventId,
    popup_public_event_id: publicEventId,
    popup_brand_event_active: ps.popup_brand_event_active ?? (hasBrandEvent && eventPublished),
    popup_public_event_active: ps.popup_public_event_active ?? campaignActive,
    popup_campaign_title: ps.active_popup_campaign_title || 'A DAY Events Pop-Up Market',
    popup_campaign_dates: ps.popup_campaign_dates || formatEventDates(activeEvent || null),
    updated_at: ps.updated_at,
  };
}

export async function fetchLegacySettings(): Promise<BilgiliBrandSettings> {
  const ps = await settingsService.getSettings();
  const eventId = ps.popup_brand_event_id || ps.active_popup_event_id;
  if (!eventId) return mapPlatformToBilgiliSettings(ps, null);

  const { data: activeEvent } = await supabase
    .from('events')
    .select('brand_applications_open, start_date, end_date, status')
    .eq('id', eventId)
    .maybeSingle();

  return mapPlatformToBilgiliSettings(ps, activeEvent);
}

export function mapBrandToBilgili(
  brand: Brand | Record<string, unknown>,
  options?: {
    popupApp?: { status: string; event_id: string } | null;
    campaign?: BrandCampaign | null;
    isMember?: boolean;
    isAdmin?: boolean;
  }
): BilgiliBrand {
  const b = brand as Brand;
  const campaign = options?.campaign;
  const isMember = options?.isMember ?? false;
  const popupApp = options?.popupApp;

  return {
    ...b,
    payment_status: b.payment_status === 'not_required' ? 'verified' : (b.payment_status as BilgiliBrand['payment_status']),
    popup_market_participant: popupApp?.status === 'approved',
    popup_application_status: mapPopupStatus(popupApp?.status),
    popup_event_id: popupApp?.event_id ?? null,
    popup_rejection_reason: null,
    founder_member_id: null,
    graduation_year: null,
    faculty: null,
    department: null,
    member_offer_title: isMember ? campaign?.title ?? null : null,
    member_offer_description: isMember ? campaign?.description ?? null : null,
    member_discount_code: isMember ? campaign?.discount_code ?? null : null,
    member_offer_valid_until: isMember ? campaign?.valid_until ?? null : null,
  };
}

export function toBilgiliGallery(items: { id: string; brand_id: string; image_url: string; storage_path: string; sort_order: number; caption?: string | null; created_at: string }[]): BilgiliBrandGalleryItem[] {
  return items as BilgiliBrandGalleryItem[];
}

export async function fetchPopupAppsByBrand(activeEventId: string | null | undefined) {
  if (!activeEventId) return new Map<string, { status: string; event_id: string }>();
  const { data } = await supabase
    .from('event_brand_applications')
    .select('brand_id, status, event_id')
    .eq('event_id', activeEventId);
  return new Map((data || []).map((row) => [row.brand_id, row]));
}

export function resolvePopupEventId(settings: {
  popup_brand_event_id?: string | null;
  active_popup_event_id?: string | null;
}): string | null {
  return settings.popup_brand_event_id || settings.active_popup_event_id || null;
}

export async function fetchPrimaryCampaigns(brandIds: string[]): Promise<Map<string, BrandCampaign>> {
  if (brandIds.length === 0) return new Map();
  const { data } = await supabase
    .from('brand_campaigns')
    .select('*')
    .in('brand_id', brandIds)
    .eq('status', 'active')
    .order('created_at', { ascending: false });
  const map = new Map<string, BrandCampaign>();
  for (const row of data || []) {
    if (!map.has(row.brand_id)) map.set(row.brand_id, row as BrandCampaign);
  }
  return map;
}

export function stripMemberOffers(brand: BilgiliBrand): BilgiliBrandPublic {
  const { member_offer_title, member_offer_description, member_discount_code, member_offer_valid_until, trade_registry_no, admin_notes, receipt_file_path, ...rest } = brand;
  void member_offer_title;
  void member_offer_description;
  void member_discount_code;
  void member_offer_valid_until;
  void trade_registry_no;
  void admin_notes;
  void receipt_file_path;
  return rest as BilgiliBrandPublic;
}
