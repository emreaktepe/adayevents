import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminService, type AdminUserRow, type UserFilters } from '../../services/adminService';
import Button from '../ui/Button';
import Loading from '../ui/Loading';

const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<UserFilters>({
    role: 'all',
    status: 'all',
    approvalStatus: 'all',
    searchTerm: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const data = await adminService.fetchUsers(filters);
      setUsers(data);
    } catch (err) {
      console.error(err);
      toast.error('Kullanıcılar yüklenemedi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(load, filters.searchTerm ? 300 : 0);
    return () => clearTimeout(t);
  }, [filters]);

  const toggleRole = async (u: AdminUserRow) => {
    const next = u.role === 'admin' ? 'member' : 'admin';
    if (!window.confirm(`${u.email} rolü "${next}" olarak değiştirilsin mi?`)) return;
    try {
      await adminService.updateUserRole(u.id, next);
      toast.success('Rol güncellendi.');
      load();
    } catch {
      toast.error('Rol güncellenemedi.');
    }
  };

  const toggleActive = async (u: AdminUserRow) => {
    try {
      await adminService.toggleUserActive(u.id, !u.is_active);
      toast.success(u.is_active ? 'Hesap pasifleştirildi.' : 'Hesap aktifleştirildi.');
      load();
    } catch {
      toast.error('Durum güncellenemedi.');
    }
  };

  if (loading && users.length === 0) return <Loading />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="E-posta veya isim ara..."
          value={filters.searchTerm || ''}
          onChange={(e) => setFilters({ ...filters, searchTerm: e.target.value })}
          className="px-3 py-2 border rounded-lg text-sm min-w-[200px]"
        />
        <select
          value={filters.role || 'all'}
          onChange={(e) => setFilters({ ...filters, role: e.target.value as UserFilters['role'] })}
          className="px-3 py-2 border rounded-lg text-sm"
        >
          <option value="all">Tüm roller</option>
          <option value="admin">Admin</option>
          <option value="member">Üye</option>
        </select>
        <select
          value={filters.approvalStatus || 'all'}
          onChange={(e) => setFilters({ ...filters, approvalStatus: e.target.value as UserFilters['approvalStatus'] })}
          className="px-3 py-2 border rounded-lg text-sm"
        >
          <option value="all">Tüm onay durumları</option>
          <option value="pending">Onay bekliyor</option>
          <option value="approved">Onaylı</option>
          <option value="rejected">Reddedildi</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Kullanıcı</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Rol</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Üyelik</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Durum</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">İşlem</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-gray-50/50">
                <td className="px-4 py-3">
                  <p className="font-medium">{u.member?.full_name || '—'}</p>
                  <p className="text-xs text-gray-500">{u.email}</p>
                </td>
                <td className="px-4 py-3 capitalize">{u.role}</td>
                <td className="px-4 py-3 capitalize">{u.member?.admin_approval_status || '—'}</td>
                <td className="px-4 py-3">
                  <span className={u.is_active ? 'text-green-600' : 'text-red-600'}>
                    {u.is_active ? 'Aktif' : 'Pasif'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right space-x-2">
                  <Button size="sm" variant="outline" onClick={() => toggleRole(u)}>
                    {u.role === 'admin' ? 'Üye Yap' : 'Admin Yap'}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => toggleActive(u)}>
                    {u.is_active ? 'Pasifleştir' : 'Aktifleştir'}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && (
          <p className="text-center text-gray-500 py-8 text-sm">Kullanıcı bulunamadı.</p>
        )}
      </div>
    </div>
  );
};

export default UserManagement;
