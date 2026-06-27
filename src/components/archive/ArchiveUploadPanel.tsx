import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ARCHIVE_MAX_USER_ITEMS,
  ARCHIVE_STATUS_COLORS,
  ARCHIVE_STATUS_LABELS,
  BilgiArchiveItem,
} from '../../types/bilgiArchive';
import { bilgiArchiveService } from '../../services/bilgiArchiveService';
import { ImagePlus, Loader2, Trash2, Upload } from 'lucide-react';

const ArchiveUploadPanel: React.FC = () => {
  const [items, setItems] = useState<BilgiArchiveItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [caption, setCaption] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [showOnProfile, setShowOnProfile] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await bilgiArchiveService.getMyArchiveItems();
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Arşiv yüklenemedi');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  useEffect(() => {
    const syncProfileVisibility = async () => {
      const hasProfileItems = items.some(
        (i) => i.status === 'approved' && i.show_on_profile && i.consent_for_project
      );
      if (hasProfileItems) {
        await bilgiArchiveService.enableArchiveVisibleOnProfile();
      }
    };
    if (!loading && items.length > 0) {
      syncProfileVisibility();
    }
  }, [items, loading]);

  const activeCount = items.filter((i) =>
    i.source === 'user' && ['pending_review', 'approved'].includes(i.status)
  ).length;

  const handleUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    if (!consent) {
      setError('Bilgi Arşiv projesinde kullanım onayı zorunludur.');
      return;
    }

    setUploading(true);
    setError(null);
    try {
      for (let i = 0; i < files.length; i++) {
        await bilgiArchiveService.uploadArchiveItem({
          file: files[i],
          caption: caption || undefined,
          academicYear: academicYear ? parseInt(academicYear, 10) : undefined,
          showOnProfile,
          consentForProject: true,
        });
      }
      if (showOnProfile) {
        await bilgiArchiveService.enableArchiveVisibleOnProfile();
      }
      setCaption('');
      setAcademicYear('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadItems();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Yükleme başarısız');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Bu fotoğrafı silmek istediğinize emin misiniz?')) return;
    setDeletingId(id);
    try {
      await bilgiArchiveService.deleteArchiveItem(id);
      await loadItems();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Silme başarısız');
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleProfile = async (item: BilgiArchiveItem) => {
    try {
      const next = !item.show_on_profile;
      await bilgiArchiveService.updateArchiveItem(item.id, {
        showOnProfile: next,
      });
      if (next) {
        await bilgiArchiveService.enableArchiveVisibleOnProfile();
      }
      await loadItems();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Güncelleme başarısız');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900">Bilgi Arşiv</h3>
        <p className="mt-1 text-sm text-gray-500">
          Üniversite döneminize ait fotoğrafları paylaşın. Onaylanan görseller Bilgi Arşiv vitrininde
          sergilenebilir.
        </p>
      </div>

      <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Açıklama (opsiyonel)</label>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Kampüs, etkinlik, anı..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Akademik yıl (opsiyonel)</label>
            <input
              type="number"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              placeholder="ör. 2018"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
          />
          <span className="text-sm text-gray-700">
            Bu görselin Bilgi Arşiv projesinde kullanılmasına izin veriyorum. Onay sonrası vitrinde
            sergilenebilir.
          </span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={showOnProfile}
            onChange={(e) => setShowOnProfile(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
          />
          <span className="text-sm text-gray-600">Onaylanınca profilimde göster</span>
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading || activeCount >= ARCHIVE_MAX_USER_ITEMS}
            className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            Fotoğraf Yükle
          </button>
          <span className="text-xs text-gray-500">
            {activeCount} / {ARCHIVE_MAX_USER_ITEMS} fotoğraf
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(e) => handleUpload(e.target.files)}
          />
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 py-12 text-center">
          <ImagePlus className="mx-auto h-10 w-10 text-gray-300" />
          <p className="mt-3 text-sm text-gray-500">Henüz arşiv fotoğrafı eklemediniz.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
            >
              <div className="relative aspect-[4/3]">
                <img
                  src={item.image_url}
                  alt={item.caption || 'Arşiv'}
                  className="h-full w-full object-cover"
                />
                <span
                  className={`absolute top-2 left-2 rounded-full px-2 py-0.5 text-xs font-medium ${
                    ARCHIVE_STATUS_COLORS[item.status]
                  }`}
                >
                  {ARCHIVE_STATUS_LABELS[item.status]}
                </span>
              </div>
              <div className="p-3 space-y-2">
                {item.caption && (
                  <p className="text-sm text-gray-700 line-clamp-2">{item.caption}</p>
                )}
                {item.rejection_reason && item.status === 'rejected' && (
                  <p className="text-xs text-red-600">Red sebebi: {item.rejection_reason}</p>
                )}
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-xs text-gray-600">
                    <input
                      type="checkbox"
                      checked={item.show_on_profile}
                      disabled={item.status !== 'approved'}
                      onChange={() => handleToggleProfile(item)}
                      className="h-3.5 w-3.5 rounded border-gray-300"
                    />
                    Profilde
                  </label>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    disabled={deletingId === item.id}
                    className="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Sil
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ArchiveUploadPanel;
