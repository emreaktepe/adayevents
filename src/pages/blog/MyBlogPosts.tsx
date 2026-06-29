import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit, PenLine, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/authStore';
import { blogService } from '../../services/blogService';
import { getBlogCategoryLabel, type BlogPost } from '../../types/blog';
import Loading from '../../components/ui/Loading';
import Button from '../../components/ui/Button';

const statusLabel: Record<string, string> = {
  draft: 'Taslak',
  published: 'Yayında',
  archived: 'Arşiv',
};

const MyBlogPosts: React.FC = () => {
  const { supabaseUser } = useAuthStore();
  const userId = (supabaseUser as { id?: string })?.id;
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    if (!userId) return;
    setLoading(true);
    blogService
      .getMyPosts(userId)
      .then(setPosts)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [userId]);

  const handleDelete = async (post: BlogPost) => {
    if (!window.confirm(`"${post.title}" silinsin mi?`)) return;
    try {
      await blogService.deletePost(post.id);
      toast.success('Yazı silindi.');
      load();
    } catch {
      toast.error('Silinemedi.');
    }
  };

  if (loading) return <Loading fullScreen />;

  return (
    <div className="bg-aday-cream min-h-screen py-10">
      <div className="container-responsive max-w-3xl">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-aday-ink">Yazılarım</h1>
            <p className="text-gray-600 mt-1">Taslak ve yayınlanmış blog yazılarınız.</p>
          </div>
          <Link to="/blog/yaz">
            <Button className="inline-flex items-center gap-2">
              <PenLine className="w-4 h-4" />
              Yeni Yazı
            </Button>
          </Link>
        </div>

        {posts.length === 0 ? (
          <div className="mt-12 text-center bg-white rounded-2xl border p-10">
            <p className="text-gray-600">Henüz yazın yok.</p>
            <Link to="/blog/yaz" className="inline-block mt-4">
              <Button>İlk Yazını Oluştur</Button>
            </Link>
          </div>
        ) : (
          <div className="mt-8 space-y-3">
            {posts.map((post) => (
              <div
                key={post.id}
                className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="font-medium text-gray-900">{post.title}</p>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {getBlogCategoryLabel(post.category)} · {statusLabel[post.status] || post.status}
                    {post.status === 'published' && post.slug && (
                      <>
                        {' '}
                        ·{' '}
                        <Link to={`/blog/${post.slug}`} className="text-aday-blue hover:underline">
                          Görüntüle
                        </Link>
                      </>
                    )}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Link to={`/blog/duzenle/${post.id}`}>
                    <Button size="sm" variant="outline" className="inline-flex items-center gap-1">
                      <Edit className="w-3.5 h-3.5" />
                      Düzenle
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDelete(post)}
                    className="inline-flex items-center gap-1 text-red-600 border-red-200 hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Sil
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyBlogPosts;
