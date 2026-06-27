import React, { useCallback, useEffect, useState } from 'react';
import { userDeletionService } from '../../services/userDeletionService';
import type { PendingDeletionRequest } from '../../types/userDeletion';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Loading from '../ui/Loading';
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  Mail,
  RefreshCw,
  Trash2,
  User,
  XCircle,
} from 'lucide-react';

interface UserDeletionManagementProps {
  onPendingCountChange?: (count: number) => void;
}

const UserDeletionManagement: React.FC<UserDeletionManagementProps> = ({
  onPendingCountChange,
}) => {
  const [requests, setRequests] = useState<PendingDeletionRequest[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectNotes, setRejectNotes] = useState('');

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await userDeletionService.fetchPendingDeletionRequests();
      setRequests(result.requests);
      setTotalCount(result.totalCount);
      onPendingCountChange?.(result.totalCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Talepler yüklenemedi');
    } finally {
      setLoading(false);
    }
  }, [onPendingCountChange]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleApprove = async (request: PendingDeletionRequest) => {
    const name = request.alumni_first_name && request.alumni_last_name
      ? `${request.alumni_first_name} ${request.alumni_last_name}`
      : request.user_email || request.user_id;

    const ok = window.confirm(
      `"${name}" kullanıcısının silme talebini onaylamak üzeresiniz.\n\n` +
      'Tüm sistem kayıtları kalıcı olarak silinecektir. Devam edilsin mi?'
    );
    if (!ok) return;

    setActionLoading(request.id);
    setSuccess(null);
    setError(null);
    try {
      await userDeletionService.approveDeletionRequest(request.id);
      setSuccess('Kullanıcı hesabı ve tüm kayıtları silindi.');
      await fetchRequests();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Onay işlemi başarısız');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (requestId: string) => {
    setActionLoading(requestId);
    setSuccess(null);
    setError(null);
    try {
      await userDeletionService.rejectDeletionRequest(requestId, rejectNotes);
      setSuccess('Silme talebi reddedildi.');
      setRejectingId(null);
      setRejectNotes('');
      await fetchRequests();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Red işlemi başarısız');
    } finally {
      setActionLoading(null);
    }
  };

  if (loading && requests.length === 0) {
    return (
      <div className="mb-6 bg-white rounded-xl border border-gray-200 p-6">
        <Loading />
      </div>
    );
  }

  return (
    <div className="mb-6 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Trash2 className="h-5 w-5 text-red-600" />
            Hesap Silme Talepleri
            {totalCount > 0 && (
              <Badge variant="error" className="text-xs">{totalCount} bekliyor</Badge>
            )}
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            Kullanıcıların Tercihler bölümünden oluşturduğu hesap silme talepleri
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchRequests}
          disabled={loading}
          leftIcon={<RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />}
        >
          Yenile
        </Button>
      </div>

      {error && (
        <div className="mx-4 sm:mx-5 mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 flex-shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="mx-4 sm:mx-5 mt-4 p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700 flex items-center gap-2">
          <CheckCircle className="h-4 w-4 flex-shrink-0" />
          {success}
        </div>
      )}

      {requests.length === 0 ? (
        <div className="p-8 text-center text-gray-500">
          <Clock className="h-10 w-10 mx-auto mb-3 text-gray-300" />
          <p>Bekleyen hesap silme talebi yok</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-100">
          {requests.map((request) => {
            const fullName = request.alumni_first_name && request.alumni_last_name
              ? `${request.alumni_first_name} ${request.alumni_last_name}`
              : request.user_email || '—';

            return (
              <div key={request.id} className="p-4 sm:p-5 hover:bg-gray-50/80">
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-semibold text-gray-900">{fullName}</h4>
                      <Badge variant="warning" className="text-xs">Beklemede</Badge>
                      {request.alumni_member_id && (
                        <Badge variant="outline" className="text-xs font-mono">
                          {request.alumni_member_id}
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600">
                      <span className="flex items-center gap-1.5 min-w-0">
                        <Mail className="h-3.5 w-3.5 flex-shrink-0 text-gray-400" />
                        <span className="truncate">{request.user_email}</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-gray-400" />
                        {new Date(request.requested_at).toLocaleString('tr-TR')}
                      </span>
                      {request.user_role && (
                        <span className="flex items-center gap-1.5">
                          <User className="h-3.5 w-3.5 text-gray-400" />
                          {request.user_role}
                        </span>
                      )}
                    </div>
                    {request.reason && (
                      <p className="text-sm text-gray-700 bg-gray-50 border border-gray-100 rounded-lg p-3">
                        <span className="font-medium">Sebep:</span> {request.reason}
                      </p>
                    )}

                    {rejectingId === request.id && (
                      <div className="mt-2 space-y-2">
                        <textarea
                          value={rejectNotes}
                          onChange={(e) => setRejectNotes(e.target.value)}
                          rows={2}
                          placeholder="Red nedeni (opsiyonel)..."
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setRejectingId(null);
                              setRejectNotes('');
                            }}
                          >
                            Vazgeç
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleReject(request.id)}
                            disabled={actionLoading === request.id}
                            className="bg-red-600 hover:bg-red-700 text-white"
                          >
                            Reddi Onayla
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>

                  {rejectingId !== request.id && (
                    <div className="flex flex-wrap gap-2 flex-shrink-0">
                      <Button
                        size="sm"
                        onClick={() => handleApprove(request)}
                        disabled={actionLoading === request.id}
                        leftIcon={
                          actionLoading === request.id
                            ? <RefreshCw className="h-4 w-4 animate-spin" />
                            : <CheckCircle className="h-4 w-4" />
                        }
                        className="bg-green-600 hover:bg-green-700 text-white"
                      >
                        Onayla ve Sil
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setRejectingId(request.id)}
                        disabled={actionLoading === request.id}
                        leftIcon={<XCircle className="h-4 w-4" />}
                        className="border-red-300 text-red-600 hover:bg-red-50"
                      >
                        Reddet
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default UserDeletionManagement;
