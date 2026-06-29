import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { ArrowLeft, Calendar, Eye, Tag, User } from 'lucide-react';
import { blogService } from '../../services/blogService';
import { getBlogCategoryLabel, type BlogPost } from '../../types/blog';
import ShareMenu from '../../components/shared/ShareMenu';
import { buildBlogShareText, getBlogShareUrl } from '../../utils/share';
import Loading from '../../components/ui/Loading';

const BlogDetail: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    const load = async () => {
      setLoading(true);
      try {
        const data = await blogService.getPostBySlug(slug);
        if (data?.status === 'published') {
          setPost(data);
          await blogService.incrementViews(slug);
        } else {
          setPost(null);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [slug]);

  if (loading) return <Loading fullScreen />;

  if (!post) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-aday-cream text-center px-4">
        <h2 className="text-2xl font-bold text-gray-800">Yazı Bulunamadı</h2>
        <p className="mt-2 text-gray-600">Aradığınız yazı mevcut değil veya yayından kaldırılmış olabilir.</p>
        <Link
          to="/blog"
          className="mt-6 inline-flex items-center px-4 py-2 rounded-xl bg-aday-blue text-white text-sm font-medium hover:bg-blue-700"
        >
          <ArrowLeft className="mr-2 h-5 w-5" />
          Bloga Geri Dön
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white font-sans min-h-screen">
      <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 text-aday-blue hover:text-blue-700 transition-colors mb-8 group"
        >
          <ArrowLeft className="h-5 w-5 group-hover:-translate-x-1 transition-transform" />
          <span className="font-semibold">Tüm Yazılar</span>
        </Link>

        <header className="mb-8">
          <p className="text-base font-semibold text-aday-blue uppercase tracking-wider">
            {getBlogCategoryLabel(post.category)}
          </p>
          <h1 className="mt-2 font-display text-4xl md:text-5xl font-extrabold text-gray-900 tracking-tight">
            {post.title}
          </h1>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-gray-500">
            <div className="flex items-center gap-2">
              <User className="h-5 w-5" />
              <span className="font-medium">{post.author_name}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              <time dateTime={post.published_at || post.created_at}>
                {format(new Date(post.published_at || post.created_at), 'dd MMMM yyyy, HH:mm', { locale: tr })}
              </time>
            </div>
            <div className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              <span>{post.views + 1} Görüntülenme</span>
            </div>
            <ShareMenu
              title={post.title}
              text={buildBlogShareText(post)}
              url={getBlogShareUrl(post)}
              buttonClassName="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-600 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100"
            />
          </div>
        </header>

        {post.image_url && (
          <div className="my-8 rounded-2xl overflow-hidden shadow-lg">
            <img src={post.image_url} alt={post.title} className="w-full h-auto object-cover" />
          </div>
        )}

        {post.summary && (
          <p className="text-xl text-gray-600 mb-8 leading-relaxed border-l-4 border-aday-blue pl-4">
            {post.summary}
          </p>
        )}

        <article className="prose prose-lg max-w-none prose-headings:text-gray-900 prose-a:text-aday-blue">
          <ReactMarkdown>{post.content}</ReactMarkdown>
        </article>

        {post.tags && post.tags.length > 0 && (
          <div className="mt-12 pt-8 border-t">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Etiketler</h3>
            <div className="flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-block bg-gray-100 text-gray-700 rounded-full px-3 py-1 text-sm font-medium"
                >
                  <Tag className="inline h-4 w-4 mr-1 -mt-0.5" />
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

export default BlogDetail;
