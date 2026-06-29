import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ExternalLink,
  Globe,
  Instagram,
  Linkedin,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { brandService } from '../../services/brandService';
import type { BilgiliBrand, BilgiliBrandGalleryItem } from '../../types/bilgiliBrand';
import MemberOfferBlock from './MemberOfferBlock';
import BrandFounderLine from './BrandFounderLine';
import BrandGalleryGrid from './BrandGalleryGrid';
import Loading from '../ui/Loading';

interface BilgiliMarkaDetailsModalProps {
  slug: string;
  isMember: boolean;
  isAdmin: boolean;
  onClose: () => void;
}

type DetailTab = 'about' | 'gallery';

const BilgiliMarkaDetailsModal: React.FC<BilgiliMarkaDetailsModalProps> = ({
  slug,
  isMember,
  isAdmin,
  onClose,
}) => {
  const [brand, setBrand] = useState<BilgiliBrand | null>(null);
  const [gallery, setGallery] = useState<BilgiliBrandGalleryItem[]>([]);
  const [activeTab, setActiveTab] = useState<DetailTab>('about');
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setNotFound(false);
      try {
        const data = await brandService.getBrandBySlug(slug, { isMember, isAdmin });
        if (cancelled) return;
        if (!data) {
          setNotFound(true);
          setBrand(null);
          setGallery([]);
        } else {
          setBrand(data);
          brandService.incrementViewCount(data.slug);
          const galleryItems = await brandService.getBrandGallery(data.id);
          if (!cancelled) setGallery(galleryItems);
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) setNotFound(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [slug, isMember, isAdmin]);

  const socialLinks = brand
    ? [
        { icon: Instagram, href: brand.instagram, label: 'Instagram' },
        { icon: Linkedin, href: brand.linkedin, label: 'LinkedIn' },
        { icon: Globe, href: brand.website_url, label: 'Web sitesi' },
      ].filter((s) => s.href)
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-2 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="brand-detail-title"
    >
      <div
        className="relative w-full max-w-2xl max-h-[95dvh] sm:max-h-[90dvh] overflow-y-auto rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-20 p-2 rounded-lg bg-white/90 text-gray-500 hover:text-gray-800 hover:bg-white shadow-sm transition-colors"
          aria-label="Kapat"
        >
          <X className="w-5 h-5" />
        </button>

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loading />
          </div>
        ) : notFound || !brand ? (
          <div className="px-6 py-16 text-center">
            <h2 className="text-lg font-bold text-gray-900">Marka bulunamadı</h2>
            <p className="mt-2 text-sm text-gray-500">Bu marka kaldırılmış veya yayından çıkarılmış olabilir.</p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 text-sm font-medium text-[#E30613] hover:underline"
            >
              Kapat
            </button>
          </div>
        ) : (
          <>
            <div className="relative h-44 sm:h-52 bg-gradient-to-br from-[#E30613] to-red-800 rounded-t-2xl">
              {brand.cover_image_url && (
                <img
                  src={brand.cover_image_url}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover opacity-70 rounded-t-2xl"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent rounded-t-2xl" />
            </div>

            <div className="px-5 sm:px-8 pb-8 relative">
              <div className="flex flex-col sm:flex-row gap-4 sm:gap-5">
                <div className="flex-shrink-0 -mt-10 sm:-mt-12">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border-4 border-white shadow-lg overflow-hidden bg-white flex items-center justify-center">
                    {brand.logo_url ? (
                      <img src={brand.logo_url} alt={brand.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-2xl font-bold text-[#E30613]">{brand.name.charAt(0)}</span>
                    )}
                  </div>
                </div>
                <div className="flex-1 min-w-0 pt-1 sm:pt-3">
                  <div className="flex flex-wrap gap-2 mb-1.5">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#E30613]">
                      {brandService.getCategoryLabel(brand.category)}
                    </span>
                    {brand.is_featured && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600">
                        <Sparkles className="w-3 h-3" /> Öne Çıkan
                      </span>
                    )}
                    {brand.popup_application_status === 'approved' && brand.popup_market_participant && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#E30613]">
                        <Store className="w-3 h-3" /> Pop-up Market
                      </span>
                    )}
                  </div>
                  <h2 id="brand-detail-title" className="text-xl sm:text-2xl font-bold text-gray-900 pr-8">
                    {brand.name}
                  </h2>
                  {brand.tagline && <p className="mt-1.5 text-base text-gray-500">{brand.tagline}</p>}
                  <BrandFounderLine
                    founderName={brand.founder_name}
                    founderMemberId={brand.founder_member_id}
                    showFounderName={brand.show_founder_name}
                    graduationYear={brand.graduation_year}
                    faculty={brand.faculty}
                    className="mt-2 text-sm text-gray-500"
                  />
                </div>
              </div>

              <Link
                to={`/markalar/${brand.slug}`}
                onClick={onClose}
                className="group relative mt-6 flex items-center justify-center gap-2 w-full overflow-hidden rounded-xl bg-gradient-to-r from-[#E30613] to-aday-pink px-5 py-3.5 text-sm font-bold text-white shadow-sticker-sm transition-transform hover:-translate-y-0.5 active:translate-y-0"
              >
                <span className="absolute inset-x-0 top-0 h-1 flex opacity-90">
                  <span className="flex-1 bg-aday-blue" />
                  <span className="flex-1 bg-aday-yellow" />
                  <span className="flex-1 bg-white/70" />
                </span>
                <Store className="w-4 h-4" />
                Marka Sayfasına Git
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>

              <div className="mt-6 flex gap-2 border-b border-gray-100">
                <button
                  type="button"
                  onClick={() => setActiveTab('about')}
                  className={`px-4 py-2.5 text-sm font-semibold transition-colors border-b-2 -mb-px ${
                    activeTab === 'about'
                      ? 'border-[#E30613] text-[#E30613]'
                      : 'border-transparent text-gray-500 hover:text-gray-800'
                  }`}
                >
                  Hakkında
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('gallery')}
                  className={`px-4 py-2.5 text-sm font-semibold transition-colors border-b-2 -mb-px ${
                    activeTab === 'gallery'
                      ? 'border-[#E30613] text-[#E30613]'
                      : 'border-transparent text-gray-500 hover:text-gray-800'
                  }`}
                >
                  Galeri{gallery.length > 0 ? ` (${gallery.length})` : ''}
                </button>
              </div>

              {activeTab === 'about' ? (
                <>
                  {brand.description && (
                    <div className="mt-6 text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                      {brand.description}
                    </div>
                  )}

                  {socialLinks.length > 0 && (
                    <div className="mt-6 flex flex-wrap gap-2">
                      {socialLinks.map(({ icon: Icon, href, label }) => (
                        <a
                          key={label}
                          href={href!.startsWith('http') ? href! : `https://${href}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:border-[#E30613] hover:text-[#E30613] transition-colors"
                        >
                          <Icon className="w-4 h-4" />
                          {label}
                          <ExternalLink className="w-3 h-3 opacity-50" />
                        </a>
                      ))}
                    </div>
                  )}

                  <div className="mt-6">
                    <MemberOfferBlock
                      isMember={isMember}
                      offerTitle={brand.member_offer_title}
                      offerDescription={brand.member_offer_description}
                      discountCode={brand.member_discount_code}
                      validUntil={brand.member_offer_valid_until}
                    />
                  </div>

                  {isAdmin && brand.trade_registry_no && (
                    <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
                      <p className="text-xs font-semibold uppercase text-amber-700">Admin — Ticari Bilgiler</p>
                      {brand.trade_chamber && (
                        <p className="mt-2 text-sm text-gray-700">
                          <span className="font-medium">Ticaret Odası:</span> {brand.trade_chamber}
                        </p>
                      )}
                      <p className="mt-1 text-sm text-gray-700">
                        <span className="font-medium">Sicil No:</span> {brand.trade_registry_no}
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <div className="mt-6">
                  <BrandGalleryGrid items={gallery} />
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default BilgiliMarkaDetailsModal;
