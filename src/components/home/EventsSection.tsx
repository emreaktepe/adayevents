import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users, ExternalLink } from 'lucide-react';
import { Card, CardContent } from '../ui/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import { formatDate } from '../../lib/utils';
import { Event, EventType } from '../../types';

interface EventsSectionProps {
  events: Event[];
}

const eventTypeColors: Record<EventType, string> = {
  webinar: 'bg-blue-100 text-blue-800',
  networking: 'bg-purple-100 text-purple-800',
  workshop: 'bg-green-100 text-green-800',
  social: 'bg-pink-100 text-pink-800',
  career: 'bg-orange-100 text-orange-800',
};

const EventsSection: React.FC<EventsSectionProps> = ({ events }) => {
  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900">Yaklaşan Etkinlikler</h2>
          <p className="mt-4 text-lg text-gray-600 max-w-3xl mx-auto">
            Mezunlarımız ve öğrencilerimiz için düzenlenen etkinliklerle ağınızı genişletin, 
            yeni bilgiler edinin ve Bilgi ailesinin bir parçası olmaya devam edin.
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {events.map((event) => (
            <Card key={event.id} hoverable className="h-full flex flex-col">
              <div className="relative h-48 w-full">
                <img
                  src={event.coverImage || 'https://images.pexels.com/photos/2774556/pexels-photo-2774556.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2'}
                  alt={event.title}
                  className="h-full w-full object-cover"
                />
                <div className="absolute top-4 left-4">
                  <Badge
                    className={eventTypeColors[event.type]}
                  >
                    {event.type.charAt(0).toUpperCase() + event.type.slice(1)}
                  </Badge>
                </div>
              </div>
              
              <CardContent className="flex-grow flex flex-col">
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {event.title}
                </h3>
                
                <div className="mt-2 space-y-2 text-sm text-gray-500">
                  <div className="flex items-center">
                    <Calendar className="h-4 w-4 mr-2 flex-shrink-0" />
                    <span>{formatDate(event.startDate)}</span>
                  </div>
                  
                  <div className="flex items-center">
                    <MapPin className="h-4 w-4 mr-2 flex-shrink-0" />
                    <span>
                      {event.location.type === 'online' 
                        ? 'Online Etkinlik'
                        : event.location.venue || 'Bilgi Üniversitesi'}
                    </span>
                  </div>
                  
                  {event.capacity && (
                    <div className="flex items-center">
                      <Users className="h-4 w-4 mr-2 flex-shrink-0" />
                      <span>Kapasite: {event.capacity} kişi</span>
                    </div>
                  )}
                </div>
                
                <p className="mt-4 text-gray-600 line-clamp-3">
                  {event.description}
                </p>
                
                <div className="mt-auto pt-6 flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-900">
                    {event.price ? `${event.price} ${event.currency || 'TL'}` : 'Ücretsiz'}
                  </span>
                  
                  <Link to={`/events/${event.id}`}>
                    <Button
                      variant="outline"
                      size="sm"
                      rightIcon={<ExternalLink size={16} />}
                    >
                      Detaylar
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        
        <div className="mt-12 text-center">
          <Link to="/events">
            <Button variant="outline" size="lg">
              Tüm Etkinlikleri Gör
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default EventsSection;