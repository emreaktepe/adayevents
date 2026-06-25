import React from 'react';
import { Info, X } from 'lucide-react';

interface RegistrationNoticeModalProps {
  event: any;
  isFull?: boolean;
  isLoggedIn: boolean;
  onClose: () => void;
  /** Kayıt akışına devam: misafir için kayıt formu, üye için doğrudan kayıt */
  onContinue: () => void;
  zIndexClass?: string;
}

const RegistrationNoticeModal: React.FC<RegistrationNoticeModalProps> = ({
  event,
  isFull = false,
  isLoggedIn,
  onClose,
  onContinue,
  zIndexClass = 'z-50',
}) => {
  const membershipRequired = !isLoggedIn && event.type !== 'public';

  const title = membershipRequired
    ? 'Üyelik Gerekli'
    : isFull
      ? 'Kontenjan Doldu'
      : 'Kayıt Bilgilendirmesi';

  return (
    <div className={`fixed inset-0 ${zIndexClass} flex items-center justify-center bg-black/40 p-4`}>
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-red-50">
              <Info className="h-5 w-5 text-[#E30613]" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900">{title}</h3>
              <p className="mt-1 text-xs text-gray-500">{event.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {membershipRequired ? (
          <>
            <p className="text-sm leading-6 text-gray-600">
              {event.type === 'members_only'
                ? 'Bu etkinlik için lütfen üye olunuz veya üye girişi yapınız.'
                : 'Bu etkinliğe kayıt olmak için lütfen üye girişi yapınız.'}
            </p>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <a
                href="/login"
                className="inline-flex items-center justify-center rounded-xl bg-[#E30613] px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
              >
                Üye Girişi
              </a>
              <a
                href="/register"
                className="inline-flex items-center justify-center rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Üye Ol
              </a>
            </div>
          </>
        ) : isFull ? (
          <>
            <p className="text-sm leading-6 text-gray-600">
              Etkinlik için belirlenen kontenjan sayısına erişilmiştir. Kaydınız yedek
              listede tutulacak ve kontenjanda oluşan boşluklara göre size bilgi
              verilecektir. Lütfen kaydınızı tamamlayınız.
            </p>
            <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={onContinue}
                className="rounded-xl bg-[#E30613] px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
              >
                {isLoggedIn ? 'Kaydı Tamamla' : 'Kayıt Ol'}
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm leading-6 text-gray-600">
              Bu etkinlik herkese açıktır. Üye girişi yaparak veya kayıt formunda
              iletişim bilgilerinizi paylaşarak misafir kaydınızı tamamlayabilirsiniz.
            </p>
            <div className="mt-5 flex flex-col gap-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <a
                  href="/login"
                  className="inline-flex items-center justify-center rounded-xl border border-red-200 bg-red-50/50 px-4 py-2.5 text-sm font-semibold text-[#E30613] hover:bg-red-50"
                >
                  Üye Girişi
                </a>
                <button
                  type="button"
                  onClick={onContinue}
                  className="inline-flex items-center justify-center rounded-xl bg-[#E30613] px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
                >
                  Etkinlik Kayıt Formuna Git
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="text-sm font-medium text-gray-500 hover:text-gray-700"
              >
                Vazgeç
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default RegistrationNoticeModal;
