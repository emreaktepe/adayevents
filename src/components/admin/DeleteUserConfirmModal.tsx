import React, { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import Button from '../ui/Button';
import { AlertTriangle, Trash2, X } from 'lucide-react';

export interface DeleteUserTarget {
  id: string;
  email: string;
  role: string;
  displayName: string;
}

interface DeleteUserConfirmModalProps {
  user: DeleteUserTarget;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (adminConfirmedName: string) => Promise<void>;
}

const DeleteUserConfirmModal: React.FC<DeleteUserConfirmModalProps> = ({
  user,
  loading = false,
  onClose,
  onConfirm,
}) => {
  const { profile, user: currentUser } = useAuthStore();
  const [confirmed, setConfirmed] = useState(false);
  const [adminName, setAdminName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const adminHint = profile
    ? `${profile.first_name} ${profile.last_name}`
    : currentUser?.email ?? '';

  const canSubmit = confirmed && adminName.trim().length > 0 && !loading;
  const isProtectedTarget = user.role === 'admin' || user.id === currentUser?.id;

  const handleSubmit = async () => {
    setError(null);
    try {
      await onConfirm(adminName.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Silme işlemi başarısız');
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-red-700 flex items-center gap-2">
            <Trash2 className="h-5 w-5" />
            Kullanıcıyı Sil
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex gap-3">
            <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-red-800">
              <p className="font-semibold mb-1">Emin misiniz?</p>
              <p>
                <strong>{user.displayName}</strong> ({user.email}) kullanıcısının tüm sistem kayıtları
                kalıcı olarak silinecektir. Bu işlem geri alınamaz.
              </p>
            </div>
          </div>

          {isProtectedTarget ? (
            <p className="text-sm text-red-600 font-medium">
              Admin hesapları ve kendi hesabınız silinemez.
            </p>
          ) : (
            <>
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                  disabled={loading}
                  className="mt-1 h-4 w-4 text-red-600 rounded border-gray-300 focus:ring-red-500"
                />
                <span className="text-sm text-gray-700">
                  Silmeyi onaylıyorum — kullanıcının tüm veritabanı ve auth kayıtlarının
                  kalıcı olarak silineceğini kabul ediyorum.
                </span>
              </label>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Silen admin ad soyad
                </label>
                <input
                  type="text"
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  placeholder={adminHint || 'Ad Soyad'}
                  disabled={loading}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Profilinizdeki ad soyad ile birebir eşleşmelidir.
                  {adminHint ? ` Beklenen: ${adminHint}` : ''}
                </p>
              </div>
            </>
          )}

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 p-5 border-t border-gray-200">
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Vazgeç
          </Button>
          {!isProtectedTarget && (
            <Button
              variant="primary"
              onClick={handleSubmit}
              disabled={!canSubmit}
              className="bg-red-600 hover:bg-red-700 text-white border-red-600"
              leftIcon={<Trash2 className="h-4 w-4" />}
            >
              {loading ? 'Siliniyor...' : 'Kalıcı Olarak Sil'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default DeleteUserConfirmModal;
