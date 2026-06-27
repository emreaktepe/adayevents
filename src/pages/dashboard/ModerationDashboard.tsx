import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Calendar,
  FileText,
  Briefcase,
  User,
  Download,
  Newspaper,
  Archive,
  Headphones,
  Image,
  Mail,
  Eye
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth.jsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import JobManagement from '../../components/admin/JobManagement';
import ManageNews from '../admin/ManageNews';
import PodcastManagement from '../../components/admin/PodcastManagement';
import EventEmailSender from '../../components/admin/EventEmailSender';
import { podcastService, SimplePodcast } from '../../services/podcastService';
import { heroService, HeroSlide } from '../../services/heroService';
import ImageUpload from '../../components/ui/ImageUpload';
import ShareImageGenerator from '../../components/shared/ShareImageGenerator';
import { DEFAULT_RECEIPT_NOTE } from '../../components/events/EventPaymentSection';
import { popupMarketService } from '../../services/popupMarketService';
import ArchiveManagement from '../../components/admin/ArchiveManagement';

interface EventCustomField {
  id: string;
  label: string;
  type: 'text' | 'number';
  required: boolean;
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
  max_attendees: number | null;
  price: number | null;
  requires_receipt: boolean;
  receipt_note: string;
  payment_description: string;
  allow_waitlist: boolean;
  custom_fields: EventCustomField[];
  registration_required: boolean;
  registration_deadline: string;
  image_url: string;
  featured: boolean;
  show_attendee_count: boolean;
}

