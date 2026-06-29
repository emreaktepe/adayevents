import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, CheckCircle, Copy, ExternalLink,
  Gift, Loader2, LogIn, ShoppingBag, Store, Tag, X,
} from 'lucide-react';
import { brandService } from '../../services/brandService';
import { digitalMarketService, type BoothBundle } from '../../services/digitalMarketService';
import type { BrandCampaign } from '../../types/brand';
import type { DigitalMarketBoothWithBrand } from '../../types/digitalMarket';
import { resolveBoothAccent } from './MarketBooth';

interface Props {
  booth: DigitalMarketBoothWithBrand;
  isMember: boolean;
  onClose: () => void;
}

const CopyCode: React.FC<{ code: string; accent: string }> = ({ code, accent }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { /* ignore */ }
  };
  return (
    <div className="flex items-center gap-2">
      <code className="flex-1 rounded-xl border-2 border-aday-ink/15 bg-aday-cream px-3 py-2 font-mono text-sm font-bold tracking-wider text-aday-ink">
        {code}
      </code>
      <button
        type="button" onClick={copy}
        className="flex-shrink-0 rounded-xl border-2 border-aday-ink p-2.5 text-white shadow-sticker-sm transition-transform active:translate-y-0.5"
        style={{ backgroundColor: accent }}
        aria-label="Kopyala"
      >
        {copied ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      </button>
    </div>
  );
};

const CampaignBlock: React.FC<{ campaign: BrandCampaign; accent: string }> = ({ campaign, accent }) => (
  <div className="rounded-2xl border-2 border-aday-ink/10 bg-white p-4 shadow-sticker-sm">
    <div className="mb-2 flex items-center gap-2">
      <span className="flex h-7 w-7 items-center justify-center rounded-lg text-white" style={{ backgroundColor: accent }}>
        <Gift className="h-3.5 w-3.5" />
      </span>
      <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: accent }}>Kampanya</p>
    </div>
    <h4 className="font-display text-sm font-bold text-aday-ink">{campaign.title}</h4>
    {campaign.description && (
      <p className="mt-1 text-xs leading-relaxed text-gray-600">{campaign.description}</p>
    )}
    {campaign.valid_until && (
      <p className="mt-1.5 text-[11px] text-gray-400">
        Son: {new Date(campaign.valid_until).toLocaleDateString('tr-TR')}
      </p>
    )}
    {campaign.discount_code && (
      <div className="mt-3">
        <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-gray-400">Üyeye özel kod</p>
        <CopyCode code={campaign.discount_code} accent={accent} />
      </div>
    )}
  </div>
);

