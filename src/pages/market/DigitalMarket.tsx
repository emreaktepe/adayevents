import React, { useEffect, useMemo, useRef, useState, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft, ChevronRight, Eye, Gift, Loader2,
  PanelLeftClose, PanelLeftOpen, ShoppingBag, Store, Tag, Box, LayoutGrid, Maximize2, Minimize2,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { digitalMarketService } from '../../services/digitalMarketService';
import { brandService } from '../../services/brandService';
import { BRAND_CATEGORIES } from '../../types/brand';
import type { DigitalMarketBoothWithBrand, LiveDigitalMarket } from '../../types/digitalMarket';
import MarketScenery from '../../components/market/MarketScenery';
import MarketBooth from '../../components/market/MarketBooth';
import BoothDetailModal from '../../components/market/BoothDetailModal';
import BrandSidePanel from '../../components/market/BrandSidePanel';
import { resolveBoothAccent } from '../../components/market/MarketBooth';
import type { Market3DHandle } from '../../components/market/Market3DView';

const Market3DView = lazy(() => import('../../components/market/Market3DView'));

/* ── Mini marka kartı ── */
const MiniBrandCard: React.FC<{
  booth: DigitalMarketBoothWithBrand;
  active: boolean;
  onClick: () => void;
}> = ({ booth, active, onClick }) => {
  const { brand } = booth;
  const accent = resolveBoothAccent(booth);
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group w-full text-left transition-all duration-200 ${active ? 'scale-[1.02]' : 'hover:scale-[1.01]'}`}
    >
      <div
        className={`flex items-center gap-2.5 rounded-xl border-2 bg-white px-3 py-2.5 shadow-sticker-sm transition-all ${
          active ? 'border-aday-ink shadow-sticker' : 'border-aday-ink/12 hover:border-aday-ink/30'
        }`}
      >
        {/* logo / initial */}
        <div
          className="flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 border-aday-ink/10"
          style={{ backgroundColor: `${accent}22` }}
        >
          {brand.logo_url
            ? <img src={brand.logo_url} alt={brand.name} className="h-full w-full object-cover" />
            : <span className="text-sm font-black" style={{ color: accent }}>{brand.name.charAt(0)}</span>
          }
        </div>

        {/* text */}
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-bold text-aday-ink leading-tight">{brand.name}</p>
          <p className="truncate text-[10px] text-gray-400">{brandService.getCategoryLabel(brand.category)}</p>
        </div>

        {/* kampanya rozeti */}
        {booth.has_campaign && (
          <span className="flex-shrink-0 rounded-full p-1" style={{ backgroundColor: `${accent}22` }}>
            <Gift className="h-3 w-3" style={{ color: accent }} />
          </span>
        )}

        {/* aktif göstergesi */}
        {active && (
          <span className="flex-shrink-0 h-2 w-2 rounded-full border-2 border-aday-ink" style={{ backgroundColor: accent }} />
        )}
      </div>
    </button>
  );
};

/* ── Ana sayfa bileşeni ── */
const DigitalMarket: React.FC = () => {
  const { user, profile, userRole } = useAuthStore();
  const isAdmin = userRole === 'admin';
  const isActiveMember =
    !!user &&
    profile?.admin_approval_status === 'approved' &&
    profile?.membership_status === 'active';

  const [market, setMarket] = useState<LiveDigitalMarket | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedBooth, setSelectedBooth] = useState<DigitalMarketBoothWithBrand | null>(null);
  const [view, setView] = useState<'2d' | '3d'>('2d');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const streetRef = useRef<HTMLDivElement>(null);
  const market3dRef = useRef<Market3DHandle>(null);
  const fullscreenRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      fullscreenRef.current?.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  useEffect(() => {
    let active = true;
    digitalMarketService.getLiveMarket()
      .then(m => { if (active) setMarket(m); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  // 2D → 3D geçişinde seçimi sıfırla
  useEffect(() => { setSelectedBooth(null); }, [view]);

  const scroll = (dir: -1 | 1) => {
    streetRef.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  const handleMiniCardClick = (booth: DigitalMarketBoothWithBrand) => {
    setSelectedBooth(booth);
    market3dRef.current?.flyTo(booth.id);
  };

  const handleDeselect = () => {
    setSelectedBooth(null);
    market3dRef.current?.deselect();
  };

  const booths = market?.booths ?? [];

  const categoryOptions = useMemo(() => {
    const present = new Set(booths.map(b => b.brand.category));
    return BRAND_CATEGORIES.filter(c => present.has(c.value));
  }, [booths]);

  const filteredBooths = useMemo(() => {
    if (!categoryFilter) return booths;
    return booths.filter(b => b.brand.category === categoryFilter);
  }, [booths, categoryFilter]);

  useEffect(() => {
    if (selectedBooth && !filteredBooths.some(b => b.id === selectedBooth.id)) {
      setSelectedBooth(null);
      market3dRef.current?.deselect();
    }
  }, [filteredBooths, selectedBooth]);

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-aday-cream">
        <Loader2 className="h-8 w-8 animate-spin text-aday-blue" />
      </div>
    );
  }

  const config = market?.config;
  const isLive = !!config?.is_live;
  const campaignCount = booths.filter(b => b.has_campaign).length;

  if (!isLive && !isAdmin) {
    return (
      <div className="relative flex min-h-[80vh] flex-col items-center justify-center overflow-hidden bg-aday-cream px-6 text-center">
        <MarketScenery />
        <div className="relative">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-sticker">
            <Store className="h-8 w-8 text-aday-red" />
          </div>
          <h1 className="font-display text-3xl font-bold text-aday-ink sm:text-4xl">
            {config?.title || 'A DAY Events Pop-Up Sokağı'}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-gray-600">
            Dijital pop-up pazarımız çok yakında kapılarını açıyor.
          </p>
          <Link
            to="/markalar"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-aday-ink px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            <ShoppingBag className="h-4 w-4" /> Markaları Keşfet
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-[85vh] overflow-hidden bg-aday-cream">
      {view === '2d' && <MarketScenery />}

      <div className="relative w-full px-3 pb-10 pt-8 sm:px-4 lg:px-5">
        {/* Admin önizleme uyarısı */}
        {!isLive && isAdmin && (
          <div className="mx-auto mb-6 flex max-w-xl items-center justify-center gap-2 rounded-xl border border-aday-yellow/40 bg-aday-yellow/15 px-4 py-2.5 text-sm font-medium text-aday-ink">
            <Eye className="h-4 w-4" />
            Önizleme modu — bu sayfa henüz canlı yayında değil.
          </div>
        )}

        {/* Başlık */}
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wider text-aday-red shadow-sticker-sm">
            <Store className="h-3.5 w-3.5" /> Dijital Pazar
          </span>
          <h1 className="mt-4 font-display text-3xl font-bold text-aday-ink sm:text-4xl">
            {config?.title || 'A DAY Events Pop-Up Sokağı'}
          </h1>
          {config?.subtitle && (
            <p className="mx-auto mt-3 max-w-2xl text-gray-600">{config.subtitle}</p>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {campaignCount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-aday-yellow/20 px-3 py-1 text-sm font-semibold text-aday-ink">
                <Tag className="h-3.5 w-3.5 text-aday-red" />
                {campaignCount} markada aktif kampanya
              </span>
            )}
            {/* 2D / 3D toggle */}
            <div className="inline-flex overflow-hidden rounded-xl border-2 border-aday-ink bg-white shadow-sticker-sm">
              <button
                type="button" onClick={() => setView('2d')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold transition-colors ${
                  view === '2d' ? 'bg-aday-ink text-white' : 'text-aday-ink hover:bg-aday-ink/5'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> 2D
              </button>
              <button
                type="button" onClick={() => setView('3d')}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold transition-colors ${
                  view === '3d' ? 'bg-aday-ink text-white' : 'text-aday-ink hover:bg-aday-ink/5'
                }`}
              >
                <Box className="h-3.5 w-3.5" /> 3D
              </button>
            </div>
          </div>
        </div>

        {/* ── İÇERİK ── */}
        {booths.length === 0 ? (
          <p className="mt-16 text-center text-gray-500">Sokak henüz hazırlanıyor, stantlar çok yakında.</p>
        ) : view === '3d' ? (
          /* ─────────── 3D MODU ─────────── */
          <div
            ref={fullscreenRef}
            className={`mt-6 flex w-full gap-2 lg:gap-3 ${isFullscreen ? 'fixed inset-0 z-50 mt-0 bg-aday-cream p-3' : ''}`}
            style={{ height: isFullscreen ? '100vh' : 'calc(100vh - 200px)', minHeight: 480 }}
          >
            {/* Sol: gizlenebilir stant listesi + filtreler */}
            <aside
              className={`hidden flex-shrink-0 flex-col overflow-hidden rounded-2xl border-2 border-aday-ink/8 bg-white/85 shadow-sticker-sm backdrop-blur-sm transition-all duration-300 md:flex ${
                sidebarOpen ? 'w-56 opacity-100 lg:w-60' : 'w-0 border-0 p-0 opacity-0'
              }`}
            >
              <div className="flex items-center justify-between border-b border-aday-ink/8 px-3 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Stantlar ({filteredBooths.length})
                </p>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-aday-cream hover:text-aday-ink"
                  aria-label="Stant listesini gizle"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              </div>

              {/* Kategori filtreleri */}
              <div className="flex flex-wrap gap-1.5 border-b border-aday-ink/8 px-2.5 py-2">
                <button
                  type="button"
                  onClick={() => setCategoryFilter(null)}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                    !categoryFilter ? 'bg-aday-ink text-white' : 'bg-aday-cream text-aday-ink hover:bg-aday-ink/10'
                  }`}
                >
                  Tümü
                </button>
                {categoryOptions.map(cat => (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setCategoryFilter(cat.value === categoryFilter ? null : cat.value)}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                      categoryFilter === cat.value
                        ? 'bg-aday-ink text-white'
                        : 'bg-aday-cream text-aday-ink hover:bg-aday-ink/10'
                    }`}
                  >
                    {cat.label.split(' ')[0]}
                  </button>
                ))}
              </div>

              <div className="flex flex-1 flex-col gap-2 overflow-y-auto p-2.5">
                {filteredBooths.length === 0 ? (
                  <p className="py-6 text-center text-xs text-gray-400">Bu kategoride stant yok.</p>
                ) : (
                  filteredBooths.map(b => (
                    <MiniBrandCard
                      key={b.id}
                      booth={b}
                      active={selectedBooth?.id === b.id}
                      onClick={() => handleMiniCardClick(b)}
                    />
                  ))
                )}
              </div>
            </aside>

            {/* Merkez: 3D sahne — detay açılınca küçülür */}
            <div className="relative min-w-0 flex-1 overflow-hidden rounded-2xl border-2 border-aday-ink shadow-sticker transition-all duration-300">
              {!sidebarOpen && (
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  className="absolute left-3 top-3 z-10 flex items-center gap-1.5 rounded-xl border-2 border-aday-ink bg-white px-2.5 py-2 text-xs font-bold text-aday-ink shadow-sticker transition-transform hover:scale-105"
                  aria-label="Stant listesini göster"
                >
                  <PanelLeftOpen className="h-3.5 w-3.5" />
                  Stantlar
                </button>
              )}

              <Suspense
                fallback={
                  <div className="flex h-full items-center justify-center bg-aday-cream">
                    <Loader2 className="h-8 w-8 animate-spin text-aday-blue" />
                  </div>
                }
              >
                <Market3DView
                  ref={market3dRef}
                  booths={filteredBooths}
                  onSelect={setSelectedBooth}
                  onDeselect={() => setSelectedBooth(null)}
                />
              </Suspense>

              {/* Mobil: üstte filtre + mini liste */}
              <div className="absolute left-2 right-14 top-2 flex flex-col gap-1.5 md:hidden">
                <div className="flex gap-1 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter(null)}
                    className={`flex-shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      !categoryFilter ? 'bg-aday-ink text-white' : 'bg-white/90 text-aday-ink'
                    }`}
                  >
                    Tümü
                  </button>
                  {categoryOptions.map(cat => (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => setCategoryFilter(cat.value === categoryFilter ? null : cat.value)}
                      className={`flex-shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        categoryFilter === cat.value ? 'bg-aday-ink text-white' : 'bg-white/90 text-aday-ink'
                      }`}
                    >
                      {cat.label.split(' ')[0]}
                    </button>
                  ))}
                </div>
                <div className="flex max-w-[55%] flex-col gap-1">
                  {filteredBooths.slice(0, 4).map(b => (
                    <MiniBrandCard
                      key={b.id}
                      booth={b}
                      active={selectedBooth?.id === b.id}
                      onClick={() => handleMiniCardClick(b)}
                    />
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={toggleFullscreen}
                className="absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-xl border-2 border-aday-ink bg-white px-3 py-2 text-xs font-bold text-aday-ink shadow-sticker transition-transform hover:scale-105 active:translate-y-0.5"
                aria-label={isFullscreen ? 'Tam ekrandan çık' : 'Tam ekran'}
              >
                {isFullscreen
                  ? <><Minimize2 className="h-3.5 w-3.5" /> Küçült</>
                  : <><Maximize2 className="h-3.5 w-3.5" /> Tam Ekran</>
                }
              </button>

              {!selectedBooth && (
                <div className="pointer-events-none absolute bottom-4 left-4 rounded-2xl border-2 border-aday-ink bg-white px-3 py-2 text-xs font-bold shadow-sticker">
                  🖱️ <span className="text-aday-blue">Sürükle</span> döndür ·{' '}
                  <span className="text-aday-blue">tekerlek</span> yakınlaş · standa tıkla
                </div>
              )}
            </div>

            {/* Sağ: marka detay — açılınca map küçülür */}
            <aside
              className={`hidden flex-shrink-0 flex-col overflow-hidden transition-all duration-300 md:flex ${
                selectedBooth ? 'w-72 opacity-100 lg:w-80' : 'w-0 opacity-0'
              }`}
            >
              {selectedBooth && (
                <BrandSidePanel
                  booth={selectedBooth}
                  isMember={isActiveMember}
                  onClose={handleDeselect}
                />
              )}
            </aside>
          </div>

        ) : (
          /* ─────────── 2D MODU ─────────── */
          <div className="relative mt-8 w-full">
            {/* 2D filtreler */}
            <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setCategoryFilter(null)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  !categoryFilter ? 'bg-aday-ink text-white shadow-sticker-sm' : 'border border-aday-ink/15 bg-white text-aday-ink hover:bg-aday-cream'
                }`}
              >
                Tümü
              </button>
              {categoryOptions.map(cat => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategoryFilter(cat.value === categoryFilter ? null : cat.value)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    categoryFilter === cat.value
                      ? 'bg-aday-ink text-white shadow-sticker-sm'
                      : 'border border-aday-ink/15 bg-white text-aday-ink hover:bg-aday-cream'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {filteredBooths.length === 0 ? (
              <p className="py-12 text-center text-gray-500">Bu kategoride stant bulunamadı.</p>
            ) : (
              <>
                <button
                  type="button" onClick={() => scroll(-1)}
                  className="absolute -left-1 top-1/2 z-10 hidden -translate-y-1/2 items-center justify-center rounded-full border border-aday-ink/10 bg-white p-2.5 text-aday-ink shadow-sticker transition-transform hover:scale-105 sm:flex"
                  aria-label="Geri kaydır"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button" onClick={() => scroll(1)}
                  className="absolute -right-1 top-1/2 z-10 hidden -translate-y-1/2 items-center justify-center rounded-full border border-aday-ink/10 bg-white p-2.5 text-aday-ink shadow-sticker transition-transform hover:scale-105 sm:flex"
                  aria-label="İleri kaydır"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <div
                  ref={streetRef}
                  className="flex snap-x snap-mandatory items-end gap-2 overflow-x-auto scroll-smooth px-1 pb-8 pt-4 [-ms-overflow-style:none] [scrollbar-width:none] sm:gap-4 [&::-webkit-scrollbar]:hidden"
                >
                  {filteredBooths.map((booth, i) => (
                    <div
                      key={booth.id}
                      className="relative"
                      style={{ transform: `translateY(${i % 2 === 0 ? 0 : 18}px)`, zIndex: i % 2 === 0 ? 2 : 1 }}
                    >
                      <MarketBooth booth={booth} index={i} onEnter={setSelectedBooth} />
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* 2D modda modal, 3D modda mobilde modal */}
      {selectedBooth && (view === '2d' || window.innerWidth < 768) && (
        <BoothDetailModal
          booth={selectedBooth}
          isMember={isActiveMember}
          onClose={() => setSelectedBooth(null)}
        />
      )}
    </div>
  );
};

export default DigitalMarket;
