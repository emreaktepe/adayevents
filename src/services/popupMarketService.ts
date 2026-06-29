import { supabase } from '../lib/supabase';
import type { BilgiliBrandSettings, PopupEventTemplate } from '../types/bilgiliBrand';
import { slugifyBrandName } from '../utils/brandShuffle';
import { fetchLegacySettings } from './brandLegacyCompat';
import { settingsService } from './settingsService';

const POPUP_APPLY_PATH = '/pop-up-basvur';

const EVENT_CATEGORIES = {
  brand: 'networking',
  public: 'social',
} as const;

function brandEventDescription(campaignTitle: string, campaignDates?: string | null): string {
  const dates = campaignDates ? `\n\nTarih: ${campaignDates}` : '';
  return (
    `${campaignTitle} kapsamında pop-up markette stand açmak isteyen A DAY Events marka sahipleri bu etkinlik üzerinden başvuru yapabilir.${dates}\n\n` +
    `Başvuru için: ${POPUP_APPLY_PATH}\n\n` +
    `Onaylı markanız varsa mevcut markanızı seçerek başvurabilirsiniz.`
  );
}

function publicEventDescription(campaignTitle: string, campaignDates?: string | null): string {
  const dates = campaignDates ? `\n\nTarih: ${campaignDates}` : '';
  return (
    `${campaignTitle} — A DAY Events pop-up market etkinliğine davetlisiniz!${dates}\n\n` +
    `Etkinliğe katılmak için kayıt olun. Markaları keşfetmek için: /markalar`
  );
}

function normalizeEventDate(value: string): string {
  if (!value) return new Date().toISOString();
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toISOString();
}

async function uniqueEventSlug(title: string): Promise<string> {
  let slug = slugifyBrandName(title);
  if (!slug) slug = `etkinlik-${Date.now()}`;
  const { data } = await supabase.from('events').select('slug').like('slug', `${slug}%`);
  const existing = new Set((data || []).map((r) => r.slug));
  if (!existing.has(slug)) return slug;
  let n = 2;
  while (existing.has(`${slug}-${n}`)) n++;
  return `${slug}-${n}`;
}

async function savePopupEvent(
  existingEventId: string | null | undefined,
  basePayload: Record<string, unknown>,
  popupRole: 'brand_application' | 'public_visitor'
): Promise<string> {
  const startIso = normalizeEventDate(String(basePayload.start_date || ''));
  const endIso = normalizeEventDate(String(basePayload.end_date || startIso));

  const coverUrl = basePayload.cover_image_url || basePayload.image_url || null;
  const corePayload: Record<string, unknown> = {
    ...basePayload,
    start_date: startIso,
    end_date: endIso,
    cover_image_url: coverUrl,
    popup_event_role: popupRole,
    brand_applications_open: popupRole === 'brand_application',
    public_registration_open: popupRole === 'public_visitor',
  };
  delete corePayload.image_url;

  if (existingEventId) {
    const { data, error } = await supabase
      .from('events')
      .update(corePayload)
      .eq('id', existingEventId)
      .select('id')
      .single();
    if (error) throw new Error(error.message);
    if (!data?.id) throw new Error('Etkinlik güncellenemedi.');
    return data.id;
  }

  const slug = await uniqueEventSlug(String(basePayload.title || 'etkinlik'));
  const { data, error } = await supabase
    .from('events')
    .insert([{ ...corePayload, slug }])
    .select('id')
    .single();
  if (error) throw new Error(error.message);
  if (!data?.id) throw new Error('Etkinlik kaydı oluşturulamadı.');
  return data.id;
}