const BrandSidePanel: React.FC<Props> = ({ booth, isMember, onClose }) => {
  const { brand } = booth;
  const accent = resolveBoothAccent(booth);
  const [bundle, setBundle] = useState<BoothBundle | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true); setBundle(null);
    digitalMarketService.getBoothBundle(brand.id, isMember)
      .then(b => { if (active) setBundle(b); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [brand.id, isMember]);

  const products = bundle?.products ?? [];
  const campaigns = bundle?.campaigns ?? [];
  const salesChannels = bundle?.salesChannels ?? [];

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border-2 border-aday-ink bg-white shadow-sticker">
      {/* ── Cover header ── */}
      <div className="relative flex-shrink-0" style={{ height: 120 }}>
        {brand.cover_image_url ? (
          <img src={brand.cover_image_url} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="h-full w-full" style={{ background: `linear-gradient(135deg, ${accent}dd, ${accent}77)` }} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />

        {/* renk şeridi */}
        <div className="absolute inset-x-0 top-0 flex h-1.5">
          <span className="flex-1 bg-aday-blue" /><span className="flex-1 bg-aday-red" />
          <span className="flex-1 bg-aday-yellow" /><span className="flex-1 bg-aday-pink" />
        </div>

        {/* kapat butonu */}
        <button
          type="button" onClick={onClose}
          className="absolute right-2 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-aday-ink shadow-sm transition-colors hover:bg-white"
          aria-label="Kapat"
        >
          <X className="h-4 w-4" />
        </button>

        {/* logo + isim */}
        <div className="absolute bottom-2 left-3 flex items-end gap-2.5">
          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-white bg-white shadow-md">
            {brand.logo_url
              ? <img src={brand.logo_url} alt={brand.name} className="h-full w-full object-cover" />
              : <span className="text-lg font-black" style={{ color: accent }}>{brand.name.charAt(0)}</span>
            }
          </div>
          <div className="pb-0.5 text-white">
            <p className="text-[10px] font-semibold uppercase tracking-wider opacity-85">
              {brandService.getCategoryLabel(brand.category)}
            </p>
            <h2 className="font-display text-base font-black leading-tight">{brand.name}</h2>
          </div>
        </div>
      </div>

      {/* ── Scrollable body ── */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 text-sm">
        {brand.tagline && (
          <p className="rounded-xl border border-aday-ink/8 bg-aday-cream/60 px-3 py-2.5 text-xs leading-relaxed text-gray-600 italic">
            "{brand.tagline}"
          </p>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-10 text-gray-300">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : (
          <>
            {/* Kampanyalar */}
            {campaigns.length > 0 && (
              <div className="space-y-3">
                {campaigns.map(c => <CampaignBlock key={c.id} campaign={c} accent={accent} />)}
              </div>
            )}

            {/* Üye değil uyarısı */}
            {!isMember && (
              <div className="flex items-center gap-2 rounded-xl border border-aday-ink/10 bg-aday-cream/70 px-3 py-2.5">
                <Tag className="h-3.5 w-3.5 flex-shrink-0 text-gray-400" />
                <p className="flex-1 text-[11px] text-gray-500">Üyelere özel kampanyaları görmek için giriş yapın.</p>
                <Link
                  to="/giris" onClick={onClose}
                  className="inline-flex flex-shrink-0 items-center gap-1 rounded-lg bg-aday-ink px-2.5 py-1.5 text-[11px] font-semibold text-white"
                >
                  <LogIn className="h-3 w-3" /> Giriş
                </Link>
              </div>
            )}

            {/* Ürünler */}
            {products.length > 0 && (
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                  <ShoppingBag className="h-3.5 w-3.5" style={{ color: accent }} /> Ürünler
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {products.map(p => (
                    <div key={p.id} className="overflow-hidden rounded-xl border-2 border-aday-ink/8 bg-white shadow-sticker-sm">
                      <div className="aspect-square bg-aday-cream">
                        {p.image_url
                          ? <img src={p.image_url} alt={p.title} className="h-full w-full object-cover" />
                          : <div className="flex h-full w-full items-center justify-center text-aday-ink/10"><ShoppingBag className="h-6 w-6" /></div>
                        }
                      </div>
                      <div className="p-2">
                        <p className="line-clamp-1 text-[11px] font-semibold text-aday-ink">{p.title}</p>
                        {p.price_display && (
                          <p className="mt-0.5 text-xs font-bold" style={{ color: accent }}>{p.price_display}</p>
                        )}
                        {p.sales_url && (
                          <a
                            href={p.sales_url} target="_blank" rel="noopener noreferrer"
                            className="mt-1.5 flex w-full items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold text-white"
                            style={{ backgroundColor: accent }}
                          >
                            Satın Al <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Satış kanalları */}
            {salesChannels.length > 0 && (
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                  <Store className="h-3.5 w-3.5" style={{ color: accent }} /> Satış Kanalları
                </p>
                <div className="flex flex-col gap-1.5">
                  {salesChannels.map(ch => (
                    <a
                      key={ch.id} href={ch.url} target="_blank" rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-xl border-2 border-aday-ink/10 bg-aday-cream/60 px-3 py-2 text-xs font-medium text-aday-ink transition-colors hover:border-aday-ink/25 hover:bg-aday-cream"
                    >
                      {ch.label} <ExternalLink className="h-3.5 w-3.5 text-gray-400" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {products.length === 0 && campaigns.length === 0 && salesChannels.length === 0 && (
              <p className="py-6 text-center text-xs text-gray-400">Henüz ürün veya kampanya eklenmemiş.</p>
            )}
          </>
        )}
      </div>

      {/* ── CTA footer ── */}
      <div className="flex-shrink-0 border-t-2 border-aday-ink/8 bg-aday-cream/40 px-4 py-3">
        <Link
          to={`/markalar/${brand.slug}`} onClick={onClose}
          className="group flex w-full items-center justify-center gap-2 rounded-xl border-2 border-aday-ink py-2.5 text-sm font-bold text-white shadow-sticker transition-transform active:translate-y-0.5"
          style={{ backgroundColor: accent }}
        >
          <Store className="h-4 w-4" />
          Marka Sayfasına Git
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </div>
  );
};

export default BrandSidePanel;
