import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Lock, BookOpen, Download } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import Hero from '../components/home/Hero';
import StatsSection from '../components/home/StatsSection';
import NewsSection from '../components/home/NewsSection';
import EventsSection from '../components/home/EventsSection';
import JobsSection from '../components/home/JobsSection';
import PodcastsSection from '../components/home/PodcastsSection';
import Button from '../components/ui/Button';
import { podcastService, SimplePodcast } from '../services/podcastService';
import { supabase } from '../lib/supabase';
import { News, Event } from '../types';

const Home: React.FC = () => {
  const { user } = useAuthStore();
  const [podcasts, setPodcasts] = useState<SimplePodcast[]>([]);
  const [podcastsLoading, setPodcastsLoading] = useState(false);
  const [news, setNews] = useState<News[]>([]);
  const [newsLoading, setNewsLoading] = useState(false);
  const [events, setEvents] = useState<Event[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);

  // Load podcasts, news and events
  useEffect(() => {
    loadPodcasts();
    loadNews();
    loadEvents();
  }, []);

  const loadPodcasts = async () => {
    setPodcastsLoading(true);
    try {
      const data = await podcastService.getActivePodcasts();
      setPodcasts(data);
    } catch (error) {
      console.error('Error loading podcasts:', error);
    } finally {
      setPodcastsLoading(false);
    }
  };

  const loadNews = async () => {
    setNewsLoading(true);
    try {
      const { data, error } = await supabase
        .from('news')
        .select('*')
        .eq('status', 'published')
        .order('featured', { ascending: false })
        .order('published_at', { ascending: false })
        .limit(6); // Ana sayfa için sadece 6 haber

      if (error) throw error;
      
      // Veritabanı verilerini News type'ına dönüştür
      const mappedNews = (data || []).map((item: any) => ({
        id: item.id,
        title: item.title,
        slug: item.slug,
        content: item.content,
        excerpt: item.summary,
        author: item.author_name || 'admin',
        category: item.category as any,
        tags: item.tags || [],
        featuredImage: item.image_url,
        status: item.status,
        publishedAt: item.published_at ? new Date(item.published_at) : new Date(item.created_at),
        viewCount: item.views || 0,
        createdAt: new Date(item.created_at),
        updatedAt: new Date(item.updated_at)
      }));
      
      setNews(mappedNews);
    } catch (error) {
      console.error('Error loading news:', error);
    } finally {
      setNewsLoading(false);
    }
  };

  const loadEvents = async () => {
    setEventsLoading(true);
    try {
      console.log('🔍 Loading events from database...');
      
      // Önce tüm etkinlikleri kontrol et
      const { data: allEvents, error: allError } = await supabase
        .from('events')
        .select('*')
        .limit(10);
      
      console.log('📊 All events (first 10):', allEvents);
      console.log('📊 All events count:', allEvents?.length || 0);
      
      // Etkinliklerin status ve tarih bilgilerini kontrol et
      if (allEvents && allEvents.length > 0) {
        console.log('📊 Event statuses:', allEvents.map(e => ({ title: e.title, status: e.status, start_date: e.start_date, date: e.date })));
      }
      
      if (allError) {
        console.error('❌ Error fetching all events:', allError);
      }
      
      // Şimdi filtrelenmiş sorguyu yap
      const { data, error } = await supabase
        .from('events')
        .select(`
          *,
          event_registrations(*)
        `)
        .eq('status', 'published')
        .gte('start_date', new Date().toISOString())
        .order('featured', { ascending: false })
        .order('start_date', { ascending: true })
        .limit(6);

      if (error) {
        console.error('❌ Error fetching filtered events:', error);
        throw error;
      }
      
      console.log('📊 Filtered events data:', data);
      console.log('📊 Number of filtered events found:', data?.length || 0);
      
      // Veritabanı verilerini Event type'ına dönüştür
      const mappedEvents = (data || []).map((item: any) => {
        console.log('🔄 Mapping event:', item.title, 'Start Date:', item.start_date, 'Status:', item.status);
        return {
          id: item.id,
          title: item.title,
          description: item.description,
          type: item.type as any,
          category: item.category,
          startDate: new Date(item.start_date), // start_date kullan
          endDate: item.end_date ? new Date(item.end_date) : new Date(item.start_date),
          // EventCard için gerekli alanlar (snake_case)
          start_date: item.start_date,
          date: item.date,
          end_date: item.end_date,
          event_registrations: item.event_registrations || [],
          max_attendees: item.max_attendees,
          registration_required: item.registration_required,
          registration_deadline: item.registration_deadline,
          featured: item.featured,
          tags: item.tags,
          organizer: item.organizer,
          location: {
            type: item.location?.type || 'physical',
            venue: item.venue,
            address: item.location?.address,
            onlineLink: item.location?.onlineLink
          },
          capacity: item.max_attendees || item.capacity,
          registrationDeadline: item.registration_deadline ? new Date(item.registration_deadline) : undefined,
          price: item.price,
          currency: item.currency || 'TRY',
          coverImage: item.image_url || item.cover_image,
          image_url: item.image_url, // EventCard için gerekli
          organizers: item.organizers || [],
          sponsors: item.sponsors || [],
          agenda: item.agenda || [],
          status: item.status as any,
          createdAt: new Date(item.created_at),
          updatedAt: new Date(item.updated_at),
          custom_fields: Array.isArray(item.custom_fields) ? item.custom_fields : [],
          requires_receipt: !!item.requires_receipt,
          allow_waitlist: item.allow_waitlist !== false,
        };
      });
      
      console.log('✅ Mapped events:', mappedEvents);
      setEvents(mappedEvents);
    } catch (error) {
      console.error('❌ Error loading events:', error);
    } finally {
      setEventsLoading(false);
    }
  };


  // Mock data for events and jobs (will be replaced with real data later)
  const mockEvents: any[] = [];
  const mockJobs: any[] = [];
  
  /* const mockEvents = [
    {
      id: '1',
      title: 'Kariyer Networking Etkinliği',
      description: 'Mezunlarımız ve sektör profesyonelleri ile networking fırsatı.',
      type: 'networking' as const,
      category: 'career',
      startDate: new Date('2024-02-15'),
      endDate: new Date('2024-02-15'),
      location: { type: 'physical' as const, venue: 'Bilgi Üniversitesi Santral Kampüs' },
      capacity: 100,
      coverImage: 'https://images.pexels.com/photos/1181263/pexels-photo-1181263.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&dpr=2',
      status: 'published' as const,
      createdAt: new Date(),
      updatedAt: new Date(),
      organizers: ['admin']
    },
    {
      id: '2',
      title: 'Yapay Zeka ve Gelecek Webinarı',
      description: 'Teknoloji dünyasındaki son gelişmeler ve yapay zeka üzerine söyleşi.',
      type: 'webinar' as const,
      category: 'technology',
      startDate: new Date('2024-02-20'),
      endDate: new Date('2024-02-20'),
      location: { type: 'online' as const, onlineLink: 'https://zoom.us/meeting' },
      capacity: 500,
      coverImage: 'https://images.pexels.com/photos/8439093/pexels-photo-8439093.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&dpr=2',
      status: 'published' as const,
      createdAt: new Date(),
      updatedAt: new Date(),
      organizers: ['admin']
    },
    {
      id: '3',
      title: 'Girişimcilik Workshop\'u',
      description: 'Kendi işinizi kurmak isteyenler için pratik bilgiler ve deneyim paylaşımı.',
      type: 'workshop' as const,
      category: 'business',
      startDate: new Date('2024-02-25'),
      endDate: new Date('2024-02-25'),
      location: { type: 'hybrid' as const, venue: 'Bilgi Üniversitesi' },
      capacity: 50,
      coverImage: 'https://images.pexels.com/photos/1181622/pexels-photo-1181622.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&dpr=2',
      status: 'published' as const,
      createdAt: new Date(),
      updatedAt: new Date(),
      organizers: ['admin']
    }
  ];

  const mockJobs = [
    {
      id: '1',
      title: 'Senior Frontend Developer',
      company: 'TechCorp A.Ş.',
      description: 'React ve TypeScript deneyimi olan senior frontend developer aranıyor.',
      location: 'İstanbul',
      workType: 'full-time' as const,
      workModel: 'hybrid' as const,
      experienceLevel: 'senior' as const,
      postedBy: 'company1',
      status: 'active' as const,
      viewCount: 45,
      applicationCount: 12,
      createdAt: new Date('2024-01-12'),
      updatedAt: new Date('2024-01-12')
    },
    {
      id: '2',
      title: 'Product Manager',
      company: 'StartupXYZ',
      description: 'Deneyimli product manager pozisyonu için başvurular alınmaktadır.',
      location: 'İstanbul',
      workType: 'full-time' as const,
      workModel: 'office' as const,
      experienceLevel: 'mid' as const,
      postedBy: 'company2',
      status: 'active' as const,
      viewCount: 67,
      applicationCount: 23,
      createdAt: new Date('2024-01-10'),
      updatedAt: new Date('2024-01-10')
    }
  ];

  const mockPodcasts = [
    {
      id: '1',
      title: 'Teknoloji Dünyasında Kadın Olmak',
      slug: 'teknoloji-dunyasinda-kadin-olmak',
      description: 'Sektördeki kadın profesyonellerin deneyimleri ve başarı hikayeleri.',
      category: 'interview' as const,
      hosts: [
        { name: 'Ayşe Yılmaz', bio: 'Podcast sunucusu', avatar: '/avatars/ayse.jpg' }
      ],
      guests: ['Zehra Kaya', 'Elif Demir'],
      duration: 45,
      audioUrl: '/podcasts/episode-1.mp3',
      season: 1,
      episode: 1,
      status: 'published' as const,
      viewCount: 1250,
      downloadCount: 890,
      createdAt: new Date('2024-01-05'),
      updatedAt: new Date('2024-01-05'),
      publishedAt: new Date('2024-01-05')
    },
    {
      id: '2',
      title: 'Girişimcilik Yolculuğum',
      slug: 'girisimcilik-yolculugum',
      description: 'Mezunumuzun sıfırdan şirket kurma deneyimi ve öğrendikleri.',
      category: 'business' as const,
      hosts: [
        { name: 'Mehmet Özkan', bio: 'Girişimci', avatar: '/avatars/mehmet.jpg' }
      ],
      duration: 52,
      audioUrl: '/podcasts/episode-2.mp3',
      season: 1,
      episode: 2,
      status: 'published' as const,
      viewCount: 980,
      downloadCount: 745,
      createdAt: new Date('2024-01-03'),
      updatedAt: new Date('2024-01-03'),
      publishedAt: new Date('2024-01-03')
    },
    {
      id: '3',
      title: 'Uzaktan Çalışma Deneyimleri',
      slug: 'uzaktan-calisma-deneyimleri',
      description: 'Pandemi sonrası çalışma hayatındaki değişiklikler ve adaptasyon süreci.',
      category: 'lifestyle' as const,
      hosts: [
        { name: 'Fatma Kılıç', bio: 'HR Uzmanı', avatar: '/avatars/fatma.jpg' }
      ],
      duration: 38,
      audioUrl: '/podcasts/episode-3.mp3',
      season: 1,
      episode: 3,
      status: 'published' as const,
      viewCount: 756,
      downloadCount: 623,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
      publishedAt: new Date('2024-01-01')
    }
  ]; */

  // Show public homepage for non-authenticated users
  return (
    <div className="bg-white min-h-screen">
      <Hero />
      <EventsSection events={events} />
      <NewsSection news={news} />
      {user ? (
        <JobsSection jobs={mockJobs} />
      ) : (
        <section className="py-16 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-bold text-gray-900">Kariyer Fırsatları</h2>
              <p className="mt-4 text-lg text-gray-600 max-w-3xl mx-auto">
                Mezunlarımıza özel iş ve staj fırsatlarına erişmek için derneğe üye olun veya giriş yapın.
              </p>
            </div>

            <div className="max-w-2xl mx-auto bg-white border border-gray-200 rounded-2xl shadow-sm p-8 md:p-10 text-center">
              <div className="mx-auto w-16 h-16 rounded-full bg-[#E30613]/10 flex items-center justify-center mb-6">
                <Lock className="h-8 w-8 text-[#E30613]" />
              </div>
              <h3 className="text-2xl font-semibold text-gray-900 mb-3">
                Kariyer Fırsatları görmek için lütfen giriş yapın
              </h3>
              <p className="text-gray-600 mb-8">
                İş ilanları, staj imkanları ve mezunlarımıza özel kariyer fırsatları yalnızca üyelerimize açıktır.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link to="/login">
                  <Button size="lg" className="w-full sm:w-auto">
                    <Briefcase className="h-5 w-5 mr-2" />
                    Giriş Yap
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="outline" size="lg" className="w-full sm:w-auto">
                    Üye Ol
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}
      <PodcastsSection podcasts={podcasts} />

      {/* Mezun El Kitabı CTA */}
      <section className="py-14 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#E30613] to-[#C00510] shadow-lg">
            <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />
            <div className="absolute -left-10 -bottom-20 w-72 h-72 rounded-full bg-white/5 blur-2xl pointer-events-none" />

            <div className="relative flex flex-col md:flex-row items-center gap-6 md:gap-10 p-8 md:p-12">
              <div className="flex-shrink-0">
                <div className="w-20 h-20 md:w-24 md:h-24 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/25 flex items-center justify-center">
                  <BookOpen className="h-10 w-10 md:h-12 md:w-12 text-white" />
                </div>
              </div>

              <div className="flex-1 text-center md:text-left">
                <p className="text-white/80 text-xs font-semibold uppercase tracking-wider mb-2">
                  Kurumsal Yayın
                </p>
                <h3 className="text-2xl md:text-3xl font-bold text-white mb-2">
                  Bilgi Mezun El Kitabı
                </h3>
                <p className="text-white/90 text-sm md:text-base max-w-2xl">
                  Derneğimiz, üyelik avantajları, etkinlikler ve kariyer fırsatları hakkında
                  bilmek istediğiniz her şey tek bir rehberde.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                <Link to="/kurumsal/mezun-el-kitabi" className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    className="bg-white text-[#E30613] hover:bg-red-50 w-full sm:w-auto"
                  >
                    <BookOpen className="h-5 w-5 mr-2" />
                    Görüntüle
                  </Button>
                </Link>
                <a
                  href="/docs/Bilgi-Mezun-El-Kitabi.pdf"
                  download
                  className="w-full sm:w-auto"
                >
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-white text-white hover:bg-white hover:text-[#E30613] w-full sm:w-auto"
                  >
                    <Download className="h-5 w-5 mr-2" />
                    İndir (PDF)
                  </Button>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <StatsSection />
    </div>
  );
};

export default Home;
