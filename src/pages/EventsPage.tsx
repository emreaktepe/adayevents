import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { eventService } from '../services/eventService';
import Loading from '../components/ui/Loading';
import EventCard from '../components/events/EventCard';
import EventDetailModal from '../components/events/EventDetailModal';
import BrandStrip from '../components/aday/BrandStrip';
import { mapEventToLegacy, type LegacyEvent } from '../utils/eventLegacyMapper';
import { getEventLocationText } from '../utils/eventDisplay';
import { format, endOfWeek, endOfMonth, isWithinInterval, startOfDay } from 'date-fns';
import { tr } from 'date-fns/locale';
import { Calendar, Clock, MapPin, Search, Star, X, ChevronDown, SlidersHorizontal } from 'lucide-react';
import toast from 'react-hot-toast';

type DateRange = 'upcoming' | 'past' | 'all';

const CATEGORY_LABELS: Record<string, string> = {
  networking: 'Networking',
  career: 'Kariyer',
  academic: 'Akademik',
  social: 'Sosyal',
  sports: 'Spor',
  technology: 'Teknoloji',
  business: 'İş Dünyası',
  market: 'Market',
  popup: 'Pop-up',
  workshop: 'Atölye',
  music: 'Müzik',
};

const DATE_RANGE_OPTIONS: { value: DateRange; label: string }[] = [
  { value: 'upcoming', label: 'Yaklaşan' },
  { value: 'past', label: 'Geçmiş' },
  { value: 'all', label: 'Tümü' },
];

