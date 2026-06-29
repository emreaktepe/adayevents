import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { brandService } from '../../services/brandService';
import { popupMarketService } from '../../services/popupMarketService';
import { seededShuffle } from '../../utils/brandShuffle';
import { BRAND_CATEGORIES, BilgiliBrandPublic } from '../../types/bilgiliBrand';
import BrandCard from '../../components/brands/BrandCard';
import BilgiliMarkaDetailsModal from '../../components/brands/BilgiliMarkaDetailsModal';
import BrandsSideRails, { BrandsLeftRail } from '../../components/brands/BrandsSideRails';
import Loading from '../../components/ui/Loading';
import toast from 'react-hot-toast';
import {
  ChevronDown,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Store,
  Tag,
  X,
} from 'lucide-react';

const MarkaVitrini: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile, userRole } = useAuthStore();
  const isAdmin = userRole === 'admin';
  const isActiveMember =
    !!user &&
    profile?.admin_approval_status === 'approved' &&
    profile?.membership_status === 'active';

  const [brands, setBrands] = useState<BilgiliBrandPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    category: '',
    popupOnly: false,
    hasOffer: false,
    featured: false,
  });
  const [filtersPanelOpen, setFiltersPanelOpen] = useState(true);
  const [filterSectionsOpen, setFilterSectionsOpen] = useState({
    category: true,
    special: false,
  });
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [deepLinkHandled, setDeepLinkHandled] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);

  const [campaignSettings, setCampaignSettings] = useState<Awaited<ReturnType<typeof brandService.getLegacySettings>> | null>(null);

  const showPopupCta =
    campaignSettings &&
    popupMarketService.isCtaVisible(campaignSettings);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [data, settings] = await Promise.all([
          brandService.getApprovedBrandsLegacy({ isMember: isActiveMember, isAdmin }),
          brandService.getLegacySettings(),
        ]);
        setBrands(seededShuffle(data));
        setCampaignSettings(settings);
      } catch (err) {
        console.error(err);
        toast.error('Markalar yüklenemedi. Sayfayı yenileyin.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isActiveMember, isAdmin]);

  const filteredBrands = useMemo(() => {
    return brands.filter((b) => {
      if (filters.category && b.category !== filters.category) return false;
      if (filters.popupOnly && (b as BilgiliBrandPublic & { popup_application_status?: string }).popup_application_status !== 'approved') return false;
      if (filters.featured && !b.is_featured) return false;
      if (filters.hasOffer && isActiveMember) {
        const extended = b as BilgiliBrandPublic & { member_offer_title?: string };
        if (!extended.member_offer_title && !extended.member_discount_code) return false;
      }
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const hay = [b.name, b.tagline, b.description, b.founder_name].filter(Boolean).join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [brands, filters, searchTerm, isActiveMember]);

  const spotlightPool = filteredBrands.filter((b) => b.is_featured).length
    ? filteredBrands.filter((b) => b.is_featured)
    : filteredBrands;
  const spotlight = spotlightPool[spotlightIndex % Math.max(spotlightPool.length, 1)];

  useEffect(() => {
    if (spotlightPool.length <= 1) return;
    const t = setInterval(() => setSpotlightIndex((i) => i + 1), 8000);
    return () => clearInterval(t);
  }, [spotlightPool.length]);

  useEffect(() => {
    if (deepLinkHandled || loading) return;

    const params = new URLSearchParams(window.location.search);
    const brandSlug = params.get('brand');
    if (!brandSlug) {
      setDeepLinkHandled(true);
      return;
    }

    navigate(`/markalar/${brandSlug}`, { replace: true });
    setDeepLinkHandled(true);
  }, [deepLinkHandled, loading, navigate]);

  const activeFilterCount = [
    filters.category,
    filters.popupOnly,
    filters.hasOffer,
    filters.featured,
    searchTerm.trim(),
  ].filter(Boolean).length;

  const clearFilters = () => {
    setFilters({ category: '', popupOnly: false, hasOffer: false, featured: false });
    setSearchTerm('');
  };

  const sidebarFilterClass = (active: boolean) =>
    `w-full text-left text-sm py-1.5 px-2.5 rounded-lg transition-colors ${
      active
        ? 'text-[#E30613] font-medium bg-red-50'
        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
    }`;

  const renderFilterSection = (
    key: keyof typeof filterSectionsOpen,
    title: string,
    activeInSection: boolean,
    children: React.ReactNode
  ) => {
    const isOpen = filterSectionsOpen[key];
    return (
      <div className="border-b border-gray-100 last:border-b-0">
        <button
          type="button"
          onClick={() => setFilterSectionsOpen((prev) => ({ ...prev, [key]: !prev[key] }))}
          className="flex w-full items-center justify-between py-2.5 text-left group"
        >
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 group-hover:text-gray-700">
            {title}
            {activeInSection && (
              <span className="ml-1.5 inline-block w-1.5 h-1.5 rounded-full bg-[#E30613] align-middle" />
            )}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>
        {isOpen && <div className="pb-3">{children}</div>}
      </div>
    );
  };

  if (loading) return <Loading fullScreen />;

  return (
    <div className="bg-gray-50 min-h-screen w-full">
      <div className="flex w-full">
        <BrandsLeftRail />

        <div className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        {/* CTA band */}
        {showPopupCta && (
        <div className="mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl border border-red-100 bg-white p-5 shadow-sm">
          <div>
            <p className="text-sm font-semibold text-[#E30613]">
              {campaignSettings?.popup_campaign_title || 'Pop-up Market'} Başvurusu
            </p>
            <p className="mt-1 text-sm text-gray-600">
              {campaignSettings?.popup_campaign_dates
                ? `${campaignSettings.popup_campaign_dates} — `
                : ''}
              Markanızı vitrine ekleyin ve pop-up market&apos;te yer alın.
            </p>
          </div>
          {user ? (
            <Link
              to="/pop-up-basvur"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E30613] text-white text-sm font-semibold hover:bg-red-700 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Pop-up Başvurusu
            </Link>
          ) : (
            <Link
              to="/giris"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E30613] text-white text-sm font-semibold hover:bg-red-700 transition-colors whitespace-nowrap"
            >
              Başvuru için Giriş Yap
            </Link>
          )}
        </div>
        )}

        {/* Spotlight */}
        {spotlight && (
          <button
            type="button"
            onClick={() => setSelectedSlug(spotlight.slug)}
            className="relative mb-8 block w-full text-left rounded-2xl overflow-hidden border border-gray-100 bg-white shadow-sm hover:shadow-md transition-shadow group"
          >
            <span className="absolute inset-x-0 top-0 z-10 h-1 flex">
              <span className="flex-1 bg-aday-blue" />
              <span className="flex-1 bg-aday-red" />
              <span className="flex-1 bg-aday-yellow" />
              <span className="flex-1 bg-aday-pink" />
            </span>
            <div className="grid md:grid-cols-12 gap-0 min-h-[200px] md:min-h-[280px]">
              <div className="md:col-span-8 relative h-52 md:h-full min-h-[200px] md:min-h-[280px] bg-gray-100">
                {spotlight.cover_image_url ? (
                  <img
                    src={spotlight.cover_image_url}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-[#E30613] to-orange-500" />
                )}
                <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
                <span className="absolute top-4 left-4 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 text-[#E30613] text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5" />
                  Günün Keşfi
                </span>
              </div>
              <div className="md:col-span-4 px-5 py-5 md:px-6 md:py-6 flex flex-col justify-center border-l border-gray-50">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#E30613]">
                  {brandService.getCategoryLabel(spotlight.category)}
                </p>
                <h2 className="mt-1 text-xl md:text-2xl font-bold text-gray-900 group-hover:text-[#E30613] transition-colors line-clamp-2">
                  {spotlight.name}
                </h2>
                {spotlight.tagline && (
                  <p className="mt-2 text-sm text-gray-600 line-clamp-2">{spotlight.tagline}</p>
                )}
                <span className="mt-3 text-sm font-medium text-[#E30613]">Markayı incele →</span>
              </div>
            </div>
            <span className="absolute bottom-4 right-4 z-10 inline-flex rounded-full border border-[#E30613]/20 bg-white/95 px-2.5 py-0.5 text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.15em] text-[#E30613] shadow-sm pointer-events-none">
              #A DAY Events
            </span>
          </button>
        )}

        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
          <aside className="w-full lg:w-52 xl:w-56 flex-shrink-0">
            <div className="lg:sticky lg:top-24 space-y-7">
              <div className="relative">
                <Search className="absolute left-0 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Marka ara..."
                  className="w-full pl-7 pr-7 py-2 text-sm bg-transparent border-b border-gray-200 focus:border-[#E30613] focus:outline-none transition-colors placeholder:text-gray-400"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="absolute right-0 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs text-[#E30613] hover:text-red-700 font-medium"
                >
                  Filtreleri temizle ({activeFilterCount})
                </button>
              )}

              <div className="rounded-xl border border-gray-100 bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => setFiltersPanelOpen((p) => !p)}
                  className="lg:hidden flex w-full items-center justify-between px-3 py-2.5 text-left border-b border-gray-100"
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-gray-800">
                    <SlidersHorizontal className="h-4 w-4 text-gray-500" />
                    Filtreler
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-gray-400 transition-transform ${filtersPanelOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                <div className={`px-3 ${filtersPanelOpen ? 'block' : 'hidden lg:block'}`}>
                  {renderFilterSection(
                    'category',
                    'Sektör',
                    !!filters.category,
                    <nav className="space-y-0.5 max-h-48 overflow-y-auto">
                      <button
                        type="button"
                        onClick={() => setFilters({ ...filters, category: '' })}
                        className={sidebarFilterClass(!filters.category)}
                      >
                        Tümü
                      </button>
                      {BRAND_CATEGORIES.map((cat) => (
                        <button
                          key={cat.value}
                          type="button"
                          onClick={() => setFilters({ ...filters, category: cat.value })}
                          className={sidebarFilterClass(filters.category === cat.value)}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </nav>
                  )}

                  {renderFilterSection(
                    'special',
                    'Özel',
                    filters.popupOnly || filters.hasOffer || filters.featured,
                    <nav className="space-y-0.5">
                      <button
                        type="button"
                        onClick={() => setFilters({ ...filters, featured: !filters.featured })}
                        className={sidebarFilterClass(filters.featured)}
                      >
                        <Sparkles className="w-3 h-3 inline mr-1.5 -mt-0.5" />
                        Öne Çıkan
                      </button>
                      {campaignSettings?.popup_campaign_active && (
                        <button
                          type="button"
                          onClick={() => setFilters({ ...filters, popupOnly: !filters.popupOnly })}
                          className={sidebarFilterClass(filters.popupOnly)}
                        >
                          <Store className="w-3 h-3 inline mr-1.5 -mt-0.5" />
                          Pop-up Katılımcı
                        </button>
                      )}
                      {isActiveMember && (
                        <button
                          type="button"
                          onClick={() => setFilters({ ...filters, hasOffer: !filters.hasOffer })}
                          className={sidebarFilterClass(filters.hasOffer)}
                        >
                          <Tag className="w-3 h-3 inline mr-1.5 -mt-0.5" />
                          Üyelere Özel Avantaj
                        </button>
                      )}
                    </nav>
                  )}
                </div>
              </div>
            </div>
          </aside>

          <main className="flex-1 min-w-0">
            <div className="mb-4 flex items-center gap-2">
              <span className="inline-block h-4 w-1 rounded-full bg-gradient-to-b from-aday-blue via-aday-red to-aday-pink" />
              <p className="text-sm text-gray-500">
                <span className="font-semibold text-aday-ink">{filteredBrands.length}</span> marka
                <span className="text-gray-400 ml-1">· sıralama günlük olarak değişir</span>
              </p>
            </div>

            {filteredBrands.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-2 2xl:grid-cols-3 gap-6">
                {filteredBrands.map((brand) => (
                  <BrandCard key={brand.id} brand={brand} onSelect={(b) => setSelectedSlug(b.slug)} />
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <Store className="mx-auto h-10 w-10 text-gray-300 mb-3" />
                <h3 className="text-base font-medium text-gray-900">Marka bulunamadı</h3>
                <p className="mt-1 text-sm text-gray-500">
                  {brands.length === 0
                    ? 'İlk markalar yakında burada olacak.'
                    : 'Filtreleri genişletmeyi deneyin.'}
                </p>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-4 text-sm text-[#E30613] hover:underline"
                  >
                    Filtreleri temizle
                  </button>
                )}
              </div>
            )}
          </main>
        </div>
        </div>

        <BrandsSideRails side="right" label="Markalar" />
      </div>

      {selectedSlug && (
        <BilgiliMarkaDetailsModal
          slug={selectedSlug}
          isMember={isActiveMember}
          isAdmin={isAdmin}
          onClose={() => setSelectedSlug(null)}
        />
      )}
    </div>
  );
};

export default MarkaVitrini;
