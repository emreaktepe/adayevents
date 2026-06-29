import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Newspaper, Store, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { brandService } from '../services/brandService';
import { blogService } from '../services/blogService';
import { eventService } from '../services/eventService';
import { seededShuffle } from '../utils/brandShuffle';
import { mapEventToLegacy, type LegacyEvent } from '../utils/eventLegacyMapper';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import type { BilgiliBrandPublic } from '../types/bilgiliBrand';
import type { BrandPublic } from '../types/brand';
import { getBlogCategoryLabel, type BlogPost } from '../types/blog';
import BrandCard from '../components/brands/BrandCard';
import Button from '../components/ui/Button';
import Loading from '../components/ui/Loading';
import HeroBrandCollage from '../components/aday/HeroBrandCollage';
import EventFlipCard from '../components/aday/EventFlipCard';
import EventDetailModal from '../components/events/EventDetailModal';

const Home: React.FC = () => {
  const { user } = useAuthStore();
  const [brands, setBrands] = useState<BrandPublic[]>([]);
  const [events, setEvents] = useState<LegacyEvent[]>([]);
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<LegacyEvent | null>(null);
  const [authUserId, setAuthUserId] = useState<string | null>(null);

  const loadEvents = async () => {
    const { data: { user: authUser } } = await supabase.auth.getUser();
    setAuthUserId(authUser?.id ?? null);
    const upcoming = await eventService.getUpcomingEvents(3);
    const enriched = await Promise.all(
      upcoming.map(async (event) => {
        const count = await eventService.getRegistrationCount(event.id).catch(() => 0);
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
  };

  useEffect(() => {
    Promise.all([
      brandService.getApprovedBrands(),
      loadEvents().catch(() => undefined),
      blogService.getPublishedPosts(3).catch(() => [] as BlogPost[]),
    ])
      .then(([b, , posts]) => {
        setBrands(seededShuffle(b).slice(0, 6));
        if (posts) setBlogPosts(posts as BlogPost[]);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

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
      setSelectedEvent(null);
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
      setSelectedEvent(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'İptal başarısız.');
    }
  };

  return (
    <div className="bg-aday-cream">
      {/* Hero */}
      <section className="container-responsive py-16 md:py-24">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 bg-white border border-aday-ink/10 rounded-full px-4 py-1.5 text-xs font-medium text-aday-ink/70 mb-6">
              <Sparkles className="w-3.5 h-3.5 text-aday-yellow" />
              İstanbul&apos;da pop-up market topluluğu
            </div>
            <h1 className="font-display text-4xl md:text-6xl font-bold text-aday-ink leading-tight">
              <span className="text-aday-blue">For Good People</span>
              <br />
              <span className="text-aday-red">For Cool Finds</span>
              <br />
              <span className="text-aday-pink">For Kind Hearts</span>
            </h1>
            <p className="mt-6 text-lg text-aday-ink/70 max-w-xl">
              A DAY Events, yerel ve butik markaları bir araya getiren tasarım ve alışveriş pazarları düzenler.
              Kahve iç, sosyalleş, keşfet.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/markalar">
                <Button size="lg" className="shadow-sticker">Markaları Keşfet</Button>
              </Link>
              <Link to="/etkinlikler">
                <Button size="lg" variant="outline" className="border-aday-ink/20">Etkinlikler</Button>
              </Link>
            </div>
          </div>

          <div className="hidden lg:block">
            <HeroBrandCollage />
          </div>
        </div>
      </section>

      {/* Upcoming Events */}
      {events.length > 0 && (
        <section className="container-responsive pb-16">
          <div className="flex items-end justify-between mb-6">
            <div>
              <h2 className="font-display text-3xl md:text-4xl font-bold text-aday-ink">
                Yaklaşan <span className="text-aday-pink">Etkinlikler</span>
              </h2>
              <p className="mt-2 text-sm text-aday-ink/60">Kartlara dokun, detayları keşfet.</p>
            </div>
            <Link
              to="/etkinlikler"
              className="group hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-aday-blue hover:gap-2.5 transition-all"
            >
              Tümü <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event, i) => (
              <EventFlipCard
                key={event.id}
                event={event}
                accentIndex={i}
                onDetails={() => setSelectedEvent(event)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Featured Brands — Marka Vitrini */}
      <section className="relative mt-4 mb-20">
        {/* Vitrin paneli: cream zemin üzerinde beyaz "showroom" bandı */}
        <div className="relative overflow-hidden bg-white border-y border-aday-ink/10">
          {/* ince marka rengi şeridi */}
          <div className="absolute inset-x-0 top-0 h-1 flex">
            <span className="flex-1 bg-aday-blue" />
            <span className="flex-1 bg-aday-red" />
            <span className="flex-1 bg-aday-yellow" />
            <span className="flex-1 bg-aday-pink" />
          </div>

          <div className="container-responsive py-14 md:py-16">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-10">
              <div>
                <h2 className="font-display text-3xl md:text-4xl font-bold text-aday-ink leading-tight">
                  Yerel ve
                  <br className="hidden sm:block" />
                  <span className="text-aday-blue"> butik markalar</span>
                </h2>
                <p className="mt-3 text-aday-ink/60 max-w-md">
                  El emeği, tasarım ve iyi hikâyeler. A DAY Events topluluğunun seçtiği markaları keşfet.
                </p>
              </div>
              <Link
                to="/markalar"
                className="group inline-flex items-center gap-2 self-start sm:self-auto bg-aday-ink text-white rounded-xl px-5 py-2.5 text-sm font-medium shadow-sticker-sm hover:-translate-y-0.5 transition-transform"
              >
                Tüm Markalar
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            {loading ? (
              <Loading />
            ) : brands.length === 0 ? (
              <div className="text-center py-16">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-aday-cream border border-aday-ink/10 mb-4">
                  <Store className="w-6 h-6 text-aday-red" />
                </div>
                <p className="text-gray-500">Yakında ilham veren markalar burada olacak.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
                {brands.map((brand) => (
                  <BrandCard key={brand.id} brand={brand as BilgiliBrandPublic} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Blog — A DAY Events Günlüğü */}
      {blogPosts.length > 0 && (
        <section className="container-responsive pb-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-10">
            <div>
              <h2 className="font-display text-3xl md:text-4xl font-bold text-aday-ink leading-tight">
                A DAY Events <span className="text-aday-blue">Günlüğü</span>
              </h2>
              <p className="mt-3 text-aday-ink/60 max-w-md">
                Markalar, etkinlikler ve topluluktan hikâyeler.
              </p>
            </div>
            <Link
              to="/blog"
              className="group inline-flex items-center gap-2 self-start sm:self-auto bg-aday-ink text-white rounded-xl px-5 py-2.5 text-sm font-medium shadow-sticker-sm hover:-translate-y-0.5 transition-transform"
            >
              Tüm Yazılar
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Öne çıkan yazı */}
            <Link
              to={`/blog/${blogPosts[0].slug}`}
              className="group relative flex flex-col overflow-hidden rounded-2xl bg-white border border-aday-ink/10 shadow-sticker-sm hover:-translate-y-1 transition-transform"
            >
              <div className="relative h-60 sm:h-72 overflow-hidden bg-aday-cream">
                {blogPosts[0].image_url ? (
                  <img
                    src={blogPosts[0].image_url}
                    alt={blogPosts[0].title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Newspaper className="w-12 h-12 text-aday-ink/20" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
                <span className="absolute top-4 left-4 bg-aday-pink text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full">
                  {getBlogCategoryLabel(blogPosts[0].category)}
                </span>
              </div>
              <div className="p-6 flex flex-col flex-1">
                <h3 className="font-display font-bold text-xl md:text-2xl text-aday-ink leading-snug group-hover:text-aday-blue transition-colors line-clamp-2">
                  {blogPosts[0].title}
                </h3>
                <p className="mt-3 text-aday-ink/60 line-clamp-3">{blogPosts[0].summary}</p>
                <div className="mt-auto pt-4 flex items-center gap-2 text-xs text-aday-ink/50">
                  <span className="font-medium text-aday-ink/70">{blogPosts[0].author_name}</span>
                  <span>·</span>
                  <span>
                    {new Date(blogPosts[0].published_at || blogPosts[0].created_at).toLocaleDateString('tr-TR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                </div>
              </div>
            </Link>

            {/* Diğer yazılar listesi */}
            <div className="flex flex-col gap-4">
              {blogPosts.slice(1).map((post) => (
                <Link
                  key={post.id}
                  to={`/blog/${post.slug}`}
                  className="group flex gap-4 overflow-hidden rounded-2xl bg-white border border-aday-ink/10 p-3 hover:shadow-sticker-sm hover:-translate-y-0.5 transition-all"
                >
                  <div className="relative w-32 sm:w-40 flex-shrink-0 overflow-hidden rounded-xl bg-aday-cream">
                    {post.image_url ? (
                      <img
                        src={post.image_url}
                        alt={post.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full min-h-[6rem] flex items-center justify-center">
                        <Newspaper className="w-7 h-7 text-aday-ink/20" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col py-1 pr-2 min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-aday-pink">
                      {getBlogCategoryLabel(post.category)}
                    </span>
                    <h3 className="mt-1 font-display font-bold text-aday-ink leading-snug group-hover:text-aday-blue transition-colors line-clamp-2">
                      {post.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-aday-ink/55 line-clamp-2">{post.summary}</p>
                    <span className="mt-auto pt-2 text-xs text-aday-ink/45">
                      {new Date(post.published_at || post.created_at).toLocaleDateString('tr-TR', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {selectedEvent && (
        <EventDetailModal
          event={selectedEvent}
          isRegistered={isRegistered(selectedEvent)}
          onClose={() => setSelectedEvent(null)}
          onRegister={handleRegister}
          onUnregister={handleUnregister}
        />
      )}
    </div>
  );
};

export default Home;
