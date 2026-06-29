import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, Trash2, Eye, EyeOff, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { heroPosterService, type HeroPoster } from '../../services/heroPosterService';
import { useAuthStore } from '../../store/authStore';
import Button from '../ui/Button';

const HeroPostersManagement: React.FC = () => {
  const { supabaseUser } = useAuthStore();
  const adminId = (supabaseUser as { id?: string })?.id || '';
  const [posters, setPosters] = useState<HeroPoster[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeCount = posters.filter((p) => p.is_active).length;

  const load = async () => {
    setLoading(true);
    try {
      setPosters(await heroPosterService.getAllPosters());
    } catch (err) {
      console.error(err);
      toast.error('Afişler yüklenemedi. Migration çalıştırıldı mı?');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) {
          toast.error(`${file.name} bir görsel değil, atlandı.`);
          continue;
        }
        const created = await heroPosterService.uploadPoster(file, adminId);
        setPosters((prev) => [...prev, created]);
      }
      toast.success('Afiş(ler) eklendi.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Yükleme başarısız.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleToggle = async (poster: HeroPoster) => {
    const next = !poster.is_active;
    setPosters((prev) => prev.map((p) => (p.id === poster.id ? { ...p, is_active: next } : p)));
    try {
      await heroPosterService.toggleActive(poster.id, next);
    } catch {
      toast.error('Güncellenemedi.');
      setPosters((prev) => prev.map((p) => (p.id === poster.id ? { ...p, is_active: poster.is_active } : p)));
    }
  };

  const handleDelete = async (poster: HeroPoster) => {
    if (!window.confirm('Bu afiş silinsin mi?')) return;
    const prev = posters;
    setPosters((p) => p.filter((x) => x.id !== poster.id));
    try {
      await heroPosterService.deletePoster(poster);
      toast.success('Afiş silindi.');
    } catch {
      toast.error('Silinemedi.');
      setPosters(prev);
    }
  };

  return (
    <div className="bg-white rounded-xl border p-6 max-w-3xl">
      <div className="flex items-start justify-between gap-4 mb-1">
        <h2 className="font-bold text-gray-900">Ana Sayfa Afişleri (Hero Kolajı)</h2>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <Button size="sm" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
          {uploading ? 'Yükleniyor...' : 'Afiş Ekle'}
        </Button>
      </div>
      <p className="text-sm text-gray-500 mb-4">
        Ana sayfanın sağındaki sticker kolajında, <strong>aktif</strong> afişler arasından ziyaretçiye her açılışta
        rastgele <strong>3 tanesi</strong> gösterilir. En az 3 afişi aktif tutmanızı öneririz.
      </p>

      <div
        className={`mb-4 text-sm rounded-lg px-3 py-2 ${
          activeCount >= 3 ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'
        }`}
      >
        {activeCount} afiş aktif
        {activeCount < 3 && ' — en az 3 afiş aktif olmalı, aksi halde varsayılan görseller gösterilir.'}
      </div>

      {loading ? (
        <div className="py-10 flex justify-center text-gray-400">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : posters.length === 0 ? (
        <p className="text-sm text-gray-500 py-6 text-center">Henüz afiş yok. &quot;Afiş Ekle&quot; ile görsel yükleyin.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {posters.map((poster) => (
            <div
              key={poster.id}
              className={`group relative rounded-lg overflow-hidden border-2 ${
                poster.is_active ? 'border-aday-blue' : 'border-gray-200 opacity-60'
              }`}
            >
              <img src={poster.image_url} alt={poster.title || ''} className="w-full aspect-[3/4] object-cover" />
              {poster.title && (
                <div className="absolute bottom-0 inset-x-0 bg-black/50 text-white text-[11px] px-1.5 py-1 truncate">
                  {poster.title}
                </div>
              )}
              <div className="absolute top-1.5 right-1.5 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  type="button"
                  onClick={() => handleToggle(poster)}
                  title={poster.is_active ? 'Pasifleştir' : 'Aktifleştir'}
                  className="w-7 h-7 rounded-full bg-white/90 hover:bg-white flex items-center justify-center text-gray-700 shadow"
                >
                  {poster.is_active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(poster)}
                  title="Sil"
                  className="w-7 h-7 rounded-full bg-white/90 hover:bg-red-50 flex items-center justify-center text-red-600 shadow"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              {poster.is_active && (
                <span className="absolute top-1.5 left-1.5 text-[10px] font-medium bg-aday-blue text-white px-1.5 py-0.5 rounded-full">
                  Aktif
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default HeroPostersManagement;
