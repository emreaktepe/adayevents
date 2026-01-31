import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import EventCard from '../events/EventCard';
import EventDetailModal from '../events/EventDetailModal';
import { Event } from '../../types';
import { useAuthStore } from '../../store/authStore';
import Button from '../ui/Button';
import { supabase } from '../../lib/supabase';

interface EventsSectionProps {
  events: Event[];
}


const EventsSection: React.FC<EventsSectionProps> = ({ events }) => {
  const { user } = useAuthStore();
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [showEventDetail, setShowEventDetail] = useState(false);
  const [authUserId, setAuthUserId] = useState<string | null>(null);

  useEffect(() => {
    const getAuthUser = async () => {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      setAuthUserId(authUser?.id || null);
    };
    getAuthUser();
  }, []);

  const handleViewDetails = (event: Event) => {
    setSelectedEvent(event);
    setShowEventDetail(true);
  };

  // Kayıt tarihi geçmemiş etkinlikleri filtrele
  const availableEvents = events.filter(event => {
    if (!event.registrationDeadline) return true; // Kayıt tarihi yoksa göster
    return new Date(event.registrationDeadline) > new Date(); // Kayıt tarihi geçmemişse göster
  });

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
      }

      // For home page, we only support logged-in user registrations
      // Guest registrations are handled in the main Events page
      if (!authUser) {
        alert('Etkinliğe kaydolmak için lütfen giriş yapın.');
        return;
      }

      // Prepare registration data
      const registrationData = {
        event_id: eventId,
        user_id: authUser.id,
        notes: formData.additional_notes || null
      };

      const { error } = await supabase
        .from('event_registrations')
        .insert([registrationData]);

      if (error) throw error;
      
      alert('Etkinliğe başarıyla kaydoldunuz!');
    } catch (error) {
      console.error('Error registering for event:', error);
      alert('Kayıt işlemi sırasında bir hata oluştu.');
    }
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
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900">Yaklaşan Etkinlikler</h2>
          <p className="mt-4 text-lg text-gray-600 max-w-3xl mx-auto">
            Mezunlarımız ve öğrencilerimiz için düzenlenen etkinliklerle ağınızı genişletin, 
            yeni bilgiler edinin ve Bilgi ailesinin bir parçası olmaya devam edin.
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {availableEvents.slice(0, 3).map((event) => (
            <EventCard
              key={event.id}
              event={event}
              isRegistered={isUserRegistered(event)}
              onRegister={() => handleEventRegistration(event.id)}
              onUnregister={() => handleEventUnregister(event.id)}
              onViewDetails={() => handleViewDetails(event)}
            />
          ))}
        </div>
        
        <div className="mt-12 text-center">
          <Link to="/events">
            <Button variant="outline" size="lg">
              Tüm Etkinlikleri Gör
            </Button>
          </Link>
        </div>
      </div>

      {showEventDetail && selectedEvent && (
        <EventDetailModal
          event={selectedEvent}
          isRegistered={isUserRegistered(selectedEvent)}
          onClose={() => {
            setShowEventDetail(false);
            setSelectedEvent(null);
          }}
          onRegister={handleEventRegistration}
          onUnregister={handleEventUnregister}
        />
      )}
    </section>
  );
};

export default EventsSection;
