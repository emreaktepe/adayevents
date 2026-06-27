import React, { useState, useEffect, useRef, useMemo } from 'react';
import { adminService, SystemUser, UserFilters } from '../../services/adminService';
import { userDeletionService } from '../../services/userDeletionService';
import { useAuthStore } from '../../store/authStore';
import AdminFilterBar, { AdminFilterField } from './AdminFilterBar';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import UserDetailModal from './UserDetailModal';
import DeleteUserConfirmModal, { DeleteUserTarget } from './DeleteUserConfirmModal';
import { ExcelExportService } from '../../utils/excelExport';
import {
  getDerbisDeadlineInfo,
  getDerbisStatusLabel,
  getDerbisStatusTone,
} from '../../utils/derbis';
import {
  Users,
  Activity,
  CheckCircle,
  AlertTriangle,
  Search,
  RefreshCw,
  Download,
  Eye,
  UserCheck,
  UserX,
  Mail,
  GraduationCap,
  Calendar,
  Building,
  Shield,
  Settings,
  DollarSign,
  Clock,
  XCircle,
  FileText,
  CreditCard,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  ShieldAlert,
} from 'lucide-react';

const buildYearOptions = (start: number, count: number) => [
  { value: 'all', label: 'Tüm yıllar' },
  ...Array.from({ length: count }, (_, i) => {
    const y = start - i;
    return { value: String(y), label: String(y) };
  }),
];

const ALUMNI_USER_FILTER_FIELDS: AdminFilterField[] = [
  {
    key: 'role',
    label: 'Rol',
    primary: true,
    options: [
      { value: 'all', label: 'Tüm roller' },
      { value: 'admin', label: 'Admin' },
      { value: 'moderator', label: 'Moderatör' },
      { value: 'alumni', label: 'Mezun' },
      { value: 'student', label: 'Öğrenci' },
    ],
  },
  {
    key: 'duesStatus',
    label: 'Aidat',
    primary: true,
    options: [
      { value: 'all', label: 'Tüm aidat' },
      { value: 'paid', label: 'Ödendi' },
      { value: 'pending', label: 'Beklemede' },
      { value: 'not_paid', label: 'Ödenmedi' },
      { value: 'overdue', label: 'Gecikmiş yıllar' },
    ],
  },
  {
    key: 'derbisStatus',
    label: 'DERBİS',
    primary: true,
    options: [
      { value: 'all', label: 'Tüm DERBİS' },
      { value: 'registered', label: 'Kayıtlı' },
      { value: 'pending', label: 'Bekleyen' },
      { value: 'urgent', label: 'Kritik (≤14 gün)' },
      { value: 'overdue', label: 'Süresi aşılmış' },
    ],
  },
  {
    key: 'status',
    label: 'Hesap durumu',
    options: [
      { value: 'all', label: 'Tüm durumlar' },
      { value: 'active', label: 'Aktif' },
      { value: 'inactive', label: 'Pasif' },
    ],
  },
  {
    key: 'memberType',
    label: 'Üye tipi',
    options: [
      { value: 'all', label: 'Tüm üyeler' },
      { value: 'legacy', label: 'Eski üye' },
      { value: 'new', label: 'Yeni üye' },
    ],
  },
  {
    key: 'year',
    label: 'Aidat yılı',
    options: buildYearOptions(new Date().getFullYear(), 8),
  },
  {
    key: 'verificationStatus',
    label: 'E-posta doğrulama',
    options: [
      { value: 'all', label: 'Tümü' },
      { value: 'verified', label: 'Doğrulanmış' },
      { value: 'unverified', label: 'Doğrulanmamış' },
    ],
  },
  {
    key: 'graduationYear',
    label: 'Mezuniyet yılı',
    options: buildYearOptions(new Date().getFullYear(), 40),
  },
  {
    key: 'faculty',
    label: 'Fakülte',
    type: 'text',
    placeholder: 'Fakülte ara...',
    defaultValue: '',
  },
  {
    key: 'department',
    label: 'Bölüm',
    type: 'text',
    placeholder: 'Bölüm ara...',
    defaultValue: '',
  },
];

interface EnhancedUserManagementProps {
  onUserUpdate?: () => void;
}

const PAGE_SIZE = 25;

