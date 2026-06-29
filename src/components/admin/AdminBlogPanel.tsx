import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { blogService } from '../../services/blogService';
import { getBlogCategoryLabel, type BlogPost } from '../../types/blog';
import Button from '../ui/Button';
import Loading from '../ui/Loading';

const AdminBlogPanel: React.FC = () => {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    blogService
      .getAllPostsForAdmin()
      .then(setPosts)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const toggleFeatured = async (post: BlogPost) => {
    try {
      await blogService.updatePost(post.id, { featured: !post.featured });
      toast.success(post.featured ? 'Öne çıkarma kaldırıldı' : 'Öne çıkan yapıldı');
      load();
    } catch {
      toast.error('Güncellenemedi');
    }
  };

  const remove = async (post: BlogPost) => {
    if (!window.confirm(`"${post.title}" silinsin mi?`)) return;
    try {
      await blogService.deletePost(post.id);
      toast.success('Yazı silindi');
      load();
    } catch {
      toast.error('Silinemedi');
    }
  };

  if (loading) return <Loading />;

  return (
    <div className="bg-white rounded-xl border p-4 mt-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-bold">Blog Yönetimi</h2>
        <Link to="/blog" className="text-sm text-aday-blue hover:underline">
          Blogu Görüntüle
        </Link>
      </div>
      {posts.length === 0 ? (
        <p className="text-sm text-gray-500">Henüz blog yazısı yok.</p>
      ) : (
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {posts.map((post) => (
            <div key={post.id} className="flex items-center justify-between gap-3 py-2 border-b last:border-0 text-sm">
              <div className="min-w-0">
                <p className="font-medium truncate">{post.title}</p>
                <p className="text-gray-500 text-xs">
                  {post.author_name} · {getBlogCategoryLabel(post.category)} · {post.status}
                  {post.featured && ' · Öne çıkan'}
                </p>
              </div>
              <div className="flex gap-1 flex-shrink-0">
                <Button size="sm" variant="outline" onClick={() => toggleFeatured(post)} title="Öne çıkar">
                  <Star className={`w-3.5 h-3.5 ${post.featured ? 'fill-amber-400 text-amber-500' : ''}`} />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => remove(post)}
                  className="text-red-600 border-red-200"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminBlogPanel;
