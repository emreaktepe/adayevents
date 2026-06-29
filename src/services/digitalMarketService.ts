import { supabase } from '../lib/supabase';
import { brandService } from './brandService';
import type { BrandCampaign, BrandProduct, BrandPublic, BrandSalesChannel } from '../types/brand';
import {
  DEFAULT_DIGITAL_MARKET_CONFIG,
  type DigitalMarketBooth,
  type DigitalMarketBoothWithBrand,
  type DigitalMarketConfig,
  type LiveDigitalMarket,
} from '../types/digitalMarket';

export interface BoothBundle {
  products: BrandProduct[];
  campaigns: BrandCampaign[];
  salesChannels: BrandSalesChannel[];
}

async function fetchConfig(): Promise<DigitalMarketConfig> {
  const { data, error } = await supabase
    .from('digital_market_config')
    .select('*')
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return { ...DEFAULT_DIGITAL_MARKET_CONFIG, ...(data || {}) } as DigitalMarketConfig;
}

/** Booth listesini onaylı marka bilgisiyle birleştir */
function joinBooths(
  booths: DigitalMarketBooth[],
  brandMap: Map<string, BrandPublic>
): DigitalMarketBoothWithBrand[] {
  return booths
    .map((b) => {
      const brand = brandMap.get(b.brand_id);
      return brand ? { ...b, brand } : null;
    })
    .filter((b): b is DigitalMarketBoothWithBrand => b !== null);
}

export const digitalMarketService = {
  /** Ziyaretçi: canlı pazar (config + aktif stantlar + kampanya rozetleri) */
  async getLiveMarket(): Promise<LiveDigitalMarket> {
    try {
      const [config, boothsRes, brands] = await Promise.all([
        fetchConfig(),
        supabase.from('digital_market_booths').select('*').eq('is_active', true).order('sort_order'),
        brandService.getApprovedBrands(),
      ]);
      if (boothsRes.error) throw boothsRes.error;
      const brandMap = new Map(brands.map((b) => [b.id, b]));
      const booths = joinBooths((boothsRes.data || []) as DigitalMarketBooth[], brandMap);

      // Kampanya rozetleri: tek sorguda; RLS misafire public, üyeye + members_only döner
      const brandIds = booths.map((b) => b.brand_id);
      if (brandIds.length > 0) {
        const { data: camps } = await supabase
          .from('brand_campaigns')
          .select('brand_id, discount_code')
          .in('brand_id', brandIds)
          .eq('status', 'active');
        const codeByBrand = new Map<string, boolean>();
        for (const c of camps || []) {
          const has = codeByBrand.get(c.brand_id) || !!c.discount_code;
          codeByBrand.set(c.brand_id, has);
        }
        for (const booth of booths) {
          if (codeByBrand.has(booth.brand_id)) {
            booth.has_campaign = true;
            booth.has_discount_code = codeByBrand.get(booth.brand_id);
          }
        }
      }

      return { config, booths };
    } catch {
      return { config: DEFAULT_DIGITAL_MARKET_CONFIG, booths: [] };
    }
  },

  /** Stant açılınca lazy yüklenen ürün/kampanya/satış kanalı paketi */
  async getBoothBundle(brandId: string, isMember: boolean): Promise<BoothBundle> {
    const [products, campaigns, salesChannels] = await Promise.all([
      brandService.getProducts(brandId).catch(() => [] as BrandProduct[]),
      brandService.getCampaigns(brandId, isMember).catch(() => [] as BrandCampaign[]),
      brandService.getSalesChannels(brandId).catch(() => [] as BrandSalesChannel[]),
    ]);
    return { products, campaigns, salesChannels };
  },

  // ---------------- Admin ----------------

  async getConfig(): Promise<DigitalMarketConfig> {
    return fetchConfig();
  },

  async updateConfig(
    updates: Partial<Pick<DigitalMarketConfig, 'title' | 'subtitle' | 'is_live'>>,
    adminId: string
  ): Promise<void> {
    const config = await fetchConfig();
    if (config.id) {
      const { error } = await supabase
        .from('digital_market_config')
        .update({ ...updates, updated_by: adminId, updated_at: new Date().toISOString() })
        .eq('id', config.id);
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from('digital_market_config')
        .insert({ ...DEFAULT_DIGITAL_MARKET_CONFIG, ...updates, id: undefined, updated_by: adminId });
      if (error) throw error;
    }
  },

  /** Admin: tüm stantlar (pasifler dahil) marka bilgisiyle */
  async listBooths(): Promise<DigitalMarketBoothWithBrand[]> {
    const [boothsRes, brands] = await Promise.all([
      supabase.from('digital_market_booths').select('*').order('sort_order'),
      brandService.getApprovedBrands(true),
    ]);
    if (boothsRes.error) throw boothsRes.error;
    const brandMap = new Map(brands.map((b) => [b.id, b]));
    return joinBooths((boothsRes.data || []) as DigitalMarketBooth[], brandMap);
  },

  async addBooth(brandId: string): Promise<DigitalMarketBooth> {
    const { data: maxRow } = await supabase
      .from('digital_market_booths')
      .select('sort_order')
      .order('sort_order', { ascending: false })
      .limit(1)
      .maybeSingle();
    const nextOrder = (maxRow?.sort_order ?? -1) + 1;
    const { data, error } = await supabase
      .from('digital_market_booths')
      .insert({ brand_id: brandId, sort_order: nextOrder, is_active: true })
      .select('*')
      .single();
    if (error) throw error;
    return data as DigitalMarketBooth;
  },

  async removeBooth(id: string): Promise<void> {
    const { error } = await supabase.from('digital_market_booths').delete().eq('id', id);
    if (error) throw error;
  },

  async setBoothActive(id: string, isActive: boolean): Promise<void> {
    const { error } = await supabase.from('digital_market_booths').update({ is_active: isActive }).eq('id', id);
    if (error) throw error;
  },

  async setBoothAccent(id: string, accentColor: string | null): Promise<void> {
    const { error } = await supabase
      .from('digital_market_booths')
      .update({ accent_color: accentColor })
      .eq('id', id);
    if (error) throw error;
  },

  /** Sıralı id listesine göre sort_order'ları günceller */
  async saveOrder(orderedIds: string[]): Promise<void> {
    await Promise.all(
      orderedIds.map((id, index) =>
        supabase.from('digital_market_booths').update({ sort_order: index }).eq('id', id)
      )
    );
  },
};
