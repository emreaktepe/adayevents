import React, { useState, useEffect } from 'react';
import { adminService, SystemUser, UserFilters } from '../../services/adminService';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Loading from '../ui/Loading';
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

interface EnhancedUserManagementProps {
  onUserUpdate?: () => void;
}

const PAGE_SIZE = 25;

const EnhancedUserManagement: React.FC<EnhancedUserManagementProps> = ({ onUserUpdate }) => {
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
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
    searchTerm: '',
    year: new Date().getFullYear()
  });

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
    const delayedFetch = setTimeout(() => {
      setPage(0);
      fetchUsers(0);
    }, 500);

    return () => clearTimeout(delayedFetch);
  }, [filters]);

  const fetchUsers = async (p: number) => {
    try {
      setLoading(true);
      setError(null);
      const result = await adminService.fetchAlumniUsers(filters, p, PAGE_SIZE);
      setUsers(result.users);
      setTotalCount(result.totalCount);
    } catch (error: any) {
      console.error('Error fetching alumni users:', error);
      setError('Mezun kullanıcıları yüklenirken hata oluştu: ' + (error?.message || 'Bilinmeyen hata'));
    } finally {
      setLoading(false);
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

  const handleFilterChange = (key: keyof UserFilters, value: any) => {
    console.log(`🔧 Filter change: ${key} = ${value}`);
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const exportUsers = () => {
    if (users.length === 0) {
      alert('Dışarı aktarılacak kullanıcı bulunamadı.');
      return;
    }

    try {
      ExcelExportService.exportSystemUsers(users, filters.year);
      console.log('✅ Excel export başarılı');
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

  if (loading) {
    return <Loading />;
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

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border p-4 sm:p-6">
        <div className="flex flex-col gap-4">
          {/* Search and Filter Row */}
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4 sm:h-5 sm:w-5" />
              <input
                type="text"
                placeholder="Kullanıcı ara (email, ad, üye ID)..."
                value={filters.searchTerm || ''}
                onChange={(e) => handleFilterChange('searchTerm', e.target.value)}
                className="pl-8 sm:pl-10 pr-4 py-2 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full text-sm sm:text-base"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
              <select
                value={filters.role || 'all'}
                onChange={(e) => handleFilterChange('role', e.target.value)}
                className="px-3 py-2 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs sm:text-sm w-full sm:w-auto"
              >
                <option value="all">Tüm Roller</option>
                <option value="admin">Admin</option>
                <option value="moderator">Moderatör</option>
                <option value="alumni">Mezun</option>
                <option value="student">Öğrenci</option>
              </select>

              <select
                value={filters.status || 'all'}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="px-3 py-2 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs sm:text-sm w-full sm:w-auto"
              >
                <option value="all">Tüm Durumlar</option>
                <option value="active">Aktif</option>
                <option value="passive">Pasif</option>
              </select>

              <select
                value={filters.duesStatus || 'all'}
                onChange={(e) => handleFilterChange('duesStatus', e.target.value)}
                className="px-3 py-2 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs sm:text-sm w-full sm:w-auto"
              >
                <option value="all">Tüm Aidat</option>
                <option value="paid">Ödendi</option>
                <option value="pending">Beklemede</option>
                <option value="not_paid">Ödenmedi</option>
                <option value="overdue">Gecikme</option>
              </select>

              <select
                value={filters.derbisStatus || 'all'}
                onChange={(e) => handleFilterChange('derbisStatus', e.target.value)}
                className="px-3 py-2 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs sm:text-sm w-full sm:w-auto"
                title="DERBİS kayıt durumuna göre filtrele"
              >
                <option value="all">Tüm DERBİS</option>
                <option value="registered">Kayıtlı</option>
                <option value="pending">Bekleyen</option>
                <option value="urgent">Kritik (≤14 gün)</option>
                <option value="overdue">Süresi Aşılmış</option>
              </select>

              <select
                value={filters.memberType || 'all'}
                onChange={(e) => handleFilterChange('memberType', e.target.value)}
                className="px-3 py-2 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs sm:text-sm w-full sm:w-auto"
                title="Üye tipine göre filtrele (Eski/Yeni)"
              >
                <option value="all">Tüm Üyeler</option>
                <option value="legacy">Eski Üye</option>
                <option value="new">Yeni Üye</option>
              </select>
            </div>
          </div>

          {/* Action Buttons Row */}
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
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
        </div>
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

        {users.length === 0 ? (
          <div className="p-8 sm:p-12 text-center text-gray-500">
            <Users className="h-8 w-8 sm:h-12 sm:w-12 mx-auto mb-4 text-gray-300" />
            <p className="text-base sm:text-lg">Onaylanmış kullanıcı bulunamadı</p>
            <p className="text-xs sm:text-sm">Filtreleme kriterlerinizi değiştirmeyi deneyin.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {users.map((user) => (
              <div key={user.id} className="p-4 sm:p-6 hover:bg-gray-50 transition-colors">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div className="flex items-start sm:items-center space-x-3 sm:space-x-4">
                    {/* Avatar */}
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm sm:text-base flex-shrink-0">
                      {user.alumni 
                        ? user.alumni.first_name[0] + user.alumni.last_name[0]
                        : user.email[0].toUpperCase()}
                    </div>

                    {/* User Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-2">
                        <h4 className="font-medium text-gray-900 text-sm sm:text-base truncate">
                          {user.alumni 
                            ? user.alumni.first_name + ' ' + user.alumni.last_name
                            : user.email}
                        </h4>
                        
                        <div className="flex flex-wrap gap-2">
                          {/* Role Badge */}
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getRoleColor(user.role)}`}>
                            {getRoleIcon(user.role)}
                            <span className="ml-1">{user.role.toUpperCase()}</span>
                          </span>

                          {/* Status Badge */}
                          <Badge
                            variant={user.is_active ? 'success' : 'secondary'}
                            className="text-xs"
                          >
                            {user.is_active ? 'Aktif' : 'Pasif'}
                          </Badge>

                          {/* Aidat kısıtlaması rozeti (is_active'i ezmeden) */}
                          {user.isDuesRestricted && user.is_active && (
                            <Badge
                              variant="warning"
                              className="text-xs bg-amber-100 text-amber-800 border-amber-200"
                              title="Kullanıcı aktif fakat aidat ödemesi tamamlanmamış"
                            >
                              Aidat Kısıtlı
                            </Badge>
                          )}

                          {/* Verification Badge */}
                          {user.is_verified && (
                            <Badge variant="outline" className="text-xs">
                              Doğrulanmış
                            </Badge>
                          )}

                          {user.role === 'alumni' && user.alumni?.admin_approval_status && (
                            <>
                              {user.alumni.admin_approval_status === 'pending' && (
                                <Badge variant="warning" className="text-xs">
                                  Onay Bekliyor
                                </Badge>
                              )}
                              {user.alumni.admin_approval_status === 'approved' && (
                                <Badge variant="success" className="text-xs">
                                  Onaylandı
                                </Badge>
                              )}
                              {user.alumni.admin_approval_status === 'rejected' && (
                                <Badge variant="error" className="text-xs">
                                  Reddedildi
                                </Badge>
                              )}
                              {user.alumni.admin_approval_status === 'under_review' && (
                                <Badge variant="secondary" className="text-xs">
                                  İnceleniyor
                                </Badge>
                              )}
                            </>
                          )}

                          {/* Dues Status Badge - Tüm kullanıcılar için göster */}
                          {getDuesStatusBadge(user.duesStatus)}

                          {/* Üye tipi rozeti */}
                          {user.alumni?.is_legacy_member && (
                            <Badge
                              variant="outline"
                              className="text-xs bg-indigo-50 text-indigo-700 border-indigo-200"
                            >
                              Eski Üye
                            </Badge>
                          )}

                          {/* DERBİS Status Badge */}
                          {user.role === 'alumni' && renderDerbisBadge(user.alumni)}

                          {/* Document Status Badges */}
                          {user.documents && user.documents.length > 0 && (
                            <>
                              {(() => {
                                const verified = user.documents.filter(d => d.verification_status === 'verified').length;
                                const pending = user.documents.filter(d => d.verification_status === 'pending').length;
                                const rejected = user.documents.filter(d => d.verification_status === 'rejected').length;
                                
                                return (
                                  <>
                                    {verified > 0 && (
                                      <Badge variant="success" className="text-xs">
                                        📄 {verified} Belge Onaylandı
                                      </Badge>
                                    )}
                                    {pending > 0 && (
                                      <Badge variant="warning" className="text-xs">
                                        📋 {pending} Belge Bekliyor
                                      </Badge>
                                    )}
                                    {rejected > 0 && (
                                      <Badge variant="error" className="text-xs">
                                        📑 {rejected} Belge Reddedildi
                                      </Badge>
                                    )}
                                  </>
                                );
                              })()}
                            </>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 text-xs sm:text-sm text-gray-600">
                        <div className="flex items-center min-w-0">
                          <Mail className="h-3 w-3 sm:h-4 sm:w-4 mr-2 flex-shrink-0" />
                          <span className="truncate">{user.email}</span>
                        </div>

                        {user.alumni && (
                          <div className="flex items-center min-w-0">
                            <GraduationCap className="h-3 w-3 sm:h-4 sm:w-4 mr-2 flex-shrink-0" />
                            <a 
                              href={`/alumni/view/${user.alumni.member_id}`} 
                              target="_blank" 
                              className="text-blue-600 hover:underline truncate"
                            >
                              {user.alumni.member_id}
                            </a>
                          </div>
                        )}

                        {user.alumni && user.alumni.department && (
                          <div className="flex items-center min-w-0">
                            <Building className="h-3 w-3 sm:h-4 sm:w-4 mr-2 flex-shrink-0" />
                            <span className="truncate">{user.alumni.department}</span>
                          </div>
                        )}

                        {user.alumni && user.alumni.graduation_year && (
                          <div className="flex items-center min-w-0">
                            <Calendar className="h-3 w-3 sm:h-4 sm:w-4 mr-2 flex-shrink-0" />
                            <span className="truncate">{user.alumni.graduation_year}</span>
                          </div>
                        )}

                        <div className="flex items-center min-w-0">
                          <Calendar className="h-3 w-3 sm:h-4 sm:w-4 mr-2 flex-shrink-0" />
                          <span className="truncate">Kayıt: {new Date(user.created_at).toLocaleDateString('tr-TR')}</span>
                        </div>

                        {/* Referanslar */}
                        {user.alumni && (
                          <div className="flex items-center min-w-0 sm:col-span-2 lg:col-span-3">
                            <Users className="h-3 w-3 sm:h-4 sm:w-4 mr-2 flex-shrink-0" />
                            <div className="flex flex-wrap gap-1">
                              <span className="text-xs text-gray-600 mr-2">Referanslar:</span>
                              {(() => {
                                try {
                                  const raw: any = (user.alumni as any)?.reference_member_ids;
                                  if (!raw || raw === null || raw === undefined) {
                                    return (
                                      <span className="text-xs text-gray-500">
                                        Referans yok
                                      </span>
                                    );
                                  }
                                  
                                  let refs: string[] = [];
                                  if (Array.isArray(raw)) {
                                    refs = raw as string[];
                                  } else if (typeof raw === 'string') {
                                    try {
                                      refs = JSON.parse(raw);
                                    } catch (parseError) {
                                      return (
                                        <span className="text-xs text-gray-500">
                                          Referans verisi bozuk
                                        </span>
                                      );
                                    }
                                  } else {
                                    return (
                                      <span className="text-xs text-gray-500">
                                        Referans verisi beklenmeyen format
                                      </span>
                                    );
                                  }
                                  
                                  if (!Array.isArray(refs) || refs.length === 0) {
                                    return (
                                      <span className="text-xs text-gray-500">
                                        Referans yok
                                      </span>
                                    );
                                  }
                                  
                                  return refs.slice(0, 3).map((r: string) => (
                                    <a
                                      key={r}
                                      href={`/alumni/view/${r}`}
                                      target="_blank"
                                      className="px-1 py-0.5 rounded text-xs bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors"
                                    >
                                      #{r}
                                    </a>
                                  ));
                                } catch (e) {
                                  console.error('Referans verisi işlenirken hata:', e);
                                  return (
                                    <span className="text-xs text-gray-500">
                                      Referans bilgisi okunamadı
                                    </span>
                                  );
                                }
                              })()}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Aidat Durumu */}
                      {user.role === 'alumni' && (
                        <div className="mt-2 p-3 bg-gray-50 rounded-md">
                          <div className="flex items-center justify-between mb-2">
                            <div className="text-xs font-medium text-gray-700">Aidat Durumu</div>
                            <div className="flex gap-2">
                              {/* Aidat Status Badge */}
                              {user.duesStatus && user.duesStatus.currentYearStatus === 'paid' && (
                                <Badge variant="success" className="text-xs">
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                  Ödendi
                                </Badge>
                              )}
                              {user.duesStatus && user.duesStatus.currentYearStatus === 'pending' && (
                                <Badge variant="warning" className="text-xs">
                                  <Clock className="h-3 w-3 mr-1" />
                                  Beklemede
                                </Badge>
                              )}
                              {user.duesStatus && user.duesStatus.currentYearStatus === 'not_paid' && (
                                <Badge 
                                  variant={(user.duesStatus.overdueYears?.length || 0) > 0 ? 'error' : 'secondary'} 
                                  className="text-xs"
                                >
                                  <XCircle className="h-3 w-3 mr-1" />
                                  {(user.duesStatus.overdueYears?.length || 0) > 0 ? 'Gecikme' : 'Ödenmedi'}
                                </Badge>
                              )}
                              {(!user.duesStatus || !user.duesStatus.currentYearStatus) && (
                                <Badge variant="secondary" className="text-xs">
                                  <Clock className="h-3 w-3 mr-1" />
                                  Bilinmiyor
                                </Badge>
                              )}
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs sm:text-sm">
                            {user.duesStatus ? (
                              <>
                                <div className="flex items-center">
                                  <DollarSign className="h-3 w-3 sm:h-4 sm:w-4 mr-2 text-gray-500" />
                                  <span className="font-medium">
                                    Borç: ₺{user.duesStatus.totalOwed || '0'}
                                  </span>
                                </div>
                                
                                {user.duesStatus.overdueYears && user.duesStatus.overdueYears.length > 0 && (
                                  <div className="flex items-center text-red-600">
                                    <XCircle className="h-3 w-3 sm:h-4 sm:w-4 mr-2" />
                                    <span>Gecikme: {user.duesStatus.overdueYears.length} yıl</span>
                                  </div>
                                )}
                                
                                {user.duesStatus.lastPaymentDate && (
                                  <div className="flex items-center text-green-600">
                                    <Clock className="h-3 w-3 sm:h-4 sm:w-4 mr-2" />
                                    <span>Son ödeme: {new Date(user.duesStatus.lastPaymentDate).toLocaleDateString('tr-TR')}</span>
                                  </div>
                                )}

                                {user.duesStatus.overdueYears && user.duesStatus.overdueYears.length > 0 && (
                                  <div className="flex items-center text-red-500 col-span-full">
                                    <AlertTriangle className="h-3 w-3 sm:h-4 sm:w-4 mr-2" />
                                    <span className="text-xs">
                                      Gecikmiş yıllar: {user.duesStatus.overdueYears.join(', ')}
                                    </span>
                                  </div>
                                )}

                                {/* Referans Bilgileri */}
                                {user.duesStatus.referenceNumber && (
                                  <div className="flex items-center text-blue-600 col-span-full">
                                    <FileText className="h-3 w-3 sm:h-4 sm:w-4 mr-2" />
                                    <span className="text-xs">
                                      Referans: {user.duesStatus.referenceNumber}
                                    </span>
                                  </div>
                                )}

                                {user.duesStatus.paymentMethod && (
                                  <div className="flex items-center text-gray-600 col-span-full">
                                    <CreditCard className="h-3 w-3 sm:h-4 sm:w-4 mr-2" />
                                    <span className="text-xs">
                                      Ödeme Yöntemi: {user.duesStatus.paymentMethod}
                                    </span>
                                  </div>
                                )}

                                {user.duesStatus.paymentNotes && (
                                  <div className="flex items-start text-gray-600 col-span-full">
                                    <MessageSquare className="h-3 w-3 sm:h-4 sm:w-4 mr-2 mt-0.5 flex-shrink-0" />
                                    <span className="text-xs">
                                      Not: {user.duesStatus.paymentNotes}
                                    </span>
                                  </div>
                                )}
                              </>
                            ) : (
                              <div className="flex items-center text-gray-500 col-span-full">
                                <AlertTriangle className="h-3 w-3 sm:h-4 sm:w-4 mr-2" />
                                <span className="text-xs">
                                  Aidat bilgisi mevcut değil
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* DERBİS Durumu */}
                      {user.role === 'alumni' && user.alumni && (() => {
                        const info = getDerbisDeadlineInfo(user.alumni);
                        const tone = getDerbisStatusTone(info);
                        const containerTone =
                          tone === 'danger'
                            ? 'bg-red-50 border border-red-200'
                            : tone === 'critical'
                              ? 'bg-orange-50 border border-orange-200'
                              : tone === 'warning'
                                ? 'bg-yellow-50 border border-yellow-200'
                                : tone === 'success'
                                  ? 'bg-green-50 border border-green-200'
                                  : 'bg-gray-50 border border-gray-200';

                        return (
                          <div className={`mt-2 p-3 rounded-md ${containerTone}`}>
                            <div className="flex items-center justify-between mb-2">
                              <div className="text-xs font-medium text-gray-700">DERBİS Durumu</div>
                              {renderDerbisBadge(user.alumni)}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                              {user.alumni.is_legacy_member && (
                                <div className="flex items-center text-indigo-700 col-span-full">
                                  <ClipboardCheck className="h-3 w-3 mr-2" />
                                  <span>Eski üye — DERBİS kaydı zaten mevcut.</span>
                                </div>
                              )}

                              {user.alumni.derbis_registered_at && (
                                <div className="flex items-center text-green-700">
                                  <CheckCircle className="h-3 w-3 mr-2" />
                                  <span>
                                    Kayıt Tarihi:{' '}
                                    {new Date(user.alumni.derbis_registered_at).toLocaleDateString('tr-TR')}
                                  </span>
                                </div>
                              )}

                              {info.applicable && info.deadline && (
                                <div className="flex items-center text-gray-700">
                                  <Clock className="h-3 w-3 mr-2" />
                                  <span>
                                    Yasal Son Tarih: {info.deadline.toLocaleDateString('tr-TR')}
                                  </span>
                                </div>
                              )}

                              {user.alumni.admin_approval_date && (
                                <div className="flex items-center text-gray-600">
                                  <Calendar className="h-3 w-3 mr-2" />
                                  <span>
                                    Onay Tarihi:{' '}
                                    {new Date(user.alumni.admin_approval_date).toLocaleDateString('tr-TR')}
                                  </span>
                                </div>
                              )}

                              {user.alumni.derbis_notes && (
                                <div className="flex items-start text-gray-600 col-span-full">
                                  <MessageSquare className="h-3 w-3 mr-2 mt-0.5" />
                                  <span>Not: {user.alumni.derbis_notes}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 mt-4 lg:mt-0">
                    {user.alumni && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.open(`/alumni/view/${user.alumni?.member_id}`, '_blank')}
                        leftIcon={<Eye className="h-3 w-3 sm:h-4 sm:w-4" />}
                        className="text-blue-600 border-blue-200 hover:bg-blue-50 text-xs sm:text-sm py-2 sm:py-3 w-full sm:w-auto"
                      >
                        Profil
                      </Button>
                    )}

                    <select
                      value={user.role}
                      onChange={(e) => updateUserRole(user.id, e.target.value)}
                      disabled={actionLoading === user.id}
                      className="px-3 py-2 sm:py-3 border border-gray-300 rounded-md text-xs sm:text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full sm:w-auto"
                    >
                      <option value="admin">Admin</option>
                      <option value="moderator">Moderatör</option>
                      <option value="alumni">Mezun</option>
                      <option value="student">Öğrenci</option>
                    </select>

                    {user.role === 'alumni' && user.alumni && (
                      <select
                        value={user.alumni.derbis_registered ? 'registered' : 'pending'}
                        onChange={(e) =>
                          updateDerbisStatus(user.id, user.alumni?.id, e.target.value === 'registered')
                        }
                        disabled={actionLoading === user.id}
                        className="px-3 py-2 sm:py-3 border border-gray-300 rounded-md text-xs sm:text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full sm:w-auto"
                        title="DERBİS kayıt durumu"
                      >
                        <option value="registered">DERBİS: Yapıldı</option>
                        <option value="pending">DERBİS: Yapılmadı</option>
                      </select>
                    )}

                    <Button
                      variant={user.is_active ? 'outline' : 'primary'}
                      size="sm"
                      onClick={() => toggleUserStatus(user.id, user.is_active)}
                      disabled={actionLoading === user.id}
                      leftIcon={actionLoading === user.id 
                        ? <RefreshCw className="h-3 w-3 sm:h-4 sm:w-4 animate-spin" />
                        : user.is_active 
                          ? <UserX className="h-3 w-3 sm:h-4 sm:w-4" />
                          : <UserCheck className="h-3 w-3 sm:h-4 sm:w-4" />
                      }
                      className={`${user.is_active 
                        ? 'border-red-300 text-red-600 hover:bg-red-50' 
                        : 'bg-green-600 hover:bg-green-700'} text-xs sm:text-sm py-2 sm:py-3 w-full sm:w-auto`}
                    >
                      {user.is_active ? 'Pasif Yap' : 'Aktif Yap'}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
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
                disabled={page === 0 || loading}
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
                disabled={(page + 1) * PAGE_SIZE >= totalCount || loading}
                leftIcon={<ChevronRight className="h-4 w-4" />}
              >
                Sonraki
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EnhancedUserManagement;
