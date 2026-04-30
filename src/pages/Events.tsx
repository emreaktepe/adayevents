import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import Loading from '../components/ui/Loading';
import EventCard from '../components/events/EventCard';
import EventDetailModal from '../components/events/EventDetailModal';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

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

  useEffect(() => {
    fetchEvents();
  }, [filters]);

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
      
      // Add status filter if status column exists
      // For now, let's skip this to see if we get any data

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
      
      // Process events data
      let processedEvents = data?.map(event => ({
        ...event,
        event_registrations: event.event_registrations || [],
        // Handle capacity vs max_attendees
        max_attendees: event.max_attendees || event.capacity,
        // Ensure we have proper date handling
        primary_date: event.start_date || event.date
      })) || [];
      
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
      
      // Get event details to check event type
      const { data: eventData, error: eventError } = await supabase
        .from('events')
        .select('type, title')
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

      // Prepare registration data
      const registrationData: any = {
        event_id: eventId,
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
      
      alert('Etkinliğe başarıyla kaydoldunuz!');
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
    if (!user) {
      setRegistrationNoticeEvent(event);
      return;
    }

    handleEventRegistration(event.id);
  };

  const handlePublicRegistrationContinue = () => {
    setSelectedEvent(registrationNoticeEvent);
    setRegistrationNoticeEvent(null);
    setOpenRegistrationFormOnDetail(true);
    setShowEventDetail(true);
  };

  const categories = [
    { value: '', label: 'Tüm Kategoriler' },
    { value: 'networking', label: 'Networking' },
    { value: 'career', label: 'Kariyer' },
    { value: 'academic', label: 'Akademik' },
    { value: 'social', label: 'Sosyal' },
    { value: 'sports', label: 'Spor' },
    { value: 'technology', label: 'Teknoloji' },
    { value: 'business', label: 'İş Dünyası' }
  ];

  const getEventTypes = () => {
    if (!user) {
      return [
        { value: 'all', label: 'Tüm Türler' },
        { value: 'public', label: '🌐 Herkese Açık' }
      ];
    }
    
    return [
      { value: 'all', label: 'Tüm Türler' },
      { value: 'public', label: '🌐 Herkese Açık' },
      { value: 'members_only', label: '👥 Sadece Üyeler' }
    ];
  };

  if (loading) {
    return <Loading fullScreen />;
  }

  return (
    <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-extrabold text-gray-900 sm:text-5xl">
          Etkinlikler
        </h1>
        <p className="mt-5 max-w-xl mx-auto text-xl text-gray-500">
          Alumni etkinliklerine katılın, yeni insanlarla tanışın ve network ağınızı genişletin.
        </p>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Kategori
            </label>
            <select
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={filters.category}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            >
              {categories.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Zaman
            </label>
            <select
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={filters.dateRange}
              onChange={(e) => setFilters({ ...filters, dateRange: e.target.value })}
            >
              <option value="upcoming">Yaklaşan Etkinlikler</option>
              <option value="past">Geçmiş Etkinlikler</option>
              <option value="all">Tüm Etkinlikler</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tür
            </label>
            <select
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value })}
            >
              {getEventTypes().map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Özel
            </label>
            <div className="flex items-center">
              <input
                type="checkbox"
                id="featured"
                checked={filters.featured}
                onChange={(e) => setFilters({ ...filters, featured: e.target.checked })}
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
              />
              <label htmlFor="featured" className="ml-2 block text-sm text-gray-900">
                🌟 Öne Çıkan Etkinlikler
              </label>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {events.map((event) => (
          <EventCard
            key={event.id}
            event={event}
            isRegistered={isUserRegistered(event)}
            onRegister={() => handleRegisterClick(event)}
            onUnregister={() => handleEventUnregister(event.id)}
            onViewDetails={() => handleViewDetails(event)}
          />
        ))}
      </div>

      {events.length === 0 && (
        <div className="text-center py-12">
          <div className="mx-auto h-24 w-24 text-gray-400">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <h3 className="mt-2 text-sm font-medium text-gray-900">Etkinlik bulunamadı</h3>
          <p className="mt-1 text-sm text-gray-500">
            Aradığınız kriterlere uygun etkinlik bulunmuyor.
          </p>
        </div>
      )}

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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-gray-900">
                  {registrationNoticeEvent.type !== 'public' ? 'Üyelik Gerekli' : 'Kayıt Bilgilendirmesi'}
                </h3>
                <p className="mt-1 text-xs text-gray-500">{registrationNoticeEvent.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setRegistrationNoticeEvent(null)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                aria-label="Kapat"
              >
                ×
              </button>
            </div>

            {registrationNoticeEvent.type !== 'public' ? (
              <>
                <p className="text-sm leading-6 text-gray-600">
                  {registrationNoticeEvent.type === 'members_only'
                    ? 'Bu etkinlik için lütfen üye olunuz veya üye girişi yapınız.'
                    : 'Bu etkinliğe kayıt olmak için lütfen üye girişi yapınız.'}
                </p>
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <a
                    href="/login"
                    className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    Üye Girişi
                  </a>
                  <a
                    href="/register"
                    className="inline-flex items-center justify-center rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Üye Ol
                  </a>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm leading-6 text-gray-600">
                  Bu etkinlik herkese açıktır. Kayıt formunda iletişim bilgilerinizi paylaşarak misafir kaydınızı tamamlayabilirsiniz.
                </p>
                <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setRegistrationNoticeEvent(null)}
                    className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="button"
                    onClick={handlePublicRegistrationContinue}
                    className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    Kayıt Formuna Devam Et
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Events; 