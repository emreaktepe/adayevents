import { supabase } from '../lib/supabase';
import type { BilgiliBrandSettings, PopupEventTemplate } from '../types/bilgiliBrand';
import { brandService } from './brandService';

const POPUP_APPLY_PATH = '/bilgili-markalar/pop-up-basvur';

/** events.category CHECK constraint ile uyumlu değerler */
const EVENT_CATEGORIES = {
  brand: 'networking',
  public: 'social',
} as const;

function brandEventDescription(campaignTitle: string, campaignDates?: string | null): string {
  const dates = campaignDates ? `\n\nTarih: ${campaignDates}` : '';
  return (
    `${campaignTitle} kapsamında pop-up markette stand açmak isteyen Bilgili Marka sahipleri bu etkinlik üzerinden başvuru yapabilir.${dates}\n\n` +
    `Başvuru için portaldeki pop-up başvuru sayfasını kullanın: ${POPUP_APPLY_PATH}\n\n` +
    `Zaten onaylı markanız varsa mevcut markanızı seçerek başvurabilir; yoksa yeni marka başvurusu oluşturabilirsiniz.`
  );
}

function publicEventDescription(campaignTitle: string, campaignDates?: string | null): string {
  const dates = campaignDates ? `\n\nTarih: ${campaignDates}` : '';
  return (
    `${campaignTitle} — Bilgi mezunlarının markalarını bir araya getiren pop-up market etkinliğine davetlisiniz!${dates}\n\n` +
    `Etkinliğe katılmak için kayıt olun. Bilgili Markalar vitrinini keşfetmek için: /bilgili-markalar`
  );
}

function normalizeEventDate(value: string): string {
  if (!value) return new Date().toISOString();
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toISOString();
}

async function savePopupEvent(
  existingEventId: string | null | undefined,
  basePayload: Record<string, unknown>,
  popupRole: 'brand_application' | 'public_visitor'
): Promise<string> {
  const startIso = normalizeEventDate(String(basePayload.start_date || ''));
  const endIso = normalizeEventDate(String(basePayload.end_date || startIso));

  const corePayload: Record<string, unknown> = {
    ...basePayload,
    start_date: startIso,
    end_date: endIso,
  };

  const withRole = { ...corePayload, popup_event_role: popupRole };

  const run = async (payload: Record<string, unknown>) => {
    if (existingEventId) {
      return supabase.from('events').update(payload).eq('id', existingEventId).select('id').single();
    }
    return supabase.from('events').insert([payload]).select('id').single();
  };

  let { data, error } = await run(withRole);

  if (error && /popup_event_role/i.test(error.message)) {
    console.warn(
      'events.popup_event_role kolonu bulunamadı — add_popup_market_campaign.sql çalıştırın. Rol olmadan kaydediliyor.'
    );
    ({ data, error } = await run(corePayload));
  }

  if (error) {
    const hint =
      /category|check constraint/i.test(error.message)
        ? ' Geçersiz etkinlik alanı (kategori/tür).'
        : /popup_event_role|column/i.test(error.message)
          ? ' Supabase\'de add_popup_market_campaign.sql migration\'ını çalıştırın.'
          : '';
    throw new Error(`${error.message}${hint}`);
  }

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
    const payload = {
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
      image_url: template.image_url || null,
      featured: true,
      status: 'published',
      created_by: userId,
    };

    return savePopupEvent(existingEventId, payload, 'brand_application');
  },

  async createOrUpdatePublicVisitorEvent(
    userId: string,
    template: PopupEventTemplate,
    existingEventId?: string | null
  ): Promise<string> {
    const title = `${template.campaignTitle} — A Day Pop-Up Market`;
    const payload = {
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
      image_url: template.image_url || null,
      featured: true,
      status: 'published',
      created_by: userId,
    };

    return savePopupEvent(existingEventId, payload, 'public_visitor');
  },

  /** Pop-up kampanya / marka referanslarını kaldırır — etkinlik silmeden önce çağrılmalı */
  async clearEventReferences(eventId: string): Promise<void> {
    const { data: settingsRows, error: fetchError } = await supabase
      .from('bilgili_brand_settings')
      .select('id, popup_brand_event_id, popup_public_event_id');
    if (fetchError) throw fetchError;

    for (const row of settingsRows || []) {
      const updates: Record<string, unknown> = {};
      if (row.popup_brand_event_id === eventId) {
        updates.popup_brand_event_id = null;
        updates.popup_brand_event_active = false;
      }
      if (row.popup_public_event_id === eventId) {
        updates.popup_public_event_id = null;
        updates.popup_public_event_active = false;
      }
      if (Object.keys(updates).length > 0) {
        const { error } = await supabase
          .from('bilgili_brand_settings')
          .update(updates)
          .eq('id', row.id);
        if (error) throw error;
      }
    }

    const { error: brandsError } = await supabase
      .from('bilgili_brands')
      .update({ popup_event_id: null })
      .eq('popup_event_id', eventId);
    if (brandsError) throw brandsError;
  },

  async syncEventVisibility(
    settings: BilgiliBrandSettings,
    draftOnDeactivate: boolean
  ): Promise<void> {
    if (!draftOnDeactivate) return;

    const updates: Promise<unknown>[] = [];

    if (settings.popup_brand_event_id && !settings.popup_brand_event_active) {
      updates.push(
        supabase
          .from('events')
          .update({ status: 'draft' })
          .eq('id', settings.popup_brand_event_id)
      );
    }
    if (settings.popup_public_event_id && !settings.popup_public_event_active) {
      updates.push(
        supabase
          .from('events')
          .update({ status: 'draft' })
          .eq('id', settings.popup_public_event_id)
      );
    }
    if (!settings.popup_campaign_active) {
      if (settings.popup_brand_event_id) {
        updates.push(
          supabase.from('events').update({ status: 'draft' }).eq('id', settings.popup_brand_event_id)
        );
      }
      if (settings.popup_public_event_id) {
        updates.push(
          supabase.from('events').update({ status: 'draft' }).eq('id', settings.popup_public_event_id)
        );
      }
    }

    await Promise.all(updates);
  },

  async saveCampaignSettings(
    userId: string,
    settings: Partial<BilgiliBrandSettings>,
    draftOnDeactivate = false
  ): Promise<BilgiliBrandSettings> {
    await brandService.updateSettings(settings, userId);
    const updated = await brandService.getSettings();
    await this.syncEventVisibility(updated, draftOnDeactivate);
    return updated;
  },

  isPopupCampaignVisible(settings: BilgiliBrandSettings): boolean {
    return !!settings.popup_campaign_active;
  },

  isCtaVisible(settings: BilgiliBrandSettings): boolean {
    return (
      settings.popup_campaign_active &&
      settings.popup_cta_visible &&
      settings.popup_brand_applications_open
    );
  },

  getPopupApplyPath(): string {
    return POPUP_APPLY_PATH;
  },
};
