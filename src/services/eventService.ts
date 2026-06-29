import { supabase } from '../lib/supabase';
import { popupMarketService } from './popupMarketService';
import type { AdayEvent, EventBrandApplication, EventBrandApplicationCounts, EventFormInput, EventRegistration, EventRegistrationStatus } from '../types/event';
import { slugifyBrandName } from '../utils/brandShuffle';

async function uniqueEventSlug(title: string, excludeId?: string): Promise<string> {
  let slug = slugifyBrandName(title);
  if (!slug) slug = `etkinlik-${Date.now()}`;
  const { data } = await supabase.from('events').select('slug, id').like('slug', `${slug}%`);
  const existing = new Set((data || []).filter((r) => r.id !== excludeId).map((r) => r.slug));
  if (!existing.has(slug)) return slug;
  let n = 2;
  while (existing.has(`${slug}-${n}`)) n++;
  return `${slug}-${n}`;
}

export const eventService = {
  async getPublishedEvents(): Promise<AdayEvent[]> {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .eq('status', 'published')
      .order('start_date', { ascending: true });
    if (error) throw error;
    return (data || []) as AdayEvent[];
  },

  async getUpcomingEvents(limit = 3): Promise<AdayEvent[]> {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .eq('status', 'published')
      .gte('start_date', new Date().toISOString())
      .order('start_date', { ascending: true })
      .limit(limit);
    if (error) throw error;
    return (data || []) as AdayEvent[];
  },

  async getEventBySlug(slug: string): Promise<AdayEvent | null> {
    const { data, error } = await supabase.from('events').select('*').eq('slug', slug).maybeSingle();
    if (error) throw error;
    if (!data || (data.status !== 'published' && data.status !== 'completed')) return data as AdayEvent | null;
    return data as AdayEvent;
  },

  async getAllEvents(): Promise<AdayEvent[]> {
    const { data, error } = await supabase.from('events').select('*').order('start_date', { ascending: false });
    if (error) throw error;
    return (data || []) as AdayEvent[];
  },

  async getEventWithRegistrations(eventId: string): Promise<{ event: AdayEvent; registrations: EventRegistration[] }> {
    const [{ data: event, error: evErr }, { data: regs, error: regErr }] = await Promise.all([
      supabase.from('events').select('*').eq('id', eventId).single(),
      supabase.from('event_registrations').select('*').eq('event_id', eventId).order('created_at', { ascending: false }),
    ]);
    if (evErr) throw evErr;
    if (regErr) throw regErr;
    return { event: event as AdayEvent, registrations: (regs || []) as EventRegistration[] };
  },

  async createEvent(input: EventFormInput & { title: string; start_date: string }, userId?: string): Promise<AdayEvent> {
    const slug = await uniqueEventSlug(input.title);
    const { data, error } = await supabase
      .from('events')
      .insert({
        ...input,
        slug,
        status: input.status || 'draft',
        created_by: userId || null,
      })
      .select()
      .single();
    if (error) throw error;
    return data as AdayEvent;
  },

  async updateEvent(id: string, updates: Partial<EventFormInput> & Partial<AdayEvent>): Promise<AdayEvent> {
    const payload = { ...updates } as Record<string, unknown>;
    if (updates.title) {
      payload.slug = await uniqueEventSlug(updates.title, id);
    }
    const { data, error } = await supabase.from('events').update(payload).eq('id', id).select().single();
    if (error) throw error;
    return data as AdayEvent;
  },

  async deleteEvent(id: string): Promise<void> {
    await popupMarketService.clearEventReferences(id);
    const { error } = await supabase.from('events').delete().eq('id', id);
    if (error) throw error;
  },

  async uploadEventCover(userId: string, file: File): Promise<string> {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `events/${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from('brand-assets').upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || `image/${ext === 'jpg' ? 'jpeg' : ext}`,
    });
    if (error) throw new Error(`Kapak yüklenemedi: ${error.message}`);
    const { data } = supabase.storage.from('brand-assets').getPublicUrl(path);
    return data.publicUrl;
  },

  async registerForEvent(
    eventId: string,
    input: { name: string; email: string; phone?: string },
    userId?: string
  ): Promise<EventRegistration> {
    const { data, error } = await supabase
      .from('event_registrations')
      .insert({
        event_id: eventId,
        user_id: userId || null,
        name: input.name.trim(),
        email: input.email.trim(),
        phone: input.phone?.trim() || null,
      })
      .select()
      .single();
    if (error) throw error;
    return data as EventRegistration;
  },

  async applyBrandToEvent(eventId: string, brandId: string, userId: string, boothNotes?: string): Promise<import('../types/event').EventBrandApplication> {
    const { data, error } = await supabase
      .from('event_brand_applications')
      .insert({
        event_id: eventId,
        brand_id: brandId,
        user_id: userId,
        booth_notes: boothNotes?.trim() || null,
      })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async getBrandApplications(eventId?: string): Promise<EventBrandApplication[]> {
    let query = supabase
      .from('event_brand_applications')
      .select('*, brand:brands(id, name, slug, logo_url, status, user_id), event:events(*)')
      .order('created_at', { ascending: false });
    if (eventId) query = query.eq('event_id', eventId);
    const { data, error } = await query;
    if (error) throw error;

    const apps = (data || []) as EventBrandApplication[];
    const userIds = [...new Set(apps.map((a) => a.user_id).filter(Boolean))];
    if (userIds.length === 0) return apps;

    const [{ data: users }, { data: members }] = await Promise.all([
      supabase.from('users').select('id, email').in('id', userIds),
      supabase.from('members').select('user_id, full_name').in('user_id', userIds),
    ]);
    const emailMap = new Map((users || []).map((u) => [u.id, u.email]));
    const nameMap = new Map((members || []).map((m) => [m.user_id, m.full_name]));

    return apps.map((app) => ({
      ...app,
      applicant_email: emailMap.get(app.user_id) ?? null,
      applicant_name: nameMap.get(app.user_id) ?? null,
    }));
  },

  async getBrandApplicationCounts(eventId: string): Promise<EventBrandApplicationCounts> {
    const { data, error } = await supabase
      .from('event_brand_applications')
      .select('status')
      .eq('event_id', eventId);
    if (error) throw error;
    const rows = data || [];
    return {
      pending: rows.filter((r) => r.status === 'pending').length,
      approved: rows.filter((r) => r.status === 'approved').length,
      rejected: rows.filter((r) => r.status === 'rejected').length,
      total: rows.length,
    };
  },

  async getMyBrandApplications(userId: string) {
    const { data, error } = await supabase
      .from('event_brand_applications')
      .select('*, event:events(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []) as import('../types/event').EventBrandApplication[];
  },

  async updateBrandApplicationStatus(
    applicationId: string,
    status: 'approved' | 'rejected',
    adminNotes?: string
  ): Promise<void> {
    const { error } = await supabase
      .from('event_brand_applications')
      .update({ status, admin_notes: adminNotes || null })
      .eq('id', applicationId);
    if (error) throw error;
  },

  async updateRegistrationStatus(regId: string, status: EventRegistrationStatus): Promise<void> {
    const { error } = await supabase.from('event_registrations').update({ status }).eq('id', regId);
    if (error) throw error;
  },

  async deleteRegistration(regId: string): Promise<void> {
    const { error } = await supabase.from('event_registrations').delete().eq('id', regId);
    if (error) throw error;
  },

  async getRegistrationCount(eventId: string): Promise<number> {
    const { count, error } = await supabase
      .from('event_registrations')
      .select('*', { count: 'exact', head: true })
      .eq('event_id', eventId);
    if (error) throw error;
    return count || 0;
  },
};
