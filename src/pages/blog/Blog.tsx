import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { format, formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';
import { Calendar, Newspaper, PenLine, Search, Star } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { blogService } from '../../services/blogService';
import { getBlogCategoryLabel, type BlogPost } from '../../types/blog';
import Loading from '../../components/ui/Loading';
import Button from '../../components/ui/Button';
import AdayUniverseCarousel from '../../components/aday/AdayUniverseCarousel';

const Blog: React.FC = () => {
  const { user } = useAuthStore();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    blogService
      .getPublishedPosts()
      .then(setPosts)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = posts.filter(
    (p) =>
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.summary?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const featured = filtered.find((p) => p.featured) || (filtered.length > 0 ? filtered[0] : null);
  const others = filtered.filter((p) => p.id !== featured?.id);

  if (loading) return <Loading fullScreen />;

  return (
    <div className="bg-aday-cream min-h-screen font-sans">
      <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="font-display text-4xl md:text-5xl font-extrabold text-aday-ink tracking-tight">
            Blog
          </h1>
          <p className="mt-3 max-w-2xl mx-auto text-lg text-gray-600">
            A DAY Events topluluğundan hikâyeler, duyurular ve marka deneyimleri.
          </p>
          {user && (
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link to="/blog/yaz">
                <Button className="inline-flex items-center gap-2">
                  <PenLine className="w-4 h-4" />
                  Yazı Yaz
                </Button>
              </Link>
              <Link to="/blog/yazilarim">
                <Button variant="outline">Yazılarım</Button>
              </Link>
            </div>
          )}
        </div>

        <div className="mb-12">
          <AdayUniverseCarousel />
        </div>

        <div className="mb-12 max-w-lg mx-auto">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Blogda ara..."
              className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-aday-blue bg-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {featured && (
          <div className="mb-16 group">
            <Link to={`/blog/${featured.slug}`} className="block">
              <div className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden lg:grid lg:grid-cols-2 lg:gap-4">
                <div className="relative aspect-video lg:aspect-auto lg:h-auto overflow-hidden">
                  <img
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    src={featured.image_url || 'https://via.placeholder.com/800x600.png?text=Blog+Görseli'}
                    alt={featured.title}
                  />
                  <div className="absolute top-4 left-4 bg-aday-blue text-white px-3 py-1 rounded-md text-sm font-semibold flex items-center gap-2">
                    <Star className="h-4 w-4" />
                    <span>Öne Çıkan</span>
                  </div>
                </div>
                <div className="p-8 md:p-12 flex flex-col justify-center">
                  <p className="text-sm font-semibold text-aday-blue uppercase tracking-wider">
                    {getBlogCategoryLabel(featured.category)}
                  </p>
                  <h2 className="mt-2 text-3xl font-bold text-gray-900 leading-tight group-hover:text-aday-blue transition-colors">
                    {featured.title}
                  </h2>
                  <p className="mt-4 text-gray-600 text-lg">{featured.summary}</p>
                  <div className="mt-6 flex items-center gap-4 text-sm text-gray-500">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      <time dateTime={featured.published_at || featured.created_at}>
                        {formatDistanceToNow(new Date(featured.published_at || featured.created_at), {
                          addSuffix: true,
                          locale: tr,
                        })}
                      </time>
                    </div>
                    <span>{featured.author_name}</span>
                  </div>
                </div>
              </div>
            </Link>
          </div>
        )}

        {others.length > 0 && (
          <div>
            <h2 className="font-display text-3xl font-bold text-aday-ink mb-8">Tüm Yazılar</h2>
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((post) => (
                <Link key={post.id} to={`/blog/${post.slug}`} className="group block">
                  <div className="bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden h-full flex flex-col">
                    <div className="relative aspect-video overflow-hidden">
                      <img
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        src={post.image_url || 'https://via.placeholder.com/400x300.png?text=Blog'}
                        alt={post.title}
                      />
                    </div>
                    <div className="p-6 flex-grow flex flex-col">
                      <p className="text-xs font-semibold text-aday-blue uppercase tracking-wider">
                        {getBlogCategoryLabel(post.category)}
                      </p>
                      <h3 className="mt-2 text-xl font-bold text-gray-900 leading-tight group-hover:text-aday-blue transition-colors flex-grow">
                        {post.title}
                      </h3>
                      <div className="mt-4 flex items-center gap-4 text-xs text-gray-500">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          <time dateTime={post.published_at || post.created_at}>
                            {format(new Date(post.published_at || post.created_at), 'dd MMMM yyyy', { locale: tr })}
                          </time>
                        </div>
                        <span>{post.author_name}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {filtered.length === 0 && (
          <div className="text-center py-16">
            <Newspaper className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-4 text-lg font-medium text-gray-900">Henüz yazı yok.</h3>
            <p className="mt-1 text-sm text-gray-500">
              {user ? 'İlk yazıyı sen paylaş!' : 'Yakında topluluktan yazılar burada olacak.'}
            </p>
            {user && (
              <Link to="/blog/yaz" className="inline-block mt-4">
                <Button>Yazı Yaz</Button>
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Blog;
