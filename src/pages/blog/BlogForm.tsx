import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Save, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthStore } from '../../store/authStore';
import { blogService } from '../../services/blogService';
import { BLOG_CATEGORIES, type BlogPostStatus } from '../../types/blog';
import Loading from '../../components/ui/Loading';
import Button from '../../components/ui/Button';

const BlogForm: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { supabaseUser, profile } = useAuthStore();
  const userId = (supabaseUser as { id?: string })?.id;
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    summary: '',
    content: '',
    category: 'topluluk',
    status: 'draft' as BlogPostStatus,
    image_url: '',
    tags: '',
  });

  useEffect(() => {
    if (!isEdit || !id || !userId) return;
    blogService
      .getPostById(id)
      .then((post) => {
        if (!post || post.user_id !== userId) {
          toast.error('Yazı bulunamadı');
          navigate('/blog/yazilarim');
          return;
        }
        setForm({
          title: post.title,
          summary: post.summary,
          content: post.content,
          category: post.category,
          status: post.status === 'archived' ? 'draft' : post.status,
          image_url: post.image_url || '',
          tags: (post.tags || []).join(', '),
        });
        if (post.image_url) setImagePreview(post.image_url);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id, isEdit, navigate, userId]);

  const authorName = profile?.full_name || (supabaseUser as { email?: string })?.email || 'Yazar';

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const submit = async (status: BlogPostStatus) => {
    if (!userId) {
      toast.error('Giriş yapmalısınız.');
      return;
    }
    if (!form.title.trim() || !form.summary.trim() || !form.content.trim()) {
      toast.error('Başlık, özet ve içerik zorunludur.');
      return;
    }

    setSaving(true);
    try {
      let imageUrl = form.image_url;
      if (imageFile) {
        imageUrl = await blogService.uploadCoverImage(userId, imageFile);
      }

      const tags = form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const payload = {
        title: form.title.trim(),
        summary: form.summary.trim(),
        content: form.content.trim(),
        category: form.category,
        status,
        image_url: imageUrl,
        tags,
      };

      if (isEdit && id) {
        await blogService.updatePost(id, payload);
        toast.success(status === 'published' ? 'Yazı güncellendi ve yayınlandı!' : 'Taslak kaydedildi.');
      } else {
        await blogService.createPost(userId, authorName, payload);
        toast.success(status === 'published' ? 'Yazın yayınlandı!' : 'Taslak kaydedildi.');
      }
      navigate('/blog/yazilarim');
    } catch (err) {
      toast.error((err as Error).message || 'Kaydedilemedi.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading fullScreen />;

  return (
    <div className="bg-aday-cream min-h-screen py-10">
      <div className="container-responsive max-w-3xl">
        <Link to="/blog/yazilarim" className="text-sm text-aday-blue hover:underline">
          ← Yazılarım
        </Link>
        <h1 className="font-display text-3xl font-bold text-aday-ink mt-4">
          {isEdit ? 'Yazıyı Düzenle' : 'Yeni Blog Yazısı'}
        </h1>
        <p className="text-gray-600 mt-1">Markdown desteklenir. Taslak kaydedebilir veya doğrudan yayınlayabilirsiniz.</p>

        <div className="mt-8 bg-white rounded-2xl border border-gray-200 p-6 space-y-5">
          <div>
            <label className="text-sm font-medium text-gray-700">Başlık *</label>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full mt-1 px-3 py-2 border rounded-lg"
              placeholder="Yazı başlığı"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Özet *</label>
            <textarea
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              rows={2}
              className="w-full mt-1 px-3 py-2 border rounded-lg"
              placeholder="Kısa özet (liste ve paylaşım kartlarında görünür)"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Kategori</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full mt-1 px-3 py-2 border rounded-lg"
            >
              {BLOG_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Kapak Görseli</label>
            <input type="file" accept="image/*" onChange={handleImageChange} className="w-full mt-1 text-sm" />
            {imagePreview && (
              <img src={imagePreview} alt="Önizleme" className="mt-3 rounded-xl max-h-48 object-cover" />
            )}
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">Etiketler</label>
            <input
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              className="w-full mt-1 px-3 py-2 border rounded-lg"
              placeholder="Virgülle ayırın: etkinlik, marka, pop-up"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700">İçerik * (Markdown)</label>
            <textarea
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              rows={14}
              className="w-full mt-1 px-3 py-2 border rounded-lg font-mono text-sm"
              placeholder="Yazınızı buraya yazın..."
            />
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => submit('draft')}
              className="inline-flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              Taslak Kaydet
            </Button>
            <Button
              type="button"
              disabled={saving}
              onClick={() => submit('published')}
              className="inline-flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              Yayınla
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlogForm;
