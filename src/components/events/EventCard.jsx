import React from 'react';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { Calendar, Clock, MapPin, Users, CheckCircle, XCircle, Star, Building, Tag, Store } from 'lucide-react';
import { getEventLocationText } from '../../utils/eventDisplay';

const CATEGORY_GRADIENTS = {
  networking: 'from-[#E30613] to-orange-500',
  career: 'from-blue-600 to-indigo-500',
  academic: 'from-violet-600 to-purple-500',
  social: 'from-pink-500 to-rose-400',
  sports: 'from-emerald-600 to-teal-500',
  technology: 'from-slate-700 to-gray-600',
  business: 'from-amber-600 to-yellow-500',
};

const EventCard = ({ event, isRegistered, onRegister, onViewDetails, onUnregister, compact = false, variant = 'default' }) => {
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
  const isPastEvent = new Date(event.start_date || event.date) < new Date();
  const registrationDeadlinePassed = event.registration_deadline &&
    new Date(event.registration_deadline) < new Date();
  const fillPercent = capacity ? Math.min(100, Math.round((registeredCount / capacity) * 100)) : 0;
  const isAlmostFull = capacity && fillPercent >= 80 && !isEventFull;

  const canRegister = !isPastEvent && !registrationDeadlinePassed &&
    !isRegistered && event.registration_required &&
    (!isEventFull || waitlistEnabled);

  const getStatusColor = () => {
    if (isPastEvent) return 'bg-white/90 text-gray-600 backdrop-blur-sm';
    if (isEventFull) return 'bg-white/90 text-gray-700 backdrop-blur-sm';
    if (registrationDeadlinePassed) return 'bg-white/90 text-gray-600 backdrop-blur-sm';
    return 'bg-white/90 text-[#E30613] backdrop-blur-sm';
  };

  const getStatusText = () => {
    if (isPastEvent) return 'Geçmiş Etkinlik';
    if (isEventFull) return waitlistEnabled ? 'Kontenjan Dolu - Yedek Liste' : 'Kontenjan Dolu';
    if (registrationDeadlinePassed) return 'Kayıt Süresi Doldu';
    return 'Kayıt Açık';
  };

  const getCategoryLabel = (category) => {
    const labels = {
      networking: 'Networking',
      career: 'Kariyer',
      academic: 'Akademik',
      social: 'Sosyal',
      sports: 'Spor',
      technology: 'Teknoloji',
      business: 'İş Dünyası'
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

  const formatPrice = (price) => {
    if (!price || price === 0) return 'Ücretsiz';
    return `${price}₺`;
  };

  const parseTags = (tags) => {
    if (!tags) return [];
    if (typeof tags === 'string') {
      try {
        return JSON.parse(tags);
      } catch {
        return tags.split(',').map(tag => tag.trim());
      }
    }
    return Array.isArray(tags) ? tags : [];
  };

  const handleRegisterClick = (e) => {
    e.stopPropagation();
    if (onRegister) onRegister();
  };

  const handleUnregisterClick = (e) => {
    e.stopPropagation();
    if (onUnregister) onUnregister();
  };

  const handleViewDetailsClick = (e) => {
    e.stopPropagation();
    if (onViewDetails) onViewDetails();
  };

  const handleCardClick = () => {
    if (onViewDetails) onViewDetails();
  };

  const primaryDate = event.start_date || event.date;
  const dateParts = parseEventDateParts(primaryDate);
  const eventTags = parseTags(event.tags);
  const metaIconClass = 'w-4 h-4 mr-2.5 flex-shrink-0 text-gray-400';
  const badgeClass = 'inline-block px-2 sm:px-2.5 py-0.5 text-xs font-medium rounded-md';
  const gradientClass = CATEGORY_GRADIENTS[event.category] || 'from-[#E30613] to-red-400';
  const isHomeVariant = variant === 'home';
  const showAttendeeCount = !isHomeVariant && event.show_attendee_count === true;
  const locationText = getEventLocationText(event);

  if (isHomeVariant) {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={handleCardClick}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleCardClick(); } }}
        className={`group bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-xl transition-all duration-300 cursor-pointer ${
          isPastEvent ? 'opacity-90' : ''
        }`}
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-gray-100">
          {event.image_url ? (
            <img
              src={event.image_url}
              alt={event.title}
              className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                isPastEvent ? 'grayscale-[30%]' : ''
              }`}
              loading="lazy"
            />
          ) : (
            <div className={`w-full h-full flex items-center justify-center bg-gradient-to-br ${gradientClass}`}>
              <Calendar className="w-16 h-16 text-white/40" />
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />

          <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5 items-start">
            {event.featured && (
              <span className="inline-flex items-center rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#E30613] backdrop-blur-sm shadow-sm">
                <Star className="w-3 h-3 mr-1 fill-[#E30613]" />
                Öne Çıkan
              </span>
            )}
            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${getStatusColor()}`}>
              {getStatusText()}
            </span>
          </div>
        </div>

        <div className="p-4">
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <span className={`${badgeClass} border border-red-100 bg-red-50/50 text-[#E30613]`}>
              {getCategoryLabel(event.category)}
            </span>
            <span className={`${badgeClass} bg-gray-100 text-gray-600`}>
              {getTypeLabel(event.type)}
            </span>
          </div>

          <h3 className="text-lg font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-[#E30613] transition-colors">
            {event.title}
          </h3>

          <p className="text-gray-600 mb-4 line-clamp-2 text-sm">
            {event.description}
          </p>

          <div className="space-y-2">
            <div className="flex items-center text-sm text-gray-600">
              <Calendar className={metaIconClass} />
              {formatEventDate(primaryDate)}
            </div>
            {locationText !== 'Konum bilgisi yok' && (
              <div className="flex items-center text-sm text-gray-600">
                <MapPin className={metaIconClass} />
                <span className="truncate">{locationText}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleCardClick}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleCardClick(); } }}
      className={`group bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-xl transition-all duration-300 cursor-pointer ${
        isPastEvent ? 'opacity-80' : ''
      }`}
    >
      <div className="relative aspect-video w-full overflow-hidden bg-gray-100">
        {event.image_url ? (
          <img
            src={event.image_url}
            alt={event.title}
            className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
              isPastEvent ? 'grayscale-[40%]' : ''
            }`}
            loading="lazy"
          />
        ) : (
          <div className={`w-full h-full flex items-center justify-center bg-gradient-to-br ${gradientClass}`}>
            <Calendar className="w-12 h-12 sm:w-16 sm:h-16 text-white/40" />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

        {dateParts && (
          <div className="absolute top-3 right-3 z-10">
            <div className="bg-white rounded-lg shadow-md text-center min-w-[52px] overflow-hidden">
              <div className="bg-[#E30613] text-white text-[10px] font-bold uppercase tracking-wide py-0.5 px-2">
                {format(dateParts.date, 'MMM', { locale: tr })}
              </div>
              <div className="text-xl font-bold text-gray-900 leading-none py-1">
                {format(dateParts.date, 'd', { locale: tr })}
              </div>
            </div>
          </div>
        )}

        <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5 items-start">
          {event.featured && (
            <span className="inline-flex items-center rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#E30613] backdrop-blur-sm shadow-sm">
              <Star className="w-3 h-3 mr-1 fill-[#E30613]" />
              Öne Çıkan
            </span>
          )}
          {event.popup_event_role === 'brand_application' && (
            <span className="inline-flex items-center rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-amber-700 backdrop-blur-sm shadow-sm">
              Marka Başvurusu
            </span>
          )}
          {event.popup_event_role === 'public_visitor' && (
            <span className="inline-flex items-center rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#E30613] backdrop-blur-sm shadow-sm">
              <Store className="w-3 h-3 mr-1" />
              Pop-up Market
            </span>
          )}
          <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${getStatusColor()}`}>
            {getStatusText()}
          </span>
        </div>

        {isRegistered && (
          <div className="absolute bottom-3 left-3 z-10">
            <span className="inline-flex items-center rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#E30613] backdrop-blur-sm shadow-sm">
              <CheckCircle className="w-3 h-3 mr-1" />
              Kayıtlısınız
            </span>
          </div>
        )}

        {event.price && event.price > 0 && (
          <div className="absolute bottom-3 right-3 z-10">
            <span className="inline-flex items-center rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-gray-800 backdrop-blur-sm shadow-sm">
              {formatPrice(event.price)}
            </span>
          </div>
        )}
      </div>

      <div className={`${compact ? 'p-4' : 'p-4 sm:p-6'}`}>
        <div className="flex items-center gap-2 mb-3 flex-wrap">
          <span className={`${badgeClass} border border-red-100 bg-red-50/50 text-[#E30613]`}>
            {getCategoryLabel(event.category)}
          </span>
          <span className={`${badgeClass} bg-gray-100 text-gray-600`}>
            {getTypeLabel(event.type)}
          </span>
          {event.price === 0 && (
            <span className={`${badgeClass} bg-emerald-50 text-emerald-700 border border-emerald-100`}>
              Ücretsiz
            </span>
          )}
        </div>

        <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-[#E30613] transition-colors">
          {event.title}
        </h3>

        {!compact && (
          <p className="text-gray-600 mb-4 line-clamp-2 text-sm">
            {event.description}
          </p>
        )}

        <div className="space-y-2.5 mb-4">
          <div className="flex items-center text-sm text-gray-600">
            <Calendar className={metaIconClass} />
            {formatEventDate(primaryDate)}
          </div>

          <div className="flex items-center text-sm text-gray-600">
            <Clock className={metaIconClass} />
            {formatEventTime(primaryDate)}
            {event.end_date && ` - ${formatEventTime(event.end_date)}`}
          </div>

          <div className="flex items-center text-sm text-gray-600">
            <MapPin className={metaIconClass} />
            <span className="truncate">{locationText}</span>
          </div>

          {showAttendeeCount && event.registration_required && capacity > 0 && (
            <div>
              <div className="flex items-center justify-between text-sm text-gray-600 mb-1">
                <div className="flex items-center">
                  <Users className={metaIconClass} />
                  <span>
                    {registeredCount} / {capacity} katılımcı
                    {waitlistCount > 0 && (
                      <span className="text-gray-500"> (+{waitlistCount} yedek)</span>
                    )}
                  </span>
                </div>
                {isAlmostFull && !isPastEvent && (
                  <span className="text-xs font-medium text-amber-600">Az kaldı!</span>
                )}
              </div>
              <div className="ml-6 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isEventFull ? 'bg-gray-500' :
                    fillPercent >= 80 ? 'bg-amber-500' : 'bg-[#E30613]'
                  }`}
                  style={{ width: `${fillPercent}%` }}
                />
              </div>
            </div>
          )}

          {showAttendeeCount && event.registration_required && !capacity && (
            <div className="flex items-center text-sm text-gray-600">
              <Users className={metaIconClass} />
              <span>{registeredCount} katılımcı</span>
            </div>
          )}

          {!compact && event.organizer && (
            <div className="flex items-center text-sm text-gray-600">
              <Building className={metaIconClass} />
              <span className="truncate">{event.organizer}</span>
            </div>
          )}

          {!compact && event.registration_deadline && !isPastEvent && (
            <div className="flex items-center text-xs text-gray-500">
              <Clock className="w-3.5 h-3.5 mr-2 flex-shrink-0 text-gray-400" />
              Kayıt son tarihi: {formatRegistrationDeadline(event.registration_deadline)}
            </div>
          )}

          {!compact && eventTags.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap mt-2">
              <Tag className="w-3 h-3 text-gray-400" />
              {eventTags.slice(0, 3).map((tag, index) => (
                <span
                  key={index}
                  className="inline-block px-2 py-1 text-xs text-gray-600 bg-gray-100 rounded"
                >
                  {tag}
                </span>
              ))}
              {eventTags.length > 3 && (
                <span className="text-xs text-gray-500">+{eventTags.length - 3} daha</span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <button
            onClick={handleViewDetailsClick}
            className="flex-1 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-[#E30613] bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors duration-200"
          >
            Detayları Gör
          </button>

          {event.registration_required && (
            <>
              {isRegistered ? (
                <button
                  onClick={handleUnregisterClick}
                  className="flex-1 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors duration-200"
                >
                  <XCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1 inline" />
                  Kayıt Sil
                </button>
              ) : canRegister ? (
                <button
                  onClick={handleRegisterClick}
                  className={`flex-1 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white rounded-lg transition-colors duration-200 ${
                    isEventFull
                      ? 'bg-gray-800 border border-gray-800 hover:bg-gray-900'
                      : 'bg-[#E30613] border border-[#E30613] hover:bg-red-700'
                  }`}
                >
                  {isEventFull ? 'Yedek Listeye Yazıl' : 'Kayıt Ol'}
                </button>
              ) : (
                <button
                  disabled
                  onClick={(e) => e.stopPropagation()}
                  className="flex-1 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-gray-400 bg-gray-100 border border-gray-200 rounded-lg cursor-not-allowed"
                >
                  <XCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1 inline" />
                  {isPastEvent ? 'Süresi Doldu' :
                   isEventFull ? 'Dolu' :
                   registrationDeadlinePassed ? 'Kayıt Kapandı' : 'Kayıt Kapalı'}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default EventCard;
