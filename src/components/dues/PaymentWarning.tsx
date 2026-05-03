import React, { useState, useRef, useEffect } from 'react';
import { AlertTriangle, CreditCard, X, CheckCircle, Copy, Upload, FileText } from 'lucide-react';
import { UserDuesInfo } from '../../hooks/useDuesStatus';
import { useAuthStore } from '../../store/authStore';
import { DuesService } from '../../services/duesService';
import { supabase } from '../../lib/supabase';

interface PaymentWarningProps {
  duesInfo: UserDuesInfo;
  onPaymentConfirmed: () => void;
  /**
   * Popup'ı dışarıdan açmak için sayaç (nonce). Her artışında popup açılır.
   * Boolean yerine sayaç kullanılır ki aynı butona tekrar tekrar basıldığında
   * useEffect tetiklensin (boolean true→true diff oluşturmaz).
   */
  externalOpenNonce?: number;
  /** Sadece popup gösterilsin, banner gizli kalsın. */
  hideBanner?: boolean;
}

const PaymentWarning: React.FC<PaymentWarningProps> = ({
  duesInfo,
  onPaymentConfirmed,
  externalOpenNonce,
  hideBanner = false,
}) => {
  const { user } = useAuthStore();
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [confirmingPayment, setConfirmingPayment] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Dışarıdan tetiklenen her nonce artışında popup açılır.
  // (İlk render'da 0/undefined ise açılmaz.)
  useEffect(() => {
    if (externalOpenNonce && externalOpenNonce > 0) {
      setShowPaymentModal(true);
    }
  }, [externalOpenNonce]);

  const closeModal = () => {
    setShowPaymentModal(false);
  };
  
  // Dekont yükleme state'leri
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptUploading, setReceiptUploading] = useState(false);
  const [receiptError, setReceiptError] = useState<string | null>(null);
  const receiptInputRef = useRef<HTMLInputElement>(null);

  // Kullanıcı henüz giriş aidatı ödememiş ise (yeni üye), giriş aidatı (1000 TL) gösterilir.
  // Aksi halde mevcut üye için yıllık yenileme aidatı (500 TL) gösterilir.
  const isInitialMembership = !duesInfo.hasPaidInitialFee || duesInfo.isPendingApproval;

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (error) {
      console.error('Kopyalama hatası:', error);
    }
  };

  // Dekont dosyası seçme
  const handleReceiptSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Dosya tipi kontrolü (PDF, JPG, PNG)
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (!allowedTypes.includes(file.type)) {
      setReceiptError('Sadece PDF, JPG veya PNG formatında dosya yükleyebilirsiniz.');
      return;
    }

    // Dosya boyutu kontrolü (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setReceiptError('Dosya boyutu 10MB\'dan küçük olmalıdır.');
      return;
    }

    setReceiptError(null);
    setReceiptFile(file);
  };

  // Dekont dosyası kaldırma
  const handleReceiptRemove = () => {
    setReceiptFile(null);
    setReceiptError(null);
    if (receiptInputRef.current) {
      receiptInputRef.current.value = '';
    }
  };

  // Dekont yükleme
  const uploadReceipt = async (): Promise<string | null> => {
    if (!receiptFile || !user) return null;

    try {
      setReceiptUploading(true);
      const fileExt = receiptFile.name.split('.').pop();
      const fileName = `${user.id}/dekont/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('graduation-documents')
        .upload(fileName, receiptFile, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) throw uploadError;

      return fileName;
    } catch (error) {
      console.error('Dekont yükleme hatası:', error);
      setReceiptError('Dekont yüklenirken hata oluştu. Lütfen tekrar deneyin.');
      return null;
    } finally {
      setReceiptUploading(false);
    }
  };

  const handlePaymentConfirmation = async () => {
    if (!user) return;

    // Dekont zorunluluğu kontrolü
    if (!receiptFile) {
      setReceiptError('Ödeme bildirimi için dekont yüklemeniz zorunludur.');
      return;
    }

    try {
      setConfirmingPayment(true);
      
      // Sadece mevcut yıl için kayıt oluştur
      const currentYear = new Date().getFullYear();
      if (duesInfo.currentYearPaid) {
        alert('Bu yılın aidatı zaten ödenmiş görünüyor.');
        return;
      }

      // Mevcut yılın aidat dönemini bul
      const periods = await DuesService.getDuesPeriods();
      const targetPeriod = periods.find(p => p.year === currentYear);
      
      if (!targetPeriod) {
        alert('Aidat dönemi bulunamadı. Lütfen yönetici ile iletişime geçin.');
        return;
      }

      // Mevcut yıl için en güncel ödeme kaydını kontrol et
      const { data: existingPayment } = await supabase
        .from('dues_payments')
        .select('id, status')
        .eq('user_id', user.id)
        .eq('dues_period_id', targetPeriod.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existingPayment && existingPayment.status !== 'rejected') {
        const msg = existingPayment.status === 'approved'
          ? 'Bu yıl için ödemeniz zaten onaylanmış.'
          : 'Bu yıl için ödeme bildiriminiz zaten alınmış. Yöneticiler tarafından değerlendirilmesi bekleniyor.';
        alert(msg);
        closeModal();
        return;
      }

      // Önce dekontu yükle
      const receiptPath = await uploadReceipt();
      if (!receiptPath) {
        alert('Dekont yüklenirken hata oluştu. Lütfen tekrar deneyin.');
        return;
      }

      const referencePrefix = isInitialMembership ? 'INITIAL' : 'YEARLY';
      const paymentNote = isInitialMembership
        ? 'İlk üyelik giriş aidatı ödeme bildirimi'
        : `${currentYear} yılı aidat ödemesi bildirimi`;

      // Yeni ödeme kaydı oluştur (dekont yolu ile birlikte)
      await DuesService.createPayment({
        user_id: user.id,
        dues_period_id: targetPeriod.id,
        amount: getCurrentYearAmount(),
        payment_date: new Date().toISOString().split('T')[0],
        payment_method: 'bank_transfer',
        reference_number: `${referencePrefix}-${currentYear}-${Date.now()}`,
        notes: paymentNote,
        receipt_file_path: receiptPath
      });

      alert('Ödeme bildiriminiz ve dekontunuz alındı! Yöneticiler tarafından onaylandıktan sonra üyeliğiniz yeniden aktifleştirilecektir.');
      closeModal();
      setReceiptFile(null);
      onPaymentConfirmed();
      
    } catch (error: any) {
      console.error('Ödeme bildirimi hatası:', error);
      
      if (error.code === '23505') {
        alert('Bu yıl için ödeme bildiriminiz zaten alınmış.');
      } else {
        alert('Ödeme bildirimi sırasında hata oluştu: ' + (error.message || 'Bilinmeyen hata'));
      }
    } finally {
      setConfirmingPayment(false);
    }
  };

  const getWarningMessage = () => {
    if (isInitialMembership) {
      return `İlk üyelik için ${DuesService.getInitialMembershipFee().toLocaleString('tr-TR')} TL dernek giriş aidatı ödemeniz gerekmektedir. Lütfen ödemenizi yapın.`;
    }
    if (duesInfo.daysSinceOverdue > 30) {
      return `Üyeliğiniz ${duesInfo.daysSinceOverdue} gündür askıda. Aidat borcunuzu ödemezseniz üyeliğiniz iptal edilebilir.`;
    } else if (duesInfo.hasOverduePayment && !duesInfo.currentYearPaid) {
      return `${duesInfo.overdueYears.length} yıllık geçmiş aidat borcunuz ve ${new Date().getFullYear()} yılı aidat ödemeniz bulunmaktadır. Lütfen ödemelerinizi yapın.`;
    } else if (duesInfo.hasOverduePayment) {
      return `${duesInfo.overdueYears.length} yıllık aidat borcunuz bulunmaktadır. Lütfen ödemelerinizi yapın.`;
    } else if (!duesInfo.currentYearPaid) {
      return `${new Date().getFullYear()} yılı aidat ödemeniz bulunmaktadır. Lütfen ödemenizi yapın.`;
    }
    return 'Aidat ödemeniz gerekiyor.';
  };

  const getWarningColor = () => {
    if (duesInfo.daysSinceOverdue > 30) {
      return 'bg-red-50 border-red-300 text-red-800';
    }
    return 'bg-orange-50 border-orange-300 text-orange-800';
  };

  const getCurrentYearAmount = () => {
    return isInitialMembership
      ? DuesService.getInitialMembershipFee()
      : DuesService.getAnnualMembershipDues();
  };

  return (
    <>
      {/* Warning Banner */}
      {!hideBanner && (
      <div className={`border-l-4 p-4 mb-6 ${getWarningColor()}`}>
        <div className="flex items-start">
          <AlertTriangle className="h-6 w-6 mr-3 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <h3 className="font-semibold mb-2">Aidat Ödeme Uyarısı</h3>
            <p className="text-sm mb-3">{getWarningMessage()}</p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setShowPaymentModal(true)}
                className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
              >
                <CreditCard className="h-4 w-4" />
                Ödeme Yap
              </button>
              {(() => {
                const currentYear = new Date().getFullYear();
                if (isInitialMembership) {
                  return (
                    <span className="bg-white px-3 py-1 rounded-full text-xs border font-medium">
                      Giriş Aidatı: {DuesService.getInitialMembershipFee().toLocaleString('tr-TR')} TL
                    </span>
                  );
                }
                return !duesInfo.currentYearPaid && (
                  <span className="bg-white px-3 py-1 rounded-full text-xs border">
                    Ödeme Bekleyen Yıl: {currentYear}
                  </span>
                );
              })()}
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900 flex items-center">
                <CreditCard className="h-6 w-6 mr-2 text-orange-600" />
                {isInitialMembership ? 'Dernek Giriş Aidatı Ödeme' : 'Aidat Ödeme Bilgileri'}
              </h3>
              <button
                onClick={closeModal}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="mb-6 p-4 bg-orange-50 border border-orange-200 rounded-lg">
              <h4 className="font-semibold text-orange-800 mb-2">Ödeme Detayları</h4>
              {(() => {
                const currentYear = new Date().getFullYear();
                return (
                  <>
                    <p className="text-sm text-orange-700 mb-2">
                      <strong>Ödeme Türü:</strong>{' '}
                      {isInitialMembership ? 'Dernek Giriş (İlk Üyelik) Aidatı' : `${currentYear} Yılı Üyelik Aidatı`}
                    </p>
                    <p className="text-sm text-orange-700 mb-2">
                      <strong>Tutar:</strong> {getCurrentYearAmount().toLocaleString('tr-TR')} TL
                    </p>
                    <p className="text-sm text-orange-700 mb-2">
                      <strong>Açıklama:</strong>{' '}
                      {isInitialMembership ? 'İlk üyelik giriş aidatı' : `${currentYear} yılı üyelik aidatı`}
                    </p>
                  </>
                );
              })()}
            </div>

            <div className="space-y-4 mb-6">
              <h4 className="font-semibold text-gray-900">Banka Bilgileri</h4>
              
              {/* Alıcı Adı Soyadı - Öne çıkarılmış */}
              <div className="bg-green-50 border-2 border-green-200 p-3 rounded-lg">
                <label className="block text-sm font-medium text-green-700 mb-1">Alıcı Adı Soyadı</label>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-green-900">İSTANBUL BİLGİ ÜNİVERSİTESİ MEZUNLAR DERNEĞİ</span>
                  <button
                    onClick={() => copyToClipboard('İSTANBUL BİLGİ ÜNİVERSİTESİ MEZUNLAR DERNEĞİ', 'recipient')}
                    className="text-green-600 hover:text-green-700"
                  >
                    {copiedField === 'recipient' ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gray-50 p-3 rounded-lg">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Banka</label>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-900">Garanti BBVA</span>
                    <button
                      onClick={() => copyToClipboard('Garanti BBVA', 'bank')}
                      className="text-blue-600 hover:text-blue-700"
                    >
                      {copiedField === 'bank' ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="bg-gray-50 p-3 rounded-lg">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Şube</label>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-900">Etiler – 340</span>
                    <button
                      onClick={() => copyToClipboard('Etiler – 340', 'branch')}
                      className="text-blue-600 hover:text-blue-700"
                    >
                      {copiedField === 'branch' ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="bg-gray-50 p-3 rounded-lg">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Hesap No</label>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-900">6291154</span>
                    <button
                      onClick={() => copyToClipboard('6291154', 'account')}
                      className="text-blue-600 hover:text-blue-700"
                    >
                      {copiedField === 'account' ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="bg-gray-50 p-3 rounded-lg">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {isInitialMembership ? 'Giriş Aidatı' : 'Tutar'}
                  </label>
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-bold text-orange-600">
                      {getCurrentYearAmount().toLocaleString('tr-TR')} TL
                    </span>
                    <button
                      onClick={() => copyToClipboard(getCurrentYearAmount().toString(), 'amount')}
                      className="text-blue-600 hover:text-blue-700"
                    >
                      {copiedField === 'amount' ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 p-4 rounded-lg">
                <label className="block text-sm font-medium text-gray-700 mb-1">IBAN</label>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-mono font-semibold text-blue-900 tracking-wider">
                    TR52 0006 2000 3400 0006 2911 54
                  </span>
                  <button
                    onClick={() => copyToClipboard('TR52 0006 2000 3400 0006 2911 54', 'iban')}
                    className="text-blue-600 hover:text-blue-700"
                  >
                    {copiedField === 'iban' ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <h5 className="font-medium text-yellow-800 mb-2">Ödeme Talimatları:</h5>
              <ul className="text-sm text-yellow-700 space-y-1">
                <li>• Ödeme açıklamasına adınızı, soyadınızı ve yılı yazın</li>
                <li>• Havale/EFT dekontunuzu aşağıya yükleyin</li>
                <li>• Dekont yükledikten sonra "Ödemeyi Yaptım" butonuna tıklayın</li>
              </ul>
            </div>

            {/* Dekont Yükleme Alanı */}
            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h5 className="font-medium text-blue-800 mb-3 flex items-center">
                <Upload className="h-4 w-4 mr-2" />
                Ödeme Dekontu Yükle <span className="text-red-500 ml-1">*</span>
              </h5>
              
              <input
                ref={receiptInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleReceiptSelect}
                className="hidden"
                id="receipt-upload-warning"
              />
              
              {!receiptFile ? (
                <label
                  htmlFor="receipt-upload-warning"
                  className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-blue-300 rounded-lg cursor-pointer bg-white hover:bg-blue-50 transition-colors"
                >
                  <div className="flex flex-col items-center justify-center py-3">
                    <FileText className="w-8 h-8 mb-2 text-blue-400" />
                    <p className="text-sm text-blue-600">
                      <span className="font-semibold">Dekont dosyasını seçin</span>
                    </p>
                    <p className="text-xs text-blue-500">PDF, JPG veya PNG (max. 10MB)</p>
                  </div>
                </label>
              ) : (
                <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-blue-200">
                  <div className="flex items-center">
                    <FileText className="w-6 h-6 text-blue-500 mr-2" />
                    <div>
                      <p className="font-medium text-gray-900 text-sm">{receiptFile.name}</p>
                      <p className="text-xs text-gray-500">
                        {(receiptFile.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleReceiptRemove}
                    className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-full transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
              
              {receiptError && (
                <p className="mt-2 text-sm text-red-600 flex items-center">
                  <AlertTriangle className="h-4 w-4 mr-1" />
                  {receiptError}
                </p>
              )}
              
              <p className="mt-2 text-xs text-blue-600">
                * Dekont yüklemek zorunludur.
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  closeModal();
                  setReceiptFile(null);
                  setReceiptError(null);
                }}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 font-medium"
              >
                İptal
              </button>
              <button
                onClick={handlePaymentConfirmation}
                disabled={confirmingPayment || receiptUploading || !receiptFile}
                className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white px-6 py-2 rounded-lg font-semibold transition-colors"
              >
                {confirmingPayment || receiptUploading ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    {receiptUploading ? 'Dekont yükleniyor...' : 'Bildiriliyor...'}
                  </div>
                ) : (
                  'Ödemeyi Yaptım'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default PaymentWarning;
