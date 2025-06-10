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
import { Upload, Image, Type, List, Tag, Check, Send, Save } from 'lucide-react';
import Loading from '../../components/ui/Loading';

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
  // En temel debug - component yüklendi mi?
  console.log('🚨🚨🚨 NEWSFORM COMPONENT LOADED 🚨🚨🚨');
  // alert('NewsForm component yüklendi!'); // Popup alert kaldırıldı
  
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

  // Debug errors whenever they change
  React.useEffect(() => {
    if (Object.keys(errors).length > 0) {
      console.log('🚨 Form validation errors:', errors);
    }
  }, [errors]);

  // Debug form state
  React.useEffect(() => {
    console.log('📊 Form state:', { isSubmitting, errors, loading });
  }, [isSubmitting, errors, loading]);

  useEffect(() => {
    if (isEditMode && id) {
      const fetchNewsData = async () => {
        console.log('🔄 Edit modunda data fetch başlıyor...', { id });
        setLoading(true);
        
        try {
          const { data, error } = await supabase.from('news').select('*').eq('id', id).single();
          console.log('📊 Fetch sonucu:', { data, error });
          
          if (error) {
            console.error('❌ Data fetch hatası:', error);
            alert('Haber verisi yüklenirken hata oluştu: ' + error.message);
            setLoading(false);
            return;
          }
          
          if (data) {
            console.log('✅ Data başarıyla yüklendi, form reset ediliyor...', data);
            reset(data);
            if (data.image_url) {
              setImagePreview(data.image_url);
              console.log('🖼️ Image preview set edildi:', data.image_url);
            }
          } else {
            console.warn('⚠️ Data bulunamadı');
            alert('Haber bulunamadı!');
          }
        } catch (error) {
          console.error('💥 Fetch exception:', error);
          alert('Beklenmeyen hata: ' + (error as Error).message);
        } finally {
          setLoading(false);
          console.log('🏁 Data fetch tamamlandı');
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
    console.log('🔥 onSubmit başladı', { formData, user, isEditMode, id });
    
    if (!user) {
      alert("Bu işlemi yapmak için giriş yapmış olmalısınız.");
      return;
    }

    setLoading(true);
    let imageUrl = formData.image_url || '';

    console.log('📷 Image upload kontrolü', { imageFile, imageUrl });

    // 1. Handle image upload - BUCKET MEVCUT
    if (imageFile) {
      console.log('📤 Image upload başlıyor...');
      
      try {
        // Image upload
        const fileExt = imageFile.name.split('.').pop();
        const fileName = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
        const filePath = `news/${user.id}/${fileName}`;
        
        console.log('📁 Upload path:', filePath);
        
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('images')
          .upload(filePath, imageFile, {
            cacheControl: '3600',
            upsert: false
          });
          
        console.log('📊 Upload result:', { uploadData, uploadError });
          
        if (uploadError) {
          console.error('❌ Image upload error detailed:', uploadError);
          alert('Görsel yüklenirken bir hata oluştu: ' + uploadError.message);
          setLoading(false);
          return;
        }
        
        // Public URL'i al
        const { data: { publicUrl } } = supabase.storage.from('images').getPublicUrl(filePath);
        imageUrl = publicUrl;
        console.log('✅ Image upload başarılı:', imageUrl);
        
      } catch (error) {
        console.error('💥 Image upload exception:', error);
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
      author_name: user.email, // Or a profile name if available
      published_at: formData.status === 'published' ? new Date().toISOString() : null,
    };
    
    console.log('📝 Gönderilecek data:', dataToSubmit);
    
    // 2. Insert or Update data
    try {
      if (isEditMode) {
        console.log('🔄 Güncelleme modu - ID:', id);
        const { data, error } = await supabase.from('news').update(dataToSubmit).eq('id', id);
        console.log('📊 Update sonucu:', { data, error });
        if (error) throw error;
        alert('Haber başarıyla güncellendi!');
      } else {
        console.log('➕ Yeni haber oluşturma modu');
        const { data, error } = await supabase.from('news').insert(dataToSubmit);
        console.log('📊 Insert sonucu:', { data, error });
        if (error) throw error;
        alert('Haber başarıyla oluşturuldu!');
      }
      console.log('🚀 Navigate başlıyor...');
      navigate('/admin/manage-news');
    } catch (error) {
      console.error('❌ Error submitting form:', error);
      alert('Form gönderilirken bir hata oluştu: ' + (error as Error).message);
    } finally {
      setLoading(false);
      console.log('✅ onSubmit tamamlandı');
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

  // Component başında debug
  console.log('🏗️ NewsForm component render edildi', { 
    isEditMode, 
    id, 
    user: user?.email, 
    errors: Object.keys(errors),
    isSubmitting,
    loading 
  });

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <header className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800">{isEditMode ? 'Haberi Düzenle' : 'Yeni Haber Oluştur'}</h1>
        <p className="text-gray-500 mt-1">Formu doldurarak haberinizi yayınlayın veya taslak olarak kaydedin.</p>
        
        {/* Debug Test Button - Geçici */}
        <button 
          type="button" 
          onClick={() => console.log('🧪 TEST: Buton çalışıyor!')}
          className="mt-2 px-4 py-2 bg-green-500 text-white rounded text-sm"
        >
          Console Test (Geçici)
        </button>
      </header>
      
      <form onSubmit={(e) => {
        console.log('📋 Form submit event tetiklendi', { event: e });
        e.preventDefault(); // Prevent default temporarily
        console.log('🔥 Manuel submit test başlıyor...');
        handleSubmit((data) => {
          console.log('✅ Form validation passed!', data);
          onSubmit(data);
        }, (errors) => {
          console.log('❌ Form validation failed!', errors);
        })(e);
      }} className="bg-white p-8 rounded-lg shadow-md space-y-6">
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
        <div className="flex items-center gap-6">
            <div className="shrink-0">
                {imagePreview ? (
                    <img src={imagePreview} alt="Preview" className="h-24 w-24 rounded-lg object-cover" />
                ) : (
                    <div className="h-24 w-24 bg-gray-100 rounded-lg flex items-center justify-center">
                        <Image className="h-10 w-10 text-gray-400" />
                    </div>
                )}
            </div>
            <label className="block">
                <span className="sr-only">Choose profile photo</span>
                <input type="file" onChange={handleImageChange} accept="image/png, image/jpeg, image/webp" className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"/>
            </label>
        </div>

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
                onClick={() => console.log('🖱️ Submit butonu tıklandı', { isSubmitting, loading })}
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