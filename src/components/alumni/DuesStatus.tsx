import React, { useState, useEffect } from 'react';
import { DuesService } from '../../services/duesService';
import { UserDuesStatus } from '../../types/dues';
import { useAuthStore } from '../../store/authStore';
import { Card } from '../ui/Card';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { 
  CreditCard, 
  Calendar, 
  CheckCircle, 
  Clock, 
  XCircle, 
  AlertCircle,
  DollarSign,
  FileText,
  Banknote
} from 'lucide-react';
import DuesTariffInfo from '../dues/DuesTariffInfo';

interface DuesStatusProps {
  userId?: string;
}

const DuesStatus: React.FC<DuesStatusProps> = ({ userId }) => {
  const { user } = useAuthStore();
  const [duesPayments, setDuesPayments] = useState<UserDuesStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const targetUserId = userId || user?.id;

  useEffect(() => {
    if (targetUserId) {
      fetchUserDuesPayments();
    }
  }, [targetUserId]);

  const fetchUserDuesPayments = async () => {
    try {
      setLoading(true);
      const payments = await DuesService.getUserPayments(targetUserId!);
      setDuesPayments(payments);
    } catch (error: any) {
      console.error('Error fetching dues payments:', error);
      setError('Aidat bilgileri yüklenirken bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid':
        return 'bg-green-50 text-green-700 border-green-200';
      case 'pending':
        return 'bg-yellow-50 text-yellow-700 border-yellow-200';
      case 'not_paid':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid':
        return <CheckCircle className="w-4 h-4" />;
      case 'pending':
        return <Clock className="w-4 h-4" />;
      case 'not_paid':
        return <XCircle className="w-4 h-4" />;
      default:
        return <AlertCircle className="w-4 h-4" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'paid':
        return 'Ödendi';
      case 'pending':
        return 'Beklemede';
      case 'not_paid':
        return 'Ödenmedi';
      default:
        return 'Bilinmeyen';
    }
  };

  const getPaymentMethodText = (method: string | null) => {
    if (!method) return 'Belirtilmemiş';
    
    switch (method) {
      case 'bank_transfer':
        return 'Banka Havalesi';
      case 'credit_card':
        return 'Kredi Kartı';
      case 'cash':
        return 'Nakit';
      case 'check':
        return 'Çek';
      case 'other':
        return 'Diğer';
      default:
        return method;
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Belirtilmemiş';
    return new Date(dateString).toLocaleDateString('tr-TR');
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY'
    }).format(amount);
  };

  /**
   * Bir ödeme kaydının "ilk üyelik (giriş) aidatı" olup olmadığını döndürür.
   * Kayıt sırasında `dues_payments.amount` kullanıcı tipine göre doğru tutarla
   * yazıldığı için, sadece bu tutara bakıyoruz (notes/reference heuristikleri kaldırıldı).
   */
  const isInitialMembershipPayment = (payment: UserDuesStatus) => {
    return payment.paid_amount === DuesService.getInitialMembershipFee();
  };

  const getDisplayDuesAmount = (payment: UserDuesStatus) => {
    if (payment.paid_amount && payment.paid_amount > 0) {
      return payment.paid_amount;
    }
    return payment.dues_amount;
  };

  if (loading) {
    return (
      <Card className="p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded mb-4"></div>
          <div className="space-y-3">
            <div className="h-20 bg-gray-200 rounded"></div>
            <div className="h-20 bg-gray-200 rounded"></div>
          </div>
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="p-6">
        <div className="text-center text-red-600">
          <AlertCircle className="w-12 h-12 mx-auto mb-2" />
          <p>{error}</p>
          <Button 
            onClick={fetchUserDuesPayments}
            className="mt-4"
            variant="outline"
          >
            Tekrar Dene
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <DuesTariffInfo variant="card" className="mb-6" />
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900">Aidat Durumu</h2>
        <Button
          onClick={fetchUserDuesPayments}
          variant="outline"
          size="sm"
          leftIcon={<AlertCircle className="w-4 h-4" />}
        >
          Yenile
        </Button>
      </div>

      {duesPayments.length === 0 ? (
        <Card className="p-8 text-center">
          <Banknote className="w-12 h-12 mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Henüz Aidat Kaydı Bulunamadı</h3>
          <p className="text-gray-600">Aidat dönemleri tanımlandığında burada görüntülenecektir.</p>
        </Card>
      ) : (
        <div className="grid gap-4">
          {duesPayments.map((payment) => (
            <Card key={`${payment.user_id}-${payment.dues_period_id}`} className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-50 rounded-lg">
                    <Calendar className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      {isInitialMembershipPayment(payment)
                        ? `${payment.dues_year} İlk Üyelik/Giriş Aidatı`
                        : `${payment.dues_year} Yılı Aidatı`}
                    </h3>
                    <p className="text-sm text-gray-600">
                      Dönem: {formatDate(payment.period_start_date)} - {formatDate(payment.period_end_date)}
                    </p>
                  </div>
                </div>
                <div className={`flex items-center gap-2 px-3 py-1 rounded-full border ${getStatusColor(payment.overall_status)}`}>
                  {getStatusIcon(payment.overall_status)}
                  <span className="font-medium text-sm">
                    {getStatusText(payment.overall_status)}
                  </span>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600">Aidat Tutarı:</span>
                    <span className="font-semibold text-gray-900">
                      {formatCurrency(getDisplayDuesAmount(payment))}
                    </span>
                  </div>

                  {payment.paid_amount && (
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-600">Ödenen Tutar:</span>
                      <span className="font-semibold text-green-600">
                        {formatCurrency(payment.paid_amount)}
                      </span>
                    </div>
                  )}

                  {payment.payment_date && (
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-600">Ödeme Tarihi:</span>
                      <span className="font-medium text-gray-900">
                        {formatDate(payment.payment_date)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  {payment.payment_method && (
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-600">Ödeme Yöntemi:</span>
                      <span className="font-medium text-gray-900">
                        {getPaymentMethodText(payment.payment_method)}
                      </span>
                    </div>
                  )}

                  {payment.reference_number && (
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-600">Referans No:</span>
                      <span className="font-mono text-sm text-gray-900">
                        {payment.reference_number}
                      </span>
                    </div>
                  )}

                  {payment.approved_at && (
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-600">Onay Tarihi:</span>
                      <span className="font-medium text-gray-900">
                        {formatDate(payment.approved_at)}
                      </span>
                    </div>
                  )}

                  {payment.approved_by_email && (
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-600">Onaylayan:</span>
                      <span className="font-medium text-gray-900">
                        {payment.approved_by_email}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {payment.payment_notes && (
                <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-start gap-2">
                    <FileText className="w-4 h-4 text-gray-400 mt-0.5" />
                    <div>
                      <span className="text-sm font-medium text-gray-700">Not:</span>
                      <p className="text-sm text-gray-600 mt-1">{payment.payment_notes}</p>
                    </div>
                  </div>
                </div>
              )}

              {payment.rejection_reason && (
                <div className="mt-4 p-3 bg-red-50 rounded-lg border border-red-200">
                  <div className="flex items-start gap-2">
                    <XCircle className="w-4 h-4 text-red-500 mt-0.5" />
                    <div>
                      <span className="text-sm font-medium text-red-700">Red Sebebi:</span>
                      <p className="text-sm text-red-600 mt-1">{payment.rejection_reason}</p>
                    </div>
                  </div>
                </div>
              )}

              {payment.overall_status === 'pending' && (
                <div className="mt-4 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                  <div className="flex items-start gap-2">
                    <Clock className="w-4 h-4 text-yellow-500 mt-0.5" />
                    <div>
                      <span className="text-sm font-medium text-yellow-700">Bilgi:</span>
                      <p className="text-sm text-yellow-600 mt-1">
                        Ödemeniz inceleniyor. Onay sürecinin tamamlanması bekleniyor.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default DuesStatus;

