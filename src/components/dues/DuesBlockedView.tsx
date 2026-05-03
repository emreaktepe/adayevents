import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CreditCard,
  Lock,
  CheckCircle,
  Copy,
  X,
  Calendar,
  Users,
  Briefcase,
  MessageSquare,
  Newspaper,
  ArrowRight,
  Upload,
  FileText,
} from 'lucide-react';
import { UserDuesInfo } from '../../hooks/useDuesStatus';
import { useAuthStore } from '../../store/authStore';
import { DuesService } from '../../services/duesService';
import { supabase } from '../../lib/supabase';

interface DuesBlockedViewProps {
  duesInfo: UserDuesInfo;
  onPaymentConfirmed: () => void;
}

const DuesBlockedView: React.FC<DuesBlockedViewProps> = ({ duesInfo, onPaymentConfirmed }) => {
  const { user, profile } = useAuthStore();
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [confirmingPayment, setConfirmingPayment] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Dekont yükleme state'leri (PaymentWarning ile uyumlu)
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptUploading, setReceiptUploading] = useState(false);
  const [receiptError, setReceiptError] = useState<string | null>(null);
  const receiptInputRef = useRef<HTMLInputElement>(null);

  // Kullanıcı henüz giriş aidatı ödememiş ise (yeni üye), giriş aidatı (1000 TL) gösterilir.
  // Aksi halde mevcut üye için yıllık yenileme aidatı (500 TL) gösterilir.
  const isInitialMembership = !duesInfo.hasPaidInitialFee || duesInfo.isPendingApproval;

  const getCurrentYearAmount = () => {
    return isInitialMembership
      ? DuesService.getInitialMembershipFee()
      : DuesService.getAnnualMembershipDues();
  };

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (error) {
      console.error('Kopyalama hatası:', error);
    }
  };

  const handleReceiptSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (!allowedTypes.includes(file.type)) {
      setReceiptError('Sadece PDF, JPG veya PNG formatında dosya yükleyebilirsiniz.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setReceiptError("Dosya boyutu 10MB'dan küçük olmalıdır.");
      return;
    }

    setReceiptError(null);
    setReceiptFile(file);
  };

  const handleReceiptRemove = () => {
    setReceiptFile(null);
    setReceiptError(null);
    if (receiptInputRef.current) {
      receiptInputRef.current.value = '';
    }
  };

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
          upsert: false,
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

    if (!receiptFile) {
      setReceiptError('Ödeme bildirimi için dekont yüklemeniz zorunludur.');
      return;
    }

    try {
      setConfirmingPayment(true);

      const currentYear = new Date().getFullYear();
      if (duesInfo.currentYearPaid) {
        alert('Bu yılın aidatı zaten ödenmiş görünüyor.');
        return;
      }

      const periods = await DuesService.getDuesPeriods();
      const targetPeriod = periods.find(p => p.year === currentYear);

      if (!targetPeriod) {
        alert('Aidat dönemi bulunamadı. Lütfen yönetici ile iletişime geçin.');
        return;
      }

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
        setShowPaymentModal(false);
        return;
      }

      const receiptPath = await uploadReceipt();
      if (!receiptPath) {
        alert('Dekont yüklenirken hata oluştu. Lütfen tekrar deneyin.');
        return;
      }

      const referencePrefix = isInitialMembership ? 'INITIAL' : 'YEARLY';
      const paymentNote = isInitialMembership
        ? 'İlk üyelik giriş aidatı ödeme bildirimi'
        : `${currentYear} yılı aidat ödemesi bildirimi`;

      await DuesService.createPayment({
        user_id: user.id,
        dues_period_id: targetPeriod.id,
        amount: getCurrentYearAmount(),
        payment_date: new Date().toISOString().split('T')[0],
        payment_method: 'bank_transfer',
        reference_number: `${referencePrefix}-${currentYear}-${Date.now()}`,
        notes: paymentNote,
        receipt_file_path: receiptPath,
      });

      alert('Ödeme bildiriminiz ve dekontunuz alındı! Yöneticiler tarafından onaylandıktan sonra tüm özelliklere erişiminiz açılacaktır.');
      setShowPaymentModal(false);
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

  const blockedFeatures = [
    { icon: Users, name: 'Mezun Dizini', description: 'Diğer mezunlarla bağlantı kurma' },
    { icon: Briefcase, name: 'İş İlanları', description: 'Kariyer fırsatlarına erişim' },
    { icon: Calendar, name: 'Etkinlikler', description: 'Etkinliklere kayıt olma' },
    { icon: MessageSquare, name: 'Forum', description: 'Tartışmalara katılma' },
    { icon: Newspaper, name: 'Haberler', description: 'Dernek haberlerine erişim' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-yellow-50">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-red-600 to-red-700 text-white py-3 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2">
          <AlertTriangle className="h-5 w-5 animate-pulse" />
          <span className="font-medium">
            {isInitialMembership
              ? `Dernek giriş aidatınız (${getCurrentYearAmount().toLocaleString('tr-TR')} TL) ödenmedi. Ödeme yaparak tüm özelliklere erişim sağlayın.`
              : 'Aidat borcunuz bulunmaktadır. Ödeme yaparak tüm özelliklere erişim sağlayın.'}
          </span>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Main Warning Card */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden mb-8">
          {/* Header */}
          <div className="bg-gradient-to-r from-red-500 to-orange-500 p-8 text-white text-center">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Lock className="h-10 w-10" />
            </div>
            <h1 className="text-3xl font-bold mb-2">
              {isInitialMembership ? 'Dernek Giriş Aidatı Bekleniyor' : 'Üyelik Erişimi Kısıtlı'}
            </h1>
            <p className="text-white/90 text-lg">
              {isInitialMembership
                ? `İlk üyelik için ${getCurrentYearAmount().toLocaleString('tr-TR')} TL giriş aidatı ödemeniz tamamlanana kadar erişiminiz kısıtlanmıştır.`
                : 'Aidat ödemeniz tamamlanmadığı için bazı özelliklere erişiminiz kısıtlanmıştır.'}
            </p>
          </div>

          {/* Content */}
          <div className="p-8">
            {/* User Info */}
            <div className="bg-gray-50 rounded-xl p-4 mb-6 flex items-center gap-4">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                <span className="text-xl font-bold text-red-600">
                  {profile?.first_name?.[0] || 'K'}
                </span>
              </div>
              <div>
                <p className="font-semibold text-gray-900">
                  {profile?.first_name} {profile?.last_name}
                </p>
                <p className="text-sm text-gray-500">{user?.email}</p>
              </div>
            </div>

            {/* Dues Status */}
            <div className="bg-red-50 border-2 border-red-200 rounded-xl p-6 mb-6">
              <h3 className="font-bold text-red-800 text-lg mb-3 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                Aidat Durumu
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white rounded-lg p-4">
                  <p className="text-sm text-gray-600 mb-1">
                    {isInitialMembership ? 'Ödeme Türü' : 'Ödenmemiş Yıl(lar)'}
                  </p>
                  <p className="text-2xl font-bold text-red-600">
                    {isInitialMembership
                      ? 'Giriş Aidatı'
                      : duesInfo.overdueYears.length > 0
                        ? duesInfo.overdueYears.join(', ')
                        : new Date().getFullYear()}
                  </p>
                </div>
                <div className="bg-white rounded-lg p-4">
                  <p className="text-sm text-gray-600 mb-1">
                    {isInitialMembership ? 'Giriş Aidatı Tutarı' : 'Toplam Borç'}
                  </p>
                  <p className="text-2xl font-bold text-red-600">
                    {(isInitialMembership
                      ? getCurrentYearAmount()
                      : getCurrentYearAmount() * Math.max(1, duesInfo.overdueYears.length)
                    ).toLocaleString('tr-TR')} TL
                  </p>
                </div>
              </div>
              {isInitialMembership ? (
                <p className="text-sm text-red-700 mt-3">
                  İlk üyelik girişi için <strong>{getCurrentYearAmount().toLocaleString('tr-TR')} TL</strong> giriş aidatı ödemeniz gerekmektedir.
                </p>
              ) : (
                duesInfo.daysSinceOverdue > 0 && (
                  <p className="text-sm text-red-700 mt-3">
                    ⚠️ Aidat borcunuz {duesInfo.daysSinceOverdue} gündür ödenmemiş durumda.
                  </p>
                )
              )}
            </div>

            {/* Blocked Features */}
            <div className="mb-8">
              <h3 className="font-bold text-gray-800 text-lg mb-4">
                🔒 Erişimi Kısıtlanan Özellikler
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {blockedFeatures.map((feature, index) => (
                  <div 
                    key={index}
                    className="flex items-center gap-3 p-3 bg-gray-100 rounded-lg opacity-60"
                  >
                    <div className="w-10 h-10 bg-gray-300 rounded-lg flex items-center justify-center">
                      <feature.icon className="h-5 w-5 text-gray-500" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-600">{feature.name}</p>
                      <p className="text-xs text-gray-500">{feature.description}</p>
                    </div>
                    <Lock className="h-4 w-4 text-gray-400 ml-auto" />
                  </div>
                ))}
              </div>
            </div>

            {/* CTA */}
            <div className="text-center">
              <button
                onClick={() => setShowPaymentModal(true)}
                className="inline-flex items-center gap-2 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-8 py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition-all transform hover:scale-105"
              >
                <CreditCard className="h-6 w-6" />
                Hemen Ödeme Yap
                <ArrowRight className="h-5 w-5" />
              </button>
              <p className="text-gray-500 text-sm mt-3">
                Ödeme onaylandıktan sonra tüm özelliklere erişiminiz açılacaktır.
              </p>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="font-semibold text-gray-800 mb-4">Erişilebilir Sayfalar</h3>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors"
            >
              Dashboard
            </Link>
            <Link
              to="/dashboard?tab=profile"
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors"
            >
              Profil Düzenle
            </Link>
            <Link
              to="/dashboard?tab=dues"
              className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors"
            >
              <CreditCard className="h-4 w-4" />
              Aidat Bilgileri
            </Link>
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <CreditCard className="h-7 w-7 text-green-600" />
                {isInitialMembership ? 'Dernek Giriş Aidatı Ödeme' : 'Aidat Ödeme Bilgileri'}
              </h3>
              <button
                onClick={() => setShowPaymentModal(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* Amount Summary */}
            <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-xl p-6 text-white mb-6">
              <p className="text-green-100 text-sm mb-1">Ödenecek Tutar</p>
              <p className="text-4xl font-bold">{getCurrentYearAmount().toLocaleString('tr-TR')} TL</p>
              <p className="text-green-100 text-sm mt-1">
                {isInitialMembership
                  ? 'Dernek Giriş (İlk Üyelik) Aidatı'
                  : `${new Date().getFullYear()} Yılı Üyelik Aidatı`}
              </p>
            </div>

            {/* Bank Details */}
            <div className="space-y-4 mb-6">
              <h4 className="font-semibold text-gray-900">Banka Bilgileri</h4>
              
              <div className="bg-blue-50 p-4 rounded-xl">
                <label className="block text-sm font-medium text-gray-700 mb-2">IBAN</label>
                <div className="flex items-center justify-between bg-white rounded-lg p-3">
                  <span className="font-mono font-semibold text-blue-900">
                    TR52 0006 2000 3400 0006 2911 54
                  </span>
                  <button
                    onClick={() => copyToClipboard('TR52 0006 2000 3400 0006 2911 54', 'iban')}
                    className="text-blue-600 hover:text-blue-700 p-1"
                  >
                    {copiedField === 'iban' ? <CheckCircle className="h-5 w-5 text-green-500" /> : <Copy className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-500 mb-1">Banka</p>
                  <p className="font-semibold">Garanti BBVA</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-500 mb-1">Şube</p>
                  <p className="font-semibold">Etiler – 340</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-500 mb-1">Hesap No</p>
                  <p className="font-semibold">6291154</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-500 mb-1">Alıcı</p>
                  <p className="font-semibold text-sm">İstanbul Bilgi Üniv. Mezunlar Derneği</p>
                </div>
              </div>
            </div>

            {/* Instructions */}
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
              <h5 className="font-semibold text-amber-800 mb-2">📋 Ödeme Talimatları</h5>
              <ul className="text-sm text-amber-700 space-y-1">
                <li>• Açıklama kısmına <strong>adınızı, soyadınızı ve yılı</strong> yazın</li>
                <li>• Havale/EFT dekontunuzu aşağıya yükleyin</li>
                <li>• Dekont yükledikten sonra "Ödemeyi Yaptım" butonuna tıklayın</li>
                <li>• Onay süreci 1-2 iş günü sürebilir</li>
              </ul>
            </div>

            {/* Dekont Yükleme */}
            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-xl">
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
                id="receipt-upload-blocked"
              />

              {!receiptFile ? (
                <label
                  htmlFor="receipt-upload-blocked"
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

            {/* Actions */}
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowPaymentModal(false);
                  setReceiptFile(null);
                  setReceiptError(null);
                }}
                className="flex-1 px-4 py-3 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl font-medium transition-colors"
              >
                İptal
              </button>
              <button
                onClick={handlePaymentConfirmation}
                disabled={confirmingPayment || receiptUploading || !receiptFile}
                className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white px-4 py-3 rounded-xl font-bold transition-colors flex items-center justify-center gap-2"
              >
                {confirmingPayment || receiptUploading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    {receiptUploading ? 'Dekont yükleniyor...' : 'Bildiriliyor...'}
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-5 w-5" />
                    Ödemeyi Yaptım
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DuesBlockedView;
