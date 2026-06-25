import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Clock, Users, Headphones, Calendar, ChevronLeft, ChevronRight, Music } from 'lucide-react';
import { Card, CardContent } from '../ui/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import { formatDate } from '../../lib/utils';

interface SimplePodcast {
  id: string;
  title: string;
  description: string;
  spotifyEmbedHtml: string;
  coverImage?: string;
  status: 'published' | 'draft';
  createdAt: Date;
  updatedAt: Date;
}

interface PodcastsSectionProps {
  podcasts: SimplePodcast[];
}


const PodcastsSection: React.FC<PodcastsSectionProps> = ({ podcasts }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const publishedPodcasts = podcasts.filter(podcast => podcast.status === 'published');
  const visiblePodcasts = publishedPodcasts.slice(currentIndex, currentIndex + 3);

  const nextPodcasts = () => {
    if (currentIndex + 3 < publishedPodcasts.length) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const prevPodcasts = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  if (publishedPodcasts.length === 0) {
    return null;
  }

  return (
    <section className="py-16 bg-gradient-to-br from-red-50 to-orange-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <div className="flex items-center justify-center mb-4">
            <div className="bg-gradient-to-r from-primary-600 to-red-700 rounded-full p-3">
              <Headphones className="h-8 w-8 text-white" />
            </div>
          </div>
          <h2 className="text-3xl font-bold text-gray-900">Bilgi Alumni Podcast</h2>
          <p className="mt-4 text-lg text-gray-600 max-w-3xl mx-auto">
            Mezunlarımızın başarı hikayelerini, sektör deneyimlerini ve ilham verici anlatımlarını dinleyin.
            Her bölümde yeni perspektifler ve değerli bilgiler sizi bekliyor.
          </p>
        </div>
        
        <div className="relative">
          {/* Navigation Buttons */}
          {publishedPodcasts.length > 3 && (
            <>
              <button
                onClick={prevPodcasts}
                disabled={currentIndex === 0}
                className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 bg-white rounded-full p-2 shadow-lg hover:shadow-xl hover:bg-red-50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-6 w-6 text-gray-600 hover:text-primary-600" />
              </button>
              
              <button
                onClick={nextPodcasts}
                disabled={currentIndex + 3 >= publishedPodcasts.length}
                className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 bg-white rounded-full p-2 shadow-lg hover:shadow-xl hover:bg-red-50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-6 w-6 text-gray-600 hover:text-primary-600" />
              </button>
            </>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {visiblePodcasts.map((podcast) => (
              <Card key={podcast.id} hoverable className="h-full flex flex-col group overflow-hidden">
                <div className="relative aspect-video w-full overflow-hidden">
                  <img
                    src={podcast.coverImage || 'https://images.pexels.com/photos/7672236/pexels-photo-7672236.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2'}
                    alt={podcast.title}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
                  
                  <div className="absolute top-4 right-4">
                    <div className="bg-black/50 backdrop-blur-sm rounded-full px-3 py-1 text-white text-xs font-medium flex items-center">
                      <Music className="h-3 w-3 mr-1" />
                      Spotify
                    </div>
                  </div>
                  
                  <div className="absolute bottom-4 left-4 right-4">
                    <h3 className="text-lg font-bold text-white mb-2 line-clamp-2">
                      {podcast.title}
                    </h3>
                  </div>
                </div>
                
                <CardContent className="flex-grow flex flex-col p-6">
                  <div className="flex items-center text-sm text-gray-500 space-x-4 mb-4">
                    <div className="flex items-center">
                      <Calendar className="h-4 w-4 mr-1" />
                      <span>{formatDate(podcast.createdAt)}</span>
                    </div>
                    
                    <div className="flex items-center">
                      <Music className="h-4 w-4 mr-1" />
                      <span>Spotify</span>
                    </div>
                  </div>
                  
                  <p className="text-gray-600 text-sm mb-6">
                    {podcast.description}
                  </p>
                  
                  <div className="mt-auto">
                    <div 
                      className="w-full rounded-lg overflow-hidden spotify-embed-container"
                      dangerouslySetInnerHTML={{ 
                        __html: podcast.spotifyEmbedHtml
                          .replace(/width="[^"]*"/gi, 'width="100%"')
                          .replace(/width:'[^']*'/gi, "width:'100%'")
                          .replace(/width:[^;"]*/gi, 'width:100%')
                      }}
                    />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
        
        <div className="mt-12 text-center">
          <Link to="/podcasts">
            <Button 
              variant="outline" 
              size="lg"
              className="bg-gradient-to-r from-primary-600 to-red-700 hover:from-primary-700 hover:to-red-800 text-white border-transparent shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
            >
              Tüm Podcast'leri Dinle
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default PodcastsSection;
