import { supabase } from '../lib/supabase';

export interface HeroSlide {
  id: string;
  imageUrl: string;
  linkUrl?: string;
  embedHtml?: string;
  showCard?: boolean;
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
  status?: 'active' | 'inactive';
  sortOrder?: number;
}

export interface UpdateHeroSlide {
  imageUrl?: string;
  linkUrl?: string;
  embedHtml?: string;
  showCard?: boolean;
  status?: 'active' | 'inactive';
  sortOrder?: number;
}

export const heroService = {
  async getActiveSlides(): Promise<HeroSlide[]> {
    const { data, error } = await supabase
      .from('hero_slides')
      .select('*')
      .eq('status', 'active')
      .order('sort_order', { ascending: true });

    if (error) throw error;

    return (
      data?.map((row: any) => ({
        id: row.id,
        imageUrl: row.image_url,
        linkUrl: row.link_url || undefined,
        embedHtml: row.embed_html || undefined,
        showCard: row.show_card ?? false,
        status: row.status,
        sortOrder: row.sort_order ?? 0,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at)
      })) || []
    );
  },

  async getAllSlides(): Promise<HeroSlide[]> {
    const { data, error } = await supabase
      .from('hero_slides')
      .select('*')
      .order('sort_order', { ascending: true });

    if (error) throw error;

    return (
      data?.map((row: any) => ({
        id: row.id,
        imageUrl: row.image_url,
        linkUrl: row.link_url || undefined,
        embedHtml: row.embed_html || undefined,
        showCard: row.show_card ?? false,
        status: row.status,
        sortOrder: row.sort_order ?? 0,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at)
      })) || []
    );
  },

  async createSlide(payload: CreateHeroSlide): Promise<HeroSlide> {
    const { data, error } = await supabase
      .from('hero_slides')
      .insert({
        image_url: payload.imageUrl,
        link_url: payload.linkUrl,
        embed_html: payload.embedHtml,
        show_card: payload.showCard ?? false,
        status: payload.status ?? 'active',
        sort_order: payload.sortOrder ?? 0
      })
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      imageUrl: data.image_url,
      linkUrl: data.link_url || undefined,
      embedHtml: data.embed_html || undefined,
      showCard: data.show_card ?? false,
      status: data.status,
      sortOrder: data.sort_order ?? 0,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at)
    };
  },

  async updateSlide(id: string, payload: UpdateHeroSlide): Promise<HeroSlide> {
    const updateData: any = {};
    if (payload.imageUrl !== undefined) updateData.image_url = payload.imageUrl;
    if (payload.linkUrl !== undefined) updateData.link_url = payload.linkUrl;
    if (payload.embedHtml !== undefined) updateData.embed_html = payload.embedHtml;
    if (payload.showCard !== undefined) updateData.show_card = payload.showCard;
    if (payload.status !== undefined) updateData.status = payload.status;
    if (payload.sortOrder !== undefined) updateData.sort_order = payload.sortOrder;

    const { data, error } = await supabase
      .from('hero_slides')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      imageUrl: data.image_url,
      linkUrl: data.link_url || undefined,
      embedHtml: data.embed_html || undefined,
      showCard: data.show_card ?? false,
      status: data.status,
      sortOrder: data.sort_order ?? 0,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at)
    };
  },

  async deleteSlide(id: string): Promise<void> {
    const { error } = await supabase
      .from('hero_slides')
      .delete()
      .eq('id', id);
    if (error) throw error;
  }
};


