import React, { useState, useEffect } from 'react';
import { adminService, SystemUser, UserFilters } from '../../services/adminService';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Loading from '../ui/Loading';
import { ExcelExportService } from '../../utils/excelExport';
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
  Clock
} from 'lucide-react';

interface SystemUsersManagementProps {
  onUserUpdate?: () => void;
}

const SystemUsersManagement: React.FC<SystemUsersManagementProps> = () => {
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter states
  const [filters, setFilters] = useState<UserFilters>({
    role: 'all',
    status: 'all',
    duesStatus: 'all',
    searchTerm: '',
    year: new Date().getFullYear()
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    const delayedFetch = setTimeout(() => {
      fetchUsers();
    }, 300);

    return () => clearTimeout(delayedFetch);
  }, [filters]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log('🔄 Fetching system users with filters:', filters);
      const userData = await adminService.fetchOnboardingUsers(filters);
      console.log('📊 Fetched system users count:', userData.length);
      setUsers(userData);
    } catch (error: any) {
      console.error('Error fetching system users:', error);
      setError('Sistem kullanıcıları yüklenirken hata oluştu: ' + (error?.message || 'Bilinmeyen hata'));
    } finally {
      setLoading(false);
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

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Sistem Kullanıcıları</h2>
          <p className="text-gray-600">Kayıt olmuş ancak onboarding sürecini tamamlamamış kullanıcılar (email onaylı ve onaysız)</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={fetchUsers}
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

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-6 rounded-xl text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Toplam Kullanıcı</p>
              <p className="text-3xl font-bold mt-1">{users.length}</p>
            </div>
            <Users className="h-10 w-10 text-blue-200" />
          </div>
          <p className="text-blue-100 text-xs mt-2">Onboarding bekleyen</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 p-6 rounded-xl text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium">Email Onaylanmış</p>
              <p className="text-3xl font-bold mt-1">{users.filter(u => u.is_verified).length}</p>
            </div>
            <CheckCircle className="h-10 w-10 text-green-200" />
          </div>
          <p className="text-green-100 text-xs mt-2">✓ Doğrulanmış hesaplar</p>
        </div>

        <div className="bg-gradient-to-br from-amber-500 to-orange-500 p-6 rounded-xl text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-amber-100 text-sm font-medium">Email Onayı Bekliyor</p>
              <p className="text-3xl font-bold mt-1">{users.filter(u => !u.is_verified).length}</p>
            </div>
            <Clock className="h-10 w-10 text-amber-200" />
          </div>
          <p className="text-amber-100 text-xs mt-2">⏳ Onay bekleyen</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow-sm border">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Rol
            </label>
            <select
              value={filters.role || 'all'}
              onChange={(e) => handleFilterChange('role', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Tüm Roller</option>
              <option value="admin">Admin</option>
              <option value="moderator">Moderatör</option>
              <option value="student">Öğrenci</option>
              <option value="alumni">Alumni</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Durum
            </label>
            <select
              value={filters.status || 'all'}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Tüm Durumlar</option>
              <option value="active">Aktif</option>
              <option value="inactive">Pasif</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email Onayı
            </label>
            <select
              value={filters.verificationStatus || 'all'}
              onChange={(e) => handleFilterChange('verificationStatus', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Tümü</option>
              <option value="verified">✓ Onaylanmış</option>
              <option value="unverified">⏳ Onay Bekliyor</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Arama
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Email ile ara..."
                value={filters.searchTerm || ''}
                onChange={(e) => handleFilterChange('searchTerm', e.target.value)}
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Users List */}
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="p-4 border-b">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center">
            <Users className="h-5 w-5 mr-2 text-blue-600" />
            Onboarding Bekleyen Kullanıcılar ({users.length})
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            Kayıt olmuş ancak profil bilgilerini henüz doldurmamış kullanıcılar (email onaylı ve onaysız)
          </p>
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
              return (
                <div key={user.id} className="p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      {/* Avatar */}
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold">
                        {user.email[0].toUpperCase()}
                      </div>

                      {/* User Info */}
                      <div className="flex-1">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-1">
                          <h4 className="text-sm font-medium text-gray-900">{user.email}</h4>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant={getStatusColor(user.is_active)}>
                              {getStatusText(user.is_active)}
                            </Badge>
                            <Badge variant="outline" className={getRoleColor(user.role)}>
                              <RoleIcon className="h-3 w-3 mr-1" />
                              {user.role}
                            </Badge>
                            {/* Email Verification Status Badge */}
                            {user.is_verified ? (
                              <Badge variant="success" className="text-xs">
                                ✓ Email Onaylandı
                              </Badge>
                            ) : (
                              <Badge variant="warning" className="text-xs">
                                ⏳ Email Onayı Bekliyor
                              </Badge>
                            )}
                            {/* Onboarding Status Badge */}
                            <Badge variant="secondary" className="text-xs">
                              🔄 Onboarding Bekliyor
                            </Badge>
                          </div>
                        </div>
                        <div className="flex items-center space-x-4 text-xs text-gray-500">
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

                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default SystemUsersManagement;

