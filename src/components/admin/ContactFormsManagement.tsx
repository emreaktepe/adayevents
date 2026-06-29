import React, { useCallback, useEffect, useState } from 'react';
import {
  fetchContactFormStats,
  fetchContactFormSubmissions,
  fetchNewContactFormCount,
  updateContactFormStatus,
} from '../../services/contactFormService';
import type { ContactFormStatus, ContactFormSubmission } from '../../types/contactForm';
import Button from '../ui/Button';
import Loading from '../ui/Loading';
import {
  CheckCircle,
  Clock,
  Eye,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
  Search,
  User,
  X,
} from 'lucide-react';

interface ContactFormsManagementProps {
  onNewCountChange?: (count: number) => void;
}

const STATUS_LABELS: Record<ContactFormStatus, string> = {
  new: 'Yeni',
  read: 'Okundu',
  resolved: 'Çözüldü',
};

const SOURCE_LABELS: Record<string, string> = {
  contact_form: 'İletişim Formu',
  iletisim_page: 'İletişim Sayfası',
  onboarding_tc_duplicate: 'Onboarding (TC Çakışması)',
};

const ContactFormsManagement: React.FC<ContactFormsManagementProps> = ({
  onNewCountChange,
}) => {
  const [submissions, setSubmissions] = useState<ContactFormSubmission[]>([]);
  const [statusFilter, setStatusFilter] = useState<ContactFormStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [stats, setStats] = useState<Record<ContactFormStatus, number>>({
    new: 0,
    read: 0,
    resolved: 0,
  });
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selected, setSelected] = useState<ContactFormSubmission | null>(null);
  const [adminNotes, setAdminNotes] = useState('');

  const fetchSubmissions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, formStats, newCount] = await Promise.all([
        fetchContactFormSubmissions(statusFilter),
        fetchContactFormStats(),
        fetchNewContactFormCount(),
      ]);
      setSubmissions(data);
      setStats(formStats);
      onNewCountChange?.(newCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Yüklenemedi');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, onNewCountChange]);

  useEffect(() => {
    fetchSubmissions();
  }, [fetchSubmissions]);

  const openDetail = (submission: ContactFormSubmission) => {
    setSelected(submission);
    setAdminNotes(submission.admin_notes ?? '');
    if (submission.status === 'new') {
      handleStatusUpdate(submission.id, 'read', submission.admin_notes ?? '', false);
    }
  };

  const handleStatusUpdate = async (
    id: string,
    status: ContactFormStatus,
    notes?: string,
    showFeedback = true
  ) => {
    setActionLoading(id);
    if (showFeedback) {
      setSuccess(null);
      setError(null);
    }
    try {
      await updateContactFormStatus(id, status, notes);
      if (showFeedback) {
        setSuccess('Durum güncellendi.');
      }
      await fetchSubmissions();
      if (selected?.id === id) {
        setSelected((prev) =>
          prev ? { ...prev, status, admin_notes: notes ?? prev.admin_notes } : null
        );
      }
    } catch (err) {
      if (showFeedback) {
        setError(err instanceof Error ? err.message : 'Güncelleme başarısız');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const filteredSubmissions = submissions.filter((submission) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    const fullName = `${submission.first_name} ${submission.last_name}`.toLowerCase();
    return (
      fullName.includes(q) ||
      submission.email.toLowerCase().includes(q) ||
      submission.message.toLowerCase().includes(q) ||
      (submission.phone ?? '').includes(q)
    );
  });

  const statusBadgeClass = (status: ContactFormStatus) => {
    switch (status) {
      case 'new':
        return 'bg-amber-100 text-amber-800';
      case 'read':
        return 'bg-blue-100 text-blue-800';
      case 'resolved':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading && submissions.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <Loading />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-[#E30613]" />
            İletişim Formları
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Kullanıcılardan gelen iletişim talepleri
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ContactFormStatus | 'all')}
            className="text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Tümü</option>
            <option value="new">Yeni</option>
            <option value="read">Okundu</option>
            <option value="resolved">Çözüldü</option>
          </select>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchSubmissions}
            leftIcon={<RefreshCw className="h-4 w-4" />}
          >
            Yenile
          </Button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3">
          {error}
        </div>
      )}
      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg p-3">
          {success}
        </div>
      )}

      {filteredSubmissions.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <MessageSquare className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 text-sm">
            {submissions.length === 0
              ? 'Henüz iletişim formu gönderisi yok.'
              : 'Arama kriterlerine uygun form bulunamadı.'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Tarih
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Ad Soyad
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    E-posta
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Kaynak
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Durum
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    İşlem
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredSubmissions.map((submission) => (
                  <tr key={submission.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-gray-400" />
                        {formatDate(submission.created_at)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">
                      {submission.first_name} {submission.last_name}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {submission.email}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {SOURCE_LABELS[submission.source] ?? submission.source}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${statusBadgeClass(submission.status)}`}>
                        {STATUS_LABELS[submission.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openDetail(submission)}
                        leftIcon={<Eye className="h-4 w-4" />}
                      >
                        Görüntüle
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900">İletişim Detayı</h3>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-2 rounded-lg hover:bg-gray-100"
              >
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-center gap-2">
                <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${statusBadgeClass(selected.status)}`}>
                  {STATUS_LABELS[selected.status]}
                </span>
                <span className="text-xs text-gray-400">
                  {formatDate(selected.created_at)}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 text-sm">
                <div className="flex items-start gap-2">
                  <User className="h-4 w-4 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-gray-500 text-xs">Ad Soyad</p>
                    <p className="font-medium">
                      {selected.first_name} {selected.last_name}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Mail className="h-4 w-4 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-gray-500 text-xs">E-posta</p>
                    <a
                      href={`mailto:${selected.email}`}
                      className="font-medium text-blue-600 hover:underline"
                    >
                      {selected.email}
                    </a>
                  </div>
                </div>
                {selected.phone && (
                  <div className="flex items-start gap-2">
                    <Phone className="h-4 w-4 text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-gray-500 text-xs">Telefon</p>
                      <p className="font-medium">{selected.phone}</p>
                    </div>
                  </div>
                )}
                <div className="flex items-start gap-2">
                  <MessageSquare className="h-4 w-4 text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-gray-500 text-xs">Mesaj</p>
                    <p className="text-gray-800 whitespace-pre-wrap">{selected.message}</p>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  Admin Notları
                </label>
                <textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  rows={3}
                  className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="İç notlar..."
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                {selected.status !== 'read' && (
                  <Button
                    variant="outline"
                    size="sm"
                    isLoading={actionLoading === selected.id}
                    onClick={() =>
                      handleStatusUpdate(selected.id, 'read', adminNotes)
                    }
                  >
                    Okundu Olarak İşaretle
                  </Button>
                )}
                {selected.status !== 'resolved' && (
                  <Button
                    size="sm"
                    isLoading={actionLoading === selected.id}
                    leftIcon={<CheckCircle className="h-4 w-4" />}
                    onClick={() =>
                      handleStatusUpdate(selected.id, 'resolved', adminNotes)
                    }
                    className="bg-green-600 hover:bg-green-700"
                  >
                    Çözüldü
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContactFormsManagement;
