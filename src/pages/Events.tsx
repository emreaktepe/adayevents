import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import Loading from '../components/ui/Loading';
import EventCard from '../components/events/EventCard';
import EventDetailModal from '../components/events/EventDetailModal';
import RegistrationNoticeModal from '../components/events/RegistrationNoticeModal';
import EventsHeroBanner from '../components/events/EventsHeroBanner';
import { heroService } from '../services/heroService';
import { brandService } from '../services/brandService';
import { format, endOfWeek, endOfMonth, isWithinInterval, startOfDay } from 'date-fns';
import { tr } from 'date-fns/locale';
import { Calendar, Search, Star, X, MapPin, Clock, ChevronDown, SlidersHorizontal } from 'lucide-react';

import { getEventLocationText } from '../utils/eventDisplay';
import {
  isEventAtCapacity,
  needsRegistrationExtraStep,
} from '../utils/eventRegistration';

const Events = () => {
  const { user } = useAuthStore();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showEventDetail, setShowEventDetail] = useState(false);
  const [registrationNoticeEvent, setRegistrationNoticeEvent] = useState(null);
  const [openRegistrationFormOnDetail, setOpenRegistrationFormOnDetail] = useState(false);
  const [authUserId, setAuthUserId] = useState(null);
  const [filters, setFilters] = useState({
    category: '',
    dateRange: 'all',
    type: 'all',
    featured: false
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [eventsHeroSlides, setEventsHeroSlides] = useState([]);
  const [filtersPanelOpen, setFiltersPanelOpen] = useState(true);
  const [filterSectionsOpen, setFilterSectionsOpen] = useState({
    time: true,
    category: false,
    access: false,
  });

  useEffect(() => {
    heroService.getEventsPageSlides()
      .then(setEventsHeroSlides)
      .catch(() => setEventsHeroSlides([]));
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [filters]);

  // Deep-link desteği: /events?event=<id>&register=1 ile gelindiğinde
  // ilgili etkinliğin detayını (ve istenirse kayıt formunu) aç
  const [deepLinkHandled, setDeepLinkHandled] = useState(false);
  useEffect(() => {
    if (deepLinkHandled || loading || events.length === 0) return;

    const params = new URLSearchParams(window.location.search);
    const eventId = params.get('event');
    if (!eventId) {
      setDeepLinkHandled(true);
      return;
    }

    const targetEvent = events.find((e) => e.id === eventId);
    if (targetEvent) {
      const wantsRegister = params.get('register') === '1';
      setSelectedEvent(targetEvent);
      setOpenRegistrationFormOnDetail(wantsRegister && !user && targetEvent.type === 'public');
      setShowEventDetail(true);
    }
    setDeepLinkHandled(true);
  }, [deepLinkHandled, loading, events, user]);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      setAuthUserId(authUser?.id);
      
      // Build base query - using actual table columns
      let query = supabase
        .from('events')
        .select(`
          *,
          event_registrations(*)
        `);

      // Only published events are visible on the public list
      query = query.eq('status', 'published');

      // Apply access control - Debug: Let's see what types we have
      console.log('🔍 Events Debug - User state:', user ? 'logged in' : 'anonymous');
      
      if (user) {
        // Logged in users can see all types
        query = query.in('type', ['public', 'members_only']);
      } else {
        // Anonymous users - for now let's see all events to debug
        // Temporarily remove type filter to see all events
        console.log('⚠️ Showing all events for debugging');
        // query = query.eq('type', 'public');
      }

      // Apply category filter
      if (filters.category) {
        query = query.eq('category', filters.category);
      }

      // Apply type filter
      if (filters.type !== 'all') {
        if (!user && filters.type !== 'public') {
          setEvents([]);
          setLoading(false);
          return;
        }
        query = query.eq('type', filters.type);
      }

      // Apply featured filter
      if (filters.featured) {
        query = query.eq('featured', true);
      }

      // Apply date range filter - using start_date as primary date
      const now = new Date();
      if (filters.dateRange === 'upcoming') {
        query = query.gte('start_date', now.toISOString());
      } else if (filters.dateRange === 'past') {
        query = query.lt('start_date', now.toISOString());
      }
      // If dateRange is 'all', no filter is applied

      // Add ordering - upcoming events first, then recent past events
      if (filters.dateRange === 'upcoming') {
        // For upcoming: nearest future events first
        query = query.order('start_date', { ascending: true });
      } else if (filters.dateRange === 'past') {
        // For past: most recent past events first
        query = query.order('start_date', { ascending: false });
      } else {
        // For 'all': show upcoming first, then recent past
        // We'll sort this in JavaScript after fetch
        query = query.order('start_date', { ascending: false });
      }

      // Execute query
      const { data, error } = await query;
      
      if (error) {
        console.error('Error fetching events:', error);
        console.error('Error details:', error.message, error.code);
        throw error;
      }
      
      console.log('Query executed successfully');
      console.log('Fetched events:', data);
      console.log('Number of events:', data?.length || 0);
      console.log('Auth user ID:', authUser?.id);
      console.log('Current user:', user);
      console.log('Current filters:', filters);
      
      // Debug: Check event types
      if (data && data.length > 0) {
        console.log('📊 Event types breakdown:');
        const typeCount = data.reduce((acc, event) => {
          acc[event.type] = (acc[event.type] || 0) + 1;
          return acc;
        }, {});
        console.log(typeCount);
        
        data.forEach(event => {
          console.log(`📅 ${event.title}: type="${event.type}", category="${event.category}"`);
        });
      }
      
      // Fetch aggregate registration counts (RLS hides other users' rows,
      // so counting event_registrations client-side undercounts)
      let countsByEvent = {};
      try {
        const { data: counts, error: countsError } = await supabase
          .rpc('get_event_registration_counts');
        if (countsError) throw countsError;
        countsByEvent = (counts || []).reduce((acc, row) => {
          acc[row.event_id] = row;
          return acc;
        }, {});
      } catch (countsError) {
        console.error('Error fetching registration counts:', countsError);
      }

      // Process events data
      let processedEvents = data?.map(event => ({
        ...event,
        event_registrations: event.event_registrations || [],
        registered_count: Number(countsByEvent[event.id]?.registered_count ?? 0),
        waitlist_count: Number(countsByEvent[event.id]?.waitlist_count ?? 0),
        max_attendees: event.max_attendees || event.capacity,
        primary_date: event.start_date || event.date
      })) || [];

      // Pop-up kampanya etkinliklerini toggle ayarlarına göre filtrele
      try {
        const campaignSettings = await brandService.getSettings();
        processedEvents = processedEvents.filter((event) => {
          if (event.popup_event_role === 'brand_application') {
            return (
              campaignSettings.popup_campaign_active &&
              campaignSettings.popup_brand_event_active &&
              event.id === campaignSettings.popup_brand_event_id
            );
          }
          if (event.popup_event_role === 'public_visitor') {
            return (
              campaignSettings.popup_campaign_active &&
              campaignSettings.popup_public_event_active &&
              event.id === campaignSettings.popup_public_event_id
            );
          }
          return true;
        });
      } catch (settingsErr) {
        console.error('Campaign settings fetch failed:', settingsErr);
      }
      
      // Special sorting for 'all' filter: upcoming first, then recent past
      if (filters.dateRange === 'all' && processedEvents.length > 0) {
        const now = new Date();
        processedEvents = processedEvents.sort((a, b) => {
          const dateA = new Date(a.start_date);
          const dateB = new Date(b.start_date);
          const isUpcomingA = dateA >= now;
          const isUpcomingB = dateB >= now;
          
          // If both are upcoming or both are past, sort by date
          if (isUpcomingA === isUpcomingB) {
            if (isUpcomingA) {
              // Both upcoming: nearest first
              return dateA - dateB;
            } else {
              // Both past: most recent first
              return dateB - dateA;
            }
          }
          
          // Upcoming events always come before past events
          return isUpcomingA ? -1 : 1;
        });
        
        console.log('📅 Events sorted: upcoming first, then recent past');
      }
      
      processedEvents.forEach(event => {
        console.log(`Event: ${event.title}, Registrations:`, event.event_registrations);
        console.log(`Event: ${event.title}, Registration count:`, event.event_registrations?.length || 0);
        console.log(`Event: ${event.title}, Price:`, event.price);
        console.log(`Event: ${event.title}, Featured:`, event.featured);
      });
      
      setEvents(processedEvents);
    } catch (error) {
      console.error('Error in fetchEvents:', error);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  const handleEventRegistration = async (eventId, formData = {}) => {
    try {
      console.log('=== DEBUG EVENT REGISTRATION ===');
      console.log('user object:', user);
      console.log('user.id:', user?.id);
      
      const { data: { user: authUser } } = await supabase.auth.getUser();
      console.log('supabase auth user:', authUser);
      console.log('supabase auth user.id:', authUser?.id);
      
      // Get event details to check event type and capacity
      const { data: eventData, error: eventError } = await supabase
        .from('events')
        .select('type, title, max_attendees, allow_waitlist, requires_receipt, custom_fields')
        .eq('id', eventId)
        .single();

      if (eventError) throw eventError;

      // Check if event is members-only and user is not logged in
      if (eventData.type === 'members_only' && !authUser) {
        alert('Bu etkinlik sadece üyeler içindir. Lütfen giriş yapın.');
        return;
      }

      // Check if event is private
      if (eventData.type === 'private' && !authUser) {
        alert('Bu etkinlik özel davetlidir. Lütfen giriş yapın.');
        return;
      }
      
      // Check if already registered
      if (authUser) {
        // For logged-in users, check by user_id
        const { data: existingRegistration } = await supabase
          .from('event_registrations')
          .select('id')
          .eq('event_id', eventId)
          .eq('user_id', authUser.id)
          .maybeSingle();

        if (existingRegistration) {
          alert('Bu etkinliğe zaten kayıtlısınız.');
          return;
        }
      } else if (formData.email) {
        // For guest users, check by email
        const { data: existingRegistration } = await supabase
          .from('event_registrations')
          .select('id')
          .eq('event_id', eventId)
          .eq('email', formData.email)
          .is('user_id', null)
          .maybeSingle();

        if (existingRegistration) {
          alert('Bu e-posta adresi ile bu etkinliğe zaten kayıt yapılmış.');
          return;
        }
      }

      // Capacity check at insert time: if full, the registration goes to waitlist
      let goesToWaitlist = false;
      if (eventData.max_attendees) {
        const { data: registeredCount, error: countError } = await supabase
          .rpc('get_event_registered_count', { p_event_id: eventId });
        if (countError) {
          console.error('Error checking capacity:', countError);
        } else if ((registeredCount ?? 0) >= eventData.max_attendees) {
          // Yedek liste kapalıysa dolu etkinliğe kayıt alınmaz
          if (eventData.allow_waitlist === false) {
            alert('Etkinlik için belirlenen kontenjan dolmuştur. Kayıt alınamamaktadır.');
            return;
          }
          goesToWaitlist = true;
        }
      }

      // Dekont zorunlu etkinlikte dekontsuz kayıt yapılamaz
      if (eventData.requires_receipt && !formData.receipt_file_path) {
        alert('Bu etkinlik için ödeme dekontu yüklemeniz gerekmektedir. Lütfen etkinlik detayından kayıt olun.');
        return;
      }

      // Zorunlu özel alan varsa (ör. TC Kimlik No) doldurulmadan kayıt yapılamaz
      const missing = findMissingRequiredCustomField(eventData.custom_fields, formData.extra_data);
      if (missing) {
        alert(`Bu etkinlik için "${missing.label}" bilgisi gereklidir. Lütfen etkinlik detayından kayıt olun.`);
        return;
      }

      // Prepare registration data
      const registrationData: any = {
        event_id: eventId,
        attendance_status: goesToWaitlist ? 'waitlist' : 'registered',
        receipt_file_path: formData.receipt_file_path || null,
        extra_data: formData.extra_data || null,
        notes: formData.additional_notes || formData.notes || null
      };

      if (authUser?.id) {
        // Logged-in user registration
        registrationData.user_id = authUser.id;
      } else {
        // Guest registration (only for public events)
        if (eventData.type !== 'public') {
          alert('Misafir kayıtları sadece herkese açık etkinlikler için geçerlidir.');
          return;
        }
        
        if (!formData.name || !formData.email) {
          alert('Misafir kaydı için ad soyad ve e-posta gereklidir.');
          return;
        }
        
        registrationData.name = formData.name;
        registrationData.email = formData.email;
        registrationData.phone = formData.phone;
        registrationData.organization = formData.organization;
        registrationData.dietary_restrictions = formData.dietary_restrictions;
      }

      console.log('Registration data to insert:', registrationData);

      const { error } = await supabase
        .from('event_registrations')
        .insert([registrationData]);

      if (error) throw error;

      // Onay maili gönder (başarısız olsa bile kayıt akışını bozmaz)
      const recipientEmail = authUser?.email || formData.email;
      const recipientName = authUser
        ? (authUser.user_metadata?.full_name || authUser.user_metadata?.name || authUser.email)
        : formData.name;
      if (recipientEmail) {
        import('../services/emailService')
          .then(({ emailService }) => emailService.sendEventRegistrationEmail({
            eventId,
            email: recipientEmail,
            name: recipientName,
            kind: goesToWaitlist ? 'waitlist' : 'registered'
          }))
          .catch((emailError) => console.error('Registration email failed:', emailError));
      }

      alert(goesToWaitlist
        ? 'Kontenjan dolu olduğu için yedek listeye eklendiniz. Kontenjanda boşluk oluştuğunda size bilgi verilecektir.'
        : 'Etkinliğe başarıyla kaydoldunuz!');
      console.log('Registration successful, refreshing events...');
      await fetchEvents();
    } catch (error) {
      console.error('Error registering for event:', error);
      throw new Error('Kayıt işlemi sırasında bir hata oluştu.');
    }
  };

  const handleEventUnregister = async (eventId) => {
    if (!user) return;
    
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from('event_registrations')
        .delete()
        .eq('event_id', eventId)
        .eq('user_id', authUser?.id || user.id);
        
      if (error) throw error;
      
      alert('Kayıt başarıyla silindi.');
      console.log('Unregistration successful, refreshing events...');
      await fetchEvents();
    } catch (error) {
      console.error('Kayıt silme hatası:', error);
      alert('Kayıt silinirken bir hata oluştu.');
    }
  };

  const isUserRegistered = (event) => {
    if (!authUserId || !event.event_registrations) return false;
    
    console.log(`Checking registration for event: ${event.title}`);
    console.log('authUserId:', authUserId);
    console.log('event.event_registrations:', event.event_registrations);
    
    const isRegistered = event.event_registrations.some(
      reg => reg.user_id === authUserId
    );
    
    console.log('isRegistered:', isRegistered);
    return isRegistered;
  };

  const handleViewDetails = (event) => {
    setOpenRegistrationFormOnDetail(false);
    setSelectedEvent(event);
    setShowEventDetail(true);
  };

  const handleRegisterClick = (event) => {
    // Yedek liste kapalıysa dolu etkinliğe kayıt alınmaz
    if (isEventAtCapacity(event) && event.allow_waitlist === false) {
      alert('Etkinlik için belirlenen kontenjan dolmuştur. Kayıt alınamamaktadır.');
      return;
    }

    // Misafirler ve kontenjanı dolan etkinlikler için bilgilendirme modali göster
    if (!user || isEventAtCapacity(event)) {
      setRegistrationNoticeEvent(event);
      return;
    }

    // Dekont zorunlu veya özel alanlı etkinlikte üye de olsa ek bilgi adımı için detay modalı açılır
    if (needsRegistrationExtraStep(event)) {
      setSelectedEvent(event);
      setOpenRegistrationFormOnDetail(false);
      setShowEventDetail(true);
      return;
    }

    handleEventRegistration(event.id);
  };

  const handleNoticeContinue = () => {
    const noticeEvent = registrationNoticeEvent;
    setRegistrationNoticeEvent(null);

    if (!noticeEvent) return;

    if (user) {
      // Üye: dekont zorunluysa veya özel alan varsa detay modalındaki ek bilgi adımına yönlendir,
      // değilse doğrudan kaydı tamamla (kontenjan doluysa yedek listeye düşer)
      if (needsRegistrationExtraStep(noticeEvent)) {
        setSelectedEvent(noticeEvent);
        setOpenRegistrationFormOnDetail(false);
        setShowEventDetail(true);
        return;
      }
      handleEventRegistration(noticeEvent.id);
      return;
    }

    // Misafir: etkinlik detayındaki kayıt formunu aç
    setSelectedEvent(noticeEvent);
    setOpenRegistrationFormOnDetail(true);
    setShowEventDetail(true);
  };

  const categories = [
    { value: '', label: 'Tümü' },
    { value: 'networking', label: 'Networking' },
    { value: 'career', label: 'Kariyer' },
    { value: 'academic', label: 'Akademik' },
    { value: 'social', label: 'Sosyal' },
    { value: 'sports', label: 'Spor' },
    { value: 'technology', label: 'Teknoloji' },
    { value: 'business', label: 'İş Dünyası' }
  ];

  const dateRangeOptions = [
    { value: 'upcoming', label: 'Yaklaşan' },
    { value: 'past', label: 'Geçmiş' },
    { value: 'all', label: 'Tümü' },
  ];

  const getEventTypes = () => {
    if (!user) {
      return [
        { value: 'all', label: 'Tüm Türler' },
        { value: 'public', label: 'Herkese Açık' }
      ];
    }
    return [
      { value: 'all', label: 'Tüm Türler' },
      { value: 'public', label: 'Herkese Açık' },
      { value: 'members_only', label: 'Sadece Üyeler' }
    ];
  };

  const getCategoryLabel = (category) => {
    const found = categories.find((c) => c.value === category);
    return found?.label || category;
  };

  const parseEventDate = (dateString) => {
    if (!dateString) return null;
    const [datePart] = String(dateString).split('T');
    const [year, month, day] = datePart.split('-').map(Number);
    if (!year || !month || !day) return null;
    return new Date(year, month - 1, day);
  };

  const formatEventDateParts = (dateString) => {
    const date = parseEventDate(dateString);
    if (!date) return { day: '--', month: '---', full: 'Tarih bilgisi yok' };
    return {
      day: format(date, 'd', { locale: tr }),
      month: format(date, 'MMMM', { locale: tr }),
      full: format(date, 'dd MMMM yyyy', { locale: tr }),
    };
  };

  const formatEventTime = (dateString) => {
    if (!dateString) return '--:--';
    const timePart = String(dateString).split('T')[1];
    return timePart?.slice(0, 5) || '--:--';
  };

  const getLocationText = (event) => getEventLocationText(event);

  const displayedEvents = useMemo(() => {
    if (!searchTerm.trim()) return events;
    const q = searchTerm.toLowerCase().trim();
    return events.filter((event) => {
      const haystack = [
        event.title,
        event.description,
        event.organizer,
        getLocationText(event),
        event.venue,
        event.category,
        ...(Array.isArray(event.tags) ? event.tags : []),
      ].filter(Boolean).join(' ').toLowerCase();
      return haystack.includes(q);
    });
  }, [events, searchTerm]);

  const now = new Date();
  const showHero = filters.dateRange !== 'past';

  const heroEvent = useMemo(() => {
    if (!showHero || displayedEvents.length === 0) return null;
    const upcoming = displayedEvents.filter((e) => new Date(e.start_date || e.date) >= now);
    const pool = upcoming.length > 0 ? upcoming : displayedEvents;
    return pool.find((e) => e.featured) || pool[0];
  }, [displayedEvents, showHero]);

  const gridEvents = useMemo(() => {
    if (!heroEvent) return displayedEvents;
    return displayedEvents.filter((e) => e.id !== heroEvent.id);
  }, [displayedEvents, heroEvent]);

  const groupedEvents = useMemo(() => {
    if (filters.dateRange === 'past') {
      return [{ key: 'past', title: 'Geçmiş Etkinlikler', events: gridEvents }];
    }
    if (filters.dateRange === 'upcoming' || filters.dateRange === 'all') {
      const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
      const monthEnd = endOfMonth(now);
      const thisWeek = [];
      const thisMonth = [];
      const later = [];
      const past = [];

      gridEvents.forEach((event) => {
        const eventDate = parseEventDate(event.start_date || event.date);
        if (!eventDate) {
          later.push(event);
          return;
        }
        const eventDay = startOfDay(eventDate);
        if (eventDay < startOfDay(now)) {
          past.push(event);
        } else if (isWithinInterval(eventDay, { start: startOfDay(now), end: weekEnd })) {
          thisWeek.push(event);
        } else if (isWithinInterval(eventDay, { start: startOfDay(now), end: monthEnd })) {
          thisMonth.push(event);
        } else {
          later.push(event);
        }
      });

      const sections = [];
      if (thisWeek.length > 0) sections.push({ key: 'week', title: 'Bu Hafta', events: thisWeek });
      if (thisMonth.length > 0) sections.push({ key: 'month', title: 'Bu Ay', events: thisMonth });
      if (later.length > 0) sections.push({ key: 'later', title: 'İleriki Tarihler', events: later });
      if (past.length > 0 && filters.dateRange === 'all') {
        sections.push({ key: 'past', title: 'Geçmiş Etkinlikler', events: past });
      }
      return sections.length > 0 ? sections : [{ key: 'all', title: 'Etkinlikler', events: gridEvents }];
    }
    return [{ key: 'all', title: 'Etkinlikler', events: gridEvents }];
  }, [gridEvents, filters.dateRange]);

  const registeredUpcomingCount = useMemo(() => {
    return displayedEvents.filter(
      (e) => isUserRegistered(e) && new Date(e.start_date || e.date) >= now
    ).length;
  }, [displayedEvents, authUserId]);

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

  const sidebarFilterClass = (active) =>
    `w-full text-left text-sm py-1.5 px-2.5 rounded-lg transition-colors ${
      active
        ? 'text-[#E30613] font-medium bg-red-50'
        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
    }`;

  const toggleFilterSection = (key) => {
    setFilterSectionsOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const renderFilterSection = (key, title, activeInSection, children) => {
    const isOpen = filterSectionsOpen[key];
    return (
      <div className="border-b border-gray-100 last:border-b-0">
        <button
          type="button"
          onClick={() => toggleFilterSection(key)}
          aria-expanded={isOpen}
          className="flex w-full items-center justify-between py-2.5 text-left group"
        >
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 group-hover:text-gray-700">
            {title}
            {activeInSection && (
              <span className="ml-1.5 inline-block w-1.5 h-1.5 rounded-full bg-[#E30613] align-middle" />
            )}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-gray-400 transition-transform duration-200 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </button>
        {isOpen && <div className="pb-3">{children}</div>}
      </div>
    );
  };

  const renderEventCard = (event) => (
    <EventCard
      key={event.id}
      event={event}
      isRegistered={isUserRegistered(event)}
      onRegister={() => handleRegisterClick(event)}
      onUnregister={() => handleEventUnregister(event.id)}
      onViewDetails={() => handleViewDetails(event)}
    />
  );

  if (loading) {
    return <Loading fullScreen />;
  }

  const heroDate = heroEvent ? formatEventDateParts(heroEvent.start_date || heroEvent.date) : null;

  const hasEventsHero = eventsHeroSlides.length > 0;

  return (
    <div className="bg-gray-50 min-h-screen">
      {hasEventsHero && <EventsHeroBanner slides={eventsHeroSlides} />}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
          {/* Sol sidebar — filtreler */}
          <aside className="w-full lg:w-52 xl:w-56 flex-shrink-0">
            <div className="lg:sticky lg:top-24 space-y-7">
              {!hasEventsHero && (
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Etkinlikler</h1>
                  <p className="mt-1.5 text-sm text-gray-500 leading-relaxed">
                    Alumni etkinliklerine katılın ve network ağınızı genişletin.
                  </p>
                </div>
              )}

              <div>
                <div className="relative">
                  <Search className="absolute left-0 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Ara..."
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
                  onClick={() => setFiltersPanelOpen((prev) => !prev)}
                  aria-expanded={filtersPanelOpen}
                  className="lg:hidden flex w-full items-center justify-between px-3 py-2.5 text-left border-b border-gray-100"
                >
                  <span className="flex items-center gap-2 text-sm font-medium text-gray-800">
                    <SlidersHorizontal className="h-4 w-4 text-gray-500" />
                    Filtreler
                    {activeFilterCount > 0 && (
                      <span className="text-xs font-normal text-[#E30613]">({activeFilterCount})</span>
                    )}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-gray-400 transition-transform duration-200 ${
                      filtersPanelOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <div className={`px-3 ${filtersPanelOpen ? 'block' : 'hidden lg:block'}`}>
                  {renderFilterSection(
                    'time',
                    'Zaman',
                    filters.dateRange !== 'all' || filters.featured,
                    <nav className="space-y-0.5">
                      {dateRangeOptions.map((opt) => (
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
                        <Star className={`w-3 h-3 inline mr-1.5 -mt-0.5 ${filters.featured ? 'fill-[#E30613]' : ''}`} />
                        Öne Çıkan
                      </button>
                    </nav>
                  )}

                  {renderFilterSection(
                    'category',
                    'Kategori',
                    !!filters.category,
                    <nav className="space-y-0.5 max-h-48 overflow-y-auto">
                      {categories.map((cat) => (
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
                      {getEventTypes().map((type) => (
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
            {user && registeredUpcomingCount > 0 && (
              <div className="mb-6 flex items-center gap-3 border border-red-100 rounded-xl px-4 py-3 bg-white">
                <Calendar className="w-4 h-4 text-[#E30613] flex-shrink-0" />
                <p className="text-sm text-gray-600">
                  <span className="font-medium text-[#E30613]">{registeredUpcomingCount} yaklaşan etkinliğe</span> kayıtlısınız.
                </p>
              </div>
            )}

            {heroEvent && showHero && (
              <div
                className="mb-8 group cursor-pointer"
                onClick={() => handleViewDetails(heroEvent)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter') handleViewDetails(heroEvent); }}
              >
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden lg:grid lg:grid-cols-2">
                  <div className="relative aspect-video lg:aspect-auto lg:min-h-[260px] overflow-hidden">
                    {heroEvent.image_url ? (
                      <img
                        src={heroEvent.image_url}
                        alt={heroEvent.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-[#E30613] to-orange-500 flex items-center justify-center">
                        <Calendar className="w-16 h-16 text-white/30" />
                      </div>
                    )}
                    {heroEvent.featured && (
                      <div className="absolute top-3 left-3 bg-[#E30613] text-white px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5">
                        <Star className="h-3 w-3 fill-white" />
                        Öne Çıkan
                      </div>
                    )}
                    {heroDate && (
                      <div className="absolute top-3 right-3 bg-white rounded-lg shadow-md text-center overflow-hidden min-w-[52px]">
                        <div className="bg-[#E30613] text-white text-[10px] font-bold uppercase px-2 py-0.5">
                          {heroDate.month}
                        </div>
                        <div className="text-xl font-bold text-gray-900 py-0.5">{heroDate.day}</div>
                      </div>
                    )}
                  </div>
                  <div className="p-6 lg:p-8 flex flex-col justify-center">
                    <p className="text-xs font-semibold text-[#E30613] uppercase tracking-wider">
                      {getCategoryLabel(heroEvent.category)}
                    </p>
                    <h2 className="mt-1.5 text-xl lg:text-2xl font-bold text-gray-900 leading-tight group-hover:text-[#E30613] transition-colors">
                      {heroEvent.title}
                    </h2>
                    <p className="mt-3 text-sm text-gray-600 line-clamp-2">{heroEvent.description}</p>
                    <div className="mt-4 space-y-1.5 text-sm text-gray-500">
                      <div className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 text-gray-400" />
                        {heroDate?.full} · {formatEventTime(heroEvent.start_date || heroEvent.date)}
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-gray-400" />
                        <span className="truncate">{getLocationText(heroEvent)}</span>
                      </div>
                    </div>
                    <div className="mt-5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); handleViewDetails(heroEvent); }}
                        className="px-4 py-2 text-sm font-medium text-white bg-[#E30613] rounded-lg hover:bg-red-700 transition-colors"
                      >
                        Detayları Gör
                      </button>
                      {heroEvent.registration_required && !isUserRegistered(heroEvent) && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleRegisterClick(heroEvent); }}
                          className="px-4 py-2 text-sm font-medium text-[#E30613] border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
                        >
                          Kayıt Ol
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {groupedEvents.map((section) => (
              section.events.length > 0 && (
                <div key={section.key} className="mb-10">
                  <div className="flex items-baseline gap-2 mb-5">
                    <h2 className="text-lg font-semibold text-gray-900">{section.title}</h2>
                    <span className="text-xs text-gray-400">{section.events.length}</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {section.events.map((event) => renderEventCard(event))}
                  </div>
                </div>
              )
            ))}

            {displayedEvents.length === 0 && (
              <div className="text-center py-16">
                <Calendar className="mx-auto h-10 w-10 text-gray-300 mb-3" />
                <h3 className="text-base font-medium text-gray-900">Etkinlik bulunamadı</h3>
                <p className="mt-1 text-sm text-gray-500">Filtreleri genişletmeyi deneyin.</p>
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

      {showEventDetail && selectedEvent && (
        <EventDetailModal
          event={selectedEvent}
          isRegistered={isUserRegistered(selectedEvent)}
          onClose={() => {
            setShowEventDetail(false);
            setSelectedEvent(null);
            setOpenRegistrationFormOnDetail(false);
          }}
          onRegister={handleEventRegistration}
          onUnregister={handleEventUnregister}
          initialShowRegistrationForm={openRegistrationFormOnDetail}
        />
      )}

      {registrationNoticeEvent && (
        <RegistrationNoticeModal
          event={registrationNoticeEvent}
          isFull={isEventAtCapacity(registrationNoticeEvent)}
          isLoggedIn={!!user}
          onClose={() => setRegistrationNoticeEvent(null)}
          onContinue={handleNoticeContinue}
        />
      )}
    </div>
  );
};

export default Events; 