const EventsPage: React.FC = () => {
  const { user } = useAuthStore();
  const [events, setEvents] = useState<LegacyEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<LegacyEvent | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [authUserId, setAuthUserId] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({ category: '', dateRange: 'all' as DateRange, type: 'all', featured: false });
  const [filtersPanelOpen, setFiltersPanelOpen] = useState(true);
  const [filterSectionsOpen, setFilterSectionsOpen] = useState({ time: true, category: false, access: false });

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      setAuthUserId(authUser?.id ?? null);

      const published = await eventService.getPublishedEvents();
      const enriched = await Promise.all(
        published.map(async (event) => {
          const count = await eventService.getRegistrationCount(event.id);
          let myRegs: LegacyEvent['event_registrations'] = [];
          if (authUser?.id) {
            const { data } = await supabase
              .from('event_registrations')
              .select('id, status, user_id, email')
              .eq('event_id', event.id)
              .eq('user_id', authUser.id);
            myRegs = data || [];
          }
          return mapEventToLegacy(event, { registeredCount: count, registrations: myRegs });
        })
      );
      setEvents(enriched);
    } catch (err) {
      console.error(err);
      toast.error('Etkinlikler yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const isRegistered = (event: LegacyEvent) =>
    (event.event_registrations || []).some(
      (r) => r.user_id === authUserId && (r.status === 'registered' || !r.status)
    );

  const handleRegister = async (eventId: string, formData: Record<string, string> = {}) => {
    try {
      await eventService.registerForEvent(
        eventId,
        {
          name: formData.name || user?.email?.split('@')[0] || 'Misafir',
          email: formData.email || user?.email || '',
          phone: formData.phone,
        },
        authUserId || undefined
      );
      toast.success('Etkinliğe kaydoldunuz!');
      await loadEvents();
      setShowDetail(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Kayıt başarısız.');
    }
  };

  const handleUnregister = async (eventId: string) => {
    try {
      if (!authUserId) return;
      const { error } = await supabase
        .from('event_registrations')
        .delete()
        .eq('event_id', eventId)
        .eq('user_id', authUserId);
      if (error) throw error;
      toast.success('Kayıt iptal edildi.');
      await loadEvents();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'İptal başarısız.');
    }
  };

  const openDetail = (event: LegacyEvent) => {
    setSelectedEvent(event);
    setShowDetail(true);
  };

  const categoryOptions = useMemo(() => {
    const set = new Set<string>();
    events.forEach((e) => e.category && set.add(e.category));
    const options = Array.from(set).map((value) => ({ value, label: CATEGORY_LABELS[value] || value }));
    return [{ value: '', label: 'Tümü' }, ...options];
  }, [events]);

  const accessTypes = user
    ? [
        { value: 'all', label: 'Tüm Türler' },
        { value: 'public', label: 'Herkese Açık' },
        { value: 'members_only', label: 'Sadece Üyeler' },
      ]
    : [
        { value: 'all', label: 'Tüm Türler' },
        { value: 'public', label: 'Herkese Açık' },
      ];

  const getCategoryLabel = (category?: string) => (category ? CATEGORY_LABELS[category] || category : '');

  const parseEventDate = (dateString?: string | null) => {
    if (!dateString) return null;
    const [datePart] = String(dateString).split('T');
    const [year, month, day] = datePart.split('-').map(Number);
    if (!year || !month || !day) return null;
    return new Date(year, month - 1, day);
  };

  const formatDateParts = (dateString?: string | null) => {
    const date = parseEventDate(dateString);
    if (!date) return { day: '--', month: '---', full: 'Tarih bilgisi yok' };
    return {
      day: format(date, 'd', { locale: tr }),
      month: format(date, 'MMM', { locale: tr }),
      full: format(date, 'dd MMMM yyyy', { locale: tr }),
    };
  };

  const formatTime = (dateString?: string | null) => {
    if (!dateString) return '--:--';
    return String(dateString).split('T')[1]?.slice(0, 5) || '--:--';
  };

  const now = new Date();

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return events.filter((event) => {
      if (filters.category && event.category !== filters.category) return false;
      if (filters.type !== 'all' && event.type !== filters.type) return false;
      if (filters.featured && !event.featured) return false;
      const date = new Date(event.start_date);
      if (filters.dateRange === 'upcoming' && date < startOfDay(now)) return false;
      if (filters.dateRange === 'past' && date >= startOfDay(now)) return false;
      if (q) {
        const hay = [event.title, event.description, getEventLocationText(event), event.category]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, filters, searchTerm]);

  const showHero = filters.dateRange !== 'past';

  const heroEvent = useMemo(() => {
    if (!showHero || filtered.length === 0) return null;
    const upcoming = filtered.filter((e) => new Date(e.start_date) >= now);
    const pool = upcoming.length > 0 ? upcoming : filtered;
    return pool.find((e) => e.featured) || pool[0];
  }, [filtered, showHero]);

  const gridEvents = useMemo(
    () => (heroEvent ? filtered.filter((e) => e.id !== heroEvent.id) : filtered),
    [filtered, heroEvent]
  );

  const groupedEvents = useMemo(() => {
    if (filters.dateRange === 'past') {
      return [{ key: 'past', title: 'Geçmiş Etkinlikler', events: gridEvents }];
    }
    const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
    const monthEnd = endOfMonth(now);
    const thisWeek: LegacyEvent[] = [];
    const thisMonth: LegacyEvent[] = [];
    const later: LegacyEvent[] = [];
    const past: LegacyEvent[] = [];

    gridEvents.forEach((event) => {
      const date = parseEventDate(event.start_date);
      if (!date) return later.push(event);
      const day = startOfDay(date);
      if (day < startOfDay(now)) past.push(event);
      else if (isWithinInterval(day, { start: startOfDay(now), end: weekEnd })) thisWeek.push(event);
      else if (isWithinInterval(day, { start: startOfDay(now), end: monthEnd })) thisMonth.push(event);
      else later.push(event);
    });

    const sections: { key: string; title: string; events: LegacyEvent[] }[] = [];
    if (thisWeek.length) sections.push({ key: 'week', title: 'Bu Hafta', events: thisWeek });
    if (thisMonth.length) sections.push({ key: 'month', title: 'Bu Ay', events: thisMonth });
    if (later.length) sections.push({ key: 'later', title: 'İleriki Tarihler', events: later });
    if (past.length && filters.dateRange === 'all') {
      sections.push({ key: 'past', title: 'Geçmiş Etkinlikler', events: past });
    }
    return sections.length ? sections : [{ key: 'all', title: 'Etkinlikler', events: gridEvents }];
  }, [gridEvents, filters.dateRange]);

  const activeFilterCount = [
    filters.category,
    filters.dateRange !== 'all',
    filters.type !== 'all',
    filters.featured,
    searchTerm.trim(),
  ].filter(Boolean).length;

  const clearFilters = () => {
    setFilters({ category: '', dateRange: 'all', type: 'all', featured: false });
    setSearchTerm('');
  };

  const sidebarFilterClass = (active: boolean) =>
    `w-full text-left text-sm py-1.5 px-2.5 rounded-lg transition-colors ${
      active ? 'text-aday-red font-medium bg-aday-red/5' : 'text-aday-ink/60 hover:text-aday-ink hover:bg-aday-cream'
    }`;

  const renderFilterSection = (
    key: keyof typeof filterSectionsOpen,
    title: string,
    activeInSection: boolean,
    children: React.ReactNode
  ) => {
    const isOpen = filterSectionsOpen[key];
    return (
      <div className="border-b border-aday-ink/8 last:border-b-0">
        <button
          type="button"
          onClick={() => setFilterSectionsOpen((prev) => ({ ...prev, [key]: !prev[key] }))}
          className="flex w-full items-center justify-between py-2.5 text-left group"
        >
          <span className="text-[11px] font-semibold uppercase tracking-wider text-aday-ink/50 group-hover:text-aday-ink/80">
            {title}
            {activeInSection && <span className="ml-1.5 inline-block w-1.5 h-1.5 rounded-full bg-aday-pink align-middle" />}
          </span>
          <ChevronDown className={`h-4 w-4 text-aday-ink/40 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </button>
        {isOpen && <div className="pb-3">{children}</div>}
      </div>
    );
  };

  if (loading) return <Loading fullScreen />;

  const heroDate = heroEvent ? formatDateParts(heroEvent.start_date) : null;

  return (
    <div className="bg-aday-cream min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
          {/* Sol sidebar — filtreler */}
          <aside className="w-full lg:w-52 xl:w-56 flex-shrink-0">
            <div className="lg:sticky lg:top-24 space-y-7">
              <div>
                <h1 className="font-display text-2xl font-bold text-aday-ink tracking-tight">Etkinlikler</h1>
                <p className="mt-1.5 text-sm text-aday-ink/50 leading-relaxed">
                  A DAY Events pop-up market&apos;lerini ve buluşmalarını keşfet.
                </p>
                <BrandStrip height="h-1" className="mt-3 rounded-full overflow-hidden max-w-[140px]" />
              </div>

              <div className="relative">
                <Search className="absolute left-0 top-1/2 -translate-y-1/2 h-4 w-4 text-aday-ink/40" />
                <input
                  type="text"
                  placeholder="Ara..."
                  className="w-full pl-7 pr-7 py-2 text-sm bg-transparent border-b border-aday-ink/15 focus:border-aday-red focus:outline-none transition-colors placeholder:text-aday-ink/40"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="absolute right-0 top-1/2 -translate-y-1/2 text-aday-ink/40 hover:text-aday-ink"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {activeFilterCount > 0 && (
                <button type="button" onClick={clearFilters} className="text-xs text-aday-red hover:text-aday-red/80 font-medium">
                  Filtreleri temizle ({activeFilterCount})
                </button>
              )}

              <div className="rounded-xl border border-aday-ink/10 bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => setFiltersPanelOpen((prev) => !prev)}
                  className="lg:hidden flex w-full items-center justify-between px-3 py-2.5 text-left border-b border-aday-ink/8"
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-aday-ink">
                    <SlidersHorizontal className="h-4 w-4 text-aday-ink/50" />
                    Filtreler
                    {activeFilterCount > 0 && <span className="text-xs font-normal text-aday-red">({activeFilterCount})</span>}
                  </span>
                  <ChevronDown className={`h-4 w-4 text-aday-ink/40 transition-transform duration-200 ${filtersPanelOpen ? 'rotate-180' : ''}`} />
                </button>

                <div className={`px-3 ${filtersPanelOpen ? 'block' : 'hidden lg:block'}`}>
                  {renderFilterSection(
                    'time',
                    'Zaman',
                    filters.dateRange !== 'all' || filters.featured,
                    <nav className="space-y-0.5">
                      {DATE_RANGE_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setFilters({ ...filters, dateRange: opt.value })}
                          className={sidebarFilterClass(filters.dateRange === opt.value)}
                        >
                          {opt.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setFilters({ ...filters, featured: !filters.featured })}
                        className={sidebarFilterClass(filters.featured)}
                      >
                        <Star className={`w-3 h-3 inline mr-1.5 -mt-0.5 ${filters.featured ? 'fill-aday-red' : ''}`} />
                        Öne Çıkan
                      </button>
                    </nav>
                  )}

                  {categoryOptions.length > 1 &&
                    renderFilterSection(
                      'category',
                      'Kategori',
                      !!filters.category,
                      <nav className="space-y-0.5 max-h-48 overflow-y-auto">
                        {categoryOptions.map((cat) => (
                          <button
                            key={cat.value || 'all'}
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
                    'access',
                    'Erişim',
                    filters.type !== 'all',
                    <nav className="space-y-0.5">
                      {accessTypes.map((type) => (
                        <button
                          key={type.value}
                          type="button"
                          onClick={() => setFilters({ ...filters, type: type.value })}
                          className={sidebarFilterClass(filters.type === type.value)}
                        >
                          {type.label}
                        </button>
                      ))}
                    </nav>
                  )}
                </div>
              </div>
            </div>
          </aside>

          {/* Ana içerik */}
          <main className="flex-1 min-w-0">
            {heroEvent && showHero && (
              <div
                className="mb-8 group cursor-pointer"
                onClick={() => openDetail(heroEvent)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter') openDetail(heroEvent); }}
              >
                <div className="bg-white rounded-2xl border border-aday-ink/10 shadow-sm hover:shadow-sticker transition-all duration-300 overflow-hidden lg:grid lg:grid-cols-2">
                  <div className="relative aspect-video lg:aspect-auto lg:min-h-[280px] overflow-hidden">
                    {heroEvent.image_url ? (
                      <img
                        src={heroEvent.image_url}
                        alt={heroEvent.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-aday-blue to-indigo-600 flex items-center justify-center">
                        <Calendar className="w-16 h-16 text-white/30" />
                      </div>
                    )}
                    <BrandStrip height="h-1.5" className="absolute inset-x-0 top-0" />
                    {heroEvent.featured && (
                      <div className="absolute top-4 left-3 bg-aday-red text-white px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 shadow-sticker-sm">
                        <Star className="h-3 w-3 fill-white" />
                        Öne Çıkan
                      </div>
                    )}
                    {heroDate && (
                      <div className="absolute top-4 right-3 bg-white rounded-lg shadow-sticker-sm text-center overflow-hidden min-w-[52px]">
                        <div className="bg-aday-red text-white text-[10px] font-bold uppercase px-2 py-0.5">{heroDate.month}</div>
                        <div className="text-xl font-bold text-aday-ink py-0.5">{heroDate.day}</div>
                      </div>
                    )}
                  </div>
                  <div className="p-6 lg:p-8 flex flex-col justify-center">
                    {heroEvent.category && (
                      <p className="text-xs font-semibold text-aday-red uppercase tracking-wider">
                        {getCategoryLabel(heroEvent.category)}
                      </p>
                    )}
                    <h2 className="mt-1.5 font-display text-xl lg:text-2xl font-bold text-aday-ink leading-tight group-hover:text-aday-blue transition-colors">
                      {heroEvent.title}
                    </h2>
                    {heroEvent.description && (
                      <p className="mt-3 text-sm text-aday-ink/60 line-clamp-2">{heroEvent.description}</p>
                    )}
                    <div className="mt-4 space-y-1.5 text-sm text-aday-ink/60">
                      <div className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 text-aday-ink/40" />
                        {heroDate?.full} · {formatTime(heroEvent.start_date)}
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-aday-ink/40" />
                        <span className="truncate">{getEventLocationText(heroEvent)}</span>
                      </div>
                    </div>
                    <div className="mt-5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); openDetail(heroEvent); }}
                        className="px-4 py-2 text-sm font-medium text-white bg-aday-red rounded-xl hover:bg-secondary-700 hover:-translate-y-0.5 active:translate-y-0 transition-all shadow-sticker-sm"
                      >
                        Detayları Gör
                      </button>
                      {heroEvent.registration_required && !isRegistered(heroEvent) && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); openDetail(heroEvent); }}
                          className="px-4 py-2 text-sm font-medium text-aday-red border border-aday-red/30 rounded-xl hover:bg-aday-red/5 transition-colors"
                        >
                          Kayıt Ol
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {groupedEvents.map(
              (section) =>
                section.events.length > 0 && (
                  <div key={section.key} className="mb-10">
                    <div className="flex items-baseline gap-2 mb-5">
                      <h2 className="font-display text-lg font-bold text-aday-ink">{section.title}</h2>
                      <span className="text-xs text-aday-pink font-semibold">{section.events.length}</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {section.events.map((event) => (
                        <EventCard
                          key={event.id}
                          event={event}
                          isRegistered={isRegistered(event)}
                          onViewDetails={() => openDetail(event)}
                          onRegister={() => openDetail(event)}
                          onUnregister={() => handleUnregister(event.id)}
                        />
                      ))}
                    </div>
                  </div>
                )
            )}

            {filtered.length === 0 && (
              <div className="text-center py-16">
                <Calendar className="mx-auto h-10 w-10 text-aday-ink/20 mb-3" />
                <h3 className="font-display text-base font-bold text-aday-ink">Etkinlik bulunamadı</h3>
                <p className="mt-1 text-sm text-aday-ink/50">
                  {events.length === 0 ? 'Yakında etkinlik duyurusu yapılacak.' : 'Filtreleri genişletmeyi deneyin.'}
                </p>
                {activeFilterCount > 0 && (
                  <button type="button" onClick={clearFilters} className="mt-4 text-sm text-aday-red hover:underline">
                    Filtreleri temizle
                  </button>
                )}
              </div>
            )}
          </main>
        </div>
      </div>

      {showDetail && selectedEvent && (
        <EventDetailModal
          event={selectedEvent}
          isRegistered={isRegistered(selectedEvent)}
          onClose={() => setShowDetail(false)}
          onRegister={handleRegister}
          onUnregister={handleUnregister}
        />
      )}
    </div>
  );
};

export default EventsPage;
