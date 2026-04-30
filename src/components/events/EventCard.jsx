import React from 'react';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { Calendar, Clock, MapPin, Users, CheckCircle, XCircle, DollarSign, Star, Building, Tag } from 'lucide-react';

const EventCard = ({ event, isRegistered, onRegister, onViewDetails, onUnregister }) => {
  const isEventFull = (event.max_attendees || event.capacity) && 
    event.event_registrations?.length >= (event.max_attendees || event.capacity);
  const isPastEvent = new Date(event.start_date || event.date) < new Date();
  const registrationDeadlinePassed = event.registration_deadline && 
    new Date(event.registration_deadline) < new Date();

  const canRegister = !isPastEvent && !isEventFull && !registrationDeadlinePassed && 
    !isRegistered && event.registration_required;

  const getStatusColor = () => {
    if (isPastEvent) return 'bg-gray-100 text-gray-600';
    if (isEventFull) return 'bg-red-100 text-red-600';
    if (registrationDeadlinePassed) return 'bg-orange-100 text-orange-600';
    return 'bg-green-100 text-green-600';
  };

  const getStatusText = () => {
    if (isPastEvent) return 'Geçmiş Etkinlik';
    if (isEventFull) return 'Kontenjan Dolu';
    if (registrationDeadlinePassed) return 'Kayıt Süresi Doldu';
    return 'Kayıt Açık';
  };

  const getCategoryColor = (category) => {
    const colors = {
      networking: 'bg-blue-100 text-blue-600',
      career: 'bg-purple-100 text-purple-600',
      academic: 'bg-green-100 text-green-600',
      social: 'bg-yellow-100 text-yellow-600',
      sports: 'bg-red-100 text-red-600',
      technology: 'bg-indigo-100 text-indigo-600',
      business: 'bg-gray-100 text-gray-600'
    };
    return colors[category] || 'bg-gray-100 text-gray-600';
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
    if (onRegister) {
      onRegister();
    }
  };

  const handleUnregisterClick = (e) => {
    e.stopPropagation();
    if (onUnregister) {
      onUnregister();
    }
  };

  const handleViewDetailsClick = (e) => {
    e.stopPropagation();
    if (onViewDetails) {
      onViewDetails();
    }
  };

  const primaryDate = event.start_date || event.date;
  const eventTags = parseTags(event.tags);

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
      {/* Event Image */}
      <div className="relative h-48 sm:h-56 lg:h-64 bg-gradient-to-r from-blue-400 to-purple-500">
        {event.image_url ? (
          <img
            src={event.image_url}
            alt={event.title}
            className="w-full h-full object-contain bg-gray-900"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Calendar className="w-12 h-12 sm:w-16 sm:h-16 text-white opacity-50" />
          </div>
        )}
        
        {/* Featured Badge */}
        {event.featured && (
          <div className="absolute top-3 left-3">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
              <Star className="w-3 h-3 mr-1" />
              Öne Çıkan
            </span>
          </div>
        )}

        {/* Status Badge */}
        <div className="absolute top-3 right-3">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor()}`}>
            {getStatusText()}
          </span>
        </div>

        {/* Registration Status */}
        {isRegistered && (
          <div className="absolute bottom-3 left-3">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-600">
              <CheckCircle className="w-3 h-3 mr-1" />
              Kayıtlısınız
            </span>
          </div>
        )}

        {/* Price Badge */}
        {event.price && event.price > 0 && (
          <div className="absolute bottom-3 right-3">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-white text-gray-800">
              <DollarSign className="w-3 h-3 mr-1" />
              {formatPrice(event.price)}
            </span>
          </div>
        )}
      </div>

      <div className="p-4 sm:p-6">
        {/* Event Category and Type */}
        <div className="flex items-center gap-2 mb-3 flex-wrap">
          <span className={`inline-block px-2 sm:px-3 py-1 text-xs font-semibold rounded-full ${getCategoryColor(event.category)}`}>
            {getCategoryLabel(event.category)}
          </span>
          <span className="inline-block px-2 sm:px-3 py-1 text-xs font-medium text-gray-600 bg-gray-100 rounded-full">
            {getTypeLabel(event.type)}
          </span>
          {event.price === 0 && (
            <span className="inline-block px-2 sm:px-3 py-1 text-xs font-medium text-green-600 bg-green-100 rounded-full">
              Ücretsiz
            </span>
          )}
        </div>

        {/* Event Title */}
        <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-2 line-clamp-2">
          {event.title}
        </h3>

        {/* Event Description */}
        <p className="text-gray-600 mb-4 line-clamp-3 text-sm">
          {event.description}
        </p>

        {/* Event Details */}
        <div className="space-y-2 mb-4">
          <div className="flex items-center text-sm text-gray-600">
            <Calendar className="w-4 h-4 mr-2 text-blue-500" />
            {formatEventDate(primaryDate)}
          </div>
          
          <div className="flex items-center text-sm text-gray-600">
            <Clock className="w-4 h-4 mr-2 text-blue-500" />
            {formatEventTime(primaryDate)}
            {event.end_date && ` - ${formatEventTime(event.end_date)}`}
          </div>
          
          <div className="flex items-center text-sm text-gray-600">
            <MapPin className="w-4 h-4 mr-2 text-blue-500" />
            <span className="truncate">
              {typeof event.location === 'string' ? event.location : 
               typeof event.location === 'object' && event.location?.address ? event.location.address :
               'Konum bilgisi yok'}
              {event.venue && `, ${event.venue}`}
            </span>
          </div>

          {/* Attendee Count */}
          {event.registration_required && (
            <div className="flex items-center text-sm text-gray-600">
              <Users className="w-4 h-4 mr-2 text-blue-500" />
              <span>
                {event.event_registrations?.length || 0} katılımcı
                {(event.max_attendees || event.capacity) && ` / ${event.max_attendees || event.capacity} kişi`}
              </span>
            </div>
          )}

          {/* Organizer */}
          {event.organizer && (
            <div className="flex items-center text-sm text-gray-600">
              <Building className="w-4 h-4 mr-2 text-blue-500" />
              <span className="truncate">{event.organizer}</span>
            </div>
          )}

          {/* Registration Deadline */}
          {event.registration_deadline && !isPastEvent && (
            <div className="text-xs text-orange-600">
              Kayıt son tarihi: {formatRegistrationDeadline(event.registration_deadline)}
            </div>
          )}

          {/* Tags */}
          {eventTags.length > 0 && (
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
                <span className="text-xs text-gray-500">
                  +{eventTags.length - 3} daha
                </span>
              )}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-2">
          <button
            onClick={handleViewDetailsClick}
            className="flex-1 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 transition-colors duration-200"
          >
            Detayları Gör
          </button>
          
          {event.registration_required && (
            <>
              {isRegistered ? (
                <button
                  onClick={handleUnregisterClick}
                  className="flex-1 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-md hover:bg-red-100 transition-colors duration-200"
                >
                  <XCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1 inline" />
                  Kayıt Sil
                </button>
              ) : canRegister ? (
                <button
                  onClick={handleRegisterClick}
                  className="flex-1 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white bg-blue-600 border border-blue-600 rounded-md hover:bg-blue-700 transition-colors duration-200"
                >
                  {event.price && event.price > 0 ? `${formatPrice(event.price)} - Kayıt Ol` : 'Kayıt Ol'}
                </button>
              ) : (
                <button
                  disabled
                  className="flex-1 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-gray-400 bg-gray-100 border border-gray-200 rounded-md cursor-not-allowed"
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
