import React, { useState } from 'react';
import { AlertTriangle, CreditCard, X, CheckCircle, Copy } from 'lucide-react';
import { UserDuesInfo } from '../../hooks/useDuesStatus';
import { useAuthStore } from '../../store/authStore';
import { DuesService } from '../../services/duesService';
import { supabase } from '../../lib/supabase';

interface PaymentWarningProps {
  duesInfo: UserDuesInfo;
  onPaymentConfirmed: () => void;
}

const PaymentWarning: React.FC<PaymentWarningProps> = ({ duesInfo, onPaymentConfirmed }) => {
  const { user } = useAuthStore();
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [confirmingPayment, setConfirmingPayment] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (error) {
      console.error('Kopyalama hatası:', error);
    }
  };

  const handlePaymentConfirmation = async () => {
    if (!user) return;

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
        setShowPaymentModal(false);
        return;
      }

      // Yeni ödeme kaydı oluştur
      await DuesService.createPayment({
        user_id: user.id,
        dues_period_id: targetPeriod.id,
        amount: targetPeriod.amount,
        payment_date: new Date().toISOString().split('T')[0],
        payment_method: 'bank_transfer',
        reference_number: `YEARLY-${currentYear}-${Date.now()}`,
        notes: `${currentYear} yılı aidat ödemesi bildirimi`
      });

      alert('Ödeme bildiriminiz alındı! Yöneticiler tarafından onaylandıktan sonra üyeliğiniz yeniden aktifleştirilecektir.');
      setShowPaymentModal(false);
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
    // Mevcut üyeler için yıllık aidat: 500 TL
    // Yeni üyeler için giriş aidatı: 1000 TL (PendingApproval sayfasında)
    return 500;
  };

  return (
    <>
      {/* Warning Banner */}
      <div className={`border-l-4 p-4 mb-6 ${getWarningColor()}`}>
        <div className="flex items-start">
          <AlertTriangle className="h-6 w-6 mr-3 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <h3 className="font-semibold mb-2">Aidat Ödeme Uyarısı</h3>
            <p className="text-sm mb-3">{getWarningMessage()}</p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setShowPaymentModal(true)}
                className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                Ödeme Bilgileri
              </button>
              {(() => {
                const currentYear = new Date().getFullYear();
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

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900 flex items-center">
                <CreditCard className="h-6 w-6 mr-2 text-orange-600" />
                Aidat Ödeme Bilgileri
              </h3>
              <button
                onClick={() => setShowPaymentModal(false)}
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
                      <strong>Ödeme Yılı:</strong> {currentYear}
                    </p>
                    <p className="text-sm text-orange-700 mb-2">
                      <strong>Tutar:</strong> {getCurrentYearAmount()} TL
                    </p>
                    <p className="text-sm text-orange-700 mb-2">
                      <strong>Açıklama:</strong> {currentYear} yılı üyelik aidatı
                    </p>
                  </>
                );
              })()}
            </div>

            <div className="space-y-4 mb-6">
              <h4 className="font-semibold text-gray-900">Banka Bilgileri</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gray-50 p-3 rounded-lg">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Banka</label>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-900">Garanti Bankası</span>
                    <button
                      onClick={() => copyToClipboard('Garanti Bankası', 'bank')}
                      className="text-blue-600 hover:text-blue-700"
                    >
                      {copiedField === 'bank' ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="bg-gray-50 p-3 rounded-lg">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Şube</label>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-900">Acarkent – 665</span>
                    <button
                      onClick={() => copyToClipboard('Acarkent – 665', 'branch')}
                      className="text-blue-600 hover:text-blue-700"
                    >
                      {copiedField === 'branch' ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="bg-gray-50 p-3 rounded-lg">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Hesap No</label>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-900">6296639</span>
                    <button
                      onClick={() => copyToClipboard('6296639', 'account')}
                      className="text-blue-600 hover:text-blue-700"
                    >
                      {copiedField === 'account' ? <CheckCircle className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="bg-gray-50 p-3 rounded-lg">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tutar</label>
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-bold text-orange-600">{getCurrentYearAmount()} TL</span>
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
                    TR45 0006 2000 6650 0006 2966 39
                  </span>
                  <button
                    onClick={() => copyToClipboard('TR45 0006 2000 6650 0006 2966 39', 'iban')}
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
                <li>• Havale/EFT dekontunu saklayın</li>
                <li>• Ödeme yaptıktan sonra aşağıdaki butona tıklayın</li>
              </ul>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowPaymentModal(false)}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 font-medium"
              >
                İptal
              </button>
              <button
                onClick={handlePaymentConfirmation}
                disabled={confirmingPayment}
                className="bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white px-6 py-2 rounded-lg font-semibold transition-colors"
              >
                {confirmingPayment ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Bildiriliyor...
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
