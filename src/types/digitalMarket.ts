import type { BrandPublic } from './brand';

export interface DigitalMarketConfig {
  id: string;
  title: string;
  subtitle?: string | null;
  is_live: boolean;
  updated_at: string;
  updated_by?: string | null;
}

export interface DigitalMarketBooth {
  id: string;
  brand_id: string;
  sort_order: number;
  accent_color?: string | null;
  is_active: boolean;
  created_at: string;
}

/** Marka bilgisiyle birleştirilmiş stant (ziyaretçi + admin listesi) */
export interface DigitalMarketBoothWithBrand extends DigitalMarketBooth {
  brand: BrandPublic;
  /** Ziyaretçi sahnesinde rozet için: aktif (görünür) kampanya var mı */
  has_campaign?: boolean;
  /** Kampanyada indirim kodu var mı (rozet metnini belirler) */
  has_discount_code?: boolean;
}

/** Ziyaretçi sayfasının ihtiyaç duyduğu canlı pazar paketi */
export interface LiveDigitalMarket {
  config: DigitalMarketConfig;
  booths: DigitalMarketBoothWithBrand[];
}

export const DEFAULT_DIGITAL_MARKET_CONFIG: DigitalMarketConfig = {
  id: '',
  title: 'A DAY Events Pop-Up Sokağı',
  subtitle: 'Yerel ve butik markaları dijital pazarda keşfet',
  is_live: false,
  updated_at: new Date().toISOString(),
};
