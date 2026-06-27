import React, { useState, useEffect, useRef, useMemo } from 'react';
import { adminService, SystemUser, UserFilters, getSystemUserPipelineStatus } from '../../services/adminService';
import { userDeletionService } from '../../services/userDeletionService';
import { useAuthStore } from '../../store/authStore';
import AdminFilterBar, { AdminFilterField } from './AdminFilterBar';
import { buildPublicUrl } from '../../lib/appUrl';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Loading from '../ui/Loading';
import DeleteUserConfirmModal, { DeleteUserTarget } from './DeleteUserConfirmModal';
import { ExcelExportService } from '../../utils/excelExport';
import { emailAPI } from '../../api/emailAPI';
import { 
  Users, 
  CheckCircle, 
  AlertTriangle, 
  Search, 
  RefreshCw, 
  Download, 
  GraduationCap, 
  Calendar,
  Shield,
  Settings,
  Clock,
  Mail,
  Send,
  X,
  Trash2,
} from 'lucide-react';

interface SystemUsersManagementProps {
  onUserUpdate?: () => void;
}

const ONBOARDING_FILTER_FIELDS: AdminFilterField[] = [
  {
    key: 'systemUserStatus',
    label: 'Süreç durumu',
    primary: true,
    options: [
      { value: 'all', label: 'Tüm süreçler' },
      { value: 'email_pending', label: 'Email onayı bekliyor' },
      { value: 'onboarding_pending', label: 'Onboarding bekliyor' },
      { value: 'rejected_reapply', label: 'Yeniden başvuru bekliyor' },
    ],
  },
  {
    key: 'role',
    label: 'Rol',
    primary: true,
    options: [
      { value: 'all', label: 'Tüm roller' },
      { value: 'admin', label: 'Admin' },
      { value: 'moderator', label: 'Moderatör' },
      { value: 'student', label: 'Öğrenci' },
      { value: 'alumni', label: 'Mezun' },
    ],
  },
  {
    key: 'status',
    label: 'Hesap durumu',
    options: [
      { value: 'all', label: 'Tüm hesaplar' },
      { value: 'active', label: 'Aktif hesap' },
      { value: 'inactive', label: 'Pasif hesap' },
    ],
  },
  {
    key: 'verificationStatus',
    label: 'E-posta doğrulama',
    options: [
      { value: 'all', label: 'Tüm e-postalar' },
      { value: 'verified', label: 'Doğrulanmış e-posta' },
      { value: 'unverified', label: 'Doğrulanmamış e-posta' },
    ],
  },
  {
    key: 'registrationPeriod',
    label: 'Kayıt tarihi',
    options: [
      { value: 'all', label: 'Tüm tarihler' },
      { value: 'week', label: 'Son 7 gün' },
      { value: 'month', label: 'Son 30 gün' },
    ],
  },
];

