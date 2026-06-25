import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import Loading from '../../components/ui/Loading';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { ArrowLeft, Calendar, User, Tag, Eye } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import ShareMenu from '../../components/shared/ShareMenu';
import { buildNewsShareText, getNewsShareUrl } from '../../utils/share';

interface NewsArticle {
  id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  author_name: string;
  published_at: string;
  category: string;
  image_url?: string;
  tags: string[];
  views: number;
}

const NewsDetail: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<NewsArticle | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchArticle();
  }, [slug]);

  const fetchArticle = async () => {
    if (!slug) return;
    setLoading(true);
    try {
      console.log('🔍 Fetching article with slug:', slug);
      
      // Önce slug ile ara
      let { data, error } = await supabase
        .from('news')
        .select('*')
        .eq('slug', slug)
        .single();

      // Eğer slug ile bulunamazsa ve slug UUID formatındaysa, id ile ara
      if (error && error.code === 'PGRST116') {
        console.log('📝 Article not found by slug, trying by ID...');
        const { data: dataById, error: errorById } = await supabase
          .from('news')
          .select('*')
          .eq('id', slug)
          .single();
        
        if (!errorById) {
          data = dataById;
          error = null;
        }
      }

      if (error) {
        console.error('❌ Error fetching article:', error);
        throw error;
      }
      
      setArticle(data);
      
      // Increment views
      if (data) {
        try {
          await supabase.rpc('increment_news_views', { news_id: data.id });
        } catch (rpcError) {
          // RPC function doesn't exist, use direct update
          console.log('RPC function not found, using direct update');
          await supabase
            .from('news')
            .update({ views: (data.views || 0) + 1 })
            .eq('id', data.id);
        }
      }

    } catch (error) {
      console.error('Error fetching article:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <Loading fullScreen />;
  }

  if (!article) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 text-center">
        <h2 className="text-2xl font-bold text-gray-800">Haber Bulunamadı</h2>
        <p className="mt-2 text-gray-600">Aradığınız haber mevcut değil veya kaldırılmış olabilir.</p>
        <Link to="/news" className="mt-6 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
          <ArrowLeft className="mr-2 -ml-1 h-5 w-5" />
          Tüm Haberlere Geri Dön
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white font-sans">
      <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        {/* Back Button */}
        <Link to="/news" className="inline-flex items-center gap-2 text-primary hover:text-primary-700 transition-colors mb-8 group">
          <ArrowLeft className="h-5 w-5 group-hover:-translate-x-1 transition-transform" />
          <span className="font-semibold">Tüm Haberler</span>
        </Link>
        
        {/* Article Header */}
        <header className="mb-8">
          <p className="text-base font-semibold text-primary uppercase tracking-wider">{article.category}</p>
          <h1 className="mt-2 text-4xl md:text-5xl font-extrabold text-gray-900 tracking-tight">
            {article.title}
          </h1>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-gray-500">
            <div className="flex items-center gap-2">
              <User className="h-5 w-5" />
              <span className="font-medium">{article.author_name}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              <time dateTime={article.published_at}>
                {format(new Date(article.published_at), 'dd MMMM yyyy, HH:mm', { locale: tr })}
              </time>
            </div>
            <div className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                <span>{article.views + 1} Görüntülenme</span>
            </div>
            <ShareMenu
              title={article.title}
              text={buildNewsShareText(article)}
              url={getNewsShareUrl(article)}
              buttonClassName="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-600 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 hover:text-gray-800 transition-colors"
            />
          </div>
        </header>

        {/* Featured Image */}
        {article.image_url && (
          <div className="my-8 rounded-2xl overflow-hidden shadow-lg">
            <img
              src={article.image_url}
              alt={article.title}
              className="w-full h-auto object-cover"
            />
          </div>
        )}

        {/* Article Content */}
        <article className="prose prose-lg max-w-none prose-headings:text-gray-900 prose-a:text-primary hover:prose-a:text-primary-700 prose-strong:text-gray-900 prose-img:rounded-xl prose-img:shadow-md">
            <ReactMarkdown rehypePlugins={[rehypeRaw]}>{article.content}</ReactMarkdown>
        </article>

        {/* Tags */}
        {article.tags && article.tags.length > 0 && (
            <div className="mt-12 pt-8 border-t">
                 <h3 className="text-lg font-bold text-gray-800 mb-4">Etiketler</h3>
                <div className="flex flex-wrap gap-2">
                    {article.tags.map(tag => (
                        <span key={tag} className="inline-block bg-gray-100 text-gray-700 rounded-full px-3 py-1 text-sm font-medium">
                            <Tag className="inline h-4 w-4 mr-1 -mt-0.5"/>
                            {tag}
                        </span>
                    ))}
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default NewsDetail;
