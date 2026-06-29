import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, MapPin } from 'lucide-react';
import { eventService } from '../services/eventService';
import { useAuthStore } from '../store/authStore';
import type { AdayEvent } from '../types/event';
import Button from '../components/ui/Button';
import Loading from '../components/ui/Loading';
import toast from 'react-hot-toast';

const EventDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { supabaseUser, profile } = useAuthStore();
  const [event, setEvent] = useState<AdayEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [form, setForm] = useState({ name: profile?.full_name || '', email: '', phone: profile?.phone || '' });

  useEffect(() => {
    if (!slug) return;
    eventService.getEventBySlug(slug).then(setEvent).finally(() => setLoading(false));
  }, [slug]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;
    setRegistering(true);
    try {
      await eventService.registerForEvent(event.id, form, (supabaseUser as { id?: string })?.id);
      setRegistered(true);
      toast.success('Kaydınız alındı!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Kayıt başarısız');
    } finally {
      setRegistering(false);
    }
  };

  if (loading) return <Loading />;
  if (!event) return (
    <div className="min-h-screen bg-aday-cream flex items-center justify-center">
      <Link to="/etkinlikler"><Button variant="outline">Etkinliklere Dön</Button></Link>
    </div>
  );

  return (
    <div className="bg-aday-cream min-h-screen">
      {event.cover_image_url && (
        <div className="h-64 md:h-80 relative">
          <img src={event.cover_image_url} alt={event.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-aday-ink/50 to-transparent" />
        </div>
      )}
      <div className="container-responsive py-8 max-w-3xl">
        <Link to="/etkinlikler" className="flex items-center gap-1 text-sm text-aday-blue hover:underline mb-4">
          <ArrowLeft className="w-4 h-4" /> Tüm Etkinlikler
        </Link>
        <h1 className="font-display text-3xl font-bold text-aday-ink">{event.title}</h1>
        <div className="flex flex-wrap gap-4 mt-3 text-sm text-gray-600">
          <span className="flex items-center gap-1"><Calendar className="w-4 h-4 text-aday-blue" />
            {new Date(event.start_date).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </span>
          {event.location && <span className="flex items-center gap-1"><MapPin className="w-4 h-4 text-aday-red" />{event.venue ? `${event.venue}, ` : ''}{event.location}</span>}
        </div>
        {event.description && <p className="mt-6 text-aday-ink/80 leading-relaxed whitespace-pre-wrap">{event.description}</p>}

        {event.public_registration_open && (
          <div className="mt-10 bg-white border border-aday-ink/10 rounded-2xl p-6">
            <h2 className="font-display font-bold text-lg mb-4">Etkinliğe Kayıt Ol</h2>
            {registered ? (
              <p className="text-green-600">Kaydınız alındı. Görüşmek üzere!</p>
            ) : (
              <form onSubmit={handleRegister} className="space-y-3">
                <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="Ad Soyad *" required className="w-full px-3 py-2 rounded-lg border border-aday-ink/15" />
                <input type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} placeholder="E-posta *" required className="w-full px-3 py-2 rounded-lg border border-aday-ink/15" />
                <input value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} placeholder="Telefon" className="w-full px-3 py-2 rounded-lg border border-aday-ink/15" />
                <Button type="submit" isLoading={registering} fullWidth>Kayıt Ol</Button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default EventDetailPage;