const EnhancedUserManagement: React.FC<EnhancedUserManagementProps> = ({ onUserUpdate }) => {
  const { user: currentUser, userRole } = useAuthStore();
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [listLoading, setListLoading] = useState(false);
  const [selectedUser, setSelectedUser] = useState<SystemUser | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteUserTarget | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [derbisSummary, setDerbisSummary] = useState<{
    registered: number;
    pending: number;
    urgent: number;
    overdue: number;
  } | null>(null);

  // Filter states
  const [filters, setFilters] = useState<UserFilters>({
    role: 'all',
    status: 'all',
    duesStatus: 'all',
    derbisStatus: 'all',
    memberType: 'all',
    verificationStatus: 'all',
    searchTerm: '',
    year: new Date().getFullYear(),
    faculty: '',
    department: '',
    graduationYear: 'all',
  });

  const skipInitialFilterFetch = useRef(true);

  useEffect(() => {
    fetchUsers(0);
    fetchDerbisSummary();
  }, []);

  const fetchDerbisSummary = async () => {
    try {
      const summary = await adminService.getDerbisSummary();
      setDerbisSummary(summary);
    } catch (e) {
      console.warn('DERBİS özeti yüklenemedi:', e);
    }
  };

  useEffect(() => {
    if (skipInitialFilterFetch.current) {
      skipInitialFilterFetch.current = false;
      return;
    }
    const delayedFetch = setTimeout(() => {
      setPage(0);
      fetchUsers(0);
    }, 500);

    return () => clearTimeout(delayedFetch);
  }, [filters]);

  const fetchUsers = async (p: number) => {
    try {
      setListLoading(true);
      setError(null);
      const result = await adminService.fetchAlumniUsers(filters, p, PAGE_SIZE);
      setUsers(result.users);
      setTotalCount(result.totalCount);
      setSelectedUser((prev) => {
        if (!prev) return null;
        return result.users.find((u) => u.id === prev.id) ?? prev;
      });
    } catch (error: any) {
      console.error('Error fetching alumni users:', error);
      setError('Mezun kullanıcıları yüklenirken hata oluştu: ' + (error?.message || 'Bilinmeyen hata'));
    } finally {
      setLoading(false);
      setListLoading(false);
    }
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    fetchUsers(newPage);
  };

  const updateUserRole = async (userId: string, newRole: string) => {
    try {
      setActionLoading(userId);
      setError(null);
      
      await adminService.updateUserRole(userId, newRole);
      setSuccess('Kullanıcı rolü ' + newRole + ' olarak güncellendi!');
      await fetchUsers(page);
      onUserUpdate?.();
    } catch (error: any) {
      console.error('Error updating user role:', error);
      setError('Rol güncellenirken hata oluştu: ' + (error?.message || 'Bilinmeyen hata'));
    } finally {
      setActionLoading(null);
    }
  };

  const toggleUserStatus = async (userId: string, currentStatus: boolean) => {
    try {
      setActionLoading(userId);
      setError(null);
      const newStatus = !currentStatus;
      
      await adminService.toggleUserStatus(userId, newStatus);
      setSuccess('Kullanıcı ' + (newStatus ? 'aktif' : 'pasif') + ' hale getirildi!');
      await fetchUsers(page);
      onUserUpdate?.();
    } catch (error: any) {
      console.error('Error updating user status:', error);
      setError('Kullanıcı durumu güncellenirken hata oluştu: ' + (error?.message || 'Bilinmeyen hata'));
    } finally {
      setActionLoading(null);
    }
  };

  const updateDerbisStatus = async (
    userId: string,
    alumniId: string | undefined,
    registered: boolean
  ) => {
    if (!alumniId) {
      setError('Bu kullanıcıya bağlı mezun kaydı bulunamadığı için DERBİS durumu güncellenemiyor.');
      return;
    }

    try {
      setActionLoading(userId);
      setError(null);
      await adminService.updateDerbisStatus(alumniId, registered);
      setSuccess(
        registered
          ? 'DERBİS kaydı yapıldı olarak işaretlendi.'
          : 'DERBİS kaydı yapılmadı olarak güncellendi.'
      );
      await Promise.all([fetchUsers(page), fetchDerbisSummary()]);
      onUserUpdate?.();
    } catch (error: any) {
      console.error('Error updating DERBİS status:', error);
      setError('DERBİS durumu güncellenirken hata oluştu: ' + (error?.message || 'Bilinmeyen hata'));
    } finally {
      setActionLoading(null);
    }
  };

  const openDeleteModal = (user: SystemUser) => {
    setDeleteTarget({
      id: user.id,
      email: user.email,
      role: user.role,
      displayName: user.alumni
        ? `${user.alumni.first_name} ${user.alumni.last_name}`
        : user.email,
    });
    setSelectedUser(null);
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
      onUserUpdate?.();
    } catch (err) {
      throw err;
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleFilterChange = (key: keyof UserFilters, value: string | number) => {
    setFilters((prev) => ({
      ...prev,
      [key]:
        key === 'year'
          ? value === 'all'
            ? new Date().getFullYear()
            : Number.isFinite(Number(value))
              ? Number(value)
              : new Date().getFullYear()
          : key === 'graduationYear'
            ? value === 'all'
              ? 'all'
              : Number(value)
            : value,
    }));
  };

  const alumniFilterValues = useMemo(
    () => ({
      role: filters.role ?? 'all',
      duesStatus: filters.duesStatus ?? 'all',
      derbisStatus: filters.derbisStatus ?? 'all',
      status: filters.status ?? 'all',
      memberType: filters.memberType ?? 'all',
      year: String(filters.year ?? new Date().getFullYear()),
      verificationStatus: filters.verificationStatus ?? 'all',
      graduationYear:
        filters.graduationYear === undefined || filters.graduationYear === 'all'
          ? 'all'
          : String(filters.graduationYear),
      faculty: filters.faculty ?? '',
      department: filters.department ?? '',
    }),
    [filters]
  );

  const clearAlumniFilters = () => {
    setFilters({
      role: 'all',
      status: 'all',
      duesStatus: 'all',
      derbisStatus: 'all',
      memberType: 'all',
      verificationStatus: 'all',
      searchTerm: '',
      year: new Date().getFullYear(),
      faculty: '',
      department: '',
      graduationYear: 'all',
    });
  };

  const exportUsers = () => {
    if (users.length === 0) {
      alert('Dışarı aktarılacak kullanıcı bulunamadı.');
      return;
    }

    try {
      ExcelExportService.exportSystemUsers(users, filters.year);
    } catch (error) {
      console.error('❌ Excel export hatası:', error);
      alert('Excel dosyası oluşturulurken bir hata oluştu.');
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin': return 'bg-red-500 text-white';
      case 'moderator': return 'bg-purple-500 text-white';
      case 'alumni': return 'bg-blue-500 text-white';
      case 'student': return 'bg-green-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin': return <Shield className="h-3 w-3" />;
      case 'moderator': return <Settings className="h-3 w-3" />;
      case 'alumni': return <GraduationCap className="h-3 w-3" />;
      case 'student': return <Users className="h-3 w-3" />;
      default: return <Users className="h-3 w-3" />;
    }
  };

  /**
   * Tek satırlık DERBİS rozeti — kullanıcı kartında Aidat rozetinin yanında gösterilir.
   */
  const renderDerbisBadge = (alumni?: SystemUser['alumni']) => {
    if (!alumni) return null;
    const info = getDerbisDeadlineInfo(alumni);
    const tone = getDerbisStatusTone(info);
    const label = getDerbisStatusLabel(info);

    if (info.registered) {
      return (
        <Badge variant="success" className="text-xs">
          <ClipboardCheck className="h-3 w-3 mr-1" />
          DERBİS Kayıtlı
        </Badge>
      );
    }

    if (!info.applicable) {
      return (
        <Badge variant="secondary" className="text-xs">
          <ClipboardList className="h-3 w-3 mr-1" />
          DERBİS Bekleniyor
        </Badge>
      );
    }

    if (tone === 'danger') {
      return (
        <Badge variant="error" className="text-xs">
          <ShieldAlert className="h-3 w-3 mr-1" />
          {label}
        </Badge>
      );
    }

    if (tone === 'critical') {
      return (
        <Badge
          variant="warning"
          className="text-xs bg-orange-100 text-orange-800 border-orange-200"
        >
          <AlertTriangle className="h-3 w-3 mr-1" />
          {label}
        </Badge>
      );
    }

    return (
      <Badge variant="warning" className="text-xs">
        <Clock className="h-3 w-3 mr-1" />
        {label}
      </Badge>
    );
  };

  const getDuesStatusBadge = (duesStatus?: SystemUser['duesStatus']) => {
    if (!duesStatus) return null;
    
    // Current year status'u öncelik ver
    switch (duesStatus.currentYearStatus) {
      case 'paid':
        return <Badge variant="success">Ödendi</Badge>;
      case 'pending':
        return <Badge variant="warning">Beklemede</Badge>;
      case 'not_paid':
        // Current year ödenmedi, ama geçmiş yıl gecikmeleri varsa farklı göster
        if (duesStatus.overdueYears.length > 0) {
          return <Badge variant="error">Ödenmedi</Badge>;
        } else {
          return <Badge variant="secondary">Ödenmedi</Badge>;
        }
      default:
        return null;
    }
  };

  // Auto-hide success/error messages
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  if (loading && users.length === 0) {
    return (
      <div className="flex items-center justify-center py-24">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    );
  }

  // İstatistikleri hesapla
  const totalUsers = users.length;
  const activeUsers = users.filter(u => u.is_active).length;
  const inactiveUsers = users.filter(u => !u.is_active).length;
  const alumniUsers = users.filter(u => u.role === 'alumni').length;
  const adminUsers = users.filter(u => u.role === 'admin').length;
  const moderatorUsers = users.filter(u => u.role === 'moderator').length;
  const studentUsers = users.filter(u => u.role === 'student').length;
  
  // Aidat istatistikleri (tüm kullanıcılar için)
  const paidUsers = users.filter(u => u.duesStatus?.currentYearStatus === 'paid').length;
  const notPaidUsers = users.filter(u => 
    u.duesStatus?.currentYearStatus === 'not_paid' || 
    (u.duesStatus && u.duesStatus.overdueYears && u.duesStatus.overdueYears.length > 0)
  ).length;
  const pendingPaymentUsers = users.filter(u => u.duesStatus?.currentYearStatus === 'pending').length;
  const overdueUsers = users.filter(u => u.duesStatus && u.duesStatus.overdueYears && u.duesStatus.overdueYears.length > 0).length;

  return (
    <div className="space-y-6">
      {/* Success/Error Messages */}
      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
          {success}
        </div>
      )}
      
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
        {/* Genel İstatistikler */}
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-4 sm:p-6 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs sm:text-sm text-blue-100 font-medium">Toplam Kullanıcı</p>
              <p className="text-2xl sm:text-3xl font-bold mt-1">{totalCount}</p>
              <p className="text-xs text-blue-100 mt-1">Onaylanmış mezunlar</p>
            </div>
            <Users className="h-8 w-8 sm:h-10 sm:w-10 text-blue-200" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl p-4 sm:p-6 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs sm:text-sm text-green-100 font-medium">Sayfada Aktif</p>
              <p className="text-2xl sm:text-3xl font-bold mt-1">{activeUsers}</p>
              <p className="text-xs text-green-100 mt-1">{inactiveUsers} pasif (bu sayfada)</p>
            </div>
            <Activity className="h-8 w-8 sm:h-10 sm:w-10 text-green-200" />
          </div>
        </div>

        {/* Rol Bazlı İstatistikler */}
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-4 sm:p-6 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs sm:text-sm text-purple-100 font-medium">Roller</p>
              <div className="mt-2 space-y-1">
                <p className="text-sm">👨‍🎓 Alumni: <span className="font-bold">{alumniUsers}</span></p>
                <p className="text-sm">🛡️ Admin: <span className="font-bold">{adminUsers}</span></p>
                <p className="text-sm">⚙️ Moderatör: <span className="font-bold">{moderatorUsers}</span></p>
              </div>
            </div>
            <Shield className="h-8 w-8 sm:h-10 sm:w-10 text-purple-200" />
          </div>
        </div>

        {/* Aidat Genel Durum */}
        <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl p-4 sm:p-6 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs sm:text-sm text-amber-100 font-medium">Aidat Durumu</p>
              <div className="mt-2 space-y-1">
                <p className="text-sm">✅ Ödendi: <span className="font-bold">{paidUsers}</span></p>
                <p className="text-sm">⏳ Beklemede: <span className="font-bold">{pendingPaymentUsers}</span></p>
                <p className="text-sm">❌ Ödenmedi: <span className="font-bold">{notPaidUsers}</span></p>
                {overdueUsers > 0 && (
                  <p className="text-sm">⚠️ Gecikme: <span className="font-bold">{overdueUsers}</span></p>
                )}
              </div>
            </div>
            <DollarSign className="h-8 w-8 sm:h-10 sm:w-10 text-amber-200" />
          </div>
        </div>
      </div>

      {/* DERBİS Özet Bandı */}
      {derbisSummary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl p-4 text-white shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-emerald-100 font-medium">DERBİS Kayıtlı</p>
                <p className="text-2xl font-bold mt-1">{derbisSummary.registered}</p>
              </div>
              <ClipboardCheck className="h-8 w-8 text-emerald-200" />
            </div>
          </div>

          <div className="bg-gradient-to-br from-yellow-500 to-amber-500 rounded-xl p-4 text-white shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-yellow-100 font-medium">DERBİS Bekleyen</p>
                <p className="text-2xl font-bold mt-1">{derbisSummary.pending}</p>
                <p className="text-xs text-yellow-100 mt-1">Süre içinde</p>
              </div>
              <ClipboardList className="h-8 w-8 text-yellow-200" />
            </div>
          </div>

          <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-4 text-white shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-orange-100 font-medium">DERBİS Kritik</p>
                <p className="text-2xl font-bold mt-1">{derbisSummary.urgent}</p>
                <p className="text-xs text-orange-100 mt-1">≤ 14 gün kaldı</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-orange-200" />
            </div>
          </div>

          <div
            className={`bg-gradient-to-br ${
              derbisSummary.overdue > 0
                ? 'from-red-600 to-rose-700 ring-2 ring-red-300 animate-pulse'
                : 'from-gray-400 to-gray-500'
            } rounded-xl p-4 text-white shadow-lg`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-red-100 font-medium">DERBİS Gecikti</p>
                <p className="text-2xl font-bold mt-1">{derbisSummary.overdue}</p>
                <p className="text-xs text-red-100 mt-1">Yasal süre aşılmış</p>
              </div>
              <ShieldAlert className="h-8 w-8 text-red-200" />
            </div>
          </div>
        </div>
      )}

      <AdminFilterBar
        searchPlaceholder="Kullanıcı ara (email, ad, üye ID, fakülte, bölüm)..."
        searchValue={filters.searchTerm || ''}
        onSearchChange={(v) => handleFilterChange('searchTerm', v)}
        fields={ALUMNI_USER_FILTER_FIELDS}
        values={alumniFilterValues}
        onFieldChange={(key, value) => {
          if (key === 'year') {
            handleFilterChange('year', value === 'all' ? new Date().getFullYear() : Number(value));
          } else if (key === 'graduationYear') {
            handleFilterChange('graduationYear', value === 'all' ? 'all' : Number(value));
          } else {
            handleFilterChange(key as keyof UserFilters, value);
          }
        }}
        onClearAll={clearAlumniFilters}
      />

      <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 mt-3">
        <Button
          variant="outline"
          onClick={() => fetchUsers(page)}
          leftIcon={<RefreshCw className="h-3 w-3 sm:h-4 sm:w-4" />}
          className="text-xs sm:text-sm py-2 sm:py-3 w-full sm:w-auto"
        >
          Yenile
        </Button>

        <Button
          variant="outline"
          onClick={exportUsers}
          leftIcon={<Download className="h-3 w-3 sm:h-4 sm:w-4" />}
          className="text-xs sm:text-sm py-2 sm:py-3 w-full sm:w-auto"
        >
          Excel İndir
        </Button>
      </div>

      {/* Users List */}
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="p-4 sm:p-6 border-b">
          <h3 className="text-base sm:text-lg font-semibold text-gray-900 flex items-center">
            <Users className="h-4 w-4 sm:h-5 sm:w-5 mr-2 text-blue-600" />
            Kullanıcı Listesi ({totalCount})
          </h3>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Admin onayından geçmiş tüm kullanıcılar (Alumni, Admin, Moderatör) - Aidat bilgileri tüm roller için gösterilir
          </p>
        </div>

        {listLoading && (
          <div className="px-6 py-2 bg-blue-50 border-b border-blue-100 flex items-center gap-2 text-sm text-blue-700">
            <RefreshCw className="h-4 w-4 animate-spin" />
            Liste güncelleniyor...
          </div>
        )}

        {users.length === 0 ? (
          <div className="p-8 sm:p-12 text-center text-gray-500">
            <Users className="h-8 w-8 sm:h-12 sm:w-12 mx-auto mb-4 text-gray-300" />
            <p className="text-base sm:text-lg">Onaylanmış kullanıcı bulunamadı</p>
            <p className="text-xs sm:text-sm">Filtreleme kriterlerinizi değiştirmeyi deneyin.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {users.map((user) => {
              const fullName = user.alumni
                ? `${user.alumni.first_name} ${user.alumni.last_name}`
                : user.email;

              return (
                <div
                  key={user.id}
                  className="p-4 sm:p-5 hover:bg-gray-50/80 transition-colors"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="flex items-start gap-3 sm:gap-4 min-w-0 flex-1">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                        {user.alumni
                          ? user.alumni.first_name[0] + user.alumni.last_name[0]
                          : user.email[0].toUpperCase()}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                          <h4 className="font-semibold text-gray-900 truncate">{fullName}</h4>
                          <div className="flex flex-wrap gap-1.5">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-medium ${getRoleColor(user.role)}`}>
                              {getRoleIcon(user.role)}
                              <span className="ml-1">{user.role.toUpperCase()}</span>
                            </span>
                            <Badge variant={user.is_active ? 'success' : 'secondary'} className="text-[10px] sm:text-xs">
                              {user.is_active ? 'Aktif' : 'Pasif'}
                            </Badge>
                            {getDuesStatusBadge(user.duesStatus)}
                            {user.role === 'alumni' && renderDerbisBadge(user.alumni)}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1.5 text-xs sm:text-sm text-gray-600">
                          <div className="flex items-center min-w-0">
                            <Mail className="h-3.5 w-3.5 mr-1.5 flex-shrink-0 text-gray-400" />
                            <span className="truncate">{user.email}</span>
                          </div>
                          {user.alumni?.member_id && (
                            <div className="flex items-center min-w-0">
                              <GraduationCap className="h-3.5 w-3.5 mr-1.5 flex-shrink-0 text-gray-400" />
                              <span className="font-mono text-blue-600 truncate">{user.alumni.member_id}</span>
                            </div>
                          )}
                          {user.alumni?.department && (
                            <div className="flex items-center min-w-0">
                              <Building className="h-3.5 w-3.5 mr-1.5 flex-shrink-0 text-gray-400" />
                              <span className="truncate">{user.alumni.department}</span>
                            </div>
                          )}
                          {user.alumni?.graduation_year && (
                            <div className="flex items-center">
                              <Calendar className="h-3.5 w-3.5 mr-1.5 flex-shrink-0 text-gray-400" />
                              {user.alumni.graduation_year}
                            </div>
                          )}
                          <div className="flex items-center">
                            <Calendar className="h-3.5 w-3.5 mr-1.5 flex-shrink-0 text-gray-400" />
                            Kayıt: {new Date(user.created_at).toLocaleDateString('tr-TR')}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedUser(user)}
                        leftIcon={<Eye className="h-4 w-4" />}
                        className="text-blue-600 border-blue-200 hover:bg-blue-50"
                      >
                        Detay
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalCount > PAGE_SIZE && (
          <div className="flex items-center justify-between p-4 border-t">
            <p className="text-sm text-gray-600">
              {page * PAGE_SIZE + 1}-{Math.min((page + 1) * PAGE_SIZE, totalCount)} / {totalCount} kullanıcı
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(page - 1)}
                disabled={page === 0 || listLoading}
                leftIcon={<ChevronLeft className="h-4 w-4" />}
              >
                Önceki
              </Button>
              <span className="text-sm text-gray-700 px-2">
                {page + 1} / {Math.ceil(totalCount / PAGE_SIZE)}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(page + 1)}
                disabled={(page + 1) * PAGE_SIZE >= totalCount || listLoading}
                leftIcon={<ChevronRight className="h-4 w-4" />}
              >
                Sonraki
              </Button>
            </div>
          </div>
        )}
      </div>

      {selectedUser && (
        <UserDetailModal
          user={selectedUser}
          actionLoading={actionLoading}
          onClose={() => setSelectedUser(null)}
          onUpdateRole={updateUserRole}
          onToggleStatus={toggleUserStatus}
          onUpdateDerbis={updateDerbisStatus}
          onDeleteUser={openDeleteModal}
          canDeleteUser={userRole === 'admin'}
          currentUserId={currentUser?.id ?? null}
        />
      )}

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

export default EnhancedUserManagement;
