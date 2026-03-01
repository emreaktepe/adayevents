import React, { useState, useEffect } from 'react';
import { Headphones, Calendar, Music, Search } from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import { podcastService, SimplePodcast } from '../services/podcastService';
import { formatDate } from '../lib/utils';

const Podcasts: React.FC = () => {
  const [podcasts, setPodcasts] = useState<SimplePodcast[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadPodcasts();
  }, []);

  const loadPodcasts = async () => {
    setLoading(true);
    try {
      const data = await podcastService.getActivePodcasts();
      setPodcasts(data);
    } catch (error) {
      console.error('Error loading podcasts:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredPodcasts = podcasts.filter(podcast =>
    podcast.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    podcast.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-50">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-primary-600 to-red-700 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="flex items-center justify-center mb-6">
              <div className="bg-white/20 backdrop-blur-sm rounded-full p-4">
                <Headphones className="h-12 w-12 text-white" />
              </div>
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-4">
              Bilgi Alumni Podcast
            </h1>
            <p className="text-xl text-red-100 max-w-3xl mx-auto">
              Mezunlarımızın başarı hikayelerini, sektör deneyimlerini ve ilham verici anlatımlarını dinleyin.
              Her bölümde yeni perspektifler ve değerli bilgiler sizi bekliyor.
            </p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Search */}
        <div className="mb-8">
          <div className="relative max-w-md mx-auto">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Podcast ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:border-primary-500 focus:ring-2 focus:ring-red-200 transition-all"
            />
          </div>
        </div>

        {/* Stats */}
        <div className="text-center mb-10">
          <span className="inline-flex items-center px-4 py-2 rounded-full bg-red-100 text-primary-700 text-sm font-medium">
            <Music className="h-4 w-4 mr-2" />
            {filteredPodcasts.length} Podcast Bölümü
          </span>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        ) : filteredPodcasts.length === 0 ? (
          <div className="text-center py-20">
            <Headphones className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-600 mb-2">
              {searchTerm ? 'Podcast bulunamadı' : 'Henüz podcast yok'}
            </h3>
            <p className="text-gray-500">
              {searchTerm ? 'Farklı bir arama terimi deneyin.' : 'Yakında yeni bölümler eklenecek.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredPodcasts.map((podcast) => (
              <Card key={podcast.id} hoverable className="h-full flex flex-col group overflow-hidden">
                <div className="relative h-56 w-full">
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
                    <h3 className="text-lg font-bold text-white mb-1 line-clamp-2">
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
                  </div>
                  
                  <p className="text-gray-600 text-sm mb-6 flex-grow">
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
        )}
      </div>
    </div>
  );
};

export default Podcasts;
