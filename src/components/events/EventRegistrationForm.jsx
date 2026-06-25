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
  X
} from 'lucide-react';

const EventDetailModal = ({ event, isRegistered, onClose, onRegister }) => {
  const [showRegistrationForm, setShowRegistrationForm] = useState(false);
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

  const getCategoryLabel = (category) => {
    const labels = {
      networking: 'Networking',
      career: 'Kariyer',
      academic: 'Akademik',
      social: 'Sosyal',
      sports: 'Spor'
    };
    return labels[category] || category;
  };

  const getTypeLabel = (type) => {
    const labels = {
      public: 'Herkese Açık',
      members_only: 'Sadece Üyeler',
      private: 'Özel Davet'
    };
    return labels[type] || type;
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
  const formatEventDate = (dateString) => {
    const parts = parseEventDateParts(dateString);
    if (!parts) return 'Tarih bilgisi yok';

    return format(parts.date, 'dd MMMM yyyy', { locale: tr });
  };

  const formatEventTime = (dateString) => {
    const parts = parseEventDateParts(dateString);
    return parts?.time || '--:--';
  };

  const formatRegistrationDeadline = (dateString) => {
    const parts = parseEventDateParts(dateString);
    if (!parts) return 'Tarih bilgisi yok';

    return `${format(parts.date, 'dd MMMM yyyy', { locale: tr })} ${parts.time || ''}`.trim();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90dvh] overflow-y-auto">
        {/* Header - görselin tamamı görünür: contain + blurlu dolgu arkaplanı */}
        <div className="relative aspect-video w-full overflow-hidden bg-gray-900">
          {event.image_url && (
            <>
              <img
                src={event.image_url}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-50"
              />
              <img
                src={event.image_url}
                alt={event.title}
                className="absolute inset-0 w-full h-full object-contain"
              />
            </>
          )}
          <div className="absolute inset-0 bg-black bg-opacity-40" />
          
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 bg-white bg-opacity-20 rounded-full text-white hover:bg-opacity-30 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>

          {/* Event Title Overlay */}
          <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 bg-white bg-opacity-20 rounded-full text-sm font-medium">
                {getCategoryLabel(event.category)}
              </span>
              <span className="px-3 py-1 bg-white bg-opacity-20 rounded-full text-sm font-medium">
                {getTypeLabel(event.type)}
              </span>
            </div>
            <h1 className="text-3xl font-bold mb-2">{event.title}</h1>
            {isRegistered && (
              <div className="flex items-center text-green-300">
                <CheckCircle className="w-5 h-5 mr-2" />
                Bu etkinliğe kayıtlısınız
              </div>
            )}
          </div>
        </div>

        <div className="p-6">
          {!showRegistrationForm ? (
            /* Event Details View */
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Main Content */}
              <div className="lg:col-span-2 space-y-6">
                {/* Event Info */}
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">Etkinlik Bilgileri</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center text-gray-600">
                      <Calendar className="w-5 h-5 mr-3 text-blue-500" />
                      <div>
                        <div className="font-medium">Tarih</div>
                        <div className="text-sm">
                          {formatEventDate(event.start_date)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center text-gray-600">
                      <Clock className="w-5 h-5 mr-3 text-blue-500" />
                      <div>
                        <div className="font-medium">Saat</div>
                        <div className="text-sm">
                          {formatEventTime(event.start_date)}
                          {event.end_date && ` - ${formatEventTime(event.end_date)}`}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center text-gray-600">
                      <MapPin className="w-5 h-5 mr-3 text-blue-500" />
                      <div>
                        <div className="font-medium">Konum</div>
                        <div className="text-sm">{event.location}</div>
                        {event.venue && <div className="text-xs text-gray-500">{event.venue}</div>}
                      </div>
                    </div>

                    {event.registration_required && (
                      <div className="flex items-center text-gray-600">
                        <Users className="w-5 h-5 mr-3 text-blue-500" />
                        <div>
                          <div className="font-medium">Katılımcılar</div>
                          <div className="text-sm">
                            {event.event_registrations?.length || 0} kişi kayıtlı
                            {event.max_attendees && ` / ${event.max_attendees} kişi`}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Event Description */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Etkinlik Açıklaması</h3>
                  <p className="text-gray-600 leading-relaxed">{event.description}</p>
                </div>

                {/* Event Content */}
                {event.content && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">Detaylı Bilgi</h3>
                    <div className="text-gray-600 leading-relaxed whitespace-pre-wrap">
                      {event.content}
                    </div>
                  </div>
                )}
              </div>

              {/* Sidebar */}
              <div className="space-y-6">
                {/* Registration Info */}
                <div className="bg-gray-50 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Kayıt Bilgileri</h3>
                  
                  {event.registration_deadline && (
                    <div className="mb-4">
                      <div className="text-sm font-medium text-gray-700">Kayıt Son Tarihi</div>
                      <div className="text-sm text-gray-600">
                        {formatRegistrationDeadline(event.registration_deadline)}
                      </div>
                    </div>
                  )}

                  {/* Registration Status */}
                  <div className="space-y-3">
                    {isRegistered ? (
                      <div className="flex items-center p-3 bg-green-100 text-green-700 rounded-md">
                        <CheckCircle className="w-5 h-5 mr-2" />
                        Bu etkinliğe kayıtlısınız
                      </div>
                    ) : canRegister ? (
                      <button
                        onClick={() => setShowRegistrationForm(true)}
                        className="w-full bg-[#E30613] text-white px-4 py-3 rounded-md hover:bg-red-700 transition-colors font-medium"
                      >
                        Etkinliğe Kayıt Ol
                      </button>
                    ) : (
                      <div className="flex items-center p-3 bg-gray-100 text-gray-600 rounded-md">
                        <XCircle className="w-5 h-5 mr-2" />
                        {isPastEvent ? 'Etkinlik sona erdi' :
                         isEventFull ? 'Kontenjan dolu' :
                         registrationDeadlinePassed ? 'Kayıt süresi doldu' : 'Kayıt kapalı'}
                      </div>
                    )}
                  </div>
                </div>

                {/* Event Creator */}
                {event.created_by && (
                  <div className="bg-gray-50 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">Organizatör</h3>
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-medium">
                        {event.created_by.first_name?.[0]}{event.created_by.last_name?.[0]}
                      </div>
                      <div className="ml-3">
                        <div className="font-medium text-gray-900">
                          {event.created_by.first_name} {event.created_by.last_name}
                        </div>
                        <div className="text-sm text-gray-600">Etkinlik Organizatörü</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Registration Form */
            <div className="max-w-2xl mx-auto">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-semibold text-gray-900">
                  {event.title} - Kayıt Formu
                </h2>
                <button
                  onClick={() => setShowRegistrationForm(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
        {/* Name Field */}
        <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                    <User className="w-4 h-4 inline mr-1" />
                    Ad Soyad *
          </label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
                    className={`w-full px-4 py-3 border rounded-md focus:ring-blue-500 focus:border-blue-500 ${
              errors.name ? 'border-red-500' : 'border-gray-300'
            }`}
                    placeholder="Adınızı ve soyadınızı girin"
          />
          {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
        </div>

        {/* Email Field */}
        <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                    <Mail className="w-4 h-4 inline mr-1" />
                    E-posta Adresi *
          </label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
                    className={`w-full px-4 py-3 border rounded-md focus:ring-blue-500 focus:border-blue-500 ${
              errors.email ? 'border-red-500' : 'border-gray-300'
            }`}
                    placeholder="ornek@email.com"
          />
          {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
        </div>

        {/* Phone Field */}
        <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">
                    <Phone className="w-4 h-4 inline mr-1" />
                    Telefon Numarası *
          </label>
          <input
            type="tel"
            id="phone"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
                    className={`w-full px-4 py-3 border rounded-md focus:ring-blue-500 focus:border-blue-500 ${
              errors.phone ? 'border-red-500' : 'border-gray-300'
            }`}
                    placeholder="+90 5XX XXX XX XX"
          />
          {errors.phone && <p className="mt-1 text-sm text-red-600">{errors.phone}</p>}
        </div>

        {/* Organization Field */}
        <div>
                  <label htmlFor="organization" className="block text-sm font-medium text-gray-700 mb-2">
                    <Building className="w-4 h-4 inline mr-1" />
                    Kurum/Şirket
          </label>
          <input
            type="text"
            id="organization"
            name="organization"
            value={formData.organization}
            onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Çalıştığınız kurum veya şirket"
          />
        </div>

        {/* Dietary Restrictions Field */}
        <div>
                  <label htmlFor="dietary_restrictions" className="block text-sm font-medium text-gray-700 mb-2">
                    Diyet Kısıtlamaları
          </label>
          <textarea
            id="dietary_restrictions"
            name="dietary_restrictions"
            value={formData.dietary_restrictions}
            onChange={handleChange}
                    rows="3"
                    className="w-full px-4 py-3 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Varsa diyet kısıtlamalarınızı belirtin..."
          />
        </div>

        {/* Additional Notes Field */}
        <div>
                  <label htmlFor="additional_notes" className="block text-sm font-medium text-gray-700 mb-2">
                    <FileText className="w-4 h-4 inline mr-1" />
                    Ek Notlar
          </label>
          <textarea
            id="additional_notes"
            name="additional_notes"
            value={formData.additional_notes}
            onChange={handleChange}
                    rows="4"
                    className="w-full px-4 py-3 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Paylaşmak istediğiniz ek bilgiler..."
          />
        </div>

        {/* Error Message */}
        {errors.submit && (
                  <div className="p-3 bg-red-100 border border-red-300 rounded-md">
          <p className="text-sm text-red-600">{errors.submit}</p>
                  </div>
        )}

        {/* Form Actions */}
                <div className="flex gap-4 pt-6">
          <button
            type="submit"
            disabled={isSubmitting}
                    className="flex-1 bg-[#E30613] text-white px-6 py-3 rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
                    {isSubmitting ? 'Kayıt işlemi...' : 'Etkinliğe Kayıt Ol'}
          </button>
          <button
            type="button"
                    onClick={() => setShowRegistrationForm(false)}
                    className="flex-1 bg-gray-100 text-gray-700 px-6 py-3 rounded-md hover:bg-gray-200 font-medium"
          >
                    İptal
          </button>
        </div>
      </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Backward compatibility - keep old name as alias
const EventRegistrationForm = EventDetailModal;

export default EventDetailModal;
export { EventRegistrationForm };
