import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import EventCard from '../events/EventCard';
import EventDetailModal from '../events/EventDetailModal';
import RegistrationNoticeModal from '../events/RegistrationNoticeModal';
import { Event } from '../../types';
import { useAuthStore } from '../../store/authStore';
import HomeSectionHeading from './HomeSectionHeading';
import HomeSectionMoreButton from './HomeSectionMoreButton';
import { supabase } from '../../lib/supabase';
import {
  findMissingRequiredCustomField,
  isEventAtCapacity,
  needsRegistrationExtraStep,
} from '../../utils/eventRegistration';

interface EventsSectionProps {
  events: Event[];
}


const EventsSection: React.FC<EventsSectionProps> = ({ events }) => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [showEventDetail, setShowEventDetail] = useState(false);
  const [registrationNoticeEvent, setRegistrationNoticeEvent] = useState<any>(null);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [registrationCounts, setRegistrationCounts] = useState<Record<string, any>>({});

  useEffect(() => {
    const getAuthUser = async () => {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      setAuthUserId(authUser?.id || null);
    };
    getAuthUser();
  }, []);

  // RLS diğer kullanıcıların kayıtlarını gizlediği için toplam sayıları RPC ile al
  useEffect(() => {
    const fetchCounts = async () => {
      const { data, error } = await supabase.rpc('get_event_registration_counts');
      if (error) {
        console.error('Error fetching registration counts:', error);
        return;
      }
      const map: Record<string, any> = {};
      (data || []).forEach((row: any) => {
        map[row.event_id] = row;
      });
      setRegistrationCounts(map);
    };
    fetchCounts();
  }, [events]);

  const withCounts = (event: any) => ({
    ...event,
    registered_count: Number(registrationCounts[event.id]?.registered_count ?? 0),
    waitlist_count: Number(registrationCounts[event.id]?.waitlist_count ?? 0),
  });

  const handleViewDetails = (event: Event) => {
    setSelectedEvent(event);
    setShowEventDetail(true);
  };

  const getEventDate = (event: Event) =>
    new Date((event as any).start_date || event.startDate);

  // Aktif etkinlik varsa öne çıkan olarak en başa; kalan slotları son geçmiş etkinliklerle doldur
  const displayEvents = useMemo(() => {
    const now = new Date();
    const upcoming = events
      .filter((event) => getEventDate(event) >= now)
      .sort((a, b) => getEventDate(a).getTime() - getEventDate(b).getTime());
    const past = events
      .filter((event) => getEventDate(event) < now)
      .sort((a, b) => getEventDate(b).getTime() - getEventDate(a).getTime());

    if (upcoming.length > 0) {
      const activeEvent = { ...upcoming[0], featured: true };
      const pastEvents = past.slice(0, 2).map((event) => ({ ...event, featured: false }));
      return [activeEvent, ...pastEvents];
    }

    return past.slice(0, 3).map((event) => ({ ...event, featured: false }));
  }, [events]);

  // Kullanıcının kayıtlı olup olmadığını kontrol et
  const isUserRegistered = (event: Event) => {
    if (!authUserId || !event.event_registrations) return false;
    
    const isRegistered = event.event_registrations.some(
      (reg: any) => reg.user_id === authUserId
    );
    
    return isRegistered;
  };

  // Etkinlik kaydı
  const handleEventRegistration = async (eventId: string, formData: any = {}) => {
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      
      // Get event details to check event type and capacity
      const { data: eventData, error: eventError } = await supabase
        .from('events')
        .select('type, title, max_attendees, allow_waitlist, requires_receipt, custom_fields')
        .eq('id', eventId)
        .single();

      if (eventError) throw eventError;

      // Misafir kullanıcı: form verisi yoksa bilgilendirme modali göster
      if (!authUser && !(formData.name && formData.email)) {
        const targetEvent = events.find((e: any) => e.id === eventId);
        setRegistrationNoticeEvent(targetEvent ? withCounts(targetEvent) : { id: eventId, ...eventData });
        return;
      }

      // Check if already registered
      if (authUser) {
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
      } else {
        // Guest registration is only allowed for public events
        if (eventData.type !== 'public') {
          alert('Misafir kayıtları sadece herkese açık etkinlikler için geçerlidir.');
          return;
        }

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

      // Prepare registration data (DB kolonu: attendance_status)
      const registrationData: any = {
        event_id: eventId,
        attendance_status: goesToWaitlist ? 'waitlist' : 'registered',
        receipt_file_path: formData.receipt_file_path || null,
        extra_data: formData.extra_data || null,
        notes: formData.additional_notes || formData.notes || null
      };

      if (authUser) {
        registrationData.user_id = authUser.id;
      } else {
        registrationData.name = formData.name;
        registrationData.email = formData.email;
        registrationData.phone = formData.phone;
        registrationData.organization = formData.organization;
        registrationData.dietary_restrictions = formData.dietary_restrictions;
      }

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
        import('../../services/emailService')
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
    } catch (error) {
      console.error('Error registering for event:', error);
      alert('Kayıt işlemi sırasında bir hata oluştu.');
    }
  };

  const handleRegisterClick = (event: any) => {
    // Yedek liste kapalıysa dolu etkinliğe kayıt alınmaz
    if (isEventAtCapacity(event) && event.allow_waitlist === false) {
      alert('Etkinlik için belirlenen kontenjan dolmuştur. Kayıt alınamamaktadır.');
      return;
    }

    // Misafirler ve kontenjanı dolan etkinlikler için bilgilendirme modali göster
    if (!user || isEventAtCapacity(event)) {
      setRegistrationNoticeEvent(withCounts(event));
      return;
    }

    // Dekont zorunlu veya özel alanlı etkinlikte üye de olsa ek bilgi adımı için detay modalı açılır
    if (needsRegistrationExtraStep(event)) {
      handleViewDetails(event);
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
        const targetEvent = events.find((e: any) => e.id === noticeEvent.id) || noticeEvent;
        handleViewDetails(targetEvent as Event);
        return;
      }
      handleEventRegistration(noticeEvent.id);
      return;
    }

    // Misafir: Etkinlikler sayfasındaki kayıt formuna yönlendir
    navigate(`/events?event=${noticeEvent.id}&register=1`);
  };

  // Etkinlik kaydını iptal et
  const handleEventUnregister = async (eventId: string) => {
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
    } catch (error) {
      console.error('Kayıt silme hatası:', error);
      alert('Kayıt silinirken bir hata oluştu.');
    }
  };

  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <HomeSectionHeading title="Etkinlikler" variant="events" />
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayEvents.map((event) => (
            <EventCard
              key={event.id}
              variant="home"
              event={withCounts(event)}
              isRegistered={isUserRegistered(event)}
              onRegister={() => handleRegisterClick(event)}
              onUnregister={() => handleEventUnregister(event.id)}
              onViewDetails={() => handleViewDetails(event)}
            />
          ))}
        </div>
        
        <div className="mt-12 text-center">
          <HomeSectionMoreButton to="/events">Tüm Etkinlikleri Gör</HomeSectionMoreButton>
        </div>
      </div>

      {showEventDetail && selectedEvent && (
        <EventDetailModal
          event={withCounts(selectedEvent)}
          isRegistered={isUserRegistered(selectedEvent)}
          onClose={() => {
            setShowEventDetail(false);
            setSelectedEvent(null);
          }}
          onRegister={handleEventRegistration}
          onUnregister={handleEventUnregister}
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
    </section>
  );
};

export default EventsSection;
