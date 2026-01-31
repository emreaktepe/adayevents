import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { useNavigate, useParams } from 'react-router-dom';
import SimpleMDE from "react-simplemde-editor";
import "easymde/dist/easymde.min.css";
import { Options as SimpleMDEOptions } from 'easymde';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { slugify } from '../../utils/slugify';
import { Send, Save } from 'lucide-react';
import Loading from '../../components/ui/Loading';
import ImageUpload from '../../components/ui/ImageUpload';

// Zod schema for validation
const newsSchema = z.object({
  title: z.string().min(1, "Başlık gereklidir."),
  summary: z.string().min(1, "Özet gereklidir."),
  content: z.string().min(1, "İçerik gereklidir."),
  category: z.string().min(1, "Kategori seçilmelidir."),
  tags: z.array(z.string()).optional(),
  status: z.enum(['draft', 'published']),
  featured: z.boolean(),
  image_url: z.string().optional(),
});

type NewsFormValues = z.infer<typeof newsSchema>;

const NewsForm: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const isEditMode = Boolean(id);
  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const { control, handleSubmit, reset, setValue, formState: { errors, isSubmitting } } = useForm<NewsFormValues>({
    resolver: zodResolver(newsSchema),
    defaultValues: {
      title: '',
      summary: '',
      content: '',
      category: 'university',
      tags: [],
      status: 'draft',
      featured: false,
      image_url: '',
    }
  });

  useEffect(() => {
    if (isEditMode && id) {
      const fetchNewsData = async () => {
        setLoading(true);
        try {
          const { data, error } = await supabase.from('news').select('*').eq('id', id).single();
          if (error) {
            alert('Haber verisi yüklenirken hata oluştu: ' + error.message);
            setLoading(false);
            return;
          }
          if (data) {
            reset(data);
            if (data.image_url) setImagePreview(data.image_url);
          } else {
            alert('Haber bulunamadı!');
          }
        } catch (error) {
          alert('Beklenmeyen hata: ' + (error as Error).message);
        } finally {
          setLoading(false);
        }
      };
      fetchNewsData();
    }
  }, [id, isEditMode, reset]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const onSubmit = async (formData: NewsFormValues) => {
    if (!user) {
      alert("Bu işlemi yapmak için giriş yapmış olmalısınız.");
      return;
    }

    setLoading(true);
    let imageUrl = formData.image_url || '';

    if (imageFile) {
      try {
        const fileExt = imageFile.name.split('.').pop();
        const fileName = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
        const filePath = `news/${user.id}/${fileName}`;
        const { error: uploadError } = await supabase.storage
          .from('images')
          .upload(filePath, imageFile, {
            cacheControl: '3600',
            upsert: false
          });
        if (uploadError) {
          alert('Görsel yüklenirken bir hata oluştu: ' + uploadError.message);
          setLoading(false);
          return;
        }
        const { data: { publicUrl } } = supabase.storage.from('images').getPublicUrl(filePath);
        imageUrl = publicUrl;
      } catch (error) {
        alert('Görsel yüklenirken beklenmeyen hata: ' + (error as Error).message);
        setLoading(false);
        return;
      }
    }

    const dataToSubmit = {
      ...formData,
      image_url: imageUrl,
      slug: slugify(formData.title),
      author_id: user.id,
      author_name: user.email,
      published_at: formData.status === 'published' ? new Date().toISOString() : null,
    };

    try {
      if (isEditMode) {
        const { error } = await supabase.from('news').update(dataToSubmit).eq('id', id);
        if (error) throw error;
        alert('Haber başarıyla güncellendi!');
      } else {
        const { error } = await supabase.from('news').insert(dataToSubmit);
        if (error) throw error;
        alert('Haber başarıyla oluşturuldu!');
      }
      navigate('/admin/manage-news');
    } catch (error) {
      alert('Form gönderilirken bir hata oluştu: ' + (error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const MDEOptions = useMemo(() => {
    return {
      spellChecker: false,
      maxHeight: "400px",
      autofocus: true,
      placeholder: "Haberin içeriğini buraya yazın (Markdown desteklenir)...",
      status: false,
    } as SimpleMDEOptions;
  }, []);

  if (loading && isEditMode) return <Loading fullScreen />;

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <header className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800">{isEditMode ? 'Haberi Düzenle' : 'Yeni Haber Oluştur'}</h1>
        <p className="text-gray-500 mt-1">Formu doldurarak haberinizi yayınlayın veya taslak olarak kaydedin.</p>
      </header>
      
      <form onSubmit={handleSubmit((data) => onSubmit(data))} className="bg-white p-8 rounded-lg shadow-md space-y-6">
        {/* Title */}
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-700">Başlık</label>
          <Controller name="title" control={control} render={({ field }) => (
            <input id="title" {...field} value={field.value || ''} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
          )} />
          {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title.message}</p>}
        </div>

        {/* Summary */}
        <div>
          <label htmlFor="summary" className="block text-sm font-medium text-gray-700">Özet</label>
          <Controller name="summary" control={control} render={({ field }) => (
            <textarea id="summary" {...field} value={field.value || ''} rows={3} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm" />
          )} />
          {errors.summary && <p className="text-red-500 text-xs mt-1">{errors.summary.message}</p>}
        </div>

        {/* Content */}
        <div>
          <label className="block text-sm font-medium text-gray-700">İçerik (Markdown)</label>
          <Controller name="content" control={control} render={({ field }) => (
             <SimpleMDE {...field} value={field.value || ''} options={MDEOptions} />
          )} />
          {errors.content && <p className="text-red-500 text-xs mt-1">{errors.content.message}</p>}
        </div>

        {/* Image Upload */}
        <Controller
          name="image_url"
          control={control}
          render={({ field }) => (
            <ImageUpload
              label="Haber Görseli"
              value={field.value || ''}
              onChange={(url) => {
                field.onChange(url);
                setImagePreview(url);
              }}
              folder="news"
              helperText="Önerilen boyut: 1200x630 piksel (sosyal medya uyumlu)"
              previewHeight="h-48"
            />
          )}
        />

        {/* Category, Status, Featured */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label htmlFor="category" className="block text-sm font-medium text-gray-700">Kategori</label>
            <Controller name="category" control={control} render={({ field }) => (
                <select {...field} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm">
                    <option value="university">Üniversite</option>
                    <option value="alumni">Mezunlar</option>
                    <option value="research">Araştırma</option>
                    <option value="events">Etkinlikler</option>
                    <option value="achievements">Başarılar</option>
                </select>
            )} />
          </div>
          <div>
            <label htmlFor="status" className="block text-sm font-medium text-gray-700">Durum</label>
            <Controller name="status" control={control} render={({ field }) => (
                <select {...field} className="mt-1 block w-full border-gray-300 rounded-md shadow-sm">
                    <option value="draft">Taslak</option>
                    <option value="published">Yayınlandı</option>
                </select>
            )} />
          </div>
          <div className="flex items-end">
             <Controller name="featured" control={control} render={({ field: { value, onChange, ...field } }) => (
                <label className="flex items-center gap-2">
                    <input type="checkbox" {...field} checked={value} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-blue-600" />
                    <span className="text-sm text-gray-700">Öne Çıkan Haber</span>
                </label>
            )} />
          </div>
        </div>
        
        {/* Actions */}
        <div className="flex justify-end gap-4 pt-4 border-t">
            <button type="button" onClick={() => navigate('/admin/manage-news')} className="py-2 px-4 rounded-md text-gray-700 bg-gray-100 hover:bg-gray-200">
                İptal
            </button>
            <button 
                type="submit" 
                disabled={isSubmitting || loading} 
                className="inline-flex items-center gap-2 py-2 px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300"
            >
                {isSubmitting ? <Save className="animate-spin" /> : <Send />}
                <span>{isEditMode ? 'Değişiklikleri Kaydet' : 'Haberi Yayınla'}</span>
            </button>
        </div>
      </form>
    </div>
  );
};

export default NewsForm; 