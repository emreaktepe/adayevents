import { useState } from 'react';
import { getEventLocationText } from '../../utils/eventDisplay';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Users, 
  CheckCircle, 
  XCircle, 
  User,
  Mail,
  Phone,
  Building,
  FileText,
  X,
  Heart,
  Star,
  Award,
  Sparkles,
  Target,
  Globe,
  UserCheck,
  ArrowLeft,
  Info
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../lib/supabase';
import RegistrationNoticeModal from './RegistrationNoticeModal';
import EventPaymentSection from './EventPaymentSection';
import ShareMenu from '../shared/ShareMenu';
import { buildEventShareText, getEventShareUrl } from '../../utils/share';

const EventDetailModal = ({ event, isRegistered, onClose, onRegister, onUnregister, initialShowRegistrationForm = false }) => {
  const { user } = useAuthStore();
  const [showRegistrationForm, setShowRegistrationForm] = useState(initialShowRegistrationForm);
  const [showRegistrationNotice, setShowRegistrationNotice] = useState(false);
  const [showPaymentStep, setShowPaymentStep] = useState(false);
  const [receiptFile, setReceiptFile] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    organization: '',
    dietary_restrictions: '',
    additional_notes: '',
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const requiresReceipt = !!event.requires_receipt;

  // Admin tarafından tanımlanan özel kayıt alanları (ör. TC Kimlik No)
  const customFields = Array.isArray(event.custom_fields)
    ? event.custom_fields.filter((f) => f && f.label)
    : [];
  const hasCustomFields = customFields.length > 0;
  const [customValues, setCustomValues] = useState({});

  const handleCustomFieldChange = (field, value) => {
    setCustomValues((prev) => ({ ...prev, [field.id]: value }));
    if (errors[`custom_${field.id}`]) {
      setErrors((prev) => ({ ...prev, [`custom_${field.id}`]: '' }));
    }
  };

  // Zorunlu özel alanları doğrular; hata varsa errors'a yazar
  const validateCustomFields = () => {
    const newErrors = {};
    customFields.forEach((field) => {
      if (field.required && !String(customValues[field.id] ?? '').trim()) {
        newErrors[`custom_${field.id}`] = `${field.label} gerekli`;
      }
    });
    setErrors((prev) => ({ ...prev, ...newErrors }));
    return Object.keys(newErrors).length === 0;
  };

  // extra_data: okunabilirlik için alan etiketi -> değer olarak kaydedilir
  const buildExtraData = () => {
    if (!hasCustomFields) return null;
    const data = {};
    customFields.forEach((field) => {
      const value = String(customValues[field.id] ?? '').trim();
      if (value) data[field.label] = value;
    });
    return Object.keys(data).length > 0 ? data : null;
  };

  // Dekontu storage'a yükler ve dosya yolunu döner
  const uploadReceipt = async () => {
    if (!receiptFile) return null;

    const fileExt = receiptFile.name.split('.').pop()?.toLowerCase();
    const randomStr = Math.random().toString(36).substring(2, 8);
    const filePath = `event-receipts/${event.id}/${Date.now()}-${randomStr}.${fileExt}`;

    const { error } = await supabase.storage
      .from('graduation-documents')
      .upload(filePath, receiptFile, {
        cacheControl: '3600',
        upsert: false
      });

    if (error) throw error;
    return filePath;
  };

  // DB'de kolon adı attendance_status; eski kayıtlarla uyum için status'a da bakılır
  const getRegStatus = (reg) => reg?.attendance_status || reg?.status || 'registered';
  const capacity = event.max_attendees || event.capacity;
  const registeredCount =
    event.registered_count ??
    (event.event_registrations || []).filter((reg) => getRegStatus(reg) === 'registered').length;
  const waitlistCount =
    event.waitlist_count ??
    (event.event_registrations || []).filter((reg) => getRegStatus(reg) === 'waitlist').length;
  const isEventFull = !!capacity && registeredCount >= capacity;
  const waitlistEnabled = event.allow_waitlist !== false;
  const isPastEvent = new Date(event.start_date) < new Date();
  const registrationDeadlinePassed = event.registration_deadline && 
    new Date(event.registration_deadline) < new Date();

  const isBrandApplicationEvent = event.popup_event_role === 'brand_application';
  const locationText = getEventLocationText(event);
  const showAttendeeCount = event.show_attendee_count === true;

  // Kontenjan dolu olsa bile yedek liste açıksa kayıt alınır
  const canRegister = !isBrandApplicationEvent && !isPastEvent && !registrationDeadlinePassed && 
    !isRegistered && event.registration_required &&
    (!isEventFull || waitlistEnabled);

  const canApplyPopup = isBrandApplicationEvent && !isPastEvent && !registrationDeadlinePassed;

  const getCategoryInfo = (category) => {
    const categories = {
      networking: { label: 'Networking', color: 'from-blue-500 to-cyan-500', icon: Users },
      career: { label: 'Kariyer', color: 'from-purple-500 to-pink-500', icon: Target },
      academic: { label: 'Akademik', color: 'from-green-500 to-emerald-500', icon: Award },
      social: { label: 'Sosyal', color: 'from-yellow-500 to-orange-500', icon: Heart },
      sports: { label: 'Spor', color: 'from-red-500 to-rose-500', icon: Star }
    };
    return categories[category] || { label: category, color: 'from-gray-500 to-gray-600', icon: FileText };
  };

  const getTypeInfo = (type) => {
    const types = {
      public: { label: 'Herkese Açık', icon: Globe, color: 'text-green-600 bg-green-50' },
      members_only: { label: 'Sadece Üyeler', icon: UserCheck, color: 'text-blue-600 bg-blue-50' },
      private: { label: 'Özel Davet', icon: User, color: 'text-purple-600 bg-purple-50' }
    };
    return types[type] || { label: type, icon: User, color: 'text-gray-600 bg-gray-50' };
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = 'Ad soyad gerekli';
    }
    if (!formData.email.trim()) {
      newErrors.email = 'E-posta gerekli';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Geçerli bir e-posta adresi girin';
    }
    if (!formData.phone.trim()) {
      newErrors.phone = 'Telefon numarası gerekli';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formValid = validateForm();
    const customValid = validateCustomFields();
    if (!formValid || !customValid) return;

    if (requiresReceipt && !receiptFile) {
      setErrors((prev) => ({ ...prev, submit: 'Bu etkinlik için ödeme dekontu yüklemeniz gerekmektedir.' }));
      return;
    }

    setIsSubmitting(true);
    try {
      let receiptPath = null;
      if (requiresReceipt && receiptFile) {
        receiptPath = await uploadReceipt();
      }

      await onRegister(event.id, { ...formData, receipt_file_path: receiptPath, extra_data: buildExtraData() });
      setShowRegistrationForm(false);
      onClose();
    } catch (error) {
      console.error('Registration submit error:', error);
      setErrors({ submit: 'Kayıt işlemi başarısız. Lütfen tekrar deneyin.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const handleAlumniRegister = async (extraData = {}) => {
    await onRegister(event.id, extraData);
    onClose();
  };

  // Üye ek bilgi/ödeme adımı: özel alanları doğrular, gerekiyorsa dekontu yükler ve kaydı tamamlar
  const handleMemberPaymentSubmit = async () => {
    if (!validateCustomFields()) return;

    if (requiresReceipt && !receiptFile) {
      setErrors((prev) => ({ ...prev, payment: 'Lütfen ödeme dekontunuzu yükleyin.' }));
      return;
    }

    setIsSubmitting(true);
    try {
      let receiptPath = null;
      if (requiresReceipt && receiptFile) {
        receiptPath = await uploadReceipt();
      }
      await handleAlumniRegister({ receipt_file_path: receiptPath, extra_data: buildExtraData() });
    } catch (error) {
      console.error('Receipt upload error:', error);
      setErrors({ payment: 'Kayıt sırasında bir hata oluştu. Lütfen tekrar deneyin.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterClick = () => {
    // Misafirler ve kontenjanı dolan etkinlikler için bilgilendirme modali göster
    if (!user || isEventFull) {
      setShowRegistrationNotice(true);
      return;
    }

    // Dekont zorunlu veya özel alanlı etkinlikte önce ek bilgi/ödeme adımı gösterilir
    if (requiresReceipt || hasCustomFields) {
      setShowPaymentStep(true);
      return;
    }

    handleAlumniRegister();
  };

  const handleNoticeContinue = () => {
    setShowRegistrationNotice(false);

    if (user) {
      // Üye: dekont zorunluysa veya özel alan varsa ek bilgi adımına, değilse doğrudan kayda
      // (kontenjan doluysa yedek listeye düşer)
      if (requiresReceipt || hasCustomFields) {
        setShowPaymentStep(true);
        return;
      }
      handleAlumniRegister();
      return;
    }

    // Misafir: kayıt formunu aç
    setShowRegistrationForm(true);
  };

  // Özel alan inputları (misafir formu ve üye adımında ortak)
  const renderCustomFieldInputs = () => (
    customFields.length > 0 && (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
        {customFields.map((field) => (
          <div key={field.id}>
            <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">
              {field.label} {field.required && '*'}
            </label>
            <input
              type="text"
              inputMode={field.type === 'number' ? 'numeric' : undefined}
              value={customValues[field.id] ?? ''}
              onChange={(e) => {
                const value = field.type === 'number'
                  ? e.target.value.replace(/[^0-9]/g, '')
                  : e.target.value;
                handleCustomFieldChange(field, value);
              }}
              className={`w-full px-4 py-2 sm:py-2.5 border-2 rounded-xl focus:outline-none transition-colors text-sm sm:text-base ${
                errors[`custom_${field.id}`] ? 'border-red-300 focus:border-red-500' : 'border-gray-200 focus:border-[#E30613]'
              }`}
              placeholder={field.label}
            />
            {errors[`custom_${field.id}`] && (
              <p className="mt-1 text-xs sm:text-sm text-red-600">{errors[`custom_${field.id}`]}</p>
            )}
          </div>
        ))}
      </div>
    )
  );

  const categoryInfo = getCategoryInfo(event.category);
  const typeInfo = getTypeInfo(event.type);
  const CategoryIcon = categoryInfo.icon;
  const TypeIcon = typeInfo.icon;

  const parseEventDateParts = (dateString) => {
    if (!dateString) return null;

    try {
      const [datePart, timePart = ''] = String(dateString).split('T');
      const [year, month, day] = datePart.split('-').map(Number);

      if (!year || !month || !day) return null;

      return {
        date: new Date(year, month - 1, day),
        time: timePart.slice(0, 5)
      };
    } catch (error) {
      console.error('Event date parse error:', error);
      return null;
    }
  };

  // Keep event wall-clock time as entered in admin panel; do not shift by browser timezone.
  const formatEventDateTime = (dateString) => {
    const parts = parseEventDateParts(dateString);
    if (!parts) return 'Tarih bilgisi yok';

    return `${format(parts.date, 'dd MMMM yyyy', { locale: tr })}${parts.time ? `, ${parts.time}` : ''}`;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-2 sm:p-4">
      <div className="bg-white rounded-2xl max-w-7xl w-full max-h-[95dvh] sm:max-h-[90dvh] overflow-y-auto lg:overflow-hidden shadow-2xl">
        
        {/*
          Mobilde: görsel tam genişlikte doğal yükseklikte, modal birlikte kayar.
          Masaüstünde: iki sütunlu grid, sol panel sabit yükseklik.
        */}
        <div className="flex flex-col lg:grid lg:grid-cols-2 lg:max-h-[90dvh] lg:h-[85dvh] lg:overflow-hidden">
          
          {/* Görsel — mobilde w-full h-auto (boşluk yok), masaüstünde contain + blur */}
          <div className="relative w-full shrink-0 bg-gray-900 lg:h-full lg:overflow-hidden rounded-t-2xl lg:rounded-l-2xl lg:rounded-t-none">
            {event.image_url ? (
              <>
                <img
                  src={event.image_url}
                  alt=""
                  aria-hidden="true"
                  className="hidden lg:block absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-50"
                />
                <img
                  src={event.image_url}
                  alt={event.title}
                  className="w-full h-auto block lg:absolute lg:inset-0 lg:h-full lg:object-contain"
                />
              </>
            ) : (
              <div className={`w-full min-h-[200px] lg:h-full bg-gradient-to-br ${categoryInfo.color} flex items-center justify-center`}>
                <div className="text-center text-white">
                  <CategoryIcon className="w-16 h-16 sm:w-24 sm:h-24 lg:w-32 lg:h-32 mx-auto mb-4 sm:mb-6 opacity-90" />
                  <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold mb-2">{categoryInfo.label}</h2>
                  <p className="text-white/80 text-sm sm:text-base lg:text-lg">{typeInfo.label} Etkinliği</p>
                </div>
              </div>
            )}
          </div>

          {/* Right Side - Content */}
          <div className="flex flex-col lg:min-h-0 lg:flex-1 lg:overflow-hidden">
            
            {/* Header with close button */}
            <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-100">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900">Etkinlik Detayları</h2>
              <div className="flex items-center gap-2">
                <ShareMenu
                  title={event.title}
                  text={buildEventShareText(event)}
                  url={getEventShareUrl(event)}
                />
                <button
                  onClick={onClose}
                  className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <X className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Content — mobilde modal kayar, masaüstünde panel kayar */}
            <div className="flex-1 lg:overflow-y-auto lg:min-h-0">
              {showPaymentStep ? (
                /* Üye Ek Bilgi / Ödeme Adımı - özel alanlı veya dekont zorunlu etkinlikler */
                <div className="p-4 sm:p-6">
                  <div className="max-w-2xl mx-auto">
                    <div className="text-center mb-4 sm:mb-6">
                      <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-2">
                        {requiresReceipt ? 'Ödeme ve Dekont' : 'Kayıt Bilgileri'}
                      </h2>
                      <p className="text-gray-600 text-xs sm:text-sm">
                        <strong>{event.title}</strong> etkinliğine kaydınızın tamamlanması için{' '}
                        {requiresReceipt
                          ? 'aşağıdaki bilgileri doldurup ödeme dekontunuzu yükleyiniz.'
                          : 'aşağıdaki bilgileri doldurunuz.'}
                      </p>
                    </div>

                    {hasCustomFields && (
                      <div className="mb-4 sm:mb-5">
                        {renderCustomFieldInputs()}
                      </div>
                    )}

                    {requiresReceipt && (
                      <EventPaymentSection
                        event={event}
                        selectedFile={receiptFile}
                        onFileSelect={(file) => {
                          setReceiptFile(file);
                          if (errors.payment) setErrors((prev) => ({ ...prev, payment: '' }));
                        }}
                      />
                    )}

                    {errors.payment && (
                      <div className="mt-3 p-3 bg-red-100 border border-red-300 rounded-lg">
                        <p className="text-sm text-red-600">{errors.payment}</p>
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row items-center justify-between pt-5 gap-3 sm:gap-0">
                      <button
                        type="button"
                        onClick={() => {
                          setShowPaymentStep(false);
                          setErrors({});
                        }}
                        className="text-gray-600 hover:text-gray-800 font-medium flex items-center text-sm sm:text-base"
                      >
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Geri Dön
                      </button>
                      <button
                        type="button"
                        onClick={handleMemberPaymentSubmit}
                        disabled={isSubmitting}
                        className="w-full sm:w-auto bg-[#E30613] text-white py-2.5 px-6 rounded-xl font-semibold hover:bg-red-700 transition-all duration-200 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
                      >
                        {isSubmitting
                          ? 'Yükleniyor...'
                          : requiresReceipt ? 'Dekontu Yükle ve Kaydı Tamamla' : 'Kaydı Tamamla'}
                      </button>
                    </div>
                  </div>
                </div>
              ) : !showRegistrationForm ? (
                /* Event Details View */
                <div className="p-4 sm:p-6">
                  {/* Event Description */}
                  <div className="mb-5 sm:mb-6">
                    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                      Etkinlik Hakkında
                    </h3>
                    <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                      {event.description}
                    </p>
                  </div>

                  {/* Registration Status */}
                  <div className="mb-5 sm:mb-6">
                    {isRegistered ? (
                      <div className="flex items-start gap-3 p-3 rounded-lg bg-green-50 border border-green-100">
                        <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <p className="text-sm font-medium text-green-900">Kayıt Tamamlandı</p>
                          <p className="text-xs text-green-700 mt-0.5">Bu etkinliğe başarıyla kaydoldunuz.</p>
                          <button
                            onClick={() => onUnregister(event.id)}
                            className="mt-2 text-xs font-medium text-red-600 hover:text-red-700 transition-colors"
                          >
                            Kaydı iptal et
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 border border-gray-200">
                        <Info className="w-5 h-5 text-[#E30613] flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900">Henüz kaydınız oluşmamıştır</p>
                          <p className="text-xs text-gray-600 mt-0.5">
                            {isPastEvent ? 'Bu etkinlik geçmişte kalmıştır.' :
                             registrationDeadlinePassed ? 'Kayıt süresi sona ermiştir.' :
                             isEventFull && !waitlistEnabled ? 'Etkinlik kapasitesi dolmuştur.' :
                             isEventFull ? 'Kontenjan dolmuştur; kaydınız yedek listede tutulacak ve boşluk oluştuğunda size bilgi verilecektir.' :
                             !user && event.type !== 'public' ? 'Kayıt olmak için üye girişi yapmalısınız.' :
                             'Aşağıdaki butonu kullanarak kayıt olabilirsiniz.'}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Event Stats - Minimal */}
                  <div className="border-t border-gray-100 pt-4 mb-1">
                    <div className={`grid gap-3 ${showAttendeeCount ? 'grid-cols-3' : 'grid-cols-2'}`}>
                      {showAttendeeCount && (
                        <div>
                          <p className="text-xs text-gray-500">Kayıtlı</p>
                          <p className="text-sm font-semibold text-gray-900 mt-0.5">
                            {registeredCount}
                            {capacity ? ` / ${capacity}` : ''}
                          </p>
                        </div>
                      )}
                      <div>
                        <p className="text-xs text-gray-500">Kategori</p>
                        <p className="text-sm font-semibold text-gray-900 mt-0.5">{categoryInfo.label}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Tür</p>
                        <p className="text-sm font-semibold text-gray-900 mt-0.5">{typeInfo.label}</p>
                      </div>
                    </div>
                  </div>

                  {/* Title & Meta */}
                  <div className="mt-5 pt-5 border-t border-gray-100">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium ${typeInfo.color}`}>
                        <TypeIcon className="w-3 h-3 mr-1" />
                        {typeInfo.label}
                      </span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-gray-100 text-gray-600">
                        <CategoryIcon className="w-3 h-3 mr-1" />
                        {categoryInfo.label}
                      </span>
                    </div>
                    <h1 className="text-base sm:text-lg font-semibold text-gray-900 mb-2 leading-snug">{event.title}</h1>
                    <div className="space-y-1.5 text-sm text-gray-600">
                      <div className="flex items-center">
                        <Calendar className="w-4 h-4 mr-2 text-gray-400 flex-shrink-0" />
                        <span>{formatEventDateTime(event.start_date)}</span>
                      </div>
                      <div className="flex items-center">
                        <MapPin className="w-4 h-4 mr-2 text-gray-400 flex-shrink-0" />
                        <span>{locationText}</span>
                      </div>
                      {showAttendeeCount && event.registration_required && (
                        <div className="flex items-center">
                          <Users className="w-4 h-4 mr-2 text-gray-400 flex-shrink-0" />
                          <span>
                            {registeredCount} kişi kayıtlı
                            {capacity && ` / ${capacity}`}
                            {waitlistCount > 0 && (
                              <span className="text-orange-600"> (+{waitlistCount} yedek)</span>
                            )}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                /* Registration Form View */
                (!user && event.type === 'public' && showRegistrationForm) && (
                  <div className="p-4 sm:p-6">
                    <div className="max-w-2xl mx-auto">
                      <div className="text-center mb-4 sm:mb-6">
                        <div className="inline-flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 bg-red-50 rounded-full mb-3">
                          <User className="w-5 h-5 sm:w-6 sm:h-6 text-[#E30613]" />
                        </div>
                        <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-2">Etkinlik Kaydı</h2>
                        <p className="text-gray-600 text-xs sm:text-sm">
                          <strong>{event.title}</strong> etkinliğine katılmak için lütfen bilgilerinizi doldurun.
                        </p>
                      </div>

                      <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                          <div>
                            <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">
                              Ad Soyad *
                            </label>
                            <div className="relative">
                              <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 sm:w-5 sm:h-5" />
                              <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                className={`w-full pl-9 sm:pl-10 pr-4 py-2 sm:py-2.5 border-2 rounded-xl focus:outline-none transition-colors text-sm sm:text-base ${
                                  errors.name ? 'border-red-300 focus:border-red-500' : 'border-gray-200 focus:border-[#E30613]'
                                }`}
                                placeholder="Adınız ve soyadınız"
                              />
                            </div>
                            {errors.name && <p className="mt-1 text-xs sm:text-sm text-red-600">{errors.name}</p>}
                          </div>

                          <div>
                            <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">
                              E-posta *
                            </label>
                            <div className="relative">
                              <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 sm:w-5 sm:h-5" />
                              <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                className={`w-full pl-9 sm:pl-10 pr-4 py-2 sm:py-2.5 border-2 rounded-xl focus:outline-none transition-colors text-sm sm:text-base ${
                                  errors.email ? 'border-red-300 focus:border-red-500' : 'border-gray-200 focus:border-[#E30613]'
                                }`}
                                placeholder="ornek@email.com"
                              />
                            </div>
                            {errors.email && <p className="mt-1 text-xs sm:text-sm text-red-600">{errors.email}</p>}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                          <div>
                            <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">
                              Telefon *
                            </label>
                            <div className="relative">
                              <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 sm:w-5 sm:h-5" />
                              <input
                                type="tel"
                                name="phone"
                                value={formData.phone}
                                onChange={handleChange}
                                className={`w-full pl-9 sm:pl-10 pr-4 py-2 sm:py-2.5 border-2 rounded-xl focus:outline-none transition-colors text-sm sm:text-base ${
                                  errors.phone ? 'border-red-300 focus:border-red-500' : 'border-gray-200 focus:border-[#E30613]'
                                }`}
                                placeholder="0555 555 55 55"
                              />
                            </div>
                            {errors.phone && <p className="mt-1 text-xs sm:text-sm text-red-600">{errors.phone}</p>}
                          </div>

                          <div>
                            <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">
                              Organizasyon
                            </label>
                            <div className="relative">
                              <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 sm:w-5 sm:h-5" />
                              <input
                                type="text"
                                name="organization"
                                value={formData.organization}
                                onChange={handleChange}
                                className="w-full pl-9 sm:pl-10 pr-4 py-2 sm:py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-[#E30613] transition-colors text-sm sm:text-base"
                                placeholder="Çalıştığınız kurum"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Etkinliğe özel ek alanlar (ör. TC Kimlik No) */}
                        {renderCustomFieldInputs()}

                        <div>
                          <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">
                            Notlar
                          </label>
                          <textarea
                            name="notes"
                            value={formData.notes}
                            onChange={handleChange}
                            className="w-full px-4 py-2 sm:py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-[#E30613] transition-colors text-sm sm:text-base"
                            rows="3"
                            placeholder="Eklemek istediğiniz notlar..."
                          />
                        </div>

                        {/* Dekont zorunlu etkinlikte ödeme bilgileri + dekont yükleme */}
                        {requiresReceipt && (
                          <div className="pt-2 border-t border-gray-100">
                            <EventPaymentSection
                              event={event}
                              selectedFile={receiptFile}
                              onFileSelect={(file) => {
                                setReceiptFile(file);
                                if (errors.submit) setErrors({});
                              }}
                            />
                          </div>
                        )}

                        {errors.submit && (
                          <div className="p-3 bg-red-100 border border-red-300 rounded-lg">
                            <p className="text-sm text-red-600">{errors.submit}</p>
                          </div>
                        )}

                        <div className="flex flex-col sm:flex-row items-center justify-between pt-4 gap-3 sm:gap-0">
                          <button
                            type="button"
                            onClick={() => setShowRegistrationForm(false)}
                            className="text-gray-600 hover:text-gray-800 font-medium flex items-center text-sm sm:text-base"
                          >
                            <ArrowLeft className="w-4 h-4 mr-2" />
                            Geri Dön
                          </button>
                          <button
                            type="submit"
                            disabled={isSubmitting}
                            className="w-full sm:w-auto bg-[#E30613] text-white py-2.5 sm:py-2.5 px-6 rounded-xl font-semibold hover:bg-red-700 transition-all duration-200 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
                          >
                            {isSubmitting ? 'Kaydediliyor...' : 'Kaydı Tamamla'}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )
              )}
            </div>

            {/* Bottom Right Action - Register Button */}
            {!showRegistrationForm && !showPaymentStep && (
              <div className="sticky bottom-0 bg-white p-3 sm:p-4 border-t border-gray-100">
                {isBrandApplicationEvent ? (
                  canApplyPopup ? (
                    user ? (
                      <Link
                        to="/bilgili-markalar/pop-up-basvur"
                        onClick={onClose}
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 sm:py-3 px-4 sm:px-6 rounded-xl text-white font-semibold shadow-sm transition-all duration-200 text-sm sm:text-base bg-[#E30613] hover:bg-red-700"
                      >
                        Pop-up Marka Başvurusu Yap
                      </Link>
                    ) : (
                      <Link
                        to="/login"
                        onClick={onClose}
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 sm:py-3 px-4 sm:px-6 rounded-xl text-white font-semibold shadow-sm transition-all duration-200 text-sm sm:text-base bg-[#E30613] hover:bg-red-700"
                      >
                        Giriş Yaparak Başvurun
                      </Link>
                    )
                  ) : (
                    <button
                      disabled
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 sm:py-3 px-4 sm:px-6 rounded-xl font-semibold bg-gray-100 text-gray-400 cursor-not-allowed text-sm sm:text-base"
                    >
                      Başvuru Süresi Doldu
                    </button>
                  )
                ) : canRegister ? (
                  <button
                    onClick={handleRegisterClick}
                    className={`w-full inline-flex items-center justify-center gap-2 py-2.5 sm:py-3 px-4 sm:px-6 rounded-xl text-white font-semibold shadow-sm transition-all duration-200 text-sm sm:text-base ${
                      isEventFull
                        ? 'bg-gray-800 hover:bg-gray-900'
                        : 'bg-[#E30613] hover:bg-red-700'
                    }`}
                  >
                    {(!user && event.type !== 'public') ? 'Giriş Yaparak Kayıt Olun' :
                     isEventFull ? 'Yedek Listeye Yazıl' : '🎟️ Kayıt Ol'}
                  </button>
                ) : (
                  <button
                    disabled
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 sm:py-3 px-4 sm:px-6 rounded-xl font-semibold bg-gray-100 text-gray-400 cursor-not-allowed text-sm sm:text-base"
                  >
                    {isEventFull && !waitlistEnabled ? 'Kontenjan Dolu' : 'Kayıt Kapalı'}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {showRegistrationNotice && (
        <RegistrationNoticeModal
          event={event}
          isFull={isEventFull}
          isLoggedIn={!!user}
          onClose={() => setShowRegistrationNotice(false)}
          onContinue={handleNoticeContinue}
          zIndexClass="z-[60]"
        />
      )}
    </div>
  );
};

export default EventDetailModal;
