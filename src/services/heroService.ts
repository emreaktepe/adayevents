import { supabase } from '../lib/supabase';

export interface HeroSlide {
  id: string;
  imageUrl: string;
  linkUrl?: string;
  embedHtml?: string;
  showCard?: boolean;
  showOnEventsPage?: boolean;
  status: 'active' | 'inactive';
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateHeroSlide {
  imageUrl: string;
  linkUrl?: string;
  embedHtml?: string;
  showCard?: boolean;
  showOnEventsPage?: boolean;
  status?: 'active' | 'inactive';
  sortOrder?: number;
}

export interface UpdateHeroSlide {
  imageUrl?: string;
  linkUrl?: string;
  embedHtml?: string;
  showCard?: boolean;
  showOnEventsPage?: boolean;
  status?: 'active' | 'inactive';
  sortOrder?: number;
}

const mapRow = (row: any): HeroSlide => ({
  id: row.id,
  imageUrl: row.image_url,
  linkUrl: row.link_url || undefined,
  embedHtml: row.embed_html || undefined,
  showCard: row.show_card ?? false,
  showOnEventsPage: row.show_on_events_page ?? false,
  status: row.status,
  sortOrder: row.sort_order ?? 0,
  createdAt: new Date(row.created_at),
  updatedAt: new Date(row.updated_at),
});

export const heroService = {
  async getActiveSlides(): Promise<HeroSlide[]> {
    const { data, error } = await supabase
      .from('hero_slides')
      .select('*')
      .eq('status', 'active')
      .order('sort_order', { ascending: true });

    if (error) throw error;
    return data?.map(mapRow) || [];
  },

  async getEventsPageSlides(): Promise<HeroSlide[]> {
    const { data, error } = await supabase
      .from('hero_slides')
      .select('*')
      .eq('status', 'active')
      .eq('show_on_events_page', true)
      .order('sort_order', { ascending: true });

    if (error) throw error;
    return data?.map(mapRow) || [];
  },

  async getAllSlides(): Promise<HeroSlide[]> {
    const { data, error } = await supabase
      .from('hero_slides')
      .select('*')
      .order('sort_order', { ascending: true });

    if (error) throw error;
    return data?.map(mapRow) || [];
  },

  async createSlide(payload: CreateHeroSlide): Promise<HeroSlide> {
    const { data, error } = await supabase
      .from('hero_slides')
      .insert({
        image_url: payload.imageUrl,
        link_url: payload.linkUrl,
        embed_html: payload.embedHtml,
        show_card: payload.showCard ?? false,
        show_on_events_page: payload.showOnEventsPage ?? false,
        status: payload.status ?? 'active',
        sort_order: payload.sortOrder ?? 0,
      })
      .select()
      .single();

    if (error) throw error;
    return mapRow(data);
  },

  async updateSlide(id: string, payload: UpdateHeroSlide): Promise<HeroSlide> {
    const updateData: Record<string, unknown> = {};
    if (payload.imageUrl !== undefined) updateData.image_url = payload.imageUrl;
    if (payload.linkUrl !== undefined) updateData.link_url = payload.linkUrl;
    if (payload.embedHtml !== undefined) updateData.embed_html = payload.embedHtml;
    if (payload.showCard !== undefined) updateData.show_card = payload.showCard;
    if (payload.showOnEventsPage !== undefined) updateData.show_on_events_page = payload.showOnEventsPage;
    if (payload.status !== undefined) updateData.status = payload.status;
    if (payload.sortOrder !== undefined) updateData.sort_order = payload.sortOrder;

    const { data, error } = await supabase
      .from('hero_slides')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return mapRow(data);
  },

  async deleteSlide(id: string): Promise<void> {
    const { error } = await supabase
      .from('hero_slides')
      .delete()
      .eq('id', id);
    if (error) throw error;
  },
};
