import React from 'react';
import { SystemUser } from '../../services/adminService';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import AdminNotesHistory from './AdminNotesHistory';
import {
  getDerbisDeadlineInfo,
  getDerbisStatusLabel,
  getDerbisStatusTone,
} from '../../utils/derbis';
import {
  X,
  Mail,
  GraduationCap,
  Building,
  Calendar,
  Users,
  CheckCircle,
  Clock,
  XCircle,
  AlertTriangle,
  DollarSign,
  FileText,
  CreditCard,
  MessageSquare,
  ClipboardCheck,
  Eye,
  UserCheck,
  UserX,
  RefreshCw,
  Shield,
  Trash2,
} from 'lucide-react';

interface UserDetailModalProps {
  user: SystemUser;
  actionLoading: string | null;
  onClose: () => void;
  onUpdateRole: (userId: string, role: string) => void;
  onToggleStatus: (userId: string, currentStatus: boolean) => void;
  onUpdateDerbis: (userId: string, alumniId: string | undefined, registered: boolean) => void;
  onDeleteUser?: (user: SystemUser) => void;
  canDeleteUser?: boolean;
  currentUserId?: string | null;
}

const UserDetailModal: React.FC<UserDetailModalProps> = ({
  user,
  actionLoading,
  onClose,
  onUpdateRole,
  onToggleStatus,
  onUpdateDerbis,
  onDeleteUser,
  canDeleteUser = false,
  currentUserId = null,
}) => {
  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin': return 'bg-red-500 text-white';
      case 'moderator': return 'bg-purple-500 text-white';
      case 'alumni': return 'bg-blue-500 text-white';
      case 'student': return 'bg-green-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const renderDerbisBadge = () => {
    if (!user.alumni) return null;
    const info = getDerbisDeadlineInfo(user.alumni);
    const tone = getDerbisStatusTone(info);
    const label = getDerbisStatusLabel(info);

    if (info.registered) {
      return <Badge variant="success" className="text-xs"><ClipboardCheck className="h-3 w-3 mr-1" />DERBİS Kayıtlı</Badge>;
    }
    if (!info.applicable) {
      return <Badge variant="secondary" className="text-xs">{label}</Badge>;
    }
    if (tone === 'danger') return <Badge variant="error" className="text-xs">{label}</Badge>;
    if (tone === 'critical') return <Badge variant="warning" className="text-xs bg-orange-100 text-orange-800">{label}</Badge>;
    return <Badge variant="warning" className="text-xs">{label}</Badge>;
  };

  const fullName = user.alumni
    ? `${user.alumni.first_name} ${user.alumni.last_name}`
    : user.email;

  const showDeleteButton = canDeleteUser
    && onDeleteUser
    && user.role !== 'admin'
    && user.id !== currentUserId;

  const derbisInfo = user.alumni ? getDerbisDeadlineInfo(user.alumni) : null;
  const derbisTone = derbisInfo ? getDerbisStatusTone(derbisInfo) : 'neutral';
  const derbisContainer =
    derbisTone === 'danger' ? 'bg-red-50 border-red-200' :
    derbisTone === 'critical' ? 'bg-orange-50 border-orange-200' :
    derbisTone === 'warning' ? 'bg-yellow-50 border-yellow-200' :
    derbisTone === 'success' ? 'bg-green-50 border-green-200' :
    'bg-gray-50 border-gray-200';

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl border border-white/50 p-6 sm:p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-start mb-6 gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold flex-shrink-0">
              {user.alumni
                ? user.alumni.first_name[0] + user.alumni.last_name[0]
                : user.email[0].toUpperCase()}
            </div>
            <div className="min-w-0">
              <h3 className="text-xl font-semibold text-gray-900 truncate">{fullName}</h3>
              <div className="flex flex-wrap gap-2 mt-2">
                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getRoleColor(user.role)}`}>
                  {user.role.toUpperCase()}
                </span>
                <Badge variant={user.is_active ? 'success' : 'secondary'} className="text-xs">
                  {user.is_active ? 'Aktif' : 'Pasif'}
                </Badge>
                {user.is_verified && <Badge variant="outline" className="text-xs">Doğrulanmış</Badge>}
                {user.alumni?.is_legacy_member && (
                  <Badge variant="outline" className="text-xs bg-indigo-50 text-indigo-700">Eski Üye</Badge>
                )}
              </div>
            </div>
          </div>
          <Button variant="ghost" onClick={onClose}>
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div className="flex items-center text-sm text-gray-600 min-w-0">
            <Mail className="h-4 w-4 mr-2 flex-shrink-0" />
            <span className="truncate">{user.email}</span>
          </div>
          {user.alumni?.member_id && (
            <div className="flex items-center text-sm text-gray-600">
              <GraduationCap className="h-4 w-4 mr-2 flex-shrink-0" />
              <a href={`/alumni/view/${user.alumni.member_id}`} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
                {user.alumni.member_id}
              </a>
            </div>
          )}
          {user.alumni?.department && (
            <div className="flex items-center text-sm text-gray-600">
              <Building className="h-4 w-4 mr-2 flex-shrink-0" />
              {user.alumni.department}
            </div>
          )}
          {user.alumni?.graduation_year && (
            <div className="flex items-center text-sm text-gray-600">
              <Calendar className="h-4 w-4 mr-2 flex-shrink-0" />
              Mezuniyet: {user.alumni.graduation_year}
            </div>
          )}
          <div className="flex items-center text-sm text-gray-600">
            <Calendar className="h-4 w-4 mr-2 flex-shrink-0" />
            Kayıt: {new Date(user.created_at).toLocaleDateString('tr-TR')}
          </div>
          {user.last_login && (
            <div className="flex items-center text-sm text-gray-600">
              <Clock className="h-4 w-4 mr-2 flex-shrink-0" />
              Son giriş: {new Date(user.last_login).toLocaleDateString('tr-TR')}
            </div>
          )}
        </div>

        {/* Aidat */}
        {user.role === 'alumni' && (
          <div className="mb-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium text-gray-900 flex items-center gap-2">
                <DollarSign className="h-4 w-4" /> Aidat Durumu
              </h4>
              {user.duesStatus?.currentYearStatus === 'paid' && (
                <Badge variant="success" className="text-xs"><CheckCircle className="h-3 w-3 mr-1" />Ödendi</Badge>
              )}
              {user.duesStatus?.currentYearStatus === 'pending' && (
                <Badge variant="warning" className="text-xs"><Clock className="h-3 w-3 mr-1" />Beklemede</Badge>
              )}
              {user.duesStatus?.currentYearStatus === 'not_paid' && (
                <Badge variant={(user.duesStatus.overdueYears?.length || 0) > 0 ? 'error' : 'secondary'} className="text-xs">
                  <XCircle className="h-3 w-3 mr-1" />
                  {(user.duesStatus.overdueYears?.length || 0) > 0 ? 'Gecikme' : 'Ödenmedi'}
                </Badge>
              )}
            </div>
            {user.duesStatus ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-600">
                <p><span className="font-medium">Borç:</span> ₺{user.duesStatus.totalOwed || '0'}</p>
                {user.duesStatus.lastPaymentDate && (
                  <p><span className="font-medium">Son ödeme:</span> {new Date(user.duesStatus.lastPaymentDate).toLocaleDateString('tr-TR')}</p>
                )}
                {user.duesStatus.overdueYears && user.duesStatus.overdueYears.length > 0 && (
                  <p className="text-red-600 col-span-full">
                    <AlertTriangle className="h-3 w-3 inline mr-1" />
                    Gecikmiş yıllar: {user.duesStatus.overdueYears.join(', ')}
                  </p>
                )}
                {user.duesStatus.referenceNumber && (
                  <p className="col-span-full"><FileText className="h-3 w-3 inline mr-1" />Referans: {user.duesStatus.referenceNumber}</p>
                )}
                {user.duesStatus.paymentMethod && (
                  <p><CreditCard className="h-3 w-3 inline mr-1" />{user.duesStatus.paymentMethod}</p>
                )}
                {user.duesStatus.paymentNotes && (
                  <p className="col-span-full text-xs"><MessageSquare className="h-3 w-3 inline mr-1" />{user.duesStatus.paymentNotes}</p>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-500">Aidat bilgisi mevcut değil</p>
            )}
          </div>
        )}

        {/* DERBİS */}
        {user.role === 'alumni' && user.alumni && (
          <div className={`mb-4 p-4 rounded-xl border ${derbisContainer}`}>
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium text-gray-900 flex items-center gap-2">
                <Shield className="h-4 w-4" /> DERBİS Durumu
              </h4>
              {renderDerbisBadge()}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-600 mb-3">
              {user.alumni.is_legacy_member && (
                <p className="col-span-full text-indigo-700">Eski üye — DERBİS kaydı zaten mevcut.</p>
              )}
              {user.alumni.derbis_registered_at && (
                <p>Kayıt: {new Date(user.alumni.derbis_registered_at).toLocaleDateString('tr-TR')}</p>
              )}
              {derbisInfo?.applicable && derbisInfo.deadline && (
                <p>Yasal son tarih: {derbisInfo.deadline.toLocaleDateString('tr-TR')}</p>
              )}
              {user.alumni.admin_approval_date && (
                <p>Onay: {new Date(user.alumni.admin_approval_date).toLocaleDateString('tr-TR')}</p>
              )}
              {user.alumni.derbis_notes && (
                <p className="col-span-full text-xs">Not: {user.alumni.derbis_notes}</p>
              )}
            </div>
            {!user.alumni.is_legacy_member && (
              <select
                value={user.alumni.derbis_registered ? 'registered' : 'pending'}
                onChange={(e) => onUpdateDerbis(user.id, user.alumni?.id, e.target.value === 'registered')}
                disabled={actionLoading === user.id}
                className="w-full sm:w-auto px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500"
              >
                <option value="registered">DERBİS: Yapıldı</option>
                <option value="pending">DERBİS: Yapılmadı</option>
              </select>
            )}
          </div>
        )}

        {/* Belgeler */}
        {user.documents && user.documents.length > 0 && (
          <div className="mb-4 p-4 bg-indigo-50 rounded-xl border border-indigo-100">
            <h4 className="font-medium text-indigo-900 mb-2 flex items-center gap-2">
              <FileText className="h-4 w-4" /> Belgeler ({user.documents.length})
            </h4>
            <div className="flex flex-wrap gap-2">
              {user.documents.filter(d => d.verification_status === 'verified').length > 0 && (
                <Badge variant="success" className="text-xs">
                  {user.documents.filter(d => d.verification_status === 'verified').length} onaylandı
                </Badge>
              )}
              {user.documents.filter(d => d.verification_status === 'pending').length > 0 && (
                <Badge variant="warning" className="text-xs">
                  {user.documents.filter(d => d.verification_status === 'pending').length} bekliyor
                </Badge>
              )}
              {user.documents.filter(d => d.verification_status === 'rejected').length > 0 && (
                <Badge variant="error" className="text-xs">
                  {user.documents.filter(d => d.verification_status === 'rejected').length} reddedildi
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Referanslar */}
        {user.alumni && (
          <div className="mb-6 p-4 bg-amber-50 rounded-xl border border-amber-100">
            <h4 className="font-medium text-amber-900 mb-2 flex items-center gap-2">
              <Users className="h-4 w-4" /> Referanslar
            </h4>
            {(() => {
              const raw = (user.alumni as { reference_member_ids?: string[] | string })?.reference_member_ids;
              if (!raw) return <p className="text-sm text-gray-500">Referans yok</p>;
              let refs: string[] = [];
              if (Array.isArray(raw)) refs = raw;
              else if (typeof raw === 'string') {
                try { refs = JSON.parse(raw); } catch { refs = raw.split(',').map(s => s.trim()).filter(Boolean); }
              }
              if (!refs.length) return <p className="text-sm text-gray-500">Referans yok</p>;
              return (
                <div className="flex flex-wrap gap-1">
                  {refs.map((r) => (
                    <a key={r} href={`/alumni/view/${r}`} target="_blank" rel="noreferrer"
                      className="px-2 py-0.5 rounded text-xs bg-white text-blue-700 border border-blue-200 hover:bg-blue-50">
                      #{r}
                    </a>
                  ))}
                </div>
              );
            })()}
          </div>
        )}

        {/* Admin Notları */}
        <div className="mb-6">
          <AdminNotesHistory
            userId={user.id}
            alumniId={user.alumni?.id}
            alumniName={fullName}
            editable
          />
        </div>

        {/* Actions */}
        <div className="pt-4 border-t border-gray-200 flex flex-col sm:flex-row flex-wrap gap-2 justify-between">
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={onClose}>Kapat</Button>
            {showDeleteButton && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onDeleteUser(user)}
                leftIcon={<Trash2 className="h-4 w-4" />}
                className="border-red-300 text-red-600 hover:bg-red-50"
              >
                Kullanıcıyı Sil
              </Button>
            )}
          </div>
          <div className="flex flex-col sm:flex-row flex-wrap gap-2">
            {user.alumni && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(`/alumni/view/${user.alumni?.member_id}`, '_blank')}
                leftIcon={<Eye className="h-4 w-4" />}
              >
                Profili Aç
              </Button>
            )}
            <select
              value={user.role}
              onChange={(e) => onUpdateRole(user.id, e.target.value)}
              disabled={actionLoading === user.id}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-2 focus:ring-blue-500"
            >
              <option value="admin">Admin</option>
              <option value="moderator">Moderatör</option>
              <option value="alumni">Mezun</option>
              <option value="student">Öğrenci</option>
            </select>
            <Button
              variant={user.is_active ? 'outline' : 'primary'}
              size="sm"
              onClick={() => onToggleStatus(user.id, user.is_active)}
              disabled={actionLoading === user.id}
              leftIcon={actionLoading === user.id
                ? <RefreshCw className="h-4 w-4 animate-spin" />
                : user.is_active ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
              className={user.is_active ? 'border-red-300 text-red-600 hover:bg-red-50' : 'bg-green-600 hover:bg-green-700 text-white'}
            >
              {user.is_active ? 'Pasif Yap' : 'Aktif Yap'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDetailModal;
