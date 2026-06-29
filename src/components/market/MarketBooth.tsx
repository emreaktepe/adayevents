import React from 'react';
import { Tag } from 'lucide-react';
import { brandService } from '../../services/brandService';
import type { DigitalMarketBoothWithBrand } from '../../types/digitalMarket';
import { pickBoothVariant } from './booths';

const CATEGORY_ACCENT: Record<string, string> = {
  gida: '#F5C518',
  moda: '#F22F8C',
  teknoloji: '#1B4FD8',
  guzellik: '#F22F8C',
  hizmet: '#1B4FD8',
  'el-sanatlari': '#E5242A',
  saglik: '#1B4FD8',
  egitim: '#F22F8C',
  'ev-yasam': '#1B4FD8',
  diger: '#E5242A',
};

/** Stant tente/aksan rengini çöz: özel renk > kategori rengi > marka kırmızısı */
export function resolveBoothAccent(booth: { accent_color?: string | null; brand: { category: string } }): string {
  return booth.accent_color || CATEGORY_ACCENT[booth.brand.category] || '#E5242A';
}

interface MarketBoothProps {
  booth: DigitalMarketBoothWithBrand;
  index: number;
  onEnter: (booth: DigitalMarketBoothWithBrand) => void;
}

const MarketBooth: React.FC<MarketBoothProps> = ({ booth, index, onEnter }) => {
  const { brand } = booth;
  const accent = resolveBoothAccent(booth);
  const BoothArt = pickBoothVariant(index, brand.category);
  const hasCampaign = !!booth.has_campaign;

  return (
    <button
      type="button"
      onClick={() => onEnter(booth)}
      className="group relative flex w-52 flex-shrink-0 snap-center flex-col items-center text-center focus:outline-none"
      aria-label={`${brand.name} stantına gir`}
    >
      {/* Kampanya parıltısı */}
      {hasCampaign && (
        <span className="pointer-events-none absolute left-1/2 top-8 h-32 w-40 -translate-x-1/2 rounded-full bg-aday-yellow/40 blur-2xl" />
      )}

      {/* İzometrik stant */}
      <div className="relative w-full transition-transform duration-300 ease-out group-hover:-translate-y-1.5">
        <BoothArt
          accent={accent}
          logoUrl={brand.logo_url}
          name={brand.name}
          className="h-auto w-full overflow-visible drop-shadow-[0_6px_10px_rgba(42,38,32,0.12)]"
        />

        {/* Kampanya flaması + sticker */}
        {hasCampaign && (
          <div className="absolute -top-1 right-4 animate-float-soft">
            <div className="relative flex items-center">
              <span className="absolute -left-3 top-1/2 h-7 w-px -translate-y-1/2 bg-aday-ink/30" />
              <span className="rounded-md bg-aday-red px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-sticker-sm">
                {booth.has_discount_code ? 'İndirim Kodu' : 'Kampanya'}
              </span>
            </div>
          </div>
        )}
        {hasCampaign && (
          <span className="absolute -top-2 left-3 flex h-9 w-9 rotate-[-12deg] items-center justify-center rounded-full bg-aday-yellow text-sm font-extrabold text-aday-ink shadow-sticker-sm">
            %
          </span>
        )}
      </div>

      {/* Nameplate */}
      <div className="-mt-2 w-[88%] rounded-xl border border-aday-ink/10 bg-white px-3 py-2 shadow-sticker-sm transition-colors group-hover:border-aday-ink/20">
        <p className="truncate font-display text-sm font-bold text-aday-ink">{brand.name}</p>
        <p className="truncate text-[11px] text-gray-500">{brandService.getCategoryLabel(brand.category)}</p>
        {hasCampaign && (
          <span
            className="mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
            style={{ backgroundColor: `${accent}1A`, color: accent }}
          >
            <Tag className="h-2.5 w-2.5" />
            Aktif kampanya
          </span>
        )}
      </div>
    </button>
  );
};

export default MarketBooth;
