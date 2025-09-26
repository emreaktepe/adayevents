import React, { useState, useEffect } from 'react';
import { adminService, SystemUser, UserFilters } from '../../services/adminService';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Loading from '../ui/Loading';
import { ExcelExportService } from '../../utils/excelExport';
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
  XCircle
} from 'lucide-react';

interface EnhancedUserManagementProps {
  onUserUpdate?: () => void;
}

const EnhancedUserManagement: React.FC<EnhancedUserManagementProps> = ({ onUserUpdate }) => {
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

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
      console.log('🔄 Fetching users with filters:', filters);
      const userData = await adminService.fetchAllUsers(filters);
      console.log('📊 Fetched users count:', userData.length);
      setUsers(userData);
    } catch (error: any) {
      console.error('Error fetching users:', error);
      setError('Kullanıcılar yüklenirken hata oluştu: ' + (error?.message || 'Bilinmeyen hata'));
    } finally {
      setLoading(false);
    }
  };

  const updateUserRole = async (userId: string, newRole: string) => {
    try {
      setActionLoading(userId);
      setError(null);
      
      await adminService.updateUserRole(userId, newRole);
      setSuccess('Kullanıcı rolü ' + newRole + ' olarak güncellendi!');
      await fetchUsers();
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
      await fetchUsers();
      onUserUpdate?.();
    } catch (error: any) {
      console.error('Error updating user status:', error);
      setError('Kullanıcı durumu güncellenirken hata oluştu: ' + (error?.message || 'Bilinmeyen hata'));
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
      case 'admin': return React.createElement(Shield, { className: 'h-3 w-3' });
      case 'moderator': return React.createElement(Settings, { className: 'h-3 w-3' });
      case 'alumni': return React.createElement(GraduationCap, { className: 'h-3 w-3' });
      case 'student': return React.createElement(Users, { className: 'h-3 w-3' });
      default: return React.createElement(Users, { className: 'h-3 w-3' });
    }
  };


  const getDuesStatusBadge = (duesStatus?: SystemUser['duesStatus']) => {
    if (!duesStatus) return null;
    
    // Current year status'u öncelik ver
    switch (duesStatus.currentYearStatus) {
      case 'paid':
        return React.createElement(Badge, { variant: 'success' }, 'Ödendi');
      case 'pending':
        return React.createElement(Badge, { variant: 'warning' }, 'Beklemede');
      case 'not_paid':
        // Current year ödenmedi, ama geçmiş yıl gecikmeleri varsa farklı göster
        if (duesStatus.overdueYears.length > 0) {
          return React.createElement(Badge, { variant: 'error' }, 'Ödenmedi');
        } else {
          return React.createElement(Badge, { variant: 'secondary' }, 'Ödenmedi');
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
    return React.createElement(Loading);
  }

  const totalUsers = users.length;
  const activeUsers = users.filter(u => u.is_active).length;
  const alumniUsers = users.filter(u => u.role === 'alumni').length;
  const paidUsers = users.filter(u => u.duesStatus?.currentYearStatus === 'paid').length;
  const notPaidUsers = users.filter(u => 
    u.duesStatus?.currentYearStatus === 'not_paid' || 
    (u.duesStatus && u.duesStatus.overdueYears.length > 0)
  ).length;
  const pendingUsers = users.filter(u => u.duesStatus?.currentYearStatus === 'pending').length;

  return React.createElement('div', { className: 'space-y-6' }, [
    // Success/Error Messages
    success && React.createElement('div', {
      key: 'success',
      className: 'bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg'
    }, success),
    
    error && React.createElement('div', {
      key: 'error', 
      className: 'bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg'
    }, error),

    // Stats Cards
    React.createElement('div', {
      key: 'stats',
      className: 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4'
    }, [
      React.createElement('div', {
        key: 'total',
        className: 'bg-blue-500 rounded-lg p-4 text-white'
      }, React.createElement('div', { className: 'flex items-center justify-between' }, [
        React.createElement('div', { key: 'content' }, [
          React.createElement('p', { key: 'label', className: 'text-sm opacity-90' }, 'Toplam'),
          React.createElement('p', { key: 'value', className: 'text-2xl font-bold' }, totalUsers)
        ]),
        React.createElement(Users, { key: 'icon', className: 'h-6 w-6 opacity-80' })
      ])),

      React.createElement('div', {
        key: 'active',
        className: 'bg-green-500 rounded-lg p-4 text-white'
      }, React.createElement('div', { className: 'flex items-center justify-between' }, [
        React.createElement('div', { key: 'content' }, [
          React.createElement('p', { key: 'label', className: 'text-sm opacity-90' }, 'Aktif'),
          React.createElement('p', { key: 'value', className: 'text-2xl font-bold' }, activeUsers)
        ]),
        React.createElement(Activity, { key: 'icon', className: 'h-6 w-6 opacity-80' })
      ])),

      React.createElement('div', {
        key: 'alumni',
        className: 'bg-purple-500 rounded-lg p-4 text-white'
      }, React.createElement('div', { className: 'flex items-center justify-between' }, [
        React.createElement('div', { key: 'content' }, [
          React.createElement('p', { key: 'label', className: 'text-sm opacity-90' }, 'Mezun'),
          React.createElement('p', { key: 'value', className: 'text-2xl font-bold' }, alumniUsers)
        ]),
        React.createElement(GraduationCap, { key: 'icon', className: 'h-6 w-6 opacity-80' })
      ])),

      React.createElement('div', {
        key: 'paid',
        className: 'bg-emerald-500 rounded-lg p-4 text-white'
      }, React.createElement('div', { className: 'flex items-center justify-between' }, [
        React.createElement('div', { key: 'content' }, [
          React.createElement('p', { key: 'label', className: 'text-sm opacity-90' }, 'Ödedi'),
          React.createElement('p', { key: 'value', className: 'text-2xl font-bold' }, paidUsers)
        ]),
        React.createElement(CheckCircle, { key: 'icon', className: 'h-6 w-6 opacity-80' })
      ])),

      React.createElement('div', {
        key: 'not-paid',
        className: 'bg-red-500 rounded-lg p-4 text-white'
      }, React.createElement('div', { className: 'flex items-center justify-between' }, [
        React.createElement('div', { key: 'content' }, [
          React.createElement('p', { key: 'label', className: 'text-sm opacity-90' }, 'Ödenmedi'),
          React.createElement('p', { key: 'value', className: 'text-2xl font-bold' }, notPaidUsers)
        ]),
        React.createElement(XCircle, { key: 'icon', className: 'h-6 w-6 opacity-80' })
      ])),

      React.createElement('div', {
        key: 'pending',
        className: 'bg-orange-500 rounded-lg p-4 text-white'
      }, React.createElement('div', { className: 'flex items-center justify-between' }, [
        React.createElement('div', { key: 'content' }, [
          React.createElement('p', { key: 'label', className: 'text-sm opacity-90' }, 'Beklemede'),
          React.createElement('p', { key: 'value', className: 'text-2xl font-bold' }, pendingUsers)
        ]),
        React.createElement(Clock, { key: 'icon', className: 'h-6 w-6 opacity-80' })
      ]))
    ]),

    // Filters
    React.createElement('div', {
      key: 'filters',
      className: 'bg-white rounded-lg shadow-sm border p-4'
    }, React.createElement('div', { className: 'flex flex-col lg:flex-row gap-4 items-center' }, [
      React.createElement('div', {
        key: 'search',
        className: 'relative flex-1 max-w-md'
      }, [
        React.createElement(Search, {
          key: 'search-icon',
          className: 'absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4'
        }),
        React.createElement('input', {
          key: 'search-input',
          type: 'text',
          placeholder: 'Kullanıcı ara (email, ad, üye ID)...',
          value: filters.searchTerm || '',
          onChange: (e: React.ChangeEvent<HTMLInputElement>) => handleFilterChange('searchTerm', e.target.value),
          className: 'pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full'
        })
      ]),

      React.createElement('div', {
        key: 'filter-controls',
        className: 'flex gap-2'
      }, [
        React.createElement('select', {
          key: 'role-filter',
          value: filters.role || 'all',
          onChange: (e: React.ChangeEvent<HTMLSelectElement>) => handleFilterChange('role', e.target.value),
          className: 'px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm'
        }, [
          React.createElement('option', { key: 'all-roles', value: 'all' }, 'Tüm Roller'),
          React.createElement('option', { key: 'admin', value: 'admin' }, 'Admin'),
          React.createElement('option', { key: 'moderator', value: 'moderator' }, 'Moderatör'),
          React.createElement('option', { key: 'alumni', value: 'alumni' }, 'Mezun'),
          React.createElement('option', { key: 'student', value: 'student' }, 'Öğrenci')
        ]),

        React.createElement('select', {
          key: 'status-filter',
          value: filters.status || 'all',
          onChange: (e: React.ChangeEvent<HTMLSelectElement>) => handleFilterChange('status', e.target.value),
          className: 'px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm'
        }, [
          React.createElement('option', { key: 'all-status', value: 'all' }, 'Tüm Durumlar'),
          React.createElement('option', { key: 'active', value: 'active' }, 'Aktif'),
          React.createElement('option', { key: 'passive', value: 'passive' }, 'Pasif')
        ]),

        React.createElement('select', {
          key: 'dues-filter',
          value: filters.duesStatus || 'all',
          onChange: (e: React.ChangeEvent<HTMLSelectElement>) => handleFilterChange('duesStatus', e.target.value),
          className: 'px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm'
        }, [
          React.createElement('option', { key: 'all-dues', value: 'all' }, 'Tüm Aidat'),
          React.createElement('option', { key: 'paid', value: 'paid' }, 'Ödendi'),
          React.createElement('option', { key: 'pending', value: 'pending' }, 'Beklemede'),
          React.createElement('option', { key: 'not-paid', value: 'not_paid' }, 'Ödenmedi'),
          React.createElement('option', { key: 'overdue', value: 'overdue' }, 'Gecikme')
        ]),

        React.createElement(Button, {
          key: 'refresh-btn',
          variant: 'outline',
          onClick: fetchUsers,
          leftIcon: React.createElement(RefreshCw, { className: 'h-4 w-4' }),
          size: 'sm'
        }, 'Yenile'),

        React.createElement(Button, {
          key: 'export-btn',
          variant: 'outline',
          onClick: exportUsers,
          leftIcon: React.createElement(Download, { className: 'h-4 w-4' }),
          size: 'sm'
        }, 'Excel İndir')
      ])
    ])),

    // Users List
    React.createElement('div', {
      key: 'users-list',
      className: 'bg-white rounded-lg shadow-sm border'
    }, [
      React.createElement('div', {
        key: 'header',
        className: 'p-4 border-b'
      }, React.createElement('h3', {
        className: 'text-lg font-semibold text-gray-900 flex items-center'
      }, [
        React.createElement(Users, { key: 'icon', className: 'h-5 w-5 mr-2 text-blue-600' }),
        'Sistem Kullanıcıları (' + users.length + ')'
      ])),

      users.length === 0 ? React.createElement('div', {
        key: 'empty',
        className: 'p-12 text-center text-gray-500'
      }, [
        React.createElement(Users, { key: 'icon', className: 'h-12 w-12 mx-auto mb-4 text-gray-300' }),
        React.createElement('p', { key: 'title', className: 'text-lg' }, 'Kullanıcı bulunamadı'),
        React.createElement('p', { key: 'subtitle', className: 'text-sm' }, 'Filtreleme kriterlerinizi değiştirmeyi deneyin.')
      ]) : React.createElement('div', {
        key: 'user-items',
        className: 'divide-y divide-gray-200'
      }, users.map((user) => 
        React.createElement('div', {
          key: user.id,
          className: 'p-4 hover:bg-gray-50 transition-colors'
        }, React.createElement('div', { className: 'flex items-center justify-between' }, [
          React.createElement('div', {
            key: 'user-info',
            className: 'flex items-center space-x-4'
          }, [
            // Avatar
            React.createElement('div', {
              key: 'avatar',
              className: 'w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold'
            }, user.alumni 
              ? user.alumni.first_name[0] + user.alumni.last_name[0]
              : user.email[0].toUpperCase()),

            // User Info
            React.createElement('div', {
              key: 'details',
              className: 'flex-1'
            }, [
              React.createElement('div', {
                key: 'name-badges',
                className: 'flex items-center space-x-3 mb-1'
              }, [
                React.createElement('h4', {
                  key: 'name',
                  className: 'font-medium text-gray-900'
                }, user.alumni 
                  ? user.alumni.first_name + ' ' + user.alumni.last_name
                  : user.email),

                // Role Badge
                React.createElement('span', {
                  key: 'role',
                  className: 'inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ' + getRoleColor(user.role)
                }, [
                  React.createElement('span', { key: 'icon' }, getRoleIcon(user.role)),
                  React.createElement('span', { key: 'text', className: 'ml-1' }, user.role.toUpperCase())
                ]),

                // Status Badge
                React.createElement(Badge, {
                  key: 'status',
                  variant: user.is_active ? 'success' : 'secondary'
                }, user.is_active ? 'Aktif' : 'Pasif'),

                // Verification Badge
                user.is_verified && React.createElement(Badge, {
                  key: 'verified',
                  variant: 'outline'
                }, 'Doğrulanmış'),

                // Dues Status Badge
                user.role === 'alumni' && getDuesStatusBadge(user.duesStatus)
              ].filter(Boolean)),

              React.createElement('div', {
                key: 'info-grid',
                className: 'flex items-center space-x-6 text-sm text-gray-600'
              }, [
                React.createElement('div', {
                  key: 'email',
                  className: 'flex items-center'
                }, [
                  React.createElement(Mail, { key: 'icon', className: 'h-4 w-4 mr-1' }),
                  user.email
                ]),

                user.alumni && React.createElement('div', {
                  key: 'member-id',
                  className: 'flex items-center'
                }, [
                  React.createElement(GraduationCap, { key: 'icon', className: 'h-4 w-4 mr-1' }),
                  React.createElement('a', { href: '/alumni/view/' + user.alumni.member_id, target: '_blank', className: 'text-blue-600 hover:underline' }, user.alumni.member_id)
                ]),

                user.alumni && user.alumni.department && React.createElement('div', {
                  key: 'department',
                  className: 'flex items-center'
                }, [
                  React.createElement(Building, { key: 'icon', className: 'h-4 w-4 mr-1' }),
                  user.alumni.department
                ]),

                // References preview (if any)
                user.alumni && (user as any).alumni?.reference_member_ids && React.createElement('div', { key: 'refs', className: 'flex items-center' }, [
                  React.createElement(Users, { key: 'icon', className: 'h-4 w-4 mr-1' }),
                  React.createElement('span', { key: 'label', className: 'text-xs text-gray-600' }, 'Referanslar: '),
                  (() => {
                    try {
                      const raw: any = (user as any).alumni?.reference_member_ids;
                      let refs: string[] = [];
                      if (Array.isArray(raw)) refs = raw as string[]; else refs = JSON.parse(raw as any);
                      return React.createElement('div', { key: 'chips', className: 'flex gap-1' },
                        refs.slice(0,3).map((r: string, i: number) => React.createElement('a', { key: i, href: '/alumni/view/' + r, target: '_blank', className: 'px-1 py-0.5 rounded text-xs bg-blue-50 text-blue-700 border border-blue-200' }, '#' + r))
                      );
                    } catch (e) {
                      return null;
                    }
                  })()
                ]),

                user.alumni && user.alumni.graduation_year && React.createElement('div', {
                  key: 'graduation',
                  className: 'flex items-center'
                }, [
                  React.createElement(Calendar, { key: 'icon', className: 'h-4 w-4 mr-1' }),
                  user.alumni.graduation_year
                ]),

                React.createElement('div', {
                  key: 'created',
                  className: 'flex items-center'
                }, [
                  React.createElement(Calendar, { key: 'icon', className: 'h-4 w-4 mr-1' }),
                  'Kayıt: ' + new Date(user.created_at).toLocaleDateString('tr-TR')
                ])
              ].filter(Boolean)),

              // Aidat Durumu
              user.role === 'alumni' && user.duesStatus && React.createElement('div', {
                key: 'dues-info',
                className: 'mt-2 p-2 bg-gray-50 rounded-md'
              }, [
                React.createElement('div', {
                  key: 'dues-title',
                  className: 'text-xs text-gray-600 mb-1'
                }, 'Aidat Durumu'),
                React.createElement('div', {
                  key: 'dues-details',
                  className: 'flex items-center space-x-4 text-sm'
                }, [
                  React.createElement('div', {
                    key: 'debt',
                    className: 'flex items-center'
                  }, [
                    React.createElement(DollarSign, { key: 'icon', className: 'h-4 w-4 mr-1 text-gray-400' }),
                    React.createElement('span', { key: 'text' }, 'Borç: ₺' + user.duesStatus.totalOwed)
                  ]),
                  
                  user.duesStatus.overdueYears.length > 0 && React.createElement('div', {
                    key: 'overdue',
                    className: 'flex items-center text-red-600'
                  }, [
                    React.createElement(XCircle, { key: 'icon', className: 'h-4 w-4 mr-1' }),
                    React.createElement('span', { key: 'text' }, 'Gecikme: ' + user.duesStatus.overdueYears.length + ' yıl')
                  ]),
                  
                  user.duesStatus.lastPaymentDate && React.createElement('div', {
                    key: 'last-payment',
                    className: 'flex items-center text-green-600'
                  }, [
                    React.createElement(Clock, { key: 'icon', className: 'h-4 w-4 mr-1' }),
                    React.createElement('span', { key: 'text' }, 'Son ödeme: ' + new Date(user.duesStatus.lastPaymentDate).toLocaleDateString('tr-TR'))
                  ])
                ].filter(Boolean))
              ])
            ])
          ]),

          // Actions
          React.createElement('div', {
            key: 'actions',
            className: 'flex items-center space-x-2'
          }, [
            user.alumni && React.createElement(Button, {
              key: 'profile-btn',
              variant: 'outline',
              size: 'sm',
              onClick: () => window.open('/alumni/view/' + user.alumni?.member_id, '_blank'),
              leftIcon: React.createElement(Eye, { className: 'h-4 w-4' }),
              className: 'text-blue-600 border-blue-200 hover:bg-blue-50'
            }, 'Profil'),

            React.createElement('select', {
              key: 'role-select',
              value: user.role,
              onChange: (e: React.ChangeEvent<HTMLSelectElement>) => updateUserRole(user.id, e.target.value),
              disabled: actionLoading === user.id,
              className: 'px-3 py-1 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
            }, [
              React.createElement('option', { key: 'admin', value: 'admin' }, 'Admin'),
              React.createElement('option', { key: 'moderator', value: 'moderator' }, 'Moderatör'),
              React.createElement('option', { key: 'alumni', value: 'alumni' }, 'Mezun'),
              React.createElement('option', { key: 'student', value: 'student' }, 'Öğrenci')
            ]),

            React.createElement(Button, {
              key: 'status-btn',
              variant: user.is_active ? 'outline' : 'primary',
              size: 'sm',
              onClick: () => toggleUserStatus(user.id, user.is_active),
              disabled: actionLoading === user.id,
              leftIcon: actionLoading === user.id 
                ? React.createElement(RefreshCw, { className: 'h-4 w-4 animate-spin' })
                : user.is_active 
                  ? React.createElement(UserX, { className: 'h-4 w-4' })
                  : React.createElement(UserCheck, { className: 'h-4 w-4' }),
              className: user.is_active 
                ? 'border-red-300 text-red-600 hover:bg-red-50'
                : 'bg-green-600 hover:bg-green-700'
            }, user.is_active ? 'Pasif Yap' : 'Aktif Yap')
          ].filter(Boolean))
        ]))
      ))
    ])
  ].filter(Boolean));
};

export default EnhancedUserManagement;
