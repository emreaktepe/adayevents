import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Archive, Loader2, Upload } from 'lucide-react';
import AdminFilterBar from './AdminFilterBar';
import ArchiveItemCard from '../archive/ArchiveItemCard';
import ArchiveLightbox from '../archive/ArchiveLightbox';
import { bilgiArchiveService } from '../../services/bilgiArchiveService';
import type { BilgiArchiveItem } from '../../types/bilgiArchive';
import { useAuthStore } from '../../store/authStore';

const DEFAULT_FILTERS = {
  status: 'pending_review',
  graduationYear: 'all',
  faculty: 'all',
  tag: '',
};

interface ArchiveManagementProps {
  isAdmin?: boolean;
}

const ArchiveManagement: React.FC<ArchiveManagementProps> = ({ isAdmin = false }) => {
  const { userRole } = useAuthStore();
  const adminMode = isAdmin || userRole === 'admin';

  const [items, setItems] = useState<BilgiArchiveItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [bulkUploading, setBulkUploading] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);
  const [bulkSuccess, setBulkSuccess] = useState<string | null>(null);
  const [bulkForm, setBulkForm] = useState({
    contributorName: '',
    graduationYear: '',
    faculty: '',
    department: '',
    caption: '',
  });
  const bulkFileRef = useRef<HTMLInputElement>(null);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const data = await bilgiArchiveService.getModerationQueue({
        status: filters.status as 'pending_review' | 'approved' | 'rejected' | 'all',
        graduationYear: filters.graduationYear,
        faculty: filters.faculty,
        search,
        tag: filters.tag,
      });
      setItems(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters, search]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const facultyOptions = useMemo(() => {
    const set = new Set<string>();
    items.forEach((i) => {
      if (i.faculty?.trim()) set.add(i.faculty.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [items]);

  const yearOptions = useMemo(() => {
    const set = new Set<number>();
    items.forEach((i) => {
      if (i.graduation_year) set.add(i.graduation_year);
    });
    return Array.from(set).sort((a, b) => b - a);
  }, [items]);

  const handleApprove = async (id: string) => {
    setActionLoading(id);
    try {
      await bilgiArchiveService.approveArchiveItem(id);
      await loadItems();
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (id: string) => {
    const reason = window.prompt('Red sebebini girin:');
    if (reason === null) return;
    setActionLoading(id);
    try {
      await bilgiArchiveService.rejectArchiveItem(id, reason);
      await loadItems();
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Bu görseli kalıcı olarak silmek istediğinize emin misiniz?')) return;
    setActionLoading(id);
    try {
      await bilgiArchiveService.deleteArchiveItem(id);
      await loadItems();
    } finally {
      setActionLoading(null);
    }
  };

  const handleBulkUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBulkUploading(true);
    setBulkError(null);
    setBulkSuccess(null);
    try {
      const uploaded = await bilgiArchiveService.adminBulkUpload({
        files: Array.from(files),
        contributorName: bulkForm.contributorName,
        graduationYear: bulkForm.graduationYear
          ? parseInt(bulkForm.graduationYear, 10)
          : undefined,
        faculty: bulkForm.faculty || undefined,
        department: bulkForm.department || undefined,
        caption: bulkForm.caption || undefined,
      });
      setBulkSuccess(`${uploaded.length} görsel yüklendi ve onaylandı.`);
      if (bulkFileRef.current) bulkFileRef.current.value = '';
      await loadItems();
    } catch (err) {
      setBulkError(err instanceof Error ? err.message : 'Toplu yükleme başarısız');
    } finally {
      setBulkUploading(false);
    }
  };

  const inspectItem = items.find((_, i) => i === lightboxIndex);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Archive className="h-5 w-5 text-primary-600" />
          Bilgi Arşiv Yönetimi
        </h2>
        <p className="text-sm text-gray-600 mt-1">
          Mezunların yüklediği arşiv fotoğraflarını inceleyin, onaylayın veya reddedin.
        </p>
      </div>

      <AdminFilterBar
        searchPlaceholder="Ad, soyad veya açıklama ara..."
        searchValue={search}
        onSearchChange={setSearch}
        fields={[
          {
            key: 'status',
            label: 'Durum',
            type: 'select',
            primary: true,
            defaultValue: 'all',
            options: [
              { value: 'all', label: 'Tümü' },
              { value: 'pending_review', label: 'Beklemede' },
              { value: 'approved', label: 'Onaylandı' },
              { value: 'rejected', label: 'Reddedildi' },
            ],
          },
          {
            key: 'graduationYear',
            label: 'Mezuniyet yılı',
            type: 'select',
            primary: true,
            defaultValue: 'all',
            options: [
              { value: 'all', label: 'Tüm yıllar' },
              ...yearOptions.map((y) => ({ value: String(y), label: String(y) })),
            ],
          },
          {
            key: 'faculty',
            label: 'Fakülte',
            type: 'select',
            defaultValue: 'all',
            options: [
              { value: 'all', label: 'Tüm fakülteler' },
              ...facultyOptions.map((f) => ({ value: f, label: f })),
            ],
          },
          {
            key: 'tag',
            label: 'Etiket',
            type: 'text',
            placeholder: 'Etiket ara...',
          },
        ]}
        values={filters}
        onFieldChange={(key, value) => setFilters((prev) => ({ ...prev, [key]: value }))}
        onClearAll={() => {
          setFilters(DEFAULT_FILTERS);
          setSearch('');
        }}
      />

      {adminMode && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-4">
          <h3 className="font-medium text-gray-900 flex items-center gap-2">
            <Upload className="h-4 w-4" />
            Admin Toplu Görsel Yükleme
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="Mezun ad soyad *"
              value={bulkForm.contributorName}
              onChange={(e) => setBulkForm((p) => ({ ...p, contributorName: e.target.value }))}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              placeholder="Mezuniyet yılı"
              value={bulkForm.graduationYear}
              onChange={(e) => setBulkForm((p) => ({ ...p, graduationYear: e.target.value }))}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Fakülte"
              value={bulkForm.faculty}
              onChange={(e) => setBulkForm((p) => ({ ...p, faculty: e.target.value }))}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Bölüm"
              value={bulkForm.department}
              onChange={(e) => setBulkForm((p) => ({ ...p, department: e.target.value }))}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Açıklama"
              value={bulkForm.caption}
              onChange={(e) => setBulkForm((p) => ({ ...p, caption: e.target.value }))}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm md:col-span-2"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => bulkFileRef.current?.click()}
              disabled={bulkUploading || !bulkForm.contributorName.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {bulkUploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              Görselleri Seç ve Yükle
            </button>
            <input
              ref={bulkFileRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              multiple
              className="hidden"
              onChange={(e) => handleBulkUpload(e.target.files)}
            />
          </div>
          {bulkError && (
            <p className="text-sm text-red-600">{bulkError}</p>
          )}
          {bulkSuccess && (
            <p className="text-sm text-green-600">{bulkSuccess}</p>
          )}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-200 py-16 text-center text-sm text-gray-500">
          Filtrelere uygun arşiv kaydı bulunamadı.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {items.map((item, idx) => (
            <ArchiveItemCard
              key={item.id}
              item={item}
              onInspect={() => setLightboxIndex(idx)}
              onApprove={handleApprove}
              onReject={handleReject}
              onDelete={handleDelete}
              actionLoading={actionLoading}
            />
          ))}
        </div>
      )}

      {lightboxIndex !== null && inspectItem && (
        <ArchiveLightbox
          items={items}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onNavigate={setLightboxIndex}
        />
      )}
    </div>
  );
};

export default ArchiveManagement;