const ModerationDashboard = () => {
  const { user } = useAuth() as any;
  const [activeTab, setActiveTab] = useState<'events' | 'jobs' | 'news' | 'podcasts' | 'hero' | 'archive'>('events');
  const [events, setEvents] = useState<any[]>([]);
  const [eventRegistrations, setEventRegistrations] = useState<any[]>([]);
  const [selectedEventRegistrations, setSelectedEventRegistrations] = useState<any[]>([]);
  const [showEventForm, setShowEventForm] = useState(false);
  const [showRegistrationModal, setShowRegistrationModal] = useState(false);
  const [showMailModal, setShowMailModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<any>(null);

  const [editingEvent, setEditingEvent] = useState<any>(null);
  const [shareImageEvent, setShareImageEvent] = useState<any>(null);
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
        fetchEvents(),
        fetchEventRegistrations()
      ]);
    } catch (error) {
      console.error('Error loading moderation data:', error);
    } finally {
      setLoading(false);
    }
  };


  const fetchEvents = async () => {
    try {
      const { data, error } = await supabase
        .from('events')
        .select(`
          *,
          event_registrations(*)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const eventsWithCounts = (data || []).map((event: any) => ({
        ...event,
        registration_count: event.event_registrations?.length || 0
      }));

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
        .limit(50);

      if (error) throw error;

      // Her kayıt için user ve alumni bilgilerini al
      const registrationsWithUserData = await Promise.all(
        [...(data || [])]
          .sort((a, b) => {
            const aDate = a.registered_at || a.registration_date || a.created_at || '';
            const bDate = b.registered_at || b.registration_date || b.created_at || '';
            return new Date(bDate).getTime() - new Date(aDate).getTime();
          })
          .map(async (registration) => {
          let userData = null;
          let alumniData = null;

          if (registration.user_id) {
            // User bilgilerini al
            const { data: userResult } = await supabase
              .from('users')
              .select('id, email, role, created_at')
              .eq('id', registration.user_id)
              .maybeSingle();

            if (userResult) {
              userData = userResult;

              // Alumni bilgilerini al
              const { data: alumniResult } = await supabase
                .from('alumni')
                .select('id, first_name, last_name, member_id')
                .eq('user_id', registration.user_id)
                .maybeSingle();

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
        .eq('event_id', eventId);

      if (error) throw error;

      // Alumni bilgilerini manuel olarak al
      const registrationsWithAlumni = await Promise.all(
        [...(data || [])]
          .sort((a, b) => {
            const aDate = a.registered_at || a.registration_date || a.created_at || '';
            const bDate = b.registered_at || b.registration_date || b.created_at || '';
            return new Date(bDate).getTime() - new Date(aDate).getTime();
          })
          .map(async (registration) => {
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
            .maybeSingle();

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
            .maybeSingle();

          if (alumniError) {
          }
          
          if (!alumniData) {
          }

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



  // Kayıt durumunu güncelle (DB kolonu: attendance_status)
  const handleUpdateRegistrationStatus = async (registrationId: string, status: string) => {
    try {
      const registration = selectedEventRegistrations.find(reg => reg.id === registrationId);
      const wasWaitlist = getRegistrationStatus(registration) === 'waitlist';

      const { error } = await supabase
        .from('event_registrations')
        .update({ attendance_status: status })
        .eq('id', registrationId);

      if (error) throw error;

      // Yedek listeden asıl listeye alındıysa "kontenjanda yer açıldı" maili gönder
      if (wasWaitlist && status === 'registered' && registration) {
        const recipientEmail = registration.user?.email || registration.email;
        const recipientName = registration.alumni
          ? `${registration.alumni.first_name} ${registration.alumni.last_name}`
          : (registration.name || recipientEmail);
        const eventId = registration.event_id || selectedEvent?.id;

        if (recipientEmail && eventId) {
          import('../../services/emailService')
            .then(({ emailService }) => emailService.sendEventRegistrationEmail({
              eventId,
              email: recipientEmail,
              name: recipientName,
              kind: 'promoted'
            }))
            .catch((emailError) => console.error('Promotion email failed:', emailError));
        }
      }

      // Listeyi güncelle
      setSelectedEventRegistrations(prev =>
        prev.map(reg =>
          reg.id === registrationId
            ? { ...reg, status, attendance_status: status }
            : reg
        )
      );

      alert('Kayıt durumu güncellendi.');
    } catch (error) {
      console.error('Error updating registration status:', error);
      alert('Kayıt durumu güncellenemedi.');
    }
  };

  // DB'de kolon adı attendance_status; eski kayıtlarla uyum için status'a da bakılır
  const getRegistrationStatus = (registration: any) =>
    registration?.attendance_status || registration?.status || 'registered';

  // Dekontu yeni sekmede aç (private bucket olduğu için signed URL üretilir)
  const handleViewReceipt = async (receiptFilePath: string) => {
    try {
      const { data, error } = await supabase.storage
        .from('graduation-documents')
        .createSignedUrl(receiptFilePath, 60 * 10);

      if (error || !data?.signedUrl) throw error || new Error('Signed URL oluşturulamadı');

      window.open(data.signedUrl, '_blank');
    } catch (error) {
      console.error('Error opening receipt:', error);
      alert('Dekont açılırken bir hata oluştu.');
    }
  };

  const renderRegistrationCard = (registration: any) => {
    const isWaitlist = getRegistrationStatus(registration) === 'waitlist';

    return (
      <div
        key={registration.id}
        className={`border rounded-lg p-3 sm:p-4 ${isWaitlist ? 'border-orange-300 bg-orange-50/50' : 'border-gray-200'}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="flex items-start gap-3 sm:gap-4">
            {/* Profile Photo */}
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0">
              {registration.alumni?.profile_photo_url ? (
                <img
                  src={registration.alumni.profile_photo_url}
                  alt="Profile"
                  className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover"
                />
              ) : (
                <User className="w-5 h-5 sm:w-6 sm:h-6 text-gray-400" />
              )}
            </div>

            {/* User Info */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 mb-1">
                <h4 className="font-medium text-gray-900 text-sm sm:text-base truncate">
                  {registration.alumni ? 
                    `${registration.alumni.first_name} ${registration.alumni.last_name}` : 
                    registration.user?.email ? registration.user.email : 
                    registration.name ? registration.name :
                    'Bilinmeyen Kullanıcı'
                  }
                </h4>
                <Badge variant="outline" className="text-xs w-fit">
                  {registration.alumni?.member_id || 
                   (registration.alumni?.id ? `BM${new Date().getFullYear().toString().slice(-2)}${registration.alumni.id.slice(-4).toUpperCase()}` : 
                    registration.user?.id ? `TMP${registration.user.id.slice(-6).toUpperCase()}` :
                    registration.name ? `REG${registration.name.slice(0,3).toUpperCase()}${Date.now().toString().slice(-3)}` :
                    'ID Yok')}
                </Badge>
                {isWaitlist && (
                  <Badge variant="outline" className="text-xs w-fit border-orange-300 text-orange-700">
                    Yedek Liste
                  </Badge>
                )}
              </div>
              
              <div className="text-sm text-gray-600 space-y-1">
                <p>📧 {registration.user?.email || registration.email || 'Email bilgisi yok'}</p>
                {registration.phone && (
                  <p>📞 {registration.phone}</p>
                )}
                {registration.organization && (
                  <p>🏢 {registration.organization}</p>
                )}
                {registration.dietary_restrictions && (
                  <p>🍽️ Diyet Kısıtlamaları: {registration.dietary_restrictions}</p>
                )}
                {registration.alumni && (
                  <>
                    <p>🎓 {registration.alumni.faculty} - {registration.alumni.department}</p>
                    <p>📅 Mezuniyet: {registration.alumni.graduation_year}</p>

                    {registration.alumni.phone_number && (
                      <p>📞 {registration.alumni.phone_number}</p>
                    )}
                  </>
                )}
                <p>⏰ Kayıt: {formatDate(registration.registered_at || registration.registration_date)}</p>
                {registration.notes && (
                  <p>📝 Not: {registration.notes}</p>
                )}
                {registration.extra_data && typeof registration.extra_data === 'object' &&
                  Object.entries(registration.extra_data).map(([label, value]) => (
                    <p key={label}>🔖 {label}: {String(value)}</p>
                  ))}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2">
            {isWaitlist && (
              <Button
                size="sm"
                onClick={() => handleUpdateRegistrationStatus(registration.id, 'registered')}
                className="bg-green-600 text-white hover:bg-green-700"
              >
                <CheckCircle className="w-4 h-4 mr-1" />
                Onayla
              </Button>
            )}

            {registration.receipt_file_path && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleViewReceipt(registration.receipt_file_path)}
                className="text-blue-600 border-blue-600 hover:bg-blue-50"
              >
                <FileText className="w-4 h-4 mr-1" />
                Dekontu Gör
              </Button>
            )}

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
              value={getRegistrationStatus(registration)}
              onChange={(e) => handleUpdateRegistrationStatus(registration.id, e.target.value)}
              className="text-sm border border-gray-300 rounded px-2 py-1"
            >
              <option value="registered">Kayıtlı</option>
              <option value="waitlist">Yedek Liste</option>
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
    );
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('tr-TR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatEventDateTime = (dateString: string) => {
    if (!dateString) return 'Tarih bilgisi yok';

    const [datePart, timePart = ''] = String(dateString).split('T');
    const [year, month, day] = datePart.split('-').map(Number);

    if (!year || !month || !day) return 'Tarih bilgisi yok';

    const date = new Date(year, month - 1, day);
    const formattedDate = date.toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });

    return `${formattedDate} ${timePart.slice(0, 5)}`.trim();
  };

  // Excel export fonksiyonu - Düzgün formatlı Excel dosyası
  const exportRegistrationsToExcel = async () => {
    if (!selectedEventRegistrations.length) {
      alert('İndirilecek kayıt bulunamadı.');
      return;
    }

    try {
      // xlsx kütüphanesini dinamik olarak import et
      const XLSX = await import('xlsx');

      // Excel için veri hazırla
      const excelData = selectedEventRegistrations.map((reg, index) => ({
        'Sıra': index + 1,
        'Ad Soyad': reg.alumni 
          ? `${reg.alumni.first_name} ${reg.alumni.last_name}` 
          : reg.name || 'Misafir',
        'Email': reg.user?.email || reg.email || '-',
        'Telefon': reg.phone || reg.alumni?.phone_number || '-',
        'Tip': reg.alumni ? 'Mezun' : reg.user ? 'Kullanıcı' : 'Misafir',
        'Üye ID': reg.alumni?.member_id || 
                  (reg.alumni?.id ? `BM${new Date().getFullYear().toString().slice(-2)}${reg.alumni.id.slice(-4).toUpperCase()}` : '-'),
        'Fakülte': reg.alumni?.faculty || '-',
        'Bölüm': reg.alumni?.department || '-',
        'Mezuniyet Yılı': reg.alumni?.graduation_year || '-',
        'Organizasyon': reg.organization || '-',
        'Diyet Kısıtlamaları': reg.dietary_restrictions || '-',
        'Kayıt Tarihi': formatDate(reg.registered_at || reg.registration_date || reg.created_at),
        'Durum': (reg.status || reg.attendance_status) === 'attended' ? 'Katıldı' :
                 (reg.status || reg.attendance_status) === 'cancelled' ? 'İptal' : 'Kayıtlı',
        'Notlar': reg.notes || '-'
      }));

      // Worksheet oluştur
      const worksheet = XLSX.utils.json_to_sheet(excelData);

      // Sütun genişliklerini ayarla
      const columnWidths = [
        { wch: 6 },  // Sıra
        { wch: 25 }, // Ad Soyad
        { wch: 30 }, // Email
        { wch: 15 }, // Telefon
        { wch: 10 }, // Tip
        { wch: 12 }, // Üye ID
        { wch: 25 }, // Fakülte
        { wch: 30 }, // Bölüm
        { wch: 12 }, // Mezuniyet Yılı
        { wch: 20 }, // Organizasyon
        { wch: 20 }, // Diyet Kısıtlamaları
        { wch: 20 }, // Kayıt Tarihi
        { wch: 12 }, // Durum
        { wch: 30 }  // Notlar
      ];
      worksheet['!cols'] = columnWidths;

      // Header stilini ayarla
      const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1');
      for (let col = range.s.c; col <= range.e.c; col++) {
        const cellAddress = XLSX.utils.encode_cell({ r: 0, c: col });
        if (!worksheet[cellAddress]) continue;
        
        worksheet[cellAddress].s = {
          font: { bold: true, color: { rgb: "FFFFFF" } },
          fill: { fgColor: { rgb: "4472C4" } },
          alignment: { horizontal: "center", vertical: "center" }
        };
      }

      // Workbook oluştur
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Katılımcılar');

      // Özet sayfası ekle
      const summaryData = [
        { 'Bilgi': 'Etkinlik', 'Değer': selectedEvent?.title || 'Etkinlik' },
        { 'Bilgi': 'Tarih', 'Değer': selectedEvent?.start_date ? new Date(selectedEvent.start_date).toLocaleDateString('tr-TR') : '-' },
        { 'Bilgi': 'Toplam Kayıt', 'Değer': selectedEventRegistrations.length },
        { 'Bilgi': 'Mezun Sayısı', 'Değer': selectedEventRegistrations.filter(r => r.alumni).length },
        { 'Bilgi': 'Misafir Sayısı', 'Değer': selectedEventRegistrations.filter(r => !r.user_id && r.email).length },
        { 'Bilgi': 'Rapor Tarihi', 'Değer': new Date().toLocaleString('tr-TR') }
      ];

      const summaryWorksheet = XLSX.utils.json_to_sheet(summaryData);
      summaryWorksheet['!cols'] = [{ wch: 20 }, { wch: 40 }];
      XLSX.utils.book_append_sheet(workbook, summaryWorksheet, 'Özet');

      // Dosya adı oluştur
      const fileName = `${selectedEvent?.title || 'Etkinlik'}_Katilimcilar_${new Date().toISOString().split('T')[0]}.xlsx`;

      // Excel dosyasını indir
      XLSX.writeFile(workbook, fileName);

    } catch (error) {
      console.error('❌ Excel export error:', error);
      alert('Excel dosyası oluşturulurken hata oluştu.');
    }
  };

  const handleSendMailToRegistrants = () => {
    setShowMailModal(true);
  };

  const sendBulkEmail = async (subject: string, content: string) => {
    try {
      // Etkinlik kayıtlarındaki email adreslerini topla
      const emails = selectedEventRegistrations
        .map(reg => reg.user?.email)
        .filter(email => email && email.trim() !== '');

      if (emails.length === 0) {
        alert('Gönderilecek email adresi bulunamadı.');
        return;
      }

      // Backend API'sine mail gönderme isteği
      // Farklı endpoint'leri deneyebiliriz
      const possibleEndpoints = [
        'http://127.0.0.1:5000/api/send-event-email',
        'http://127.0.0.1:5000/api/email/send-event',
        'http://127.0.0.1:5000/api/mail/send-bulk',
        'http://127.0.0.1:5000/api/send-email'
      ];

      let response;
      let lastError;

      for (const endpoint of possibleEndpoints) {
        try {
          response = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
            },
            body: JSON.stringify({
              emails: emails,
              subject: subject,
              content: content,
              eventTitle: selectedEvent?.title
            })
          });

          if (response.ok) {
            break; // Başarılı endpoint bulundu
          }
        } catch (error) {
          lastError = error;
          continue; // Sonraki endpoint'i dene
        }
      }

      if (!response || !response.ok) {
        throw new Error(`Mail gönderme endpoint'i bulunamadı. Son hata: ${lastError?.message || 'Bilinmeyen hata'}`);
      }

      const result = await response.json();

      if (response.ok) {
        alert(`${result.message || emails.length} kişiye email başarıyla gönderildi!`);
        setShowMailModal(false);
      } else {
        throw new Error(result.error || 'Email gönderme hatası');
      }
      
    } catch (error: any) {
      console.error('Email gönderme hatası:', error);
      alert(`Email gönderilirken bir hata oluştu: ${error.message}`);
    }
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
        max_attendees: eventData.max_attendees,
        price: eventData.price,
        requires_receipt: eventData.requires_receipt,
        receipt_note: eventData.receipt_note?.trim() || null,
        payment_description: eventData.payment_description?.trim() || null,
        allow_waitlist: eventData.allow_waitlist,
        custom_fields: eventData.custom_fields,
        registration_required: eventData.registration_required,
        registration_deadline: eventData.registration_deadline,
        image_url: eventData.image_url,
        featured: eventData.featured,
        show_attendee_count: eventData.show_attendee_count,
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
      loadModerationData();
      alert('Etkinlik başarıyla oluşturuldu!');
    } catch (error: any) {
      console.error('Error creating event:', error);
      console.error('Event data that caused error:', eventData);
      alert('Etkinlik oluşturulurken hata oluştu: ' + error.message);
    }
  };

  const handleUpdateEvent = async (eventId: string, eventData: EventFormData) => {
    try {
      const payload = {
        ...eventData,
        receipt_note:
          eventData.requires_receipt && eventData.receipt_note?.trim()
            ? eventData.receipt_note.trim()
            : null,
        payment_description:
          eventData.requires_receipt && eventData.payment_description?.trim()
            ? eventData.payment_description.trim()
            : null,
      };

      const { data, error } = await supabase
        .from('events')
        .update(payload)
        .eq('id', eventId)
        .select();

      if (error) throw error;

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
      await popupMarketService.clearEventReferences(eventId);

      const { error } = await supabase
        .from('events')
        .delete()
        .eq('id', eventId);

      if (error) throw error;
      
      setEvents(prev => prev.filter(event => event.id !== eventId));
      loadModerationData();
    } catch (error: any) {
      console.error('Error deleting event:', error);
      alert('Etkinlik silinirken hata oluştu: ' + (error.message || 'Bilinmeyen hata'));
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
      {/* Page Header */}
      <div className="mb-2">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">İçerik Yönetimi</h1>
        <p className="text-sm text-gray-600">Etkinlik, iş ilanı, haber, podcast ve hero görsellerini yönetin</p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex flex-wrap gap-2 sm:gap-4 lg:gap-8 overflow-x-auto">
          {[
            { id: 'events', label: 'Etkinlik Yönetimi', icon: Calendar },
            { id: 'jobs', label: 'İş İlanları', icon: Briefcase },
            { id: 'news', label: 'Haberler', icon: Newspaper },
            { id: 'podcasts', label: 'Podcast Yönetimi', icon: Headphones },
            { id: 'hero', label: 'Hero Görselleri', icon: Image },
            { id: 'archive', label: 'Bilgi Arşiv', icon: Archive }
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as any)}
              className={`flex items-center gap-1 sm:gap-2 py-2 px-1 sm:px-2 border-b-2 font-medium text-xs sm:text-sm whitespace-nowrap ${
                activeTab === id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Icon className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">{label}</span>
              <span className="sm:hidden">{label.split(' ')[0]}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === 'events' && (
          <div className="space-y-4 sm:space-y-6">
            {/* Events Management Header */}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-gray-900">Etkinlik Yönetimi</h2>
                <p className="text-xs sm:text-sm text-gray-600">Etkinlikleri oluşturun, düzenleyin ve kayıtları yönetin</p>
              </div>
              <Button
                onClick={() => setShowEventForm(true)}
                className="bg-blue-600 text-white hover:bg-blue-700 w-full sm:w-auto"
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
                  <div className="space-y-3 sm:space-y-4">
                    {events.map((event) => (
                      <div key={event.id} className="border border-gray-200 rounded-lg p-3 sm:p-4">
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1 sm:gap-2 mb-2">
                              <Badge variant={
                                event.status === 'published' ? 'success' :
                                event.status === 'draft' ? 'warning' : 'secondary'
                              }>
                                {event.status === 'published' ? 'Yayında' :
                                 event.status === 'draft' ? 'Taslak' : 'İptal Edildi'}
                              </Badge>
                              <Badge variant="outline">{event.category}</Badge>
                              <Badge variant="outline">{event.type}</Badge>
                              {event.featured && (
                                <Badge variant="warning">Öne Çıkan</Badge>
                              )}
                            </div>
                            <h4 className="font-medium text-gray-900 mb-1 text-sm sm:text-base truncate">{event.title}</h4>
                            <p className="text-xs sm:text-sm text-gray-500 mb-2 truncate">
                              {event.created_by ? `${event.created_by.first_name} ${event.created_by.last_name}` : 'Bilinmeyen'} • 
                              {formatDate(event.created_at)}
                            </p>
                            <p className="text-xs sm:text-sm text-gray-700 mb-2 truncate">
                              📅 {formatEventDateTime(event.start_date || event.date)} • 📍 {
                                typeof event.location === 'string' ? event.location : 
                                typeof event.location === 'object' && event.location?.address ? event.location.address :
                                'Konum bilgisi yok'
                              }
                            </p>
                            <p className="text-xs sm:text-sm text-gray-600 line-clamp-2">
                              {event.description}
                            </p>
                            <div className="mt-2 text-xs sm:text-sm text-gray-500">
                              Kayıtlı: {event.registration_count || 0} kişi
                            </div>
                          </div>
                          <div className="flex flex-col sm:flex-row gap-2 sm:ml-4">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedEvent(event);
                                fetchEventRegistrationDetails(event.id);
                                setShowRegistrationModal(true);
                              }}
                              className="w-full sm:w-auto text-xs sm:text-sm"
                            >
                              <Users className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                              Kayıtları Gör ({event.registration_count || 0})
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedEvent(event);
                                setShowMailModal(true);
                              }}
                              className="w-full sm:w-auto text-xs sm:text-sm bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100"
                            >
                              <Mail className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                              Mail Gönder
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingEvent(event);
                                setShowEventForm(true);
                              }}
                              className="w-full sm:w-auto text-xs sm:text-sm"
                            >
                              <FileText className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                              Düzenle
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setShareImageEvent(event)}
                              className="w-full sm:w-auto text-xs sm:text-sm bg-purple-50 border-purple-200 text-purple-700 hover:bg-purple-100"
                            >
                              <Image className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                              Paylaşım Görseli
                            </Button>
                            <select
                              value={event.status}
                              onChange={(e) => handleEventStatusChange(event.id, e.target.value)}
                              className="text-xs sm:text-sm border border-gray-300 rounded px-2 py-1 w-full sm:w-auto"
                            >
                              <option value="draft">Taslak</option>
                              <option value="published">Yayınla</option>
                              <option value="cancelled">İptal Et</option>
                            </select>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeleteEvent(event.id)}
                              className="text-red-600 border-red-600 hover:bg-red-50 w-full sm:w-auto"
                            >
                              <XCircle className="w-3 h-3 sm:w-4 sm:h-4" />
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
                  <div className="space-y-2 sm:space-y-3">
                    {eventRegistrations.slice(0, 10).map((registration) => (
                      <div key={registration.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-2 sm:p-3 bg-gray-50 rounded-lg gap-2">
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
                            {registration.events?.title} • {formatDate(registration.registered_at || registration.registration_date)}
                          </p>
                        </div>
                        <Badge variant={
                          (registration.status || registration.attendance_status) === 'registered' ? 'success' :
                          (registration.status || registration.attendance_status) === 'attended' ? 'success' : 'secondary'
                        }>
                          {(registration.status || registration.attendance_status) === 'registered' ? 'Kayıtlı' :
                           (registration.status || registration.attendance_status) === 'attended' ? 'Katıldı' : 'İptal'}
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

        {activeTab === 'news' && <ManageNews />}

        {activeTab === 'hero' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <Image className="w-4 h-4 sm:w-5 sm:h-5" />
                Ana Sayfa Hero Görselleri
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">Aşağıdan URL ekleyerek 4-5 görseli sırayla gösterebilirsiniz.</CardDescription>
            </CardHeader>
            <CardContent>
              {/* Yeni Slide Ekleme Formu */}
              <div className="bg-gray-50 rounded-lg p-4 mb-6 border border-gray-200">
                <h4 className="font-medium text-gray-900 mb-4">Yeni Hero Görseli Ekle</h4>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
                  <div>
                    <ImageUpload
                      label="Hero Görseli"
                      value={newSlideUrl}
                      onChange={setNewSlideUrl}
                      folder="hero"
                      helperText="Önerilen boyut: 1920x600 piksel"
                      previewHeight="h-32"
                    />
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Detay Linki (Opsiyonel)</label>
                      <input
                        type="url"
                        placeholder="https://example.com/detay"
                        value={newSlideLink}
                        onChange={(e) => setNewSlideLink(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Embed HTML (Opsiyonel)</label>
                      <textarea
                        placeholder="Video embed kodu (opsiyonel)"
                        id="new-embed"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500"
                        rows={2}
                      />
                    </div>
                    <button
                      onClick={async () => {
                        if (!newSlideUrl) {
                          alert('Lütfen bir görsel seçin veya URL girin');
                          return;
                        }
                        const embed = (document.getElementById('new-embed') as HTMLTextAreaElement | null)?.value || undefined;
                        await heroService.createSlide({ imageUrl: newSlideUrl, linkUrl: newSlideLink || undefined, embedHtml: embed, showCard: false, status: 'active', sortOrder: heroSlides.length });
                        setNewSlideUrl('');
                        setNewSlideLink('');
                        if (document.getElementById('new-embed')) (document.getElementById('new-embed') as HTMLTextAreaElement).value = '';
                        loadHeroSlides();
                      }}
                      className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-medium transition-colors"
                    >
                      Hero Görseli Ekle
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-4 sm:space-y-6">
                {heroSlides.map((slide, idx) => (
                  <div key={slide.id} className="border border-gray-200 rounded-lg p-4 sm:p-6">
                    {/* Image and Basic Info */}
                    <div className="flex flex-col sm:flex-row gap-4 mb-4">
                      <div className="flex-shrink-0">
                        <img 
                          src={slide.imageUrl} 
                          alt="slide" 
                          className="h-20 w-32 sm:h-24 sm:w-40 object-cover rounded-lg border"
                          onError={(e) => {
                            e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEwOCIgdmlld0JveD0iMCAwIDEyOCAxMDgiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIxMjgiIGhlaWdodD0iMTA4IiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik00OCA0NEg4MFY2NEg0OFY0NFoiIGZpbGw9IiM5Q0EzQUYiLz4KPHBhdGggZD0iTTU2IDUySDcyVjU2SDU2VjUyWiIgZmlsbD0iI0Q1RDdEQiIvPgo8L3N2Zz4K';
                          }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded">
                            Sıra: {slide.sortOrder}
                          </span>
                          <span className={`text-xs font-medium px-2 py-1 rounded ${
                            slide.status === 'active' 
                              ? 'bg-green-100 text-green-700' 
                              : 'bg-gray-100 text-gray-700'
                          }`}>
                            {slide.status === 'active' ? 'Aktif' : 'Pasif'}
                          </span>
                          {slide.linkUrl && (
                            <a 
                              href={slide.linkUrl} 
                              target="_blank" 
                              rel="noreferrer" 
                              className="text-xs text-blue-600 hover:text-blue-800 underline"
                            >
                              Linki aç
                            </a>
                          )}
                        </div>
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
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="Görsel URL'si"
                        />
                      </div>
                    </div>

                    {/* Controls Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Detay Linki</label>
                        <input
                          type="url"
                          placeholder="Detay linki (opsiyonel)"
                          defaultValue={slide.linkUrl || ''}
                          onBlur={async (e) => {
                            await heroService.updateSlide(slide.id, { linkUrl: e.target.value || undefined });
                          }}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Embed HTML</label>
                        <button
                          onClick={() => {
                            const existing = prompt('Embed HTML kodunu girin (boş bırakmak için iptal):', slide.embedHtml || '');
                            if (existing !== null) {
                              heroService.updateSlide(slide.id, { embedHtml: existing || undefined }).then(loadHeroSlides);
                            }
                          }}
                          className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 hover:bg-gray-50 focus:ring-2 focus:ring-blue-500"
                        >
                          {slide.embedHtml ? 'Embed Düzenle' : 'Embed Ekle'}
                        </button>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Sıralama</label>
                        <div className="flex gap-1">
                          <button
                            title="Yukarı taşı"
                            disabled={idx === 0}
                            onClick={() => moveSlide(idx, 'up')}
                            className="flex-1 px-2 py-2 text-sm rounded-md border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            ↑
                          </button>
                          <button
                            title="Aşağı taşı"
                            disabled={idx === heroSlides.length - 1}
                            onClick={() => moveSlide(idx, 'down')}
                            className="flex-1 px-2 py-2 text-sm rounded-md border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            ↓
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Settings Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 border-t border-gray-200">
                      <div className="flex flex-wrap items-center gap-4">
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            defaultChecked={slide.showCard}
                            onChange={async (e) => {
                              await heroService.updateSlide(slide.id, { showCard: e.target.checked });
                              loadHeroSlides();
                            }}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="text-sm text-gray-700">Kart Göster</span>
                        </label>
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            defaultChecked={slide.showOnEventsPage}
                            onChange={async (e) => {
                              await heroService.updateSlide(slide.id, { showOnEventsPage: e.target.checked });
                              loadHeroSlides();
                            }}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="text-sm text-gray-700">Etkinlikler sayfasında göster</span>
                        </label>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={async () => {
                            await heroService.updateSlide(slide.id, { status: slide.status === 'active' ? 'inactive' : 'active' });
                            loadHeroSlides();
                          }}
                          className={`px-3 py-1 text-sm rounded-md border ${
                            slide.status === 'active' 
                              ? 'border-orange-300 text-orange-700 hover:bg-orange-50' 
                              : 'border-green-300 text-green-700 hover:bg-green-50'
                          }`}
                        >
                          {slide.status === 'active' ? 'Pasifleştir' : 'Aktifleştir'}
                        </button>
                        <button
                          onClick={async () => {
                            if (confirm('Bu görseli silmek istediğinizden emin misiniz?')) {
                              await heroService.deleteSlide(slide.id);
                              loadHeroSlides();
                            }
                          }}
                          className="px-3 py-1 text-sm rounded-md border border-red-300 text-red-700 hover:bg-red-50"
                        >
                          Sil
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {heroSlides.length === 0 && (
                  <div className="text-center py-8">
                    <Image className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">Henüz görsel eklenmedi</h3>
                    <p className="mt-1 text-sm text-gray-500">Yukarıdaki formu kullanarak ilk görseli ekleyin.</p>
                  </div>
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

        {activeTab === 'archive' && <ArchiveManagement />}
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

      {/* Etkinlik Paylaşım Görseli Modal */}
      {shareImageEvent && (
        <ShareImageGenerator
          kind="event"
          data={shareImageEvent}
          onClose={() => setShareImageEvent(null)}
        />
      )}

      {/* Event Registrations Modal */}
      {showRegistrationModal && selectedEvent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 sm:p-4">
          <div className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-4 sm:mb-6">
                <div>
                  <h2 className="text-lg sm:text-xl font-semibold">{selectedEvent.title} - Kayıtlar</h2>
                  <p className="text-sm sm:text-base text-gray-600">
                    Toplam {selectedEventRegistrations.length} kayıt
                    {selectedEventRegistrations.filter((r) => getRegistrationStatus(r) === 'waitlist').length > 0 &&
                      ` (${selectedEventRegistrations.filter((r) => getRegistrationStatus(r) === 'waitlist').length} yedek)`}
                    {selectedEvent.max_attendees && ` • Kontenjan: ${selectedEvent.max_attendees}`}
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  {selectedEventRegistrations.length > 0 && (
                    <>
                      <Button variant="outline" onClick={exportRegistrationsToExcel} className="w-full sm:w-auto text-xs sm:text-sm">
                        <Download className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                        Excel İndir
                      </Button>
                      <Button 
                        variant="outline" 
                        onClick={handleSendMailToRegistrants} 
                        className="w-full sm:w-auto text-xs sm:text-sm bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100"
                      >
                        <Mail className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                        Mail Gönder
                      </Button>
                    </>
                  )}
                  <Button variant="outline" onClick={() => setShowRegistrationModal(false)} className="w-full sm:w-auto text-xs sm:text-sm">
                    <XCircle className="w-3 h-3 sm:w-4 sm:h-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-3 sm:space-y-4">
                {selectedEventRegistrations.length === 0 ? (
                  <p className="text-center text-gray-500 py-6 sm:py-8 text-sm sm:text-base">Henüz kayıt bulunmuyor.</p>
                ) : (
                  <>
                    {selectedEventRegistrations
                      .filter((registration) => getRegistrationStatus(registration) !== 'waitlist')
                      .map(renderRegistrationCard)}

                    {selectedEventRegistrations.some((registration) => getRegistrationStatus(registration) === 'waitlist') && (
                      <>
                        <div className="pt-4 border-t border-gray-200">
                          <h3 className="text-sm font-semibold text-orange-600">
                            Yedek Liste ({selectedEventRegistrations.filter((registration) => getRegistrationStatus(registration) === 'waitlist').length})
                          </h3>
                          <p className="text-xs text-gray-500 mt-0.5">
                            Kontenjanda boşluk oluştuğunda "Onayla" ile kaydı asıl listeye alabilirsiniz.
                          </p>
                        </div>
                        {selectedEventRegistrations
                          .filter((registration) => getRegistrationStatus(registration) === 'waitlist')
                          .map(renderRegistrationCard)}
                      </>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mail Gönderme Modal */}
      {showMailModal && selectedEvent && (
        <EventEmailSender 
          event={selectedEvent}
          onClose={() => setShowMailModal(false)}
        />
      )}

    </div>
  );
};

// Mail Send Modal Component
const MailSendModal = ({ event, registrations, onSend, onClose }: any) => {
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !content.trim()) {
      alert('Lütfen konu ve içerik alanlarını doldurun.');
      return;
    }

    setIsSending(true);
    try {
      await onSend(subject, content);
    } catch (error) {
      console.error('Mail gönderme hatası:', error);
    } finally {
      setIsSending(false);
    }
  };

  const emailCount = registrations.filter((reg: any) => reg.user?.email).length;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 sm:p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-4 sm:mb-6">
            <div>
              <h2 className="text-lg sm:text-xl font-semibold">Etkinlik Katılımcılarına Mail Gönder</h2>
              <p className="text-sm sm:text-base text-gray-600">
                {event.title} - {emailCount} kişiye mail gönderilecek
              </p>
            </div>
            <Button variant="outline" onClick={onClose} className="w-full sm:w-auto text-xs sm:text-sm">
              <XCircle className="w-3 h-3 sm:w-4 sm:h-4" />
            </Button>
          </div>

          <form onSubmit={handleSend} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Mail Konusu *
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Etkinlik güncellemesi, önemli bilgiler vb."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Mail İçeriği *
              </label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Merhaba, etkinlik ile ilgili önemli bilgiler..."
                rows={8}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-sm text-blue-800">
                <strong>Bilgi:</strong> Bu mail {emailCount} katılımcıya gönderilecektir.
                Email adresi olmayan katılımcılar atlanacaktır.
              </p>
            </div>

            <div className="flex gap-4 pt-4">
              <Button
                type="submit"
                disabled={isSending}
                className="flex-1 bg-blue-600 text-white hover:bg-blue-700"
              >
                {isSending ? 'Gönderiliyor...' : 'Mail Gönder'}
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
    max_attendees: event?.max_attendees ?? null,
    price: event?.price ?? null,
    requires_receipt: event?.requires_receipt ?? false,
    receipt_note: event?.receipt_note || '',
    payment_description: event?.payment_description || '',
    allow_waitlist: event?.allow_waitlist ?? true,
    custom_fields: Array.isArray(event?.custom_fields) ? event.custom_fields : [],
    registration_required: event?.registration_required ?? true,
    registration_deadline: event?.registration_deadline ? 
      new Date(event.registration_deadline).toISOString().slice(0, 16) : '',
    image_url: event?.image_url || '',
    featured: event?.featured ?? false,
    show_attendee_count: event?.show_attendee_count ?? false,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.requires_receipt && (!formData.price || formData.price <= 0)) {
      alert('Dekont istenen etkinlikler için bir ücret girmelisiniz.');
      return;
    }

    setIsSubmitting(true);
    try {
      // Etiketi boş bırakılan özel alanları kaydetme
      const cleanedFields = formData.custom_fields.filter(f => f.label.trim() !== '');
      await onSubmit({ ...formData, custom_fields: cleanedFields });
    } catch (error) {
      console.error('Error submitting form:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const addCustomField = () => {
    setFormData(prev => ({
      ...prev,
      custom_fields: [
        ...prev.custom_fields,
        {
          id: `cf_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          label: '',
          type: 'text' as const,
          required: true
        }
      ]
    }));
  };

  const updateCustomField = (fieldId: string, patch: Partial<EventCustomField>) => {
    setFormData(prev => ({
      ...prev,
      custom_fields: prev.custom_fields.map(f => f.id === fieldId ? { ...f, ...patch } : f)
    }));
  };

  const removeCustomField = (fieldId: string) => {
    setFormData(prev => ({
      ...prev,
      custom_fields: prev.custom_fields.filter(f => f.id !== fieldId)
    }));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type, checked } = e.target as HTMLInputElement;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : 
               type === 'number' ? (value ? parseFloat(value) : null) : value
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

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Kontenjan (kişi sayısı)
                </label>
                <input
                  type="number"
                  name="max_attendees"
                  min={0}
                  value={formData.max_attendees ?? ''}
                  onChange={handleChange}
                  placeholder="Boş bırakılırsa sınırsız"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Kontenjan dolduğunda yeni kayıtlar yedek listeye alınır (yedek liste açıksa).
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ücret (TL)
                </label>
                <input
                  type="number"
                  name="price"
                  min={0}
                  step="0.01"
                  value={formData.price ?? ''}
                  onChange={handleChange}
                  placeholder="Boş bırakılırsa ücretsiz"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="md:col-span-2 space-y-2">
                <label className="flex items-start">
                  <input
                    type="checkbox"
                    name="requires_receipt"
                    checked={formData.requires_receipt}
                    onChange={handleChange}
                    className="mt-0.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">
                    Dekont iste
                    <span className="block text-xs text-gray-500">
                      Kayıt öncesi ücret ve dernek banka bilgileri gösterilir; dekont yüklenmeden kayıt tamamlanmaz.
                    </span>
                  </span>
                </label>

                {formData.requires_receipt && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Dekont / Ödeme Notu
                    </label>
                    <textarea
                      name="receipt_note"
                      value={formData.receipt_note}
                      onChange={handleChange}
                      rows={3}
                      placeholder={DEFAULT_RECEIPT_NOTE}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Kayıt sırasında ödeme adımında sarı kutuda gösterilir. Boş bırakılırsa varsayılan metin kullanılır.
                    </p>
                  </div>
                )}

                {formData.requires_receipt && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Etkinlik Açıklaması (kopyalanabilir)
                    </label>
                    <input
                      type="text"
                      name="payment_description"
                      value={formData.payment_description}
                      onChange={handleChange}
                      placeholder="ör. İKSV JAZ FESTİVALİ"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Ödeme ekranında kullanıcılar bu metni tek tıkla kopyalayıp havale açıklamasına yapıştırabilir.
                    </p>
                  </div>
                )}

                <label className="flex items-start">
                  <input
                    type="checkbox"
                    name="allow_waitlist"
                    checked={formData.allow_waitlist}
                    onChange={handleChange}
                    className="mt-0.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">
                    Yedek liste açık
                    <span className="block text-xs text-gray-500">
                      Kapalı olursa kontenjan dolduğunda yedek liste oluşmaz, kayıtlar tamamen kapanır.
                    </span>
                  </span>
                </label>
              </div>

              {/* Özel Kayıt Alanları */}
              <div className="md:col-span-2 border-t border-gray-200 pt-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Özel Kayıt Alanları
                    </label>
                    <p className="text-xs text-gray-500">
                      Kayıt formuna eklenecek ek alanlar (ör. ücretli etkinlikte "TC Kimlik No").
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={addCustomField}
                  >
                    + Alan Ekle
                  </Button>
                </div>

                {formData.custom_fields.length === 0 ? (
                  <p className="text-xs text-gray-400 italic">Henüz özel alan eklenmedi.</p>
                ) : (
                  <div className="space-y-2">
                    {formData.custom_fields.map((field) => (
                      <div key={field.id} className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 p-2">
                        <input
                          type="text"
                          value={field.label}
                          onChange={(e) => updateCustomField(field.id, { label: e.target.value })}
                          placeholder="Alan adı (ör. TC Kimlik No)"
                          className="flex-1 px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <select
                          value={field.type}
                          onChange={(e) => updateCustomField(field.id, { type: e.target.value as 'text' | 'number' })}
                          className="px-2 py-1.5 border border-gray-300 rounded-md text-sm"
                        >
                          <option value="text">Metin</option>
                          <option value="number">Sayı</option>
                        </select>
                        <label className="flex items-center gap-1 text-sm text-gray-700 whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={field.required}
                            onChange={(e) => updateCustomField(field.id, { required: e.target.checked })}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          Zorunlu
                        </label>
                        <button
                          type="button"
                          onClick={() => removeCustomField(field.id)}
                          className="self-end sm:self-auto rounded p-1 text-red-500 hover:bg-red-50"
                          aria-label="Alanı sil"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="md:col-span-2">
                <ImageUpload
                  label="Etkinlik Görseli"
                  value={formData.image_url}
                  onChange={(url) => setFormData(prev => ({ ...prev, image_url: url }))}
                  folder="events"
                  helperText="Önerilen boyut: 1200x630 piksel"
                  previewHeight="h-40"
                />
              </div>

              <div className="md:col-span-2 flex flex-col sm:flex-row gap-4">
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
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    name="featured"
                    checked={formData.featured}
                    onChange={handleChange}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Öne çıkan etkinlik</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    name="show_attendee_count"
                    checked={formData.show_attendee_count}
                    onChange={handleChange}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Katılımcı sayısını göster</span>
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
