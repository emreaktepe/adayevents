import React, { useState } from 'react';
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
  Share2,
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

const EventDetailModal = ({ event, isRegistered, onClose, onRegister, onUnregister, initialShowRegistrationForm = false }) => {
  const { user, userRole } = useAuthStore();
  const [showRegistrationForm, setShowRegistrationForm] = useState(initialShowRegistrationForm);
  const [showRegistrationNotice, setShowRegistrationNotice] = useState(false);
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

  const isEventFull = event.max_attendees && event.event_registrations?.length >= event.max_attendees;
  const isPastEvent = new Date(event.start_date) < new Date();
  const registrationDeadlinePassed = event.registration_deadline && 
    new Date(event.registration_deadline) < new Date();

  const canRegister = !isPastEvent && !isEventFull && !registrationDeadlinePassed && 
    !isRegistered && event.registration_required;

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
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      await onRegister(event.id, formData);
      setShowRegistrationForm(false);
      onClose();
    } catch (error) {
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

  const handleAlumniRegister = async () => {
    await onRegister(event.id, {});
    onClose();
  };

  const handleRegisterClick = () => {
    if (!user) {
      setShowRegistrationNotice(true);
      return;
    }

    if (userRole === 'alumni') {
      handleAlumniRegister();
      return;
    }

    setShowRegistrationNotice(true);
  };

  const handleGuestRegistrationContinue = () => {
    setShowRegistrationNotice(false);
    setShowRegistrationForm(true);
  };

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
      <div className="bg-white rounded-2xl max-w-7xl w-full max-h-[95vh] sm:max-h-[90vh] overflow-hidden shadow-2xl">
        
        {/* Responsive Layout - Single column on mobile, two columns on desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-2 h-[95vh] sm:h-[90vh]">
          
          {/* Left Side - Visual/Hero */}
          <div className="relative overflow-hidden rounded-t-2xl lg:rounded-l-2xl lg:rounded-t-none bg-gray-900">
            {event.image_url ? (
              <img
                src={event.image_url}
                alt={event.title}
                className="w-full h-full object-contain"
              />
            ) : (
              <div className={`w-full h-full bg-gradient-to-br ${categoryInfo.color} flex items-center justify-center`}>
                <div className="text-center text-white">
                  <CategoryIcon className="w-16 h-16 sm:w-24 sm:h-24 lg:w-32 lg:h-32 mx-auto mb-4 sm:mb-6 opacity-90" />
                  <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold mb-2">{categoryInfo.label}</h2>
                  <p className="text-white/80 text-sm sm:text-base lg:text-lg">{typeInfo.label} Etkinliği</p>
                </div>
              </div>
            )}
            
            {/* Gradient Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
            
            {/* Left side now only displays visuals; text overlays moved to right panel */}
          </div>

          {/* Right Side - Content */}
          <div className="flex flex-col">
            
            {/* Header with close button */}
            <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-100">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900">Etkinlik Detayları</h2>
              <div className="flex items-center gap-2">
                <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors">
                  <Share2 className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  onClick={onClose}
                  className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <X className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto">
              {!showRegistrationForm ? (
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
                      <div className="flex items-start gap-3 p-3 rounded-lg bg-blue-50 border border-blue-100">
                        <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <p className="text-sm font-medium text-blue-900">Henüz kaydınız oluşmamıştır</p>
                          <p className="text-xs text-blue-700 mt-0.5">
                            {isPastEvent ? 'Bu etkinlik geçmişte kalmıştır.' :
                             isEventFull ? 'Etkinlik kapasitesi dolmuştur.' :
                             registrationDeadlinePassed ? 'Kayıt süresi sona ermiştir.' :
                             !user && event.type !== 'public' ? 'Kayıt olmak için üye girişi yapmalısınız.' :
                             'Aşağıdaki butonu kullanarak kayıt olabilirsiniz.'}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Event Stats - Minimal */}
                  <div className="border-t border-gray-100 pt-4 mb-1">
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <p className="text-xs text-gray-500">Kayıtlı</p>
                        <p className="text-sm font-semibold text-gray-900 mt-0.5">{event.event_registrations?.length || 0}</p>
                      </div>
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
                        <span>
                          {typeof event.location === 'string' ? event.location :
                           typeof event.location === 'object' && event.location?.address ? event.location.address :
                           'Konum bilgisi yok'}
                        </span>
                      </div>
                      {event.registration_required && (
                        <div className="flex items-center">
                          <Users className="w-4 h-4 mr-2 text-gray-400 flex-shrink-0" />
                          <span>
                            {event.event_registrations?.length || 0} kişi kayıtlı
                            {event.max_attendees && ` / ${event.max_attendees}`}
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
                        <div className="inline-flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 rounded-full mb-3">
                          <User className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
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
                                  errors.name ? 'border-red-300 focus:border-red-500' : 'border-gray-200 focus:border-blue-500'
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
                                  errors.email ? 'border-red-300 focus:border-red-500' : 'border-gray-200 focus:border-blue-500'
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
                                  errors.phone ? 'border-red-300 focus:border-red-500' : 'border-gray-200 focus:border-blue-500'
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
                                className="w-full pl-9 sm:pl-10 pr-4 py-2 sm:py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 transition-colors text-sm sm:text-base"
                                placeholder="Çalıştığınız kurum"
                              />
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">
                            Notlar
                          </label>
                          <textarea
                            name="notes"
                            value={formData.notes}
                            onChange={handleChange}
                            className="w-full px-4 py-2 sm:py-2.5 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 transition-colors text-sm sm:text-base"
                            rows="3"
                            placeholder="Eklemek istediğiniz notlar..."
                          />
                        </div>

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
                            className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-purple-600 text-white py-2.5 sm:py-2.5 px-6 rounded-xl font-semibold hover:from-blue-700 hover:to-purple-700 transition-all duration-200 transform hover:scale-105 shadow-lg hover:shadow-xl text-sm sm:text-base"
                          >
                            Kaydı Tamamla
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )
              )}
            </div>

            {/* Bottom Right Action - Register Button */}
            {!showRegistrationForm && (
              <div className="sticky bottom-0 bg-white p-3 sm:p-4 border-t border-gray-100">
                {canRegister ? (
                  <button
                    onClick={handleRegisterClick}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 sm:py-3 px-4 sm:px-6 rounded-xl text-white font-semibold bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-lg transition-all duration-200 text-sm sm:text-base"
                  >
                    {(!user && event.type !== 'public') ? 'Giriş Yaparak Kayıt Olun' : '🎟️ Kayıt Ol'}
                  </button>
                ) : (
                  <button
                    disabled
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 sm:py-3 px-4 sm:px-6 rounded-xl font-semibold bg-gray-100 text-gray-400 cursor-not-allowed text-sm sm:text-base"
                  >
                    Kayıt Kapalı
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {showRegistrationNotice && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50">
                  <Info className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-gray-900">
                    {event.type !== 'public' ? 'Üyelik Gerekli' : 'Kayıt Bilgilendirmesi'}
                  </h3>
                  <p className="mt-1 text-xs text-gray-500">{event.title}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowRegistrationNotice(false)}
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                aria-label="Kapat"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {event.type !== 'public' ? (
              <>
                <p className="text-sm leading-6 text-gray-600">
                  {event.type === 'members_only'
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
                  Bu etkinlik herkese açıktır. Kayıt formunda ad soyad, e-posta ve telefon bilgilerinizi paylaşarak misafir kaydınızı tamamlayabilirsiniz.
                </p>
                <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setShowRegistrationNotice(false)}
                    className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="button"
                    onClick={handleGuestRegistrationContinue}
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

export default EventDetailModal;