export const popupMarketService = {
  async createOrUpdateBrandOwnerEvent(
    userId: string,
    template: PopupEventTemplate,
    existingEventId?: string | null
  ): Promise<string> {
    const title = `${template.campaignTitle} — Marka Başvurusu`;
    return savePopupEvent(
      existingEventId,
      {
        title,
        description: brandEventDescription(template.campaignTitle, template.campaignDates),
        start_date: template.start_date,
        end_date: template.end_date || template.start_date,
        location: template.location || 'İstanbul',
        venue: template.venue || null,
        category: EVENT_CATEGORIES.brand,
        type: 'members_only',
        max_attendees: null,
        price: null,
        requires_receipt: false,
        allow_waitlist: false,
        custom_fields: [],
        registration_required: false,
        registration_deadline: template.end_date || template.start_date,
        cover_image_url: template.image_url || null,
        featured: true,
        status: 'published',
        created_by: userId,
      },
      'brand_application'
    );
  },

  async createOrUpdatePublicVisitorEvent(
    userId: string,
    template: PopupEventTemplate,
    existingEventId?: string | null
  ): Promise<string> {
    const title = `${template.campaignTitle} — A DAY Events Pop-Up Market`;
    return savePopupEvent(
      existingEventId,
      {
        title,
        description: publicEventDescription(template.campaignTitle, template.campaignDates),
        start_date: template.start_date,
        end_date: template.end_date || template.start_date,
        location: template.location || 'İstanbul',
        venue: template.venue || null,
        category: EVENT_CATEGORIES.public,
        type: 'public',
        max_attendees: template.max_attendees ?? null,
        price: template.price ?? null,
        requires_receipt: template.requires_receipt ?? false,
        allow_waitlist: true,
        custom_fields: [],
        registration_required: true,
        registration_deadline: template.end_date || template.start_date,
        cover_image_url: template.image_url || null,
        featured: true,
        status: 'published',
        created_by: userId,
      },
      'public_visitor'
    );
  },

  async clearEventReferences(eventId: string): Promise<void> {
    const settings = await settingsService.getSettings();
    const updates: Record<string, unknown> = {};
    if (settings.popup_brand_event_id === eventId) {
      updates.popup_brand_event_id = null;
      updates.popup_brand_event_active = false;
      updates.active_popup_event_id = null;
    }
    if (settings.popup_public_event_id === eventId) {
      updates.popup_public_event_id = null;
      updates.popup_public_event_active = false;
    }
    if (Object.keys(updates).length > 0) {
      const { error } = await supabase
        .from('platform_settings')
        .update(updates)
        .eq('id', settings.id);
      if (error) throw error;
    }
  },

  async syncEventVisibility(settings: BilgiliBrandSettings, draftOnDeactivate: boolean): Promise<void> {
    if (!draftOnDeactivate) return;
    const updates: Promise<unknown>[] = [];

    const maybeDraft = (eventId: string | null | undefined, active: boolean) => {
      if (eventId && !active) {
        updates.push(supabase.from('events').update({ status: 'draft' }).eq('id', eventId));
      }
    };

    maybeDraft(settings.popup_brand_event_id, settings.popup_brand_event_active);
    maybeDraft(settings.popup_public_event_id, settings.popup_public_event_active);

    if (!settings.popup_campaign_active) {
      if (settings.popup_brand_event_id) {
        updates.push(supabase.from('events').update({ status: 'draft' }).eq('id', settings.popup_brand_event_id));
      }
      if (settings.popup_public_event_id) {
        updates.push(supabase.from('events').update({ status: 'draft' }).eq('id', settings.popup_public_event_id));
      }
    }
    await Promise.all(updates);
  },

  async saveCampaignSettings(
    userId: string,
    settings: Partial<BilgiliBrandSettings>,
    draftOnDeactivate = false
  ): Promise<BilgiliBrandSettings> {
    const psUpdates: Record<string, unknown> = {};
    if (settings.listing_fee !== undefined) psUpdates.brand_listing_fee = settings.listing_fee;
    if (settings.receipt_note !== undefined) psUpdates.receipt_note = settings.receipt_note;
    if (settings.applications_open !== undefined) psUpdates.brand_applications_open = settings.applications_open;
    if (settings.popup_campaign_active !== undefined) psUpdates.popup_campaign_active = settings.popup_campaign_active;
    if (settings.popup_cta_visible !== undefined) psUpdates.popup_cta_visible = settings.popup_cta_visible;
    if (settings.popup_brand_applications_open !== undefined) {
      psUpdates.popup_brand_applications_open = settings.popup_brand_applications_open;
    }
    if (settings.popup_brand_event_id !== undefined) psUpdates.popup_brand_event_id = settings.popup_brand_event_id;
    if (settings.popup_public_event_id !== undefined) psUpdates.popup_public_event_id = settings.popup_public_event_id;
    if (settings.popup_brand_event_active !== undefined) psUpdates.popup_brand_event_active = settings.popup_brand_event_active;
    if (settings.popup_public_event_active !== undefined) psUpdates.popup_public_event_active = settings.popup_public_event_active;
    if (settings.popup_campaign_title !== undefined) psUpdates.active_popup_campaign_title = settings.popup_campaign_title;
    if (settings.popup_campaign_dates !== undefined) psUpdates.popup_campaign_dates = settings.popup_campaign_dates;

    await settingsService.updateSettings(psUpdates, userId);
    const updated = await fetchLegacySettings();
    await this.syncEventVisibility(updated, draftOnDeactivate);
    return updated;
  },

  isPopupCampaignVisible(settings: BilgiliBrandSettings): boolean {
    return !!settings.popup_campaign_active;
  },

  isCtaVisible(settings: BilgiliBrandSettings): boolean {
    return (
      this.isBrandApplicationsOpen(settings) &&
      settings.popup_cta_visible
    );
  },

  isBrandApplicationsOpen(settings: BilgiliBrandSettings): boolean {
    return !!settings.popup_campaign_active && !!settings.popup_brand_applications_open;
  },

  getPopupApplyPath(): string {
    return POPUP_APPLY_PATH;
  },
};
