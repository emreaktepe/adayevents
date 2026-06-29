import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle,
  Copy,
  ExternalLink,
  Gift,
  Loader2,
  LogIn,
  ShoppingBag,
  Store,
  Tag,
  X,
} from 'lucide-react';
import { brandService } from '../../services/brandService';
import { digitalMarketService, type BoothBundle } from '../../services/digitalMarketService';
import type { BrandCampaign } from '../../types/brand';
import type { DigitalMarketBoothWithBrand } from '../../types/digitalMarket';
import { resolveBoothAccent } from './MarketBooth';

interface BoothDetailModalProps {
  booth: DigitalMarketBoothWithBrand;
  isMember: boolean;
  onClose: () => void;
}

const CampaignCard: React.FC<{ campaign: BrandCampaign; accent: string }> = ({ campaign, accent }) => {
  const [copied, setCopied] = useState(false);
  const copyCode = async () => {
    if (!campaign.discount_code) return;
    try {
      await navigator.clipboard.writeText(campaign.discount_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="rounded-2xl border border-aday-ink/10 bg-gradient-to-br from-white to-aday-cream p-4">
      <div className="flex items-start gap-3">
        <div
          className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl text-white"
          style={{ backgroundColor: accent }}
        >
          <Gift className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: accent }}>
            Kampanya
          </p>
          <h4 className="mt-0.5 font-display text-base font-bold text-aday-ink">{campaign.title}</h4>
          {campaign.description && (
            <p className="mt-1 whitespace-pre-line text-sm text-gray-600">{campaign.description}</p>
          )}
          {campaign.valid_until && (
            <p className="mt-2 text-xs text-gray-500">
              Son tarih: {new Date(campaign.valid_until).toLocaleDateString('tr-TR')}
            </p>
          )}
          {campaign.discount_code && (
            <div className="mt-3 flex items-center gap-2">
              <code className="flex-1 rounded-xl border border-aday-ink/15 bg-white px-3 py-2 font-mono text-sm font-bold tracking-wider text-aday-ink">
                {campaign.discount_code}
              </code>
              <button
                type="button"
                onClick={copyCode}
                className="flex-shrink-0 rounded-xl p-2.5 text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: accent }}
                aria-label="Kodu kopyala"
              >
                {copied ? <CheckCircle className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const BoothDetailModal: React.FC<BoothDetailModalProps> = ({ booth, isMember, onClose }) => {
  const { brand } = booth;
  const accent = resolveBoothAccent(booth);
  const [bundle, setBundle] = useState<BoothBundle | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [onClose]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    digitalMarketService
      .getBoothBundle(brand.id, isMember)
      .then((b) => {
        if (active) setBundle(b);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [brand.id, isMember]);

  const products = bundle?.products ?? [];
  const campaigns = bundle?.campaigns ?? [];
  const salesChannels = bundle?.salesChannels ?? [];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-aday-ink/40 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal
        className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-aday-ink/10 bg-white shadow-sticker sm:rounded-2xl"
      >
        {/* Kapak + tabela */}
        <div className="relative h-36 flex-shrink-0 sm:h-44">
          {brand.cover_image_url ? (
            <img src={brand.cover_image_url} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full" style={{ background: `linear-gradient(135deg, ${accent}, ${accent}99)` }} />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-aday-ink/60 to-transparent" />
          <div className="absolute inset-x-0 top-0 flex h-1.5">
            <span className="flex-1 bg-aday-blue" />
            <span className="flex-1 bg-aday-red" />
            <span className="flex-1 bg-aday-yellow" />
            <span className="flex-1 bg-aday-pink" />
          </div>
          {campaigns.length > 0 && (
            <span className="absolute left-3 top-5 inline-flex items-center gap-1.5 rounded-full bg-aday-red px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-white shadow-sticker-sm">
              <Gift className="h-3.5 w-3.5" />
              Kampanya
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-4 rounded-full bg-white/90 p-2 text-aday-ink shadow-sm transition-colors hover:bg-white"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="absolute bottom-3 left-4 right-4 flex items-end gap-3">
            <div className="flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl border-4 border-white bg-white shadow-md">
              {brand.logo_url ? (
                <img src={brand.logo_url} alt={brand.name} className="h-full w-full object-cover" />
              ) : (
                <span className="text-2xl font-bold" style={{ color: accent }}>
                  {brand.name.charAt(0)}
                </span>
              )}
            </div>
            <div className="min-w-0 pb-1 text-white">
              <p className="text-[11px] font-semibold uppercase tracking-wider opacity-90">
                {brandService.getCategoryLabel(brand.category)}
              </p>
              <h2 className="truncate font-display text-xl font-bold">{brand.name}</h2>
            </div>
          </div>
        </div>

        {/* İçerik */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
          {brand.tagline && <p className="text-sm leading-relaxed text-gray-600">{brand.tagline}</p>}

          {loading ? (
            <div className="flex items-center justify-center py-12 text-gray-400">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : (
            <>
              {/* Kampanyalar */}
              {campaigns.length > 0 && (
                <section className="space-y-3">
                  {campaigns.map((c) => (
                    <CampaignCard key={c.id} campaign={c} accent={accent} />
                  ))}
                </section>
              )}

              {!isMember && (
                <div className="flex items-center gap-3 rounded-xl border border-aday-ink/10 bg-aday-cream/60 px-4 py-3">
                  <Tag className="h-4 w-4 flex-shrink-0 text-aday-ink/60" />
                  <p className="flex-1 text-xs text-gray-600">
                    Üyelere özel kampanya ve indirimleri görmek için giriş yapın.
                  </p>
                  <Link
                    to="/login"
                    onClick={onClose}
                    className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-lg bg-aday-ink px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Giriş
                  </Link>
                </div>
              )}

              {/* Ürünler */}
              {products.length > 0 && (
                <section>
                  <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-bold text-aday-ink">
                    <ShoppingBag className="h-4 w-4" style={{ color: accent }} />
                    Ürünler
                  </h3>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {products.map((p) => (
                      <div
                        key={p.id}
                        className="overflow-hidden rounded-xl border border-aday-ink/10 bg-white"
                      >
                        <div className="aspect-square bg-aday-cream">
                          {p.image_url ? (
                            <img src={p.image_url} alt={p.title} className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-aday-ink/20">
                              <ShoppingBag className="h-8 w-8" />
                            </div>
                          )}
                        </div>
                        <div className="p-2.5">
                          <p className="line-clamp-1 text-xs font-semibold text-aday-ink">{p.title}</p>
                          {p.price_display && (
                            <p className="mt-0.5 text-sm font-bold" style={{ color: accent }}>
                              {p.price_display}
                            </p>
                          )}
                          {p.sales_url && (
                            <a
                              href={p.sales_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-white transition-opacity hover:opacity-90"
                              style={{ backgroundColor: accent }}
                            >
                              Satın Al
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Satış kanalları */}
              {salesChannels.length > 0 && (
                <section>
                  <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-bold text-aday-ink">
                    <Store className="h-4 w-4" style={{ color: accent }} />
                    Satış Kanalları
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {salesChannels.map((ch) => (
                      <a
                        key={ch.id}
                        href={ch.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-aday-ink/15 bg-white px-3 py-2 text-sm font-medium text-aday-ink transition-colors hover:border-aday-ink/30 hover:bg-aday-cream"
                      >
                        {ch.label}
                        <ExternalLink className="h-3.5 w-3.5 text-gray-400" />
                      </a>
                    ))}
                  </div>
                </section>
              )}

              {products.length === 0 && campaigns.length === 0 && salesChannels.length === 0 && (
                <p className="py-8 text-center text-sm text-gray-400">
                  Bu stant için henüz ürün veya kampanya eklenmemiş.
                </p>
              )}
            </>
          )}
        </div>

        {/* Alt aksiyon */}
        <div className="flex-shrink-0 border-t border-aday-ink/10 bg-aday-cream/50 px-5 py-4 sm:px-6">
          <Link
            to={`/markalar/${brand.slug}`}
            onClick={onClose}
            className="group/btn relative inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl px-4 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: accent }}
          >
            <Store className="h-4 w-4" />
            Marka Sayfasına Git
            <ArrowRight className="h-4 w-4 transition-transform group-hover/btn:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default BoothDetailModal;
