import React, { useRef, useState } from 'react';
import { CheckCircle, Copy, CreditCard, FileText, Upload, X } from 'lucide-react';

// Dernek banka bilgileri (PaymentWarning ile aynı)
const BANK_INFO = {
  recipient: 'İSTANBUL BİLGİ ÜNİVERSİTESİ MEZUNLAR DERNEĞİ',
  bank: 'Garanti BBVA',
  branch: 'Etiler – 340',
  accountNumber: '6291154',
  iban: 'TR52 0006 2000 3400 0006 2911 54',
};

interface EventPaymentSectionProps {
  event: any;
  selectedFile: File | null;
  onFileSelect: (file: File | null) => void;
}

/** Dekont adımında gösterilen varsayılan bilgilendirme metni */
export const DEFAULT_RECEIPT_NOTE =
  'Ödeme açıklamasına ad soyadınızı ve etkinlik adını yazınız. Ödemeyi yaptıktan sonra dekontunuzu aşağıya yükleyerek kaydınızı tamamlayabilirsiniz.';

const EventPaymentSection: React.FC<EventPaymentSectionProps> = ({ event, selectedFile, onFileSelect }) => {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (error) {
      console.error('Kopyalama hatası:', error);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (!allowedTypes.includes(file.type)) {
      setFileError('Sadece PDF, JPG veya PNG formatında dosya yükleyebilirsiniz.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setFileError("Dosya boyutu 10MB'dan küçük olmalıdır.");
      return;
    }

    setFileError(null);
    onFileSelect(file);
  };

  const handleFileRemove = () => {
    setFileError(null);
    onFileSelect(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const copyButton = (text: string, field: string) => (
    <button
      type="button"
      onClick={() => copyToClipboard(text, field)}
      className="flex-shrink-0 text-[#E30613] hover:text-red-700"
      aria-label="Kopyala"
    >
      {copiedField === field ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
    </button>
  );

  return (
    <div className="space-y-4">
      {/* Tutar */}
      <div className="rounded-xl border border-red-100 bg-red-50/60 p-4 text-center">
        <p className="text-xs font-medium uppercase tracking-wide text-[#E30613]">Etkinlik Ücreti</p>
        <p className="mt-1 text-2xl font-bold text-gray-900">
          {Number(event.price || 0).toLocaleString('tr-TR')} TL
        </p>
      </div>

      {/* Banka bilgileri */}
      <div className="space-y-3">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
          <CreditCard className="h-4 w-4 text-[#E30613]" />
          Banka Bilgileri
        </h4>

        <div className="rounded-lg border border-red-200 bg-red-50/50 p-3">
          <label className="mb-1 block text-xs font-medium text-[#E30613]">Alıcı Adı</label>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-gray-900">{BANK_INFO.recipient}</span>
            {copyButton(BANK_INFO.recipient, 'recipient')}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg bg-gray-50 p-3">
            <label className="mb-1 block text-xs font-medium text-gray-700">Banka</label>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-gray-900">{BANK_INFO.bank}</span>
              {copyButton(BANK_INFO.bank, 'bank')}
            </div>
          </div>
          <div className="rounded-lg bg-gray-50 p-3">
            <label className="mb-1 block text-xs font-medium text-gray-700">Şube</label>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-gray-900">{BANK_INFO.branch}</span>
              {copyButton(BANK_INFO.branch, 'branch')}
            </div>
          </div>
          <div className="rounded-lg bg-gray-50 p-3">
            <label className="mb-1 block text-xs font-medium text-gray-700">Hesap No</label>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-gray-900">{BANK_INFO.accountNumber}</span>
              {copyButton(BANK_INFO.accountNumber, 'account')}
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-gray-200 border-l-2 border-l-[#E30613] bg-gray-50 p-3">
          <label className="mb-1 block text-xs font-medium text-gray-700">IBAN</label>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-sm font-semibold tracking-wide text-gray-900 sm:text-base">
              {BANK_INFO.iban}
            </span>
            {copyButton(BANK_INFO.iban, 'iban')}
          </div>
        </div>

        {event.payment_description && String(event.payment_description).trim() && (
          <div className="rounded-lg border border-gray-200 border-l-2 border-l-[#E30613] bg-gray-50 p-3">
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Etkinlik Açıklaması
            </label>
            <p className="mb-1 text-xs text-gray-500">
              Havale açıklamasına aşağıdaki metni yapıştırın:
            </p>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-gray-900 break-all">
                {String(event.payment_description).trim()}
              </span>
              {copyButton(String(event.payment_description).trim(), 'payment_description')}
            </div>
          </div>
        )}

        <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
          <p className="text-xs leading-5 text-gray-600 whitespace-pre-line">
            {(event.receipt_note && String(event.receipt_note).trim()) || DEFAULT_RECEIPT_NOTE}
          </p>
        </div>
      </div>

      {/* Dekont yükleme */}
      <div className="rounded-lg border border-gray-200 p-3">
        <label className="mb-2 block text-sm font-semibold text-gray-900">
          Ödeme Dekontu <span className="text-red-600">*</span>
        </label>

        {selectedFile ? (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <FileText className="h-5 w-5 flex-shrink-0 text-[#E30613]" />
              <span className="truncate text-sm text-gray-800">{selectedFile.name}</span>
            </div>
            <button
              type="button"
              onClick={handleFileRemove}
              className="flex-shrink-0 rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-red-600"
              aria-label="Dosyayı kaldır"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-600 hover:border-[#E30613] hover:bg-red-50/30 hover:text-[#E30613]"
          >
            <Upload className="h-4 w-4" />
            Dekont Seç (PDF, JPG, PNG — max 10MB)
          </button>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          onChange={handleFileChange}
          className="hidden"
        />

        {fileError && <p className="mt-2 text-xs text-red-600">{fileError}</p>}
      </div>
    </div>
  );
};

export default EventPaymentSection;
