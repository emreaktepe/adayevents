import { useState } from 'react';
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
  ArrowRight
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

      await DuesService.createPayment({
        user_id: user.id,
        dues_period_id: targetPeriod.id,
        amount: targetPeriod.amount,
        payment_date: new Date().toISOString().split('T')[0],
        payment_method: 'bank_transfer',
        reference_number: `YEARLY-${currentYear}-${Date.now()}`,
        notes: `${currentYear} yılı aidat ödemesi bildirimi`
      });

      alert('Ödeme bildiriminiz alındı! Yöneticiler tarafından onaylandıktan sonra tüm özelliklere erişiminiz açılacaktır.');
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

  const getCurrentYearAmount = () => {
    // Mevcut üyeler için yıllık aidat: 500 TL
    // Yeni üyeler için giriş aidatı: 1000 TL (PendingApproval sayfasında)
    return 500;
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
          <span className="font-medium">Aidat borcunuz bulunmaktadır. Ödeme yaparak tüm özelliklere erişim sağlayın.</span>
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
            <h1 className="text-3xl font-bold mb-2">Üyelik Erişimi Kısıtlı</h1>
            <p className="text-white/90 text-lg">
              Aidat ödemeniz tamamlanmadığı için bazı özelliklere erişiminiz kısıtlanmıştır.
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
                  <p className="text-sm text-gray-600 mb-1">Ödenmemiş Yıl(lar)</p>
                  <p className="text-2xl font-bold text-red-600">
                    {duesInfo.overdueYears.length > 0 
                      ? duesInfo.overdueYears.join(', ') 
                      : new Date().getFullYear()}
                  </p>
                </div>
                <div className="bg-white rounded-lg p-4">
                  <p className="text-sm text-gray-600 mb-1">Toplam Borç</p>
                  <p className="text-2xl font-bold text-red-600">
                    {getCurrentYearAmount() * Math.max(1, duesInfo.overdueYears.length)} TL
                  </p>
                </div>
              </div>
              {duesInfo.daysSinceOverdue > 0 && (
                <p className="text-sm text-red-700 mt-3">
                  ⚠️ Aidat borcunuz {duesInfo.daysSinceOverdue} gündür ödenmemiş durumda.
                </p>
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
                Aidat Ödeme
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
              <p className="text-4xl font-bold">{getCurrentYearAmount()} TL</p>
              <p className="text-green-100 text-sm mt-1">{new Date().getFullYear()} Yılı Üyelik Aidatı</p>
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
                <li>• Havale/EFT dekontunu saklayın</li>
                <li>• Ödeme yaptıktan sonra aşağıdaki butona tıklayın</li>
                <li>• Onay süreci 1-2 iş günü sürebilir</li>
              </ul>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <button
                onClick={() => setShowPaymentModal(false)}
                className="flex-1 px-4 py-3 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl font-medium transition-colors"
              >
                İptal
              </button>
              <button
                onClick={handlePaymentConfirmation}
                disabled={confirmingPayment}
                className="flex-1 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white px-4 py-3 rounded-xl font-bold transition-colors flex items-center justify-center gap-2"
              >
                {confirmingPayment ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    Bildiriliyor...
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
