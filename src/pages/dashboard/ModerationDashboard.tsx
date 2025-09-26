import { useState, useEffect } from 'react';
import { 
  Users, 
  MessageSquare, 
  AlertTriangle, 
  Eye, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Flag,
  Calendar,
  FileText,
  Briefcase,
  TrendingUp,
  Activity,
  UserCheck,
  MessageCircle,
  Shield,
  User,
  Download,
  Newspaper,
  Headphones,
  Image
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import JobManagement from '../../components/admin/JobManagement';
import ManageNews from '../admin/ManageNews';
import PodcastManagement from '../../components/admin/PodcastManagement';
import { podcastService, SimplePodcast } from '../../services/podcastService';
import { heroService, HeroSlide } from '../../services/heroService';

interface ModerationStats {
  pending_applications: number;
  pending_content: number;
  active_reports: number;
  forum_posts_today: number;
  total_alumni: number;
  active_events: number;
  pending_jobs: number;
  recent_activities: any[];
}

interface ContentItem {
  id: string;
  title: string;
  type: 'news' | 'event' | 'job' | 'forum';
  status: string;
  author: string;
  created_at: string;
  content?: string;
  description?: string;
}

interface Report {
  id: string;
  type: 'inappropriate_content' | 'spam' | 'harassment' | 'other';
  target_type: 'user' | 'post' | 'comment' | 'message';
  target_id: string;
  reporter_name: string;
  reason: string;
  status: 'pending' | 'reviewing' | 'resolved' | 'dismissed';
  created_at: string;
  description?: string;
}

interface EventFormData {
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  location: string;
  venue: string;
  category: string;
  type: string;
  registration_required: boolean;
  registration_deadline: string;
  image_url: string;
}

const ModerationDashboard = () => {
  const { user } = useAuth() as any;
  const [activeTab, setActiveTab] = useState<'overview' | 'content' | 'reports' | 'activity' | 'events' | 'jobs' | 'news' | 'podcasts' | 'hero'>('overview');
  const [stats, setStats] = useState<ModerationStats | null>(null);
  const [pendingContent, setPendingContent] = useState<ContentItem[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [eventRegistrations, setEventRegistrations] = useState<any[]>([]);
  const [selectedEventRegistrations, setSelectedEventRegistrations] = useState<any[]>([]);
  const [showEventForm, setShowEventForm] = useState(false);
  const [showRegistrationModal, setShowRegistrationModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<any>(null);

  const [editingEvent, setEditingEvent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [podcasts, setPodcasts] = useState<SimplePodcast[]>([]);
  const [podcastsLoading, setPodcastsLoading] = useState(false);
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>([]);
  const [newSlideUrl, setNewSlideUrl] = useState('');
  const [newSlideLink, setNewSlideLink] = useState('');

  useEffect(() => {
    loadModerationData();
    loadPodcasts();
    loadHeroSlides();
  }, []);

  const loadPodcasts = async () => {
    setPodcastsLoading(true);
    try {
      const data = await podcastService.getAllPodcasts();
      setPodcasts(data);
    } catch (error) {
      console.error('Error loading podcasts:', error);
    } finally {
      setPodcastsLoading(false);
    }
  };

  const loadHeroSlides = async () => {
    try {
      const slides = await heroService.getAllSlides();
      setHeroSlides(slides);
    } catch (e) {
      // no-op
    }
  };

  const moveSlide = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= heroSlides.length) return;

    const a = heroSlides[index];
    const b = heroSlides[targetIndex];

    // swap sort orders
    await Promise.all([
      heroService.updateSlide(a.id, { sortOrder: b.sortOrder }),
      heroService.updateSlide(b.id, { sortOrder: a.sortOrder })
    ]);
    await loadHeroSlides();
  };

  const loadModerationData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchModerationStats(),
        fetchPendingContent(),
        fetchReports(),
        fetchEvents(),
        fetchEventRegistrations()
      ]);
    } catch (error) {
      console.error('Error loading moderation data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchModerationStats = async () => {
    try {
      // Bekleyen başvurular
      const { count: pendingApplications } = await supabase
        .from('alumni')
        .select('*', { count: 'exact', head: true })
        .eq('admin_approval_status', 'pending');

      // Toplam mezun sayısı
      const { count: totalAlumni } = await supabase
        .from('alumni')
        .select('*', { count: 'exact', head: true })
        .eq('admin_approval_status', 'approved');

      // Aktif etkinlikler
      const { count: activeEvents } = await supabase
        .from('events')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'published')
        .gte('end_date', new Date().toISOString());

      // Günün forum gönderileri (eğer forums tablosu varsa)
      let forumPostsToday = 0;
      try {
        const today = new Date().toISOString().split('T')[0];
        const { count } = await supabase
          .from('forums')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', `${today}T00:00:00.000Z`)
          .lt('created_at', `${today}T23:59:59.999Z`);
        
        forumPostsToday = count || 0;
      } catch (forumError) {
        console.warn('Forums table not available for stats:', forumError);
        forumPostsToday = 0;
      }

      setStats({
        pending_applications: pendingApplications || 0,
        pending_content: 0, // Bu aşamada basit
        active_reports: 0, // Bu aşamada basit
        forum_posts_today: forumPostsToday,
        total_alumni: totalAlumni || 0,
        active_events: activeEvents || 0,
        pending_jobs: 0, // Job tablosu varsa eklenebilir
        recent_activities: []
      });
    } catch (error) {
      console.error('Error fetching moderation stats:', error);
      // Hata durumunda varsayılan değerler
      setStats({
        pending_applications: 0,
        pending_content: 0,
        active_reports: 0,
        forum_posts_today: 0,
        total_alumni: 0,
        active_events: 0,
        pending_jobs: 0,
        recent_activities: []
      });
    }
  };

  const fetchPendingContent = async () => {
    try {
      const content: ContentItem[] = [];

      // Forum gönderileri (eğer forums tablosu varsa)
      try {
        const { data: forumPosts, error: forumError } = await supabase
          .from('forums')
          .select('id, title, content, created_at, author_id')
          .eq('status', 'pending')
          .order('created_at', { ascending: false })
          .limit(10);

        if (!forumError && forumPosts) {
          // Author bilgilerini ayrı sorguda getir
          for (const post of forumPosts) {
            let authorName = 'Bilinmeyen';
            if (post.author_id) {
              const { data: authorData } = await supabase
                .from('alumni')
                .select('first_name, last_name')
                .eq('id', post.author_id)
                .single();
              
              if (authorData) {
                authorName = `${authorData.first_name} ${authorData.last_name}`;
              }
            }

            content.push({
              id: post.id,
              title: post.title,
              type: 'forum' as const,
              status: 'pending',
              author: authorName,
              created_at: post.created_at,
              content: post.content
            });
          }
        }
      } catch (forumError) {
        console.warn('Forums table not available or has issues:', forumError);
      }

      // Haberler (pending/draft durumda)
      try {
        const { data: newsItems, error: newsError } = await supabase
          .from('news')
          .select('id, title, summary, created_at, author_name, status')
          .eq('status', 'draft')
          .order('created_at', { ascending: false })
          .limit(10);

        if (!newsError && newsItems) {
          newsItems.forEach(news => {
            content.push({
              id: news.id,
              title: news.title,
              type: 'news' as const,
              status: news.status,
              author: news.author_name || 'Bilinmeyen',
              created_at: news.created_at,
              description: news.summary
            });
          });
        }
      } catch (newsError) {
        console.warn('News table query error:', newsError);
      }

      // İçerikleri tarihe göre sırala
      content.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      
      setPendingContent(content);
    } catch (error) {
      console.error('Error fetching pending content:', error);
      setPendingContent([]); // Hata durumunda boş array set et
    }
  };

  const fetchReports = async () => {
    // Bu aşamada mock data, gerçek uygulama için reports tablosu oluşturulabilir
    const mockReports: Report[] = [
      {
        id: '1',
        type: 'inappropriate_content',
        target_type: 'post',
        target_id: 'post_1',
        reporter_name: 'Ahmet Yılmaz',
        reason: 'Uygunsuz içerik',
        status: 'pending',
        created_at: new Date().toISOString(),
        description: 'Bu gönderi topluluk kurallarına aykırı içeriyor.'
      }
    ];
    setReports(mockReports);
  };

  const fetchEvents = async () => {
    try {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Her etkinlik için kayıt sayısını ayrıca getir
      const eventsWithCounts = await Promise.all(
        (data || []).map(async (event) => {
          const { count } = await supabase
            .from('event_registrations')
            .select('*', { count: 'exact', head: true })
            .eq('event_id', event.id);

          return {
            ...event,
            registration_count: count || 0
          };
        })
      );

      setEvents(eventsWithCounts);
    } catch (error) {
      console.error('Error fetching events:', error);
    }
  };

  const fetchEventRegistrations = async () => {
    try {
      const { data, error } = await supabase
        .from('event_registrations')
        .select(`
          *,
          events(title)
        `)
        .order('registration_date', { ascending: false })
        .limit(50);

      if (error) throw error;

      // Her kayıt için user ve alumni bilgilerini al
      const registrationsWithUserData = await Promise.all(
        (data || []).map(async (registration) => {
          let userData = null;
          let alumniData = null;

          if (registration.user_id) {
            // User bilgilerini al
            const { data: userResult } = await supabase
              .from('users')
              .select('id, email, role, created_at')
              .eq('id', registration.user_id)
              .single();

            if (userResult) {
              userData = userResult;

              // Alumni bilgilerini al
              const { data: alumniResult } = await supabase
                .from('alumni')
                .select('id, first_name, last_name, member_id')
                .eq('user_id', registration.user_id)
                .single();

              alumniData = alumniResult;
            }
          }

          return {
            ...registration,
            user: userData,
            alumni: alumniData
          };
        })
      );

      setEventRegistrations(registrationsWithUserData);
    } catch (error) {
      console.error('Error fetching event registrations:', error);
    }
  };

  // Belirli bir etkinliğin kayıtlarını detaylı getir
  const fetchEventRegistrationDetails = async (eventId: string) => {
    try {
      const { data, error } = await supabase
        .from('event_registrations')
        .select('*')
        .eq('event_id', eventId)
        .order('registration_date', { ascending: false });

      if (error) throw error;

      // Alumni bilgilerini manuel olarak al
      const registrationsWithAlumni = await Promise.all(
        (data || []).map(async (registration) => {
          // Önce user_id var mı kontrol et
          if (!registration.user_id) {
            return {
              ...registration,
              alumni: null,
              user: null
            };
          }

          // User bilgilerini al
          const { data: userData } = await supabase
            .from('users')
            .select('id, email, role, created_at')
            .eq('id', registration.user_id)
            .single();

          // Alumni bilgilerini al
          const { data: alumniData, error: alumniError } = await supabase
            .from('alumni')
            .select(`
              id,
              first_name,
              last_name,
              member_id,
              faculty,
              department,
              graduation_year,
              phone_number,
              current_job
            `)
            .eq('user_id', registration.user_id)
            .single();

          if (alumniError) {
          }
          
          if (!alumniData) {
            
            // Debug: Check if any alumni record exists for this user
            const { data: debugAlumni, error: debugError } = await supabase
              .from('alumni')
              .select('id, member_id, admin_approval_status')
              .eq('user_id', registration.user_id);
            
            console.log('Debug Alumni Search:', {
              user_id: registration.user_id,
              found_records: debugAlumni?.length || 0,
              member_ids: debugAlumni?.map(a => a.member_id),
              records: debugAlumni,
              error: debugError
            });
          }

          console.log('Registration Processing:', {
            user_id: registration.user_id,
            registration_fields: Object.keys(registration),
            registration_name: registration.name,
            registration_email: registration.email,
            alumni: alumniData,
            member_id: alumniData?.member_id
          });

          return {
            ...registration,
            user: userData,
            alumni: alumniData
          };
        })
      );

      setSelectedEventRegistrations(registrationsWithAlumni);
    } catch (error) {
      console.error('Error fetching event registration details:', error);
    }
  };



  // Kayıt durumunu güncelle
  const handleUpdateRegistrationStatus = async (registrationId: string, status: string) => {
    try {
      const { error } = await supabase
        .from('event_registrations')
        .update({ attendance_status: status })
        .eq('id', registrationId);

      if (error) throw error;

      // Listeyi güncelle
      setSelectedEventRegistrations(prev => 
        prev.map(reg => 
          reg.id === registrationId 
            ? { ...reg, attendance_status: status }
            : reg
        )
      );

      alert('Kayıt durumu güncellendi.');
    } catch (error) {
      console.error('Error updating registration status:', error);
      alert('Kayıt durumu güncellenemedi.');
    }
  };

  // Kayıt silme
  const handleDeleteRegistration = async (registrationId: string) => {
    if (!confirm('Bu kaydı silmek istediğinizden emin misiniz?')) return;

    try {
      const { error } = await supabase
        .from('event_registrations')
        .delete()
        .eq('id', registrationId);

      if (error) throw error;

      setSelectedEventRegistrations(prev => 
        prev.filter(reg => reg.id !== registrationId)
      );

      alert('Kayıt silindi.');
    } catch (error) {
      console.error('Error deleting registration:', error);
      alert('Kayıt silinemedi.');
    }
  };

  const handleContentAction = async (contentId: string, action: 'approve' | 'reject', type: string) => {
    try {
      if (type === 'forum') {
        await supabase
          .from('forums')
          .update({ status: action === 'approve' ? 'published' : 'rejected' })
          .eq('id', contentId);
      } else if (type === 'news') {
        await supabase
          .from('news')
          .update({ status: action === 'approve' ? 'published' : 'archived' })
          .eq('id', contentId);
      }

      // İçeriği listeden kaldır
      setPendingContent(prev => prev.filter(item => item.id !== contentId));
      
      // Stats'ı güncelle
      fetchModerationStats();
    } catch (error) {
      console.error('Error updating content status:', error);
    }
  };

  const handleReportAction = (reportId: string, action: 'resolve' | 'dismiss') => {
    setReports(prev => 
      prev.map(report => 
        report.id === reportId 
          ? { ...report, status: action === 'resolve' ? 'resolved' : 'dismissed' }
          : report
      )
    );
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'forum': return <MessageSquare className="w-4 h-4" />;
      case 'news': return <FileText className="w-4 h-4" />;
      case 'event': return <Calendar className="w-4 h-4" />;
      case 'job': return <Briefcase className="w-4 h-4" />;
      default: return <FileText className="w-4 h-4" />;
    }
  };

  const getReportTypeColor = (type: string) => {
    switch (type) {
      case 'inappropriate_content': return 'error';
      case 'spam': return 'warning';
      case 'harassment': return 'error';
      default: return 'secondary';
    }
  };

  const getReportTypeText = (type: string) => {
    switch (type) {
      case 'inappropriate_content': return 'Uygunsuz İçerik';
      case 'spam': return 'Spam';
      case 'harassment': return 'Taciz';
      default: return 'Diğer';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('tr-TR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Excel export fonksiyonu
  const exportRegistrationsToExcel = () => {
    if (!selectedEventRegistrations.length) {
      alert('İndirilecek kayıt bulunamadı.');
      return;
    }

    // CSV formatında veri hazırla
    const csvContent = [
      // Header
      ['Ad Soyad', 'Email', 'Telefon', 'Fakülte', 'Bölüm', 'Mezuniyet Yılı', 'Şirket', 'Üye ID', 'Kayıt Tarihi', 'Durum', 'Notlar'].join(','),
      // Data rows
      ...selectedEventRegistrations.map(reg => [
        reg.alumni ? `${reg.alumni.first_name} ${reg.alumni.last_name}` : reg.user?.email || reg.name || 'Bilinmeyen',
        reg.user?.email || 'Email bilgisi yok',
        reg.alumni?.phone_number || 'Telefon bilgisi yok',
        reg.alumni?.faculty || 'Fakülte bilgisi yok',
        reg.alumni?.department || 'Bölüm bilgisi yok',
        reg.alumni?.graduation_year || 'Mezuniyet yılı bilgisi yok',
        'Şirket bilgisi mevcut değil',
        reg.alumni?.member_id || (reg.alumni?.id ? `BU-${new Date().getFullYear().toString().slice(-2)}${reg.alumni.id.slice(-4).toUpperCase()}` : 'Üye ID yok'),
        formatDate(reg.registration_date || reg.created_at),
        reg.attendance_status || 'registered',
        reg.notes || 'Not yok'
      ].map(field => `"${String(field).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    // UTF-8 BOM ekle (Excel'de Türkçe karakterler için)
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    
    // Download link oluştur
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${selectedEvent?.title || 'etkinlik'}_kayitlari_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCreateEvent = async (eventData: EventFormData) => {
    try {
      // Form verilerini doğru alanlara map et
      const eventPayload = {
        title: eventData.title,
        description: eventData.description,
        start_date: eventData.start_date,
        end_date: eventData.end_date,
        location: eventData.location,
        venue: eventData.venue,
        category: eventData.category,
        type: eventData.type,

        registration_required: eventData.registration_required,
        registration_deadline: eventData.registration_deadline,
        image_url: eventData.image_url,
        created_by: user.id,
        status: 'published'
      };


      const { data, error } = await supabase
        .from('events')
        .insert([eventPayload])
        .select()
        .single();

      if (error) throw error;
      
      setEvents(prev => [data, ...prev]);
      setShowEventForm(false);
      fetchModerationStats();
      alert('Etkinlik başarıyla oluşturuldu!');
    } catch (error: any) {
      console.error('Error creating event:', error);
      console.error('Event data that caused error:', eventData);
      alert('Etkinlik oluşturulurken hata oluştu: ' + error.message);
    }
  };

  const handleUpdateEvent = async (eventId: string, eventData: EventFormData) => {
    try {
      console.log('🔄 Updating event:', eventId, 'with data:', eventData);
      
      // Önce mevcut kullanıcının yetkisini kontrol et
      const { data: { user } } = await supabase.auth.getUser();
      console.log('👤 Current user:', user?.id);
      
      // Kullanıcının admin/moderator olup olmadığını kontrol et
      const { data: userRole } = await supabase
        .from('users')
        .select('role')
        .eq('id', user?.id)
        .single();
      
      console.log('🔑 User role:', userRole?.role);
      
      const { data, error } = await supabase
        .from('events')
        .update(eventData)
        .eq('id', eventId)
        .select();

      if (error) {
        console.error('❌ Supabase error:', error);
        throw error;
      }
      
      console.log('✅ Update result:', data);
      
      if (data && data.length > 0) {
        setEvents(prev => prev.map(event => 
          event.id === eventId ? data[0] : event
        ));
        setEditingEvent(null);
        setShowEventForm(false);
        alert('Etkinlik başarıyla güncellendi!');
      } else {
        throw new Error('Güncellenecek etkinlik bulunamadı veya yetkiniz yok.');
      }
    } catch (error: any) {
      console.error('❌ Error updating event:', error);
      alert('Etkinlik güncellenirken hata oluştu: ' + error.message);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (!confirm('Bu etkinliği silmek istediğinizden emin misiniz?')) return;

    try {
      const { error } = await supabase
        .from('events')
        .delete()
        .eq('id', eventId);

      if (error) throw error;
      
      setEvents(prev => prev.filter(event => event.id !== eventId));
      fetchModerationStats();
    } catch (error: any) {
      console.error('Error deleting event:', error);
      alert('Etkinlik silinirken hata oluştu.');
    }
  };

  const handleEventStatusChange = async (eventId: string, status: string) => {
    try {
      const { error } = await supabase
        .from('events')
        .update({ status })
        .eq('id', eventId);

      if (error) throw error;
      
      setEvents(prev => prev.map(event => 
        event.id === eventId ? { ...event, status } : event
      ));
    } catch (error: any) {
      console.error('Error updating event status:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header removed for cleaner UI; tabs already convey context */}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Bekleyen Başvurular</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.pending_applications || 0}</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-full">
                <UserCheck className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Günlük Forum Gönderileri</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.forum_posts_today || 0}</p>
              </div>
              <div className="p-3 bg-green-100 rounded-full">
                <MessageCircle className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Aktif Etkinlikler</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.active_events || 0}</p>
              </div>
              <div className="p-3 bg-purple-100 rounded-full">
                <Calendar className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Toplam Mezun</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.total_alumni || 0}</p>
              </div>
              <div className="p-3 bg-orange-100 rounded-full">
                <Users className="w-6 h-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'overview', label: 'Genel Bakış', icon: Activity },
            { id: 'content', label: 'İçerik Moderasyonu', icon: FileText },
            { id: 'reports', label: 'Şikayetler', icon: Flag },
            { id: 'events', label: 'Etkinlik Yönetimi', icon: Calendar },
            { id: 'jobs', label: 'İş İlanları', icon: Briefcase },
            { id: 'podcasts', label: 'Podcast Yönetimi', icon: Headphones },
            { id: 'hero', label: 'Hero Görselleri', icon: Image },
            { id: 'activity', label: 'Aktiviteler', icon: TrendingUp },
            { id: 'news', label: 'Haberler', icon: Newspaper }
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as any)}
              className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Son Aktiviteler */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-5 h-5" />
                  Son Aktiviteler
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <div className="p-2 bg-blue-100 rounded-full">
                      <UserCheck className="w-4 h-4 text-blue-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">3 yeni üyelik başvurusu</p>
                      <p className="text-xs text-gray-500">2 saat önce</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <div className="p-2 bg-green-100 rounded-full">
                      <MessageSquare className="w-4 h-4 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">5 yeni forum gönderisi</p>
                      <p className="text-xs text-gray-500">4 saat önce</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <div className="p-2 bg-purple-100 rounded-full">
                      <Calendar className="w-4 h-4 text-purple-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">Yeni etkinlik oluşturuldu</p>
                      <p className="text-xs text-gray-500">1 gün önce</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Hızlı İstatistikler */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Bu Hafta
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Onaylanan Başvurular</span>
                    <span className="font-semibold">12</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Forum Gönderileri</span>
                    <span className="font-semibold">48</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Etkinlik Katılımları</span>
                    <span className="font-semibold">156</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Çözülen Şikayetler</span>
                    <span className="font-semibold">3</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'content' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="w-5 h-5" />
                Moderasyon Bekleyen İçerikler
              </CardTitle>
              <CardDescription>
                Yayınlanma onayı bekleyen forum gönderileri ve haberler
              </CardDescription>
            </CardHeader>
            <CardContent>
              {pendingContent.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">
                    Bekleyen içerik yok
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Tüm içerikler moderasyon sürecini tamamladı.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingContent.map((item) => (
                    <div key={item.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            {getTypeIcon(item.type)}
                            <Badge variant="outline">
                              {item.type === 'forum' ? 'Forum' : 
                               item.type === 'news' ? 'Haber' : 
                               item.type === 'event' ? 'Etkinlik' : 'İş İlanı'}
                            </Badge>
                            <Badge variant="warning">Beklemede</Badge>
                          </div>
                          <h4 className="font-medium text-gray-900 mb-1">{item.title}</h4>
                          <p className="text-sm text-gray-500 mb-2">
                            {item.author} • {formatDate(item.created_at)}
                          </p>
                          {(item.content || item.description) && (
                            <p className="text-sm text-gray-700 line-clamp-2">
                              {item.content || item.description}
                            </p>
                          )}
                        </div>
                        <div className="flex gap-2 ml-4">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleContentAction(item.id, 'approve', item.type)}
                            className="text-green-600 border-green-600 hover:bg-green-50"
                          >
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Onayla
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleContentAction(item.id, 'reject', item.type)}
                            className="text-red-600 border-red-600 hover:bg-red-50"
                          >
                            <XCircle className="w-4 h-4 mr-1" />
                            Reddet
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'reports' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Flag className="w-5 h-5" />
                Kullanıcı Şikayetleri
              </CardTitle>
              <CardDescription>
                Topluluk üyelerinden gelen şikayetler ve raporlar
              </CardDescription>
            </CardHeader>
            <CardContent>
              {reports.length === 0 ? (
                <div className="text-center py-8">
                  <Flag className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">
                    Şikayet yok
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Harika! Şu anda bekleyen şikayet bulunmuyor.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {reports.map((report) => (
                    <div key={report.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant={getReportTypeColor(report.type) as any}>
                              {getReportTypeText(report.type)}
                            </Badge>
                            <Badge variant={report.status === 'pending' ? 'warning' : 'secondary'}>
                              {report.status === 'pending' ? 'Beklemede' :
                               report.status === 'resolved' ? 'Çözüldü' : 'Reddedildi'}
                            </Badge>
                          </div>
                          <h4 className="font-medium text-gray-900 mb-1">{report.reason}</h4>
                          <p className="text-sm text-gray-500 mb-2">
                            {report.reporter_name} • {formatDate(report.created_at)}
                          </p>
                          {report.description && (
                            <p className="text-sm text-gray-700">{report.description}</p>
                          )}
                        </div>
                        {report.status === 'pending' && (
                          <div className="flex gap-2 ml-4">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleReportAction(report.id, 'resolve')}
                              className="text-green-600 border-green-600 hover:bg-green-50"
                            >
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Çöz
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleReportAction(report.id, 'dismiss')}
                              className="text-gray-600 border-gray-600 hover:bg-gray-50"
                            >
                              <XCircle className="w-4 h-4 mr-1" />
                              Reddet
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'events' && (
          <div className="space-y-6">
            {/* Events Management Header */}
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Etkinlik Yönetimi</h2>
                <p className="text-sm text-gray-600">Etkinlikleri oluşturun, düzenleyin ve kayıtları yönetin</p>
              </div>
              <Button
                onClick={() => setShowEventForm(true)}
                className="bg-blue-600 text-white hover:bg-blue-700"
              >
                <Calendar className="w-4 h-4 mr-2" />
                Yeni Etkinlik
              </Button>
            </div>

            {/* Events List */}
            <Card>
              <CardHeader>
                <CardTitle>Tüm Etkinlikler</CardTitle>
              </CardHeader>
              <CardContent>
                {events.length === 0 ? (
                  <div className="text-center py-8">
                    <Calendar className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">
                      Henüz etkinlik yok
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      İlk etkinliği oluşturmak için "Yeni Etkinlik" butonuna tıklayın.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {events.map((event) => (
                      <div key={event.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant={
                                event.status === 'published' ? 'success' :
                                event.status === 'draft' ? 'warning' : 'secondary'
                              }>
                                {event.status === 'published' ? 'Yayında' :
                                 event.status === 'draft' ? 'Taslak' : 'İptal Edildi'}
                              </Badge>
                              <Badge variant="outline">{event.category}</Badge>
                              <Badge variant="outline">{event.type}</Badge>
                            </div>
                            <h4 className="font-medium text-gray-900 mb-1">{event.title}</h4>
                            <p className="text-sm text-gray-500 mb-2">
                              {event.created_by ? `${event.created_by.first_name} ${event.created_by.last_name}` : 'Bilinmeyen'} • 
                              {formatDate(event.created_at)}
                            </p>
                            <p className="text-sm text-gray-700 mb-2">
                              📅 {formatDate(event.start_date || event.date)} • 📍 {
                                typeof event.location === 'string' ? event.location : 
                                typeof event.location === 'object' && event.location?.address ? event.location.address :
                                'Konum bilgisi yok'
                              }
                            </p>
                            <p className="text-sm text-gray-600 line-clamp-2">
                              {event.description}
                            </p>
                            <div className="mt-2 text-sm text-gray-500">
                              Kayıtlı: {event.registration_count || 0} kişi
                            </div>
                          </div>
                          <div className="flex gap-2 ml-4">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedEvent(event);
                                fetchEventRegistrationDetails(event.id);
                                setShowRegistrationModal(true);
                              }}
                            >
                              <Users className="w-4 h-4 mr-1" />
                              Kayıtları Gör ({event.registration_count || 0})
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingEvent(event);
                                setShowEventForm(true);
                              }}
                            >
                              <FileText className="w-4 h-4 mr-1" />
                              Düzenle
                            </Button>
                            <select
                              value={event.status}
                              onChange={(e) => handleEventStatusChange(event.id, e.target.value)}
                              className="text-sm border border-gray-300 rounded px-2 py-1"
                            >
                              <option value="draft">Taslak</option>
                              <option value="published">Yayınla</option>
                              <option value="cancelled">İptal Et</option>
                            </select>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeleteEvent(event.id)}
                              className="text-red-600 border-red-600 hover:bg-red-50"
                            >
                              <XCircle className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Event Registrations */}
            <Card>
              <CardHeader>
                <CardTitle>Son Kayıtlar</CardTitle>
              </CardHeader>
              <CardContent>
                {eventRegistrations.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">Henüz kayıt bulunmuyor.</p>
                ) : (
                  <div className="space-y-3">
                    {eventRegistrations.slice(0, 10).map((registration) => (
                      <div key={registration.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium">
                            {registration.alumni ? 
                              `${registration.alumni.first_name} ${registration.alumni.last_name}` : 
                              registration.user?.email ? 
                                registration.user.email : 
                                registration.name ? 
                                  registration.name : 
                                  'Bilinmeyen Kullanıcı'
                            }
                          </p>
                          <p className="text-sm text-gray-600">
                            {registration.events?.title} • {formatDate(registration.registration_date)}
                          </p>
                        </div>
                        <Badge variant={
                          registration.status === 'registered' ? 'success' :
                          registration.status === 'attended' ? 'success' : 'secondary'
                        }>
                          {registration.status === 'registered' ? 'Kayıtlı' :
                           registration.status === 'attended' ? 'Katıldı' : 'İptal'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'jobs' && <JobManagement />}

        {activeTab === 'activity' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Son 24 Saat</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Yeni üye başvuruları</span>
                    <span className="font-semibold">5</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Forum gönderileri</span>
                    <span className="font-semibold">12</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Etkinlik kayıtları</span>
                    <span className="font-semibold">23</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">İş başvuruları</span>
                    <span className="font-semibold">8</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Bu Ay</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Onaylanan üyeler</span>
                    <span className="font-semibold">45</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Düzenlenen etkinlikler</span>
                    <span className="font-semibold">8</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Paylaşılan haberler</span>
                    <span className="font-semibold">15</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">İş ilanları</span>
                    <span className="font-semibold">22</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'news' && <ManageNews />}

        {activeTab === 'hero' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Image className="w-5 h-5" />
                Ana Sayfa Hero Görselleri
              </CardTitle>
              <CardDescription>Aşağıdan URL ekleyerek 4-5 görseli sırayla gösterebilirsiniz.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-4">
                <input
                  type="url"
                  placeholder="Görsel URL'si"
                  value={newSlideUrl}
                  onChange={(e) => setNewSlideUrl(e.target.value)}
                  className="px-3 py-2 border rounded-md"
                />
                <input
                  type="url"
                  placeholder="Detay linki (opsiyonel)"
                  value={newSlideLink}
                  onChange={(e) => setNewSlideLink(e.target.value)}
                  className="px-3 py-2 border rounded-md"
                />
                <textarea
                  placeholder="Embed HTML (opsiyonel)"
                  id="new-embed"
                  className="px-3 py-2 border rounded-md"
                  rows={1}
                />
                <button
                  onClick={async () => {
                    if (!newSlideUrl) return;
                    const embed = (document.getElementById('new-embed') as HTMLTextAreaElement | null)?.value || undefined;
                    await heroService.createSlide({ imageUrl: newSlideUrl, linkUrl: newSlideLink || undefined, embedHtml: embed, showCard: false, status: 'active', sortOrder: heroSlides.length });
                    setNewSlideUrl('');
                    setNewSlideLink('');
                    if (document.getElementById('new-embed')) (document.getElementById('new-embed') as HTMLTextAreaElement).value = '';
                    loadHeroSlides();
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md"
                >
                  Ekle
                </button>
              </div>

              <div className="space-y-3">
                {heroSlides.map((slide, idx) => (
                  <div key={slide.id} className="flex items-center gap-3 p-3 border rounded-md">
                    <img src={slide.imageUrl} alt="slide" className="h-14 w-24 object-cover rounded" />
                    <div className="flex-1">
                      <input
                        type="url"
                        defaultValue={slide.imageUrl}
                        onBlur={async (e) => {
                          const val = e.target.value.trim();
                          if (val && val !== slide.imageUrl) {
                            await heroService.updateSlide(slide.id, { imageUrl: val });
                            loadHeroSlides();
                          }
                        }}
                        className="w-full px-2 py-1 border rounded-md text-sm"
                      />
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <span>Sıra: {slide.sortOrder}</span>
                        {slide.linkUrl && (
                          <a href={slide.linkUrl} target="_blank" rel="noreferrer" className="text-blue-600 underline">Linki aç</a>
                        )}
                      </div>
                    </div>
                    <input
                      type="url"
                      placeholder="Detay linki"
                      defaultValue={slide.linkUrl || ''}
                      onBlur={async (e) => {
                        await heroService.updateSlide(slide.id, { linkUrl: e.target.value || undefined });
                      }}
                      className="px-2 py-1 border rounded-md text-sm w-56"
                    />
                    <button
                      onClick={() => {
                        const existing = prompt('Embed HTML kodunu girin (boş bırakmak için iptal):', slide.embedHtml || '');
                        if (existing !== null) {
                          heroService.updateSlide(slide.id, { embedHtml: existing || undefined }).then(loadHeroSlides);
                        }
                      }}
                      className="px-3 py-1 text-sm rounded-md border"
                    >
                      Embed
                    </button>
                    <button
                      title="Yukarı taşı"
                      disabled={idx === 0}
                      onClick={() => moveSlide(idx, 'up')}
                      className="px-3 py-1 text-sm rounded-md border disabled:opacity-50"
                    >
                      ↑
                    </button>
                    <button
                      title="Aşağı taşı"
                      disabled={idx === heroSlides.length - 1}
                      onClick={() => moveSlide(idx, 'down')}
                      className="px-3 py-1 text-sm rounded-md border disabled:opacity-50"
                    >
                      ↓
                    </button>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        defaultChecked={slide.showCard}
                        onChange={async (e) => {
                          await heroService.updateSlide(slide.id, { showCard: e.target.checked });
                          loadHeroSlides();
                        }}
                      />
                      Kart Göster
                    </label>
                    <button
                      onClick={async () => {
                        await heroService.updateSlide(slide.id, { status: slide.status === 'active' ? 'inactive' : 'active' });
                        loadHeroSlides();
                      }}
                      className="px-3 py-1 text-sm rounded-md border"
                    >
                      {slide.status === 'active' ? 'Pasifleştir' : 'Aktifleştir'}
                    </button>
                    <button
                      onClick={async () => {
                        await heroService.deleteSlide(slide.id);
                        loadHeroSlides();
                      }}
                      className="px-3 py-1 text-sm rounded-md border text-red-600"
                    >
                      Sil
                    </button>
                  </div>
                ))}
                {heroSlides.length === 0 && (
                  <p className="text-sm text-gray-500">Henüz görsel eklenmedi.</p>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === 'podcasts' && (
          <PodcastManagement 
            podcasts={podcasts}
            onCreatePodcast={async (podcast) => {
              try {
                const newPodcast = await podcastService.createPodcast(podcast);
                setPodcasts(prev => [newPodcast, ...prev]);
              } catch (error) {
                console.error('Error creating podcast:', error);
                // TODO: Show error message to user
              }
            }}
            onUpdatePodcast={async (id, podcast) => {
              try {
                const updatedPodcast = await podcastService.updatePodcast(id, podcast);
                setPodcasts(prev => prev.map(p => p.id === id ? updatedPodcast : p));
              } catch (error) {
                console.error('Error updating podcast:', error);
                // TODO: Show error message to user
              }
            }}
            onDeletePodcast={async (id) => {
              try {
                await podcastService.deletePodcast(id);
                setPodcasts(prev => prev.filter(p => p.id !== id));
              } catch (error) {
                console.error('Error deleting podcast:', error);
                // TODO: Show error message to user
              }
            }}
          />
        )}
      </div>

      {/* Event Form Modal */}
      {showEventForm && (
        <EventFormModal
          event={editingEvent}
          onSubmit={editingEvent ? 
            (data: EventFormData) => handleUpdateEvent(editingEvent.id, data) : 
            handleCreateEvent
          }
          onClose={() => {
            setShowEventForm(false);
            setEditingEvent(null);
          }}
        />
      )}

      {/* Event Registrations Modal */}
      {showRegistrationModal && selectedEvent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-xl font-semibold">{selectedEvent.title} - Kayıtlar</h2>
                  <p className="text-gray-600">Toplam {selectedEventRegistrations.length} kayıt</p>
                </div>
                <div className="flex gap-2">
                  {selectedEventRegistrations.length > 0 && (
                    <Button variant="outline" onClick={exportRegistrationsToExcel}>
                      <Download className="w-4 h-4 mr-1" />
                      Excel İndir
                    </Button>
                  )}
                  <Button variant="outline" onClick={() => setShowRegistrationModal(false)}>
                    <XCircle className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-4">
                {selectedEventRegistrations.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">Henüz kayıt bulunmuyor.</p>
                ) : (
                  selectedEventRegistrations.map((registration) => (
                    <div key={registration.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-4">
                          {/* Profile Photo */}
                          <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                            {registration.alumni?.profile_photo_url ? (
                              <img
                                src={registration.alumni.profile_photo_url}
                                alt="Profile"
                                className="w-12 h-12 rounded-full object-cover"
                              />
                            ) : (
                              <User className="w-6 h-6 text-gray-400" />
                            )}
                          </div>

                          {/* User Info */}
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-medium text-gray-900">
                                {registration.alumni ? 
                                  `${registration.alumni.first_name} ${registration.alumni.last_name}` : 
                                  registration.user?.email ? registration.user.email : 
                                  registration.name ? registration.name :
                                  'Bilinmeyen Kullanıcı'
                                }
                              </h4>
                              <Badge variant="outline">
                                {registration.alumni?.member_id || 
                                 (registration.alumni?.id ? `BM${new Date().getFullYear().toString().slice(-2)}${registration.alumni.id.slice(-4).toUpperCase()}` : 
                                  registration.user?.id ? `TMP${registration.user.id.slice(-6).toUpperCase()}` :
                                  registration.name ? `REG${registration.name.slice(0,3).toUpperCase()}${Date.now().toString().slice(-3)}` :
                                  'ID Yok')}
                              </Badge>
                            </div>
                            
                            <div className="text-sm text-gray-600 space-y-1">
                              <p>📧 {registration.user?.email || 'Email bilgisi yok'}</p>
                              {registration.alumni && (
                                <>
                                  <p>🎓 {registration.alumni.faculty} - {registration.alumni.department}</p>
                                  <p>📅 Mezuniyet: {registration.alumni.graduation_year}</p>

                                  {registration.alumni.phone_number && (
                                    <p>📞 {registration.alumni.phone_number}</p>
                                  )}
                                </>
                              )}
                              <p>⏰ Kayıt: {formatDate(registration.registration_date)}</p>
                              {registration.notes && (
                                <p>📝 Not: {registration.notes}</p>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-2">
                          {registration.alumni && registration.alumni.member_id && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => window.open(`/alumni/view/${registration.alumni.member_id}`, '_blank')}
                            >
                              <Eye className="w-4 h-4 mr-1" />
                              Profil
                            </Button>
                          )}
                          
                          <select
                            value={registration.attendance_status || 'registered'}
                            onChange={(e) => handleUpdateRegistrationStatus(registration.id, e.target.value)}
                            className="text-sm border border-gray-300 rounded px-2 py-1"
                          >
                            <option value="registered">Kayıtlı</option>
                            <option value="attended">Katıldı</option>
                            <option value="no_show">Gelmedi</option>
                            <option value="cancelled">İptal</option>
                          </select>

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeleteRegistration(registration.id)}
                            className="text-red-600 border-red-600 hover:bg-red-50"
                          >
                            <XCircle className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}


    </div>
  );
};

// Event Form Modal Component
const EventFormModal = ({ event, onSubmit, onClose }: any) => {
  const [formData, setFormData] = useState<EventFormData>({
    title: event?.title || '',
    description: event?.description || '',
    start_date: event?.start_date ? new Date(event.start_date).toISOString().slice(0, 16) : '',
    end_date: event?.end_date ? new Date(event.end_date).toISOString().slice(0, 16) : '',
    location: event?.location || '',
    venue: event?.venue || '',
    category: event?.category || 'networking',
    type: event?.type || 'public',

    registration_required: event?.registration_required ?? true,
    registration_deadline: event?.registration_deadline ? 
      new Date(event.registration_deadline).toISOString().slice(0, 16) : '',
    image_url: event?.image_url || ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onSubmit(formData);
    } catch (error) {
      console.error('Error submitting form:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type, checked } = e.target as HTMLInputElement;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : 
               type === 'number' ? (value ? parseInt(value) : null) : value
    }));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold">
              {event ? 'Etkinliği Düzenle' : 'Yeni Etkinlik Oluştur'}
            </h2>
            <Button variant="outline" onClick={onClose}>
              <XCircle className="w-4 h-4" />
            </Button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Etkinlik Başlığı *
                </label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Kısa Açıklama *
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  required
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Başlangıç Tarihi *
                </label>
                <input
                  type="datetime-local"
                  name="start_date"
                  value={formData.start_date}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Bitiş Tarihi
                </label>
                <input
                  type="datetime-local"
                  name="end_date"
                  value={formData.end_date}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Konum *
                </label>
                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Mekan Detayı
                </label>
                <input
                  type="text"
                  name="venue"
                  value={formData.venue}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Kategori *
                </label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="networking">Networking</option>
                  <option value="career">Kariyer</option>
                  <option value="academic">Akademik</option>
                  <option value="social">Sosyal</option>
                  <option value="sports">Spor</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Etkinlik Türü *
                </label>
                <select
                  name="type"
                  value={formData.type}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="public">🌐 Herkese Açık</option>
                  <option value="members_only">👥 Sadece Üyeler</option>
                  <option value="private">🔒 Özel Davet</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Kayıt Son Tarihi
                </label>
                <input
                  type="datetime-local"
                  name="registration_deadline"
                  value={formData.registration_deadline}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Etkinlik Görseli (URL)
                </label>
                <input
                  type="url"
                  name="image_url"
                  value={formData.image_url}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    name="registration_required"
                    checked={formData.registration_required}
                    onChange={handleChange}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Kayıt zorunlu</span>
                </label>
              </div>
            </div>

            <div className="flex gap-4 pt-6">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 bg-blue-600 text-white hover:bg-blue-700"
              >
                {isSubmitting ? 'Kaydediliyor...' : (event ? 'Güncelle' : 'Oluştur')}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="flex-1"
              >
                İptal
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ModerationDashboard; 
