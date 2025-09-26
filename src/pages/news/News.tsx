import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import Loading from '../../components/ui/Loading';
import { format, formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';
import { Calendar, Tag, User, Search, Newspaper, Star } from 'lucide-react';

interface NewsArticle {
  id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  author_name: string;
  published_at: string;
  category: string;
  status: string;
  featured: boolean;
  image_url?: string;
  tags: string[];
  views: number;
}

const News: React.FC = () => {
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchNews();
  }, []);

  const fetchNews = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('news')
        .select('*')
        .eq('status', 'published')
        .order('featured', { ascending: false })
        .order('published_at', { ascending: false });

      if (error) throw error;
      setNews(data || []);
    } catch (error) {
      console.error('Error fetching news:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredNews = news.filter((article) =>
    article.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    article.summary?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const featuredArticle = filteredNews.find(a => a.featured) || (filteredNews.length > 0 ? filteredNews[0] : null);
  const otherNews = filteredNews.filter(a => a.id !== featuredArticle?.id);

  if (loading) {
    return <Loading />;
  }

  return (
    <div className="bg-gray-50 font-sans">
      <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center mb-12">
          <Newspaper className="mx-auto h-12 w-12 text-blue-600" />
          <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 tracking-tight mt-4">
            Haberler ve Duyurular
          </h1>
          <p className="mt-3 max-w-2xl mx-auto text-lg text-gray-500">
            Topluluğumuzdaki en son gelişmelerden ve önemli haberlerden anında haberdar olun.
          </p>
        </div>

        {/* Search Bar */}
        <div className="mb-12 max-w-lg mx-auto">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Haberlerde ara..."
              className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Featured Article */}
        {featuredArticle && (
          <div className="mb-16 group">
            <Link to={`/news/${featuredArticle.slug || featuredArticle.id}`} className="block">
              <div className="bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden lg:grid lg:grid-cols-2 lg:gap-4">
                <div className="relative h-64 lg:h-auto">
                  <img
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    src={featuredArticle.image_url || 'https://via.placeholder.com/800x600.png?text=Haber+Görseli'}
                    alt={featuredArticle.title}
                  />
                   <div className="absolute top-4 left-4 bg-blue-600 text-white px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-2">
                      <Star className="h-4 w-4" />
                      <span>Öne Çıkan</span>
                    </div>
                </div>
                <div className="p-8 md:p-12 flex flex-col justify-center">
                  <p className="text-sm font-semibold text-blue-600 uppercase tracking-wider">{featuredArticle.category}</p>
                  <h2 className="mt-2 text-3xl font-bold text-gray-900 leading-tight group-hover:text-blue-700 transition-colors">
                    {featuredArticle.title}
                  </h2>
                  <p className="mt-4 text-gray-600 text-lg">
                    {featuredArticle.summary}
                  </p>
                  <div className="mt-6 flex items-center gap-4 text-sm text-gray-500">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      <span>{featuredArticle.author_name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      <time dateTime={featuredArticle.published_at}>
                        {formatDistanceToNow(new Date(featuredArticle.published_at), { addSuffix: true, locale: tr })}
                      </time>
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          </div>
        )}

        {/* News Grid */}
        {otherNews.length > 0 && (
          <div>
            <h2 className="text-3xl font-bold text-gray-800 mb-8">Tüm Haberler</h2>
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {otherNews.map((article) => (
                <Link key={article.id} to={`/news/${article.slug || article.id}`} className="group block">
                  <div className="bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden h-full flex flex-col">
                    <div className="relative h-48">
                      <img
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        src={article.image_url || 'https://via.placeholder.com/400x300.png?text=Haber'}
                        alt={article.title}
                      />
                    </div>
                    <div className="p-6 flex-grow flex flex-col">
                      <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider">{article.category}</p>
                      <h3 className="mt-2 text-xl font-bold text-gray-900 leading-tight group-hover:text-blue-700 transition-colors flex-grow">
                        {article.title}
                      </h3>
                      <div className="mt-4 flex items-center gap-4 text-xs text-gray-500">
                        <div className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          <span>{article.author_name}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          <time dateTime={article.published_at}>
                            {format(new Date(article.published_at), 'dd MMMM yyyy', { locale: tr })}
                          </time>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {filteredNews.length === 0 && !loading && (
          <div className="text-center py-16">
            <Newspaper className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-4 text-lg font-medium text-gray-900">Hiç haber bulunamadı.</h3>
            <p className="mt-1 text-sm text-gray-500">Aradığınız kriterlere uygun bir haber mevcut değil veya henüz hiç haber yayınlanmadı.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default News;
