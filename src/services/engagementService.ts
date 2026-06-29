import { supabase } from '../lib/supabase';

export type EngagementType =
  | 'brand_view'
  | 'campaign_click'
  | 'sales_channel_click'
  | 'favorite_add'
  | 'event_register';

export const engagementService = {
  async track(
    eventType: EngagementType,
    options?: { brandId?: string; memberId?: string; metadata?: Record<string, unknown> }
  ): Promise<void> {
    const { error } = await supabase.from('engagement_events').insert({
      event_type: eventType,
      brand_id: options?.brandId || null,
      member_id: options?.memberId || null,
      metadata: options?.metadata || {},
    });
    if (error) console.error('Engagement track error:', error);
  },

  async getSummary(daysBack = 30): Promise<{ event_type: string; event_count: number }[]> {
    const { data, error } = await supabase.rpc('get_engagement_summary', { days_back: daysBack });
    if (error) throw error;
    return (data || []) as { event_type: string; event_count: number }[];
  },

  async getTopBrands(limit = 10): Promise<{ id: string; name: string; slug: string; view_count: number }[]> {
    const { data, error } = await supabase
      .from('brands')
      .select('id, name, slug, view_count')
      .eq('status', 'approved')
      .order('view_count', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data || [];
  },

  async toggleFavorite(memberId: string, brandId: string): Promise<boolean> {
    const { data: existing } = await supabase
      .from('member_favorites')
      .select('id')
      .eq('member_id', memberId)
      .eq('brand_id', brandId)
      .maybeSingle();

    if (existing) {
      await supabase.from('member_favorites').delete().eq('id', existing.id);
      return false;
    }

    const { error } = await supabase.from('member_favorites').insert({ member_id: memberId, brand_id: brandId });
    if (error) throw error;
    await this.track('favorite_add', { brandId, memberId });
    return true;
  },

  async getFavorites(memberId: string): Promise<string[]> {
    const { data, error } = await supabase
      .from('member_favorites')
      .select('brand_id')
      .eq('member_id', memberId);
    if (error) throw error;
    return (data || []).map((r) => r.brand_id);
  },
};
