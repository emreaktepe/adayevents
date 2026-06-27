import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  Camera,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
} from 'lucide-react';
import { bilgiArchiveService } from '../../services/bilgiArchiveService';
import { useAuthStore } from '../../store/authStore';
import ArchiveYearbookShowroom from '../../components/archive/ArchiveYearbookShowroom';
import ArchiveViewModeSwitch from '../../components/archive/ArchiveViewModeSwitch';
import type { BilgiArchiveItem, ArchiveViewMode } from '../../types/bilgiArchive';
import { ARCHIVE_VIEW_MODE_STORAGE_KEY } from '../../types/bilgiArchive';
import Loading from '../../components/ui/Loading';

function readStoredViewMode(): ArchiveViewMode {
  try {
    const v = localStorage.getItem(ARCHIVE_VIEW_MODE_STORAGE_KEY);
    if (v === 'carousel' || v === 'mosaic' || v === 'list' || v === 'gallery') return v;
  } catch {
    /* ignore */
  }
  return 'carousel';
}

const BilgiArsiv: React.FC = () => {
  const { user } = useAuthStore();
  const [items, setItems] = useState<BilgiArchiveItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [graduationYear, setGraduationYear] = useState('all');
  const [faculty, setFaculty] = useState('all');
  const [years, setYears] = useState<number[]>([]);
  const [faculties, setFaculties] = useState<string[]>([]);
  const [filterOpen, setFilterOpen] = useState(true);
  const [viewMode, setViewMode] = useState<ArchiveViewMode>(readStoredViewMode);

  const handleViewModeChange = (mode: ArchiveViewMode) => {
    setViewMode(mode);
    try {
      localStorage.setItem(ARCHIVE_VIEW_MODE_STORAGE_KEY, mode);
    } catch {
      /* ignore */
    }
  };

  const loadMeta = useCallback(async () => {
    try {
      const [y, f] = await Promise.all([
        bilgiArchiveService.getDistinctGraduationYears(),
        bilgiArchiveService.getDistinctFaculties(),
      ]);
      setYears(y);
      setFaculties(f);
    } catch {
      /* optional */
    }
  }, []);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const data = await bilgiArchiveService.getPublicArchiveItems({
        graduationYear,
        faculty,
        search: search.trim() || undefined,
      });
      setItems(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [graduationYear, faculty, search]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    const t = setTimeout(loadItems, 300);
    return () => clearTimeout(t);
  }, [loadItems]);

  const stats = useMemo(
    () => ({
      total: items.length,
      contributors: new Set(items.map((i) => i.contributor_name)).size,
    }),
    [items]
  );

  const filterState = useMemo(
    () => ({ graduationYear, faculty, search }),
    [graduationYear, faculty, search]
  );

  const hasActiveFilters =
    search.trim().length > 0 || graduationYear !== 'all' || faculty !== 'all';

  const clearFilters = () => {
    setSearch('');
    setGraduationYear('all');
    setFaculty('all');
  };

  return (
    <div className="min-h-screen bg-[#f5f1eb]">
      {/* Subtle paper grain */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.85\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\' opacity=\'0.06\'/%3E%3C/svg%3E")',
        }}
      />

      {/* Compact hero */}
      <header className="relative border-b border-stone-200/80 bg-[#faf8f5]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-end justify-between gap-4 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="min-w-0">
            <div className="mb-2 flex items-center gap-2 text-primary-600">
              <Archive className="h-4 w-4" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em]">
                Bilgi Üniversitesi
              </span>
            </div>
            <h1 className="font-serif text-3xl font-light tracking-tight text-stone-900 sm:text-4xl">
              Bilgi <span className="font-normal text-primary-600">Arşiv</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-stone-500">
              Mezun anıları — yıllık defterindeki sayfalar gibi, yıl yıl keşfedin.
            </p>
          </div>
          {!loading && stats.total > 0 && (
            <div className="flex shrink-0 gap-6 border-l border-stone-200 pl-6 text-center sm:text-right">
              <div>
                <p className="font-serif text-2xl text-primary-600">{stats.total}</p>
                <p className="text-[10px] uppercase tracking-wider text-stone-400">Görsel</p>
              </div>
              <div>
                <p className="font-serif text-2xl text-stone-700">{stats.contributors}</p>
                <p className="text-[10px] uppercase tracking-wider text-stone-400">Katkı</p>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main layout: collapsible panel + full-width showroom */}
      <div className="relative flex w-full">
        {/* Filter + view sidebar */}
        <aside
          className={`sticky top-0 z-20 hidden h-[calc(100vh-0px)] shrink-0 flex-col border-r border-stone-200/80 bg-[#faf8f5]/95 backdrop-blur-md transition-[width] duration-300 ease-in-out lg:flex ${
            filterOpen ? 'w-72' : 'w-0 overflow-hidden border-r-0'
          }`}
        >
          <div className={`flex h-full w-72 flex-col overflow-y-auto p-5 ${filterOpen ? 'opacity-100' : 'opacity-0'}`}>
            <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-400">
              Filtreler
            </p>

            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="İsim veya açıklama..."
                className="w-full rounded-lg border border-stone-200 bg-white py-2.5 pl-10 pr-3 text-sm text-stone-800 placeholder:text-stone-400 focus:border-primary-600 focus:outline-none focus:ring-1 focus:ring-primary-600"
              />
            </div>

            <label className="mb-1.5 text-xs font-medium text-stone-500">Mezuniyet yılı</label>
            <select
              value={graduationYear}
              onChange={(e) => setGraduationYear(e.target.value)}
              className="mb-4 w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm focus:border-primary-600 focus:outline-none focus:ring-1 focus:ring-primary-600"
            >
              <option value="all">Tüm yıllar</option>
              {years.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>

            <label className="mb-1.5 text-xs font-medium text-stone-500">Fakülte</label>
            <select
              value={faculty}
              onChange={(e) => setFaculty(e.target.value)}
              className="mb-4 w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm focus:border-primary-600 focus:outline-none focus:ring-1 focus:ring-primary-600"
            >
              <option value="all">Tüm fakülteler</option>
              {faculties.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mb-6 text-xs font-medium text-primary-600 hover:text-primary-700"
              >
                Filtreleri temizle
              </button>
            )}

            <div className="mb-6 border-t border-stone-200 pt-5">
              <ArchiveViewModeSwitch
                variant="sidebar"
                value={viewMode}
                onChange={handleViewModeChange}
              />
            </div>

            {!loading && items.length > 0 && (
              <p className="mb-4 text-xs text-stone-400">{items.length} görsel</p>
            )}

            <div className="mt-auto space-y-3 border-t border-stone-200 pt-4">
              <Link
                to={user ? '/dashboard?tab=profile&section=archive' : '/login'}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-700"
              >
                <Camera className="h-4 w-4" />
                Anını Paylaş
              </Link>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-stone-600 transition-colors hover:border-primary-300 hover:text-primary-600"
                aria-label="Paneli gizle"
              >
                <PanelLeftClose className="h-4 w-4" />
                Paneli gizle
              </button>
            </div>
          </div>
        </aside>

        {/* Panel kapalıyken sol kenarda açma düğmesi */}
        {!filterOpen && (
          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            className="sticky top-24 z-20 hidden h-fit shrink-0 self-start items-center gap-2 rounded-r-full border border-l-0 border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-600 shadow-md transition-colors hover:border-primary-300 hover:text-primary-600 lg:flex"
            aria-label="Filtre ve görünüm paneli"
          >
            <PanelLeftOpen className="h-4 w-4" />
            Filtre & Görünüm
          </button>
        )}

        {/* Gallery — full width */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
          {/* Mobile: filters + view */}
          <div className="mb-6 space-y-4 lg:hidden">
            <div className="relative min-w-[180px] flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Ara..."
                className="w-full rounded-lg border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm"
              />
            </div>
            <select
              value={graduationYear}
              onChange={(e) => setGraduationYear(e.target.value)}
              className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm"
            >
              <option value="all">Tüm yıllar</option>
              {years.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>
            <Link
              to={user ? '/dashboard?tab=profile&section=archive' : '/login'}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-3 py-2 text-sm text-white"
            >
              <Camera className="h-4 w-4" />
              Paylaş
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                Görünüm
              </span>
              <ArchiveViewModeSwitch value={viewMode} onChange={handleViewModeChange} />
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-[50vh] items-center justify-center">
              <Loading />
            </div>
          ) : (
            <ArchiveYearbookShowroom
              items={items}
              filters={filterState}
              viewMode={viewMode}
              emptyMessage="Henüz vitrinde sergilenen görsel yok. İlk anıyı siz paylaşın!"
            />
          )}

          {!loading && items.length > 0 && (
            <p className="mt-16 text-center font-serif text-sm italic text-stone-400">
              — Bilgi mezunlarının ortak hafızası —
            </p>
          )}
        </main>
      </div>
    </div>
  );
};

export default BilgiArsiv;