const SystemUsersManagement: React.FC<SystemUsersManagementProps> = () => {
  const { user: currentUser, userRole } = useAuthStore();
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [showBulkMail, setShowBulkMail] = useState(false);
  const [mailTemplate, setMailTemplate] = useState<'email_verification' | 'onboarding_completion' | 'general_reminder' | 'custom'>('onboarding_completion');
  const [customSubject, setCustomSubject] = useState('');
  const [customContent, setCustomContent] = useState('');
  const [sendingMail, setSendingMail] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteUserTarget | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Filter states
  const [filters, setFilters] = useState<UserFilters>({
    systemUserStatus: 'all',
    role: 'all',
    status: 'all',
    verificationStatus: 'all',
    registrationPeriod: 'all',
    searchTerm: '',
  });
  const [countApproximate, setCountApproximate] = useState(false);

  const [page, setPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const PAGE_SIZE = 50;
  const skipInitialFilterFetch = useRef(true);

  useEffect(() => {
    fetchUsers(0);
  }, []);

  useEffect(() => {
    if (skipInitialFilterFetch.current) {
      skipInitialFilterFetch.current = false;
      return;
    }
    const delayedFetch = setTimeout(() => {
      setPage(0);
      fetchUsers(0);
    }, 300);

    return () => clearTimeout(delayedFetch);
  }, [filters]);

  useEffect(() => {
    setSelectedUserIds(prev => prev.filter(id => users.some(user => user.id === id)));
  }, [users]);

  const fetchUsers = async (p = page) => {
    try {
      setLoading(true);
      setError(null);
      const result = await adminService.fetchOnboardingUsers(filters, p, PAGE_SIZE);
      setUsers(result.users);
      setTotalCount(result.totalCount);
      setCountApproximate(Boolean(result.countApproximate));
      setPage(p);
    } catch (error: unknown) {
      console.error('Error fetching system users:', error);
      const message = error instanceof Error ? error.message : 'Bilinmeyen hata';
      setError('Sistem kullanıcıları yüklenirken hata oluştu: ' + message);
    } finally {
      setLoading(false);
    }
  };

  const openDeleteModal = (user: SystemUser) => {
    setDeleteTarget({
      id: user.id,
      email: user.email,
      role: user.role,
      displayName: user.email,
    });
  };

  const handleConfirmDelete = async (adminConfirmedName: string) => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    setError(null);
    try {
      await userDeletionService.deleteUserManually(deleteTarget.id, adminConfirmedName);
      setSuccess('Kullanıcı kalıcı olarak silindi.');
      setDeleteTarget(null);
      await fetchUsers(page);
    } catch (err) {
      throw err;
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleFilterChange = (key: keyof UserFilters, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
    }));
  };

  const onboardingFilterValues = useMemo(
    () => ({
      systemUserStatus: filters.systemUserStatus ?? 'all',
      role: filters.role ?? 'all',
      status: filters.status ?? 'all',
      verificationStatus: filters.verificationStatus ?? 'all',
      registrationPeriod: filters.registrationPeriod ?? 'all',
    }),
    [filters]
  );

  const clearOnboardingFilters = () => {
    setFilters({
      systemUserStatus: 'all',
      role: 'all',
      status: 'all',
      verificationStatus: 'all',
      registrationPeriod: 'all',
      searchTerm: '',
    });
  };

  const exportUsers = () => {
    if (users.length === 0) {
      alert('Dışarı aktarılacak kullanıcı bulunamadı.');
      return;
    }

    try {
      ExcelExportService.exportSystemUsers(users);
    } catch (error) {
      console.error('❌ Excel export hatası:', error);
      alert('Excel dosyası oluşturulurken bir hata oluştu.');
    }
  };

  const mailTemplates = {
    email_verification: {
      subject: 'E-posta doğrulamanızı tamamlayın',
      title: 'E-posta doğrulama adımı bekliyor',
      body: 'Bilgi Mezun üyelik sürecinize devam edebilmeniz için e-posta adresinizi doğrulamanız gerekiyor. Lütfen gelen kutunuzu ve spam klasörünüzü kontrol edin.',
      actionText: 'Doğrulama Sayfasına Git',
      actionUrl: buildPublicUrl('/email-verification')
    },
    onboarding_completion: {
      subject: 'Üyelik başvurunuzu tamamlamayı unutmayın',
      title: 'Başvurunuzda birkaç adım kaldı',
      body: 'Hesabınız oluşturuldu ancak üyelik başvuru formunuz henüz tamamlanmamış görünüyor. Profil bilgilerinizi ve belgelerinizi tamamlayarak başvurunuzu yönetime iletebilirsiniz.',
      actionText: 'Başvurumu Tamamla',
      actionUrl: buildPublicUrl('/onboarding')
    },
    general_reminder: {
      subject: 'Bilgi Mezun üyelik süreciniz hakkında hatırlatma',
      title: 'Üyelik sürecinizi tamamlayın',
      body: 'Bilgi Mezun ağına katılımınız için üyelik sürecinizde bekleyen adımlar bulunuyor. Sisteme giriş yaparak durumunuzu kontrol edebilirsiniz.',
      actionText: 'Sisteme Giriş Yap',
      actionUrl: buildPublicUrl('/login')
    }
  };

  const selectedUsers = users.filter(user => selectedUserIds.includes(user.id));
  const selectedCount = selectedUsers.length;

  const handleToggleUserSelection = (userId: string) => {
    setSelectedUserIds(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSelectAllFiltered = () => {
    if (users.length === 0) return;

    if (selectedUserIds.length === users.length) {
      setSelectedUserIds([]);
      return;
    }

    setSelectedUserIds(users.map(user => user.id));
  };

  const getBulkMailContent = () => {
    if (mailTemplate === 'custom') {
      return {
        subject: customSubject.trim(),
        html: customContent.trim()
      };
    }

    const template = mailTemplates[mailTemplate];
    return {
      subject: template.subject,
      html: `
        <!DOCTYPE html>
        <html lang="tr">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${template.subject}</title>
        </head>
        <body style="margin:0; padding:0; background:#f7f7f8; font-family:Inter, Arial, sans-serif; color:#111827;">
          <div style="max-width:600px; margin:0 auto; padding:24px;">
            <div style="background:white; border-radius:18px; overflow:hidden; border:1px solid #e5e7eb; box-shadow:0 12px 30px rgba(0,58,112,0.10);">
              <div style="background:linear-gradient(135deg, #E30613 0%, #003A70 100%); padding:28px; color:white;">
                <img src="https://www.bilgimezun.com.tr/logolar/bilgimezunhtag.jpeg" alt="Bilgi Mezun Derneği" width="155" style="width:155px; max-width:155px; height:auto; margin-bottom:16px; border-radius:12px; background:#ffffff; padding:6px; display:block;" />
                <p style="margin:0 0 8px; color:#F9F1D3; font-size:12px; font-weight:700; letter-spacing:.08em; text-transform:uppercase;">Bilgi Mezun Derneği</p>
                <h1 style="margin:0; font-size:24px; line-height:1.25; color:white;">${template.title}</h1>
              </div>
              <div style="padding:28px;">
                <p style="margin:0 0 16px; font-size:16px; line-height:1.7;">Merhaba,</p>
                <p style="margin:0 0 24px; color:#374151; font-size:15px; line-height:1.7;">${template.body}</p>
                <div style="text-align:center; margin:28px 0;">
                  <a href="${template.actionUrl}" style="display:inline-block; background:#E30613; color:white; text-decoration:none; padding:13px 22px; border-radius:12px; font-weight:700; font-size:14px;">
                    ${template.actionText}
                  </a>
                </div>
                <div style="background:#FFF7F7; border:1px solid #FFDADA; border-left:4px solid #E30613; border-radius:14px; padding:14px 16px;">
                  <p style="margin:0; color:#74030A; font-size:13px; line-height:1.6;">Bu e-posta üyelik süreciniz hakkında bilgilendirme amacıyla gönderilmiştir.</p>
                </div>
              </div>
              <div style="padding:18px 28px; background:#003A70; color:#E6EEF5; font-size:12px; line-height:1.6;">
                <p style="margin:0;">Bilgi Mezun Derneği</p>
                <p style="margin:4px 0 0;">Sorularınız için <a href="mailto:info@bilgimezun.com.tr" style="color:#ffffff;">info@bilgimezun.com.tr</a></p>
              </div>
            </div>
          </div>
        </body>
        </html>
      `
    };
  };

  const handleSendBulkMail = async () => {
    if (selectedCount === 0) {
      setError('Lütfen mail gönderilecek en az bir kullanıcı seçin.');
      return;
    }

    const { subject, html } = getBulkMailContent();
    if (!subject || !html) {
      setError('Lütfen mail konusu ve içeriğini doldurun.');
      return;
    }

    try {
      setSendingMail(true);
      setError(null);
      setSuccess(null);

      const result = await emailAPI.sendEmails({
        recipients: selectedUsers.map(user => ({
          email: user.email,
          name: user.alumni ? `${user.alumni.first_name} ${user.alumni.last_name}` : user.email
        })),
        subject,
        html
      });

      if (!result.success) {
        throw new Error(result.error || 'Mail gönderimi başarısız.');
      }

      setSuccess(`${result.totalSent} kullanıcıya hatırlatma maili gönderildi${result.totalFailed ? `, ${result.totalFailed} gönderim başarısız.` : '.'}`);
      setShowBulkMail(false);
      setSelectedUserIds([]);
    } catch (error: any) {
      console.error('Bulk reminder email error:', error);
      setError('Toplu mail gönderilirken hata oluştu: ' + (error?.message || 'Bilinmeyen hata'));
    } finally {
      setSendingMail(false);
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin': return 'bg-red-500 text-white';
      case 'moderator': return 'bg-purple-500 text-white';
      case 'student': return 'bg-green-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin': return Shield;
      case 'moderator': return Settings;
      case 'student': return GraduationCap;
      default: return Users;
    }
  };

  const getStatusColor = (isActive: boolean) => {
    return isActive ? 'success' : 'error';
  };

  const getStatusText = (isActive: boolean) => {
    return isActive ? 'Aktif' : 'Pasif';
  };

  const getPipelineStatus = (user: SystemUser) => {
    switch (getSystemUserPipelineStatus(user)) {
      case 'rejected_reapply':
        return {
          label: 'Yeniden başvuru bekliyor',
          className: 'bg-red-100 text-red-800 border-red-200',
        };
      case 'email_pending':
        return {
          label: 'Email onayı bekliyor',
          className: 'bg-amber-100 text-amber-800 border-amber-200',
        };
      case 'onboarding_pending':
        return {
          label: 'Onboarding bekliyor',
          className: 'bg-blue-100 text-blue-800 border-blue-200',
        };
      default:
        return {
          label: 'Bilinmeyen durum',
          className: 'bg-gray-100 text-gray-800 border-gray-200',
        };
    }
  };

  const pipelineStats = useMemo(() => ({
    emailPending: users.filter((u) => getSystemUserPipelineStatus(u) === 'email_pending').length,
    onboardingPending: users.filter((u) => getSystemUserPipelineStatus(u) === 'onboarding_pending').length,
    rejectedReapply: users.filter((u) => getSystemUserPipelineStatus(u) === 'rejected_reapply').length,
  }), [users]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return <Loading />;
  }

  return (
    <div className="space-y-6">
      {/* Error Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <AlertTriangle className="h-5 w-5 text-red-400" />
            <div className="ml-3">
              <p className="text-sm font-medium text-red-800">{error}</p>
            </div>
          </div>
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 rounded-md p-4">
          <div className="flex">
            <CheckCircle className="h-5 w-5 text-green-500" />
            <div className="ml-3">
              <p className="text-sm font-medium text-green-800">{success}</p>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Sistem Kullanıcıları</h2>
          <p className="text-gray-600">
            Onaya çıkmamış kayıtlar: email/onboarding bekleyenler ve reddedilip yeniden başvurması gerekenler.
            Admin onayı bekleyenler (pending) Gösterge Paneli&apos;nden takip edilir.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setShowBulkMail(prev => !prev)}
            className="flex items-center gap-2"
          >
            <Mail className="h-4 w-4" />
            Toplu Mail
          </Button>
          <Button
            variant="outline"
            onClick={() => fetchUsers(page)}
            disabled={loading}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Yenile
          </Button>
          <Button
            variant="outline"
            onClick={exportUsers}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Excel İndir
          </Button>
        </div>
      </div>

      {showBulkMail && (
        <div className="bg-white p-5 rounded-lg shadow-sm border">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Mail className="h-5 w-5 text-blue-600" />
                Toplu Hatırlatma Maili
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                Filtrelenmiş listeden kullanıcı seçerek hazır içerik veya özel içerik ile mail gönderin.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowBulkMail(false)}
              className="p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100"
              aria-label="Toplu mail panelini kapat"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Hazır İçerik
              </label>
              <select
                value={mailTemplate}
                onChange={(e) => setMailTemplate(e.target.value as typeof mailTemplate)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="onboarding_completion">Onboarding Tamamlama Hatırlatması</option>
                <option value="email_verification">E-posta Doğrulama Hatırlatması</option>
                <option value="general_reminder">Genel Süreç Hatırlatması</option>
                <option value="custom">Özel İçerik</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="font-medium text-gray-900">{selectedCount} kullanıcı seçildi</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSelectAllFiltered}
                  disabled={users.length === 0}
                >
                  {selectedUserIds.length === users.length && users.length > 0 ? 'Seçimi Temizle' : 'Filtrelenen Tümünü Seç'}
                </Button>
                <span className="text-gray-500">
                  Mevcut filtre sonucu: {users.length} kullanıcı
                </span>
              </div>
            </div>
          </div>

          {mailTemplate === 'custom' ? (
            <div className="mt-4 grid grid-cols-1 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Mail Konusu
                </label>
                <input
                  type="text"
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  placeholder="Hatırlatma konusu..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Mail İçeriği (HTML destekler)
                </label>
                <textarea
                  value={customContent}
                  onChange={(e) => setCustomContent(e.target.value)}
                  rows={6}
                  placeholder="Merhaba, üyelik süreciniz hakkında..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          ) : (
            <div className="mt-4 bg-blue-50 border border-blue-100 rounded-lg p-4">
              <p className="text-sm font-medium text-blue-900">{mailTemplates[mailTemplate].subject}</p>
              <p className="text-sm text-blue-700 mt-1">{mailTemplates[mailTemplate].body}</p>
            </div>
          )}

          <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-xs text-gray-500">
              Gönderim sadece seçili kullanıcılara yapılır. Filtreleri değiştirerek hedef kitleyi daraltabilirsiniz.
            </p>
            <Button
              onClick={handleSendBulkMail}
              disabled={sendingMail || selectedCount === 0}
              className="flex items-center gap-2"
            >
              {sendingMail ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              {sendingMail ? 'Gönderiliyor...' : `${selectedCount} Kişiye Gönder`}
            </Button>
          </div>
        </div>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-6 rounded-xl text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Toplam</p>
              <p className="text-3xl font-bold mt-1">{totalCount}</p>
            </div>
            <Users className="h-10 w-10 text-blue-200" />
          </div>
          <p className="text-blue-100 text-xs mt-2">Sistem kullanıcıları</p>
        </div>

        <div className="bg-gradient-to-br from-amber-500 to-orange-500 p-6 rounded-xl text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-amber-100 text-sm font-medium">Email Onayı Bekliyor</p>
              <p className="text-3xl font-bold mt-1">
                {pipelineStats.emailPending}
              </p>
            </div>
            <Clock className="h-10 w-10 text-amber-200" />
          </div>
          <p className="text-amber-100 text-xs mt-2">Henüz e-posta doğrulanmadı</p>
        </div>

        <div className="bg-gradient-to-br from-indigo-500 to-violet-600 p-6 rounded-xl text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-indigo-100 text-sm font-medium">Onboarding Bekliyor</p>
              <p className="text-3xl font-bold mt-1">
                {pipelineStats.onboardingPending}
              </p>
            </div>
            <GraduationCap className="h-10 w-10 text-indigo-200" />
          </div>
          <p className="text-indigo-100 text-xs mt-2">Form doldurulmadı</p>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-rose-600 p-6 rounded-xl text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-100 text-sm font-medium">Yeniden Başvuru Bekliyor</p>
              <p className="text-3xl font-bold mt-1">
                {pipelineStats.rejectedReapply}
              </p>
            </div>
            <AlertTriangle className="h-10 w-10 text-red-200" />
          </div>
          <p className="text-red-100 text-xs mt-2">Reddedilmiş başvurular</p>
        </div>
      </div>

      <AdminFilterBar
        searchPlaceholder="E-posta ile ara..."
        searchValue={filters.searchTerm || ''}
        onSearchChange={(v) => handleFilterChange('searchTerm', v)}
        fields={ONBOARDING_FILTER_FIELDS}
        values={onboardingFilterValues}
        onFieldChange={(key, value) => handleFilterChange(key as keyof UserFilters, value)}
        onClearAll={clearOnboardingFilters}
        countWarning={
          countApproximate
            ? 'Toplam sayı yaklaşık — RPC migration çalıştırılırsa kesinleşir'
            : undefined
        }
      />

      {/* Users List */}
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="p-4 border-b">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <Users className="h-5 w-5 mr-2 text-blue-600" />
                Onboarding Bekleyen Kullanıcılar ({totalCount})
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                Email/onboarding bekleyenler ve reddedilip yeniden başvurması gerekenler.
                Admin onayı bekleyenler Gösterge Paneli&apos;ndedir.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSelectAllFiltered}
              disabled={users.length === 0}
            >
              {selectedUserIds.length === users.length && users.length > 0 ? 'Seçimi Temizle' : 'Tümünü Seç'}
            </Button>
          </div>
        </div>

        {users.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p className="text-lg">Kullanıcı bulunamadı</p>
            <p className="text-sm">Filtreleme kriterlerinizi değiştirmeyi deneyin.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {users.map((user) => {
              const RoleIcon = getRoleIcon(user.role);
              const pipelineStatus = getPipelineStatus(user);
              const displayName = user.alumni
                ? `${user.alumni.first_name} ${user.alumni.last_name}`.trim()
                : user.email;
              return (
                <div key={user.id} className="p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <input
                        type="checkbox"
                        checked={selectedUserIds.includes(user.id)}
                        onChange={() => handleToggleUserSelection(user.id)}
                        className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        aria-label={`${user.email} kullanıcısını seç`}
                      />

                      {/* Avatar */}
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold">
                        {(user.alumni?.first_name?.[0] || user.email[0]).toUpperCase()}
                      </div>

                      {/* User Info */}
                      <div className="flex-1">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-1">
                          <h4 className="text-sm font-medium text-gray-900">{displayName}</h4>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant={getStatusColor(user.is_active)}>
                              {getStatusText(user.is_active)}
                            </Badge>
                            <Badge variant="outline" className={getRoleColor(user.role)}>
                              <RoleIcon className="h-3 w-3 mr-1" />
                              {user.role}
                            </Badge>
                            {user.is_verified ? (
                              <Badge variant="success" className="text-xs">
                                ✓ Email Onaylandı
                              </Badge>
                            ) : (
                              <Badge variant="warning" className="text-xs">
                                ⏳ Email Onayı Bekliyor
                              </Badge>
                            )}
                            <Badge variant="outline" className={`text-xs ${pipelineStatus.className}`}>
                              {pipelineStatus.label}
                            </Badge>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                          <span>{user.email}</span>
                          {user.alumni?.member_id && (
                            <span>Üye No: {user.alumni.member_id}</span>
                          )}
                          <span className="flex items-center">
                            <Calendar className="h-3 w-3 mr-1" />
                            {formatDate(user.created_at)}
                          </span>
                          {user.last_login && (
                            <span className="flex items-center">
                              <Clock className="h-3 w-3 mr-1" />
                              Son giriş: {formatDate(user.last_login)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {userRole === 'admin'
                      && user.role !== 'admin'
                      && user.id !== currentUser?.id && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openDeleteModal(user)}
                        leftIcon={<Trash2 className="h-4 w-4" />}
                        className="border-red-300 text-red-600 hover:bg-red-50 flex-shrink-0"
                      >
                        Sil
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {totalCount > PAGE_SIZE && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 text-sm text-gray-600">
            <span>
              {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, totalCount)} / {totalCount}
            </span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page === 0} onClick={() => fetchUsers(page - 1)}>
                Önceki
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={(page + 1) * PAGE_SIZE >= totalCount}
                onClick={() => fetchUsers(page + 1)}
              >
                Sonraki
              </Button>
            </div>
          </div>
        )}
      </div>

      {deleteTarget && (
        <DeleteUserConfirmModal
          user={deleteTarget}
          loading={deleteLoading}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
};

export default SystemUsersManagement;

