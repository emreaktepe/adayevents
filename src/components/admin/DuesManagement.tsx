import React, { useState, useEffect, useRef, useMemo } from 'react';
import { DuesService } from '../../services/duesService';
import { UserDuesStatus, DuesStatistics, PaymentStatus, DuesPaymentFilters, PaymentMethod } from '../../types/dues';
import AdminFilterBar, { AdminFilterField } from './AdminFilterBar';
import { ExcelExportService } from '../../utils/excelExport';
import { emailService } from '../../services/emailService';
import { Card } from '../ui/Card';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { supabase } from '../../lib/supabase';
import {
  getDerbisDeadlineInfo,
  getDerbisStatusLabel,
  getDerbisStatusTone,
} from '../../utils/derbis';
import { 
  CreditCard, 
  Calendar, 
  CheckCircle, 
  Clock, 
  XCircle, 
  AlertCircle,
  DollarSign,
  FileText,
  Download,
  Filter,
  Search,
  Users,
  TrendingUp,
  RefreshCw,
  Eye,
  Edit,
  Trash2,
  Plus,
  UserPlus,
  Receipt,
  ExternalLink,
  ClipboardCheck,
  ClipboardList,
  ShieldAlert,
  AlertTriangle,
} from 'lucide-react';

type DuesPaymentWithMeta = UserDuesStatus & {
  is_legacy_member: boolean;
  derbis_registered: boolean;
  derbis_registered_at: string | null;
  admin_approval_date: string | null;
  admin_approval_status: string | null;
};

const DuesManagement: React.FC = () => {
  const [duesPayments, setDuesPayments] = useState<DuesPaymentWithMeta[]>([]);
  const [statistics, setStatistics] = useState<DuesStatistics[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedYear, setSelectedYear] = useState<number | 'all'>(new Date().getFullYear());
  const [selectedStatus, setSelectedStatus] = useState<PaymentStatus | 'all' | 'not_paid'>('all');
  const [paymentMethod, setPaymentMethod] = useState<'all' | PaymentMethod>('all');
  const [memberType, setMemberType] = useState<'all' | 'legacy' | 'new'>('all');
  const [datePeriod, setDatePeriod] = useState<'all' | 'month' | '30days'>('all');

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [totalCount, setTotalCount] = useState(0);

  // Status başına server-side sayım (filtre dropdown'unda gösterilir)
  const [statusCounts, setStatusCounts] = useState<{
    pending: number;
    approved: number;
    rejected: number;
    not_paid: number;
    total: number;
  }>({ pending: 0, approved: 0, rejected: 0, not_paid: 0, total: 0 });
  
  // Modal states
  const [selectedPayment, setSelectedPayment] = useState<DuesPaymentWithMeta | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showAddPaymentModal, setShowAddPaymentModal] = useState(false);
  const [showEditPaymentModal, setShowEditPaymentModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    user_email: '',
    amount: '',
    payment_date: new Date().toISOString().split('T')[0],
    payment_method: 'bank_transfer',
    reference_number: '',
    notes: ''
  });

  const skipInitialFilterFetch = useRef(true);

  useEffect(() => {
    fetchData();
  }, []);

  // Filtre değiştiğinde sayfayı 1'e döndür ve yeniden sorgula
  useEffect(() => {
    setPage(1);
  }, [searchTerm, selectedYear, selectedStatus, pageSize, paymentMethod, memberType, datePeriod]);

  // Sayfa veya filtre değişiminde server-side sorgu
  useEffect(() => {
    if (skipInitialFilterFetch.current) {
      skipInitialFilterFetch.current = false;
      return;
    }
    applyFilters();
  }, [searchTerm, selectedYear, selectedStatus, page, pageSize, paymentMethod, memberType, datePeriod]);

  // Yıl değişince status sayımlarını yenile
  useEffect(() => {
    fetchStatusCounts();
  }, [selectedYear]);

  const [approvedAlumniCount, setApprovedAlumniCount] = useState<number>(0);

  const buildFilterParams = (): DuesPaymentFilters & { page?: number; pageSize?: number } => {
    const filterParams: DuesPaymentFilters & { page?: number; pageSize?: number } = {
      page,
      pageSize,
    };
    if (selectedYear !== 'all' && Number.isFinite(selectedYear)) {
      filterParams.year = selectedYear;
    }
    if (selectedStatus !== 'all') filterParams.status = selectedStatus;
    if (searchTerm.trim()) filterParams.searchTerm = searchTerm.trim();
    if (paymentMethod !== 'all') filterParams.paymentMethod = paymentMethod;
    if (memberType !== 'all') filterParams.memberType = memberType;
    if (datePeriod === 'month') {
      const now = new Date();
      filterParams.startDate = new Date(now.getFullYear(), now.getMonth(), 1)
        .toISOString()
        .split('T')[0];
    } else if (datePeriod === '30days') {
      const d = new Date();
      d.setDate(d.getDate() - 30);
      filterParams.startDate = d.toISOString().split('T')[0];
    }
    return filterParams;
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [paymentsRes, stats, approvedRes, counts] = await Promise.all([
        DuesService.getDuesPaymentsWithMeta(buildFilterParams()),
        DuesService.getDuesStatistics(),
        supabase
          .from('alumni')
          .select('id', { count: 'exact', head: true })
          .eq('admin_approval_status', 'approved'),
        DuesService.getDuesStatusCounts(selectedYear === 'all' ? undefined : selectedYear),
      ]);
      setDuesPayments(paymentsRes.rows);
      setTotalCount(paymentsRes.totalCount);
      setStatistics(stats);
      setApprovedAlumniCount(approvedRes.count || 0);
      setStatusCounts(counts);
    } catch (error: any) {
      console.error('Error fetching dues data:', error);
      setError('Aidat verileri yüklenirken hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = async () => {
    try {
      const paymentsRes = await DuesService.getDuesPaymentsWithMeta(buildFilterParams());
      setDuesPayments(paymentsRes.rows);
      setTotalCount(paymentsRes.totalCount);
    } catch (error: any) {
      const detail = error?.message || error?.details || error?.hint || String(error);
      console.error('Error applying filters:', detail, error);
      setError(`Filtreleme sırasında hata oluştu: ${detail}`);
    }
  };

  const fetchStatusCounts = async () => {
    try {
      const counts = await DuesService.getDuesStatusCounts(
        selectedYear === 'all' ? undefined : selectedYear
      );
      setStatusCounts(counts);
    } catch (error: any) {
      console.error('Error fetching status counts:', error);
    }
  };

  const handleUpdatePaymentStatus = async (paymentId: string, status: PaymentStatus, reason?: string) => {
    try {
      setActionLoading(paymentId);
      const payment = duesPayments.find(item => item.payment_id === paymentId);

      await DuesService.updatePaymentStatus({
        payment_id: paymentId,
        status,
        rejection_reason: reason
      });

      if (payment && (status === 'approved' || status === 'rejected')) {
        const result = await emailService.sendOnboardingEmail({
          type: status === 'approved' ? 'dues_approved' : 'dues_rejected',
          email: payment.email,
          name: `${payment.first_name || ''} ${payment.last_name || ''}`.trim() || payment.email,
          reason
        });

        if (!result.success) {
          console.error('Dues status email failed:', result.error);
        }
      }
      
      setSuccess(`Ödeme durumu ${status === 'approved' ? 'onaylandı' : status === 'rejected' ? 'reddedildi' : 'güncellendi'}.`);
      await fetchData();
      setShowUpdateModal(false);
      setSelectedPayment(null);
      setRejectionReason('');
    } catch (error: any) {
      console.error('Error updating payment status:', error);
      setError('Ödeme durumu güncellenirken hata oluştu.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleAddPayment = async () => {
    try {
      setActionLoading('add_payment');
      
      // Kullanıcıyı e-posta ile bul
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('id')
        .eq('email', paymentForm.user_email)
        .single();

      if (userError || !userData) {
        throw new Error('Kullanıcı bulunamadı. E-posta adresini kontrol edin.');
      }

      // Aktif aidat dönemini bul
      const periods = await DuesService.getDuesPeriods();
      const activePeriod = periods.find(p => p.year === selectedYear && p.is_active);
      
      if (!activePeriod) {
        throw new Error('Seçilen yıl için aktif aidat dönemi bulunamadı.');
      }

      // Önce aynı yıl ve kullanıcı için mevcut bir kayıt var mı kontrol et
      const { data: existing } = await supabase
        .from('dues_payments')
        .select('id, status')
        .eq('user_id', userData.id)
        .eq('dues_period_id', activePeriod.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existing && existing.status !== 'rejected') {
        throw new Error('Bu kullanıcı için bu yıl zaten bir ödeme kaydı var. Lütfen mevcut kaydı güncelleyin.');
      }

      if (existing && existing.status === 'rejected') {
        // Reddedilmişse yeni kayıt yerine kaydı güncelle ve tekrar incelemeye al
        const { error: updErr } = await supabase
          .from('dues_payments')
          .update({
            amount: parseFloat(paymentForm.amount),
            payment_date: paymentForm.payment_date,
            payment_method: paymentForm.payment_method,
            reference_number: paymentForm.reference_number || null,
            notes: paymentForm.notes || null,
            status: 'pending'
          })
          .eq('id', existing.id);
        if (updErr) throw updErr;
      } else {
        await DuesService.createPayment({
          user_id: userData.id,
          dues_period_id: activePeriod.id,
          amount: parseFloat(paymentForm.amount),
          payment_date: paymentForm.payment_date,
          payment_method: paymentForm.payment_method as any,
          reference_number: paymentForm.reference_number || null,
          notes: paymentForm.notes || null
        });
      }

      setSuccess('Ödeme başarıyla eklendi.');
      setShowAddPaymentModal(false);
      setPaymentForm({
        user_email: '',
        amount: '',
        payment_date: new Date().toISOString().split('T')[0],
        payment_method: 'bank_transfer',
        reference_number: '',
        notes: ''
      });
      await fetchData();
    } catch (error: any) {
      console.error('Error adding payment:', error);
      setError(error.message || 'Ödeme eklenirken hata oluştu.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleEditPayment = async () => {
    if (!selectedPayment?.payment_id) return;

    try {
      setActionLoading('edit_payment');
      
      const { error } = await supabase
        .from('dues_payments')
        .update({
          amount: parseFloat(paymentForm.amount),
          payment_date: paymentForm.payment_date,
          payment_method: paymentForm.payment_method,
          reference_number: paymentForm.reference_number || null,
          notes: paymentForm.notes || null
        })
        .eq('id', selectedPayment.payment_id);

      if (error) throw error;

      setSuccess('Ödeme başarıyla güncellendi.');
      setShowEditPaymentModal(false);
      setSelectedPayment(null);
      await fetchData();
    } catch (error: any) {
      console.error('Error editing payment:', error);
      setError('Ödeme güncellenirken hata oluştu.');
    } finally {
      setActionLoading(null);
    }
  };

  const openEditModal = (payment: UserDuesStatus) => {
    setSelectedPayment(payment);
    setPaymentForm({
      user_email: payment.email,
      amount: (payment.paid_amount || payment.dues_amount)?.toString() || '',
      payment_date: payment.payment_date || new Date().toISOString().split('T')[0],
      payment_method: payment.payment_method || 'bank_transfer',
      reference_number: payment.reference_number || '',
      notes: payment.payment_notes || ''
    });
    setShowEditPaymentModal(true);
  };

  // Dekont görüntüleme
  const handleViewReceipt = async (paymentId: string) => {
    try {
      setReceiptLoading(true);
      
      // Önce ödeme kaydından receipt_file_path'i al
      const { data: paymentData, error: paymentError } = await supabase
        .from('dues_payments')
        .select('receipt_file_path')
        .eq('id', paymentId)
        .single();

      if (paymentError || !paymentData?.receipt_file_path) {
        alert('Bu ödeme için dekont bulunamadı.');
        return;
      }

      // Signed URL oluştur
      const { data: urlData, error: urlError } = await supabase.storage
        .from('graduation-documents')
        .createSignedUrl(paymentData.receipt_file_path, 3600); // 1 saat geçerli

      if (urlError || !urlData?.signedUrl) {
        alert('Dekont dosyası açılırken hata oluştu.');
        return;
      }

      setReceiptUrl(urlData.signedUrl);
      setShowReceiptModal(true);
    } catch (error) {
      console.error('Dekont görüntüleme hatası:', error);
      alert('Dekont görüntülenirken hata oluştu.');
    } finally {
      setReceiptLoading(false);
    }
  };

  // Dekont olup olmadığını kontrol et
  const checkReceiptExists = async (paymentId: string): Promise<boolean> => {
    try {
      const { data, error } = await supabase
        .from('dues_payments')
        .select('receipt_file_path')
        .eq('id', paymentId)
        .single();

      return !error && !!data?.receipt_file_path;
    } catch {
      return false;
    }
  };

  const handleExportData = async () => {
    try {
      const { page: _p, pageSize: _ps, ...filterParams } = buildFilterParams();
      const exportData = await DuesService.getExportData(filterParams);
      ExcelExportService.exportDuesPayments(
        exportData,
        selectedYear === 'all' ? undefined : selectedYear
      );
      
      setSuccess('Veriler başarıyla Excel dosyasına aktarıldı.');
    } catch (error: any) {
      console.error('Error exporting data:', error);
      setError('Veri dışa aktarılırken hata oluştu.');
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
      case 'approved':
        return 'bg-green-50 text-green-700 border-green-200';
      case 'rejected':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid':
      case 'approved':
        return <CheckCircle className="w-4 h-4" />;
      case 'pending':
        return <Clock className="w-4 h-4" />;
      case 'not_paid':
      case 'rejected':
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
      case 'approved':
        return 'Onaylandı';
      case 'rejected':
        return 'Reddedildi';
      default:
        return 'Bilinmeyen';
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
   * Bir ödeme satırı için kullanıcının üyelik tipine göre BEKLENEN aidat
   * tutarını ve türünü döner.
   *   - Eski üye           → 500 TL (yıllık)
   *   - Yeni üye, hiç ödememiş → 1000 TL (giriş)
   *   - Yeni üye, ödemişse → 500 TL (yıllık)
   */
  const getExpectedAmount = (payment: DuesPaymentWithMeta) => {
    if (payment.is_legacy_member) {
      return { amount: DuesService.getAnnualMembershipDues(), kind: 'annual' as const };
    }
    // İlk üyelik ödemesi mi? `paid_amount=1000` veya reference INITIAL/PENDING ile başlıyorsa.
    const ref = payment.reference_number || '';
    const looksInitial =
      ref.startsWith('INITIAL-') ||
      ref.startsWith('PENDING-') ||
      payment.paid_amount === DuesService.getInitialMembershipFee();
    if (looksInitial) {
      return { amount: DuesService.getInitialMembershipFee(), kind: 'initial' as const };
    }
    return { amount: DuesService.getAnnualMembershipDues(), kind: 'annual' as const };
  };

  /**
   * Eski üye olmasına rağmen ödeme tutarı 1000 TL kaydedilmişse uyarı verilir.
   */
  const hasAmountInconsistency = (payment: DuesPaymentWithMeta) => {
    if (!payment.is_legacy_member) return false;
    if (payment.paid_amount == null) return false;
    return payment.paid_amount !== DuesService.getAnnualMembershipDues();
  };

  const renderDerbisBadge = (payment: DuesPaymentWithMeta) => {
    const info = getDerbisDeadlineInfo({
      is_legacy_member: payment.is_legacy_member,
      admin_approval_status: payment.admin_approval_status,
      admin_approval_date: payment.admin_approval_date,
      derbis_registered: payment.derbis_registered,
      derbis_registered_at: payment.derbis_registered_at,
    });
    const tone = getDerbisStatusTone(info);
    const label = getDerbisStatusLabel(info);

    if (info.registered) {
      return (
        <Badge variant="success" className="text-xs">
          <ClipboardCheck className="w-3 h-3 mr-1" />
          DERBİS Kayıtlı
        </Badge>
      );
    }
    if (!info.applicable) {
      return (
        <Badge variant="secondary" className="text-xs">
          <ClipboardList className="w-3 h-3 mr-1" />
          DERBİS Bekleniyor
        </Badge>
      );
    }
    if (tone === 'danger') {
      return (
        <Badge variant="error" className="text-xs">
          <ShieldAlert className="w-3 h-3 mr-1" />
          {label}
        </Badge>
      );
    }
    if (tone === 'critical') {
      return (
        <Badge
          variant="warning"
          className="text-xs bg-orange-100 text-orange-800 border-orange-200"
        >
          <AlertTriangle className="w-3 h-3 mr-1" />
          {label}
        </Badge>
      );
    }
    return (
      <Badge variant="warning" className="text-xs">
        <Clock className="w-3 h-3 mr-1" />
        {label}
      </Badge>
    );
  };

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i + 1);

  const duesFilterFields: AdminFilterField[] = useMemo(
    () => [
      {
        key: 'year',
        label: 'Yıl',
        primary: true,
        options: [
          { value: 'all', label: 'Tüm yıllar' },
          ...years.map((y) => ({ value: String(y), label: String(y) })),
        ],
      },
      {
        key: 'status',
        label: 'Durum',
        primary: true,
        options: [
          { value: 'all', label: `Tüm durumlar (${statusCounts.total})` },
          { value: 'pending', label: `Beklemede (${statusCounts.pending})` },
          { value: 'approved', label: `Onaylandı (${statusCounts.approved})` },
          { value: 'rejected', label: `Reddedildi (${statusCounts.rejected})` },
          { value: 'not_paid', label: `Ödenmemiş (${statusCounts.not_paid})` },
        ],
      },
      {
        key: 'paymentMethod',
        label: 'Ödeme yöntemi',
        options: [
          { value: 'all', label: 'Tüm yöntemler' },
          { value: 'bank_transfer', label: 'Havale/EFT' },
          { value: 'credit_card', label: 'Kredi kartı' },
          { value: 'cash', label: 'Nakit' },
          { value: 'check', label: 'Çek' },
          { value: 'other', label: 'Diğer' },
        ],
      },
      {
        key: 'memberType',
        label: 'Üye tipi',
        options: [
          { value: 'all', label: 'Tüm üyeler' },
          { value: 'legacy', label: 'Eski üye' },
          { value: 'new', label: 'Yeni üye' },
        ],
      },
      {
        key: 'datePeriod',
        label: 'Ödeme tarihi',
        options: [
          { value: 'all', label: 'Tüm tarihler' },
          { value: 'month', label: 'Bu ay' },
          { value: '30days', label: 'Son 30 gün' },
        ],
      },
    ],
    [years, statusCounts]
  );

  const duesFilterValues = useMemo(
    () => ({
      year: selectedYear === 'all' ? 'all' : String(selectedYear),
      status: selectedStatus,
      paymentMethod,
      memberType,
      datePeriod,
    }),
    [selectedYear, selectedStatus, paymentMethod, memberType, datePeriod]
  );

  const handleDuesFilterChange = (key: string, value: string) => {
    switch (key) {
      case 'year':
        if (value === 'all') {
          setSelectedYear('all');
        } else {
          const y = Number(value);
          setSelectedYear(Number.isFinite(y) ? y : 'all');
        }
        break;
      case 'status':
        setSelectedStatus(value as PaymentStatus | 'all' | 'not_paid');
        break;
      case 'paymentMethod':
        setPaymentMethod(value as 'all' | PaymentMethod);
        break;
      case 'memberType':
        setMemberType(value as 'all' | 'legacy' | 'new');
        break;
      case 'datePeriod':
        setDatePeriod(value as 'all' | 'month' | '30days');
        break;
      default:
        break;
    }
  };

  const clearDuesFilters = () => {
    setSearchTerm('');
    setSelectedYear(currentYear);
    setSelectedStatus('all');
    setPaymentMethod('all');
    setMemberType('all');
    setDatePeriod('all');
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
          <div className="h-96 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Aidat Yönetimi</h1>
          <p className="text-gray-600">Mezun aidat ödemelerini yönetin ve takip edin</p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            onClick={() => setShowAddPaymentModal(true)}
            leftIcon={<Plus className="w-4 h-4" />}
            className="bg-green-600 text-white hover:bg-green-700"
          >
            Manuel Ödeme Ekle
          </Button>
          <Button
            onClick={fetchData}
            variant="outline"
            leftIcon={<RefreshCw className="w-4 h-4" />}
          >
            Yenile
          </Button>
          <Button
            onClick={handleExportData}
            variant="outline"
            leftIcon={<Download className="w-4 h-4" />}
          >
            Dışa Aktar
          </Button>
        </div>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <XCircle className="w-5 h-5 text-red-500" />
            <span className="text-red-700">{error}</span>
          </div>
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-500" />
            <span className="text-green-700">{success}</span>
          </div>
        </div>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {statistics.slice(0, 1).map((stat) => {
          const pendingOrRejected = Math.max(stat.total_users - approvedAlumniCount, 0);
          return (
          <React.Fragment key={stat.dues_period_id}>
            <Card className="p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-50 rounded-lg">
                  <Users className="w-5 h-5 text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-600">Aidat Yükümlüsü Üye</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {approvedAlumniCount.toLocaleString('tr-TR')}
                  </p>
                  <div className="mt-1 space-y-0.5 text-xs text-gray-500">
                    <div>
                      Toplam kayıtlı:{' '}
                      <span className="font-semibold text-gray-700">
                        {stat.total_users.toLocaleString('tr-TR')}
                      </span>
                    </div>
                    <div>
                      Onay bekleyen / reddedilmiş:{' '}
                      <span className="font-semibold text-gray-700">
                        {pendingOrRejected.toLocaleString('tr-TR')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
            
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-50 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Ödeme Yapan</p>
                  <p className="text-2xl font-bold text-gray-900">{stat.paid_users}</p>
                </div>
              </div>
            </Card>
            
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-yellow-50 rounded-lg">
                  <Clock className="w-5 h-5 text-yellow-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Beklemede</p>
                  <p className="text-2xl font-bold text-gray-900">{stat.pending_users}</p>
                </div>
              </div>
            </Card>
            
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-50 rounded-lg">
                  <TrendingUp className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Ödeme Oranı</p>
                  <p className="text-2xl font-bold text-gray-900">%{stat.payment_percentage.toFixed(1)}</p>
                </div>
              </div>
            </Card>
          </React.Fragment>
          );
        })}
      </div>

      <AdminFilterBar
        searchPlaceholder="Ad, soyad, email veya öğrenci no ile ara..."
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        fields={duesFilterFields}
        values={duesFilterValues}
        onFieldChange={handleDuesFilterChange}
        onClearAll={clearDuesFilters}
      />

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600">Sayfa boyutu:</label>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(parseInt(e.target.value))}
              className="border border-gray-300 rounded-md px-3 py-1 text-sm"
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={200}>200</option>
            </select>
          </div>
          {selectedStatus === 'rejected' && statusCounts.rejected === 0 && (
            <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-0.5">
              {selectedYear === 'all' ? 'Seçili yılda' : selectedYear} reddedilmiş kayıt bulunmuyor
            </span>
          )}
        </div>
      </Card>

      {/* Payments List */}
      <Card>
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Aidat Ödemeleri{' '}
                <span className="text-gray-500 font-normal">
                  ({totalCount.toLocaleString('tr-TR')} kayıt)
                </span>
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Sayfa <span className="font-medium">{page}</span> /{' '}
                <span className="font-medium">{Math.max(1, Math.ceil(totalCount / pageSize))}</span>
                {' • '}
                Görüntülenen: <span className="font-medium">{duesPayments.length}</span> kayıt
              </p>
            </div>
            <p className="text-xs text-gray-500 max-w-xs text-right">
              <span className="font-medium">{selectedYear}</span> yılı için her aktif
              kullanıcının aidat satırı bulunur.
            </p>
          </div>
        </div>
        
        <div className="divide-y divide-gray-200">
          {duesPayments.length === 0 ? (
            <div className="p-8 text-center">
              <CreditCard className="w-12 h-12 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Ödeme Kaydı Bulunamadı</h3>
              <p className="text-gray-600">Seçili filtrelere uygun ödeme kaydı bulunmamaktadır.</p>
            </div>
          ) : (
            duesPayments.map((payment) => {
              const expected = getExpectedAmount(payment);
              const inconsistent = hasAmountInconsistency(payment);
              return (
              <div key={`${payment.user_id}-${payment.dues_period_id}`} className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {payment.first_name} {payment.last_name}
                      </h3>
                      <div className={`flex items-center gap-2 px-2 py-1 rounded-full border text-xs ${getStatusColor(payment.payment_status)}`}>
                        {getStatusIcon(payment.payment_status)}
                        <span className="font-medium">
                          {getStatusText(payment.payment_status)}
                        </span>
                      </div>

                      {/* Üye Tipi Badge */}
                      {payment.is_legacy_member ? (
                        <Badge
                          variant="outline"
                          className="text-xs bg-indigo-50 text-indigo-700 border-indigo-200"
                          title="Sisteme aktarılmış mevcut üye — giriş aidatından muaf"
                        >
                          Eski Üye
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="text-xs bg-blue-50 text-blue-700 border-blue-200"
                          title="Onboarding ile katılan yeni üye"
                        >
                          Yeni Üye
                        </Badge>
                      )}

                      {/* Aidat Tipi Badge */}
                      <Badge
                        variant="outline"
                        className={`text-xs ${
                          expected.kind === 'initial'
                            ? 'bg-purple-50 text-purple-700 border-purple-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        {expected.kind === 'initial'
                          ? `Giriş Aidatı (${expected.amount} TL)`
                          : `Yıllık Aidat (${expected.amount} TL)`}
                      </Badge>

                      {/* DERBİS Badge */}
                      {renderDerbisBadge(payment)}
                    </div>
                    
                    <div className="grid md:grid-cols-3 gap-4 text-sm text-gray-600">
                      <div>
                        <p><span className="font-medium">Email:</span> {payment.email}</p>
                        <p><span className="font-medium">Öğrenci No:</span> {payment.student_number || 'Belirtilmemiş'}</p>
                      </div>
                      <div>
                        <p><span className="font-medium">Aidat Yılı:</span> {payment.dues_year}</p>
                        <p>
                          <span className="font-medium">Tutar:</span>{' '}
                          <span className={inconsistent ? 'text-red-700 font-semibold' : ''}>
                            {formatCurrency(payment.paid_amount || payment.dues_amount)}
                          </span>
                          {inconsistent && (
                            <span className="ml-2 text-xs text-red-600">
                              (beklenen: {expected.amount} TL)
                            </span>
                          )}
                        </p>
                      </div>
                      <div>
                        <p><span className="font-medium">Ödeme Tarihi:</span> {formatDate(payment.payment_date)}</p>
                        {payment.reference_number && (
                          <p><span className="font-medium">Referans:</span> {payment.reference_number}</p>
                        )}
                      </div>
                    </div>

                    {/* Tutar tutarsızlığı uyarısı */}
                    {inconsistent && (
                      <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-sm flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <span className="font-medium text-red-700">Tutar Uyumsuz:</span>{' '}
                          <span className="text-red-700">
                            Eski üye olduğu için yıllık aidat (500 TL) beklenir, ancak kayıtta{' '}
                            {formatCurrency(payment.paid_amount || 0)} yazılı.
                            "Düzenle" ile tutarı düzelt veya{' '}
                            <code className="bg-red-100 px-1 rounded">fix_legacy_member_dues_amounts.sql</code>{' '}
                            scriptini çalıştır.
                          </span>
                        </div>
                      </div>
                    )}

                    {/* DERBİS kayıt tarihi (varsa) */}
                    {payment.derbis_registered && payment.derbis_registered_at && (
                      <p className="mt-2 text-xs text-emerald-700">
                        DERBİS Kayıt Tarihi:{' '}
                        {new Date(payment.derbis_registered_at).toLocaleDateString('tr-TR')}
                      </p>
                    )}

                    {payment.payment_notes && (
                      <div className="mt-2 p-2 bg-gray-50 rounded text-sm">
                        <span className="font-medium text-gray-700">Not:</span> {payment.payment_notes}
                      </div>
                    )}

                    {payment.rejection_reason && (
                      <div className="mt-2 p-2 bg-red-50 rounded text-sm">
                        <span className="font-medium text-red-700">Red Sebebi:</span> {payment.rejection_reason}
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 ml-4">
                    {/* Dekont Görüntüleme Butonu */}
                    {payment.payment_id && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleViewReceipt(payment.payment_id!)}
                        disabled={receiptLoading}
                        leftIcon={<Receipt className="w-4 h-4" />}
                        className="text-purple-600 border-purple-200 hover:bg-purple-50"
                        title="Dekont Görüntüle"
                      >
                        Dekont
                      </Button>
                    )}

                    {/* Edit Button - Always visible */}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEditModal(payment)}
                      disabled={actionLoading === payment.payment_id}
                      leftIcon={<Edit className="w-4 h-4" />}
                      className="text-blue-600 border-blue-200 hover:bg-blue-50"
                    >
                      Düzenle
                    </Button>

                    {/* Status-specific buttons */}
                    {payment.payment_status === 'pending' && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleUpdatePaymentStatus(payment.payment_id!, 'approved')}
                          disabled={actionLoading === payment.payment_id}
                          leftIcon={actionLoading === payment.payment_id ? 
                            <RefreshCw className="w-4 h-4 animate-spin" /> : 
                            <CheckCircle className="w-4 h-4" />
                          }
                          className="text-green-600 border-green-200 hover:bg-green-50"
                        >
                          Onayla
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedPayment(payment);
                            setShowUpdateModal(true);
                          }}
                          disabled={actionLoading === payment.payment_id}
                          leftIcon={<XCircle className="w-4 h-4" />}
                          className="text-red-600 border-red-200 hover:bg-red-50"
                        >
                          Reddet
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
              );
            })
          )}
        </div>

        {/* Pagination Controls */}
        {totalCount > pageSize && (
          <div className="flex items-center justify-between p-4 border-t border-gray-200">
            <div className="text-sm text-gray-600">
              <span className="font-medium">
                {((page - 1) * pageSize + 1).toLocaleString('tr-TR')}
              </span>
              {' - '}
              <span className="font-medium">
                {Math.min(page * pageSize, totalCount).toLocaleString('tr-TR')}
              </span>
              {' / '}
              <span className="font-medium">{totalCount.toLocaleString('tr-TR')}</span> kayıt
              gösteriliyor
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setPage(1)}
                disabled={page === 1}
              >
                İlk
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                Önceki
              </Button>
              <span className="text-sm text-gray-700 px-2">
                Sayfa {page} / {Math.max(1, Math.ceil(totalCount / pageSize))}
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setPage(p => Math.min(Math.ceil(totalCount / pageSize), p + 1))
                }
                disabled={page >= Math.ceil(totalCount / pageSize)}
              >
                Sonraki
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setPage(Math.ceil(totalCount / pageSize))}
                disabled={page >= Math.ceil(totalCount / pageSize)}
              >
                Son
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Add Payment Modal */}
      {showAddPaymentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Manuel Ödeme Ekle</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Kullanıcı E-posta
                </label>
                <input
                  type="email"
                  value={paymentForm.user_email}
                  onChange={(e) => setPaymentForm({...paymentForm, user_email: e.target.value})}
                  placeholder="kullanici@email.com"
                  className="w-full border border-gray-300 rounded-md p-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tutar (TL)
                  </label>
                  <input
                    type="number"
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({...paymentForm, amount: e.target.value})}
                    placeholder="500"
                    className="w-full border border-gray-300 rounded-md p-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Ödeme Tarihi
                  </label>
                  <input
                    type="date"
                    value={paymentForm.payment_date}
                    onChange={(e) => setPaymentForm({...paymentForm, payment_date: e.target.value})}
                    className="w-full border border-gray-300 rounded-md p-2"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ödeme Yöntemi
                </label>
                <select
                  value={paymentForm.payment_method}
                  onChange={(e) => setPaymentForm({...paymentForm, payment_method: e.target.value})}
                  className="w-full border border-gray-300 rounded-md p-2"
                >
                  <option value="bank_transfer">Banka Havalesi</option>
                  <option value="credit_card">Kredi Kartı</option>
                  <option value="cash">Nakit</option>
                  <option value="check">Çek</option>
                  <option value="other">Diğer</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Referans Numarası
                </label>
                <input
                  type="text"
                  value={paymentForm.reference_number}
                  onChange={(e) => setPaymentForm({...paymentForm, reference_number: e.target.value})}
                  placeholder="İşlem referans numarası"
                  className="w-full border border-gray-300 rounded-md p-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notlar
                </label>
                <textarea
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({...paymentForm, notes: e.target.value})}
                  placeholder="Ek notlar..."
                  className="w-full border border-gray-300 rounded-md p-2 h-20 resize-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <Button
                variant="outline"
                onClick={() => {
                  setShowAddPaymentModal(false);
                  setPaymentForm({
                    user_email: '',
                    amount: '',
                    payment_date: new Date().toISOString().split('T')[0],
                    payment_method: 'bank_transfer',
                    reference_number: '',
                    notes: ''
                  });
                }}
              >
                İptal
              </Button>
              <Button
                onClick={handleAddPayment}
                disabled={!paymentForm.user_email || !paymentForm.amount || actionLoading === 'add_payment'}
                leftIcon={actionLoading === 'add_payment' ? 
                  <RefreshCw className="w-4 h-4 animate-spin" /> : 
                  <Plus className="w-4 h-4" />
                }
                className="bg-green-600 text-white hover:bg-green-700"
              >
                Ödeme Ekle
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Payment Modal */}
      {showEditPaymentModal && selectedPayment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Ödeme Düzenle - {selectedPayment.first_name} {selectedPayment.last_name}
            </h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tutar (TL)
                  </label>
                  <input
                    type="number"
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({...paymentForm, amount: e.target.value})}
                    className="w-full border border-gray-300 rounded-md p-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Ödeme Tarihi
                  </label>
                  <input
                    type="date"
                    value={paymentForm.payment_date}
                    onChange={(e) => setPaymentForm({...paymentForm, payment_date: e.target.value})}
                    className="w-full border border-gray-300 rounded-md p-2"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Ödeme Yöntemi
                </label>
                <select
                  value={paymentForm.payment_method}
                  onChange={(e) => setPaymentForm({...paymentForm, payment_method: e.target.value})}
                  className="w-full border border-gray-300 rounded-md p-2"
                >
                  <option value="bank_transfer">Banka Havalesi</option>
                  <option value="credit_card">Kredi Kartı</option>
                  <option value="cash">Nakit</option>
                  <option value="check">Çek</option>
                  <option value="other">Diğer</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Referans Numarası
                </label>
                <input
                  type="text"
                  value={paymentForm.reference_number}
                  onChange={(e) => setPaymentForm({...paymentForm, reference_number: e.target.value})}
                  className="w-full border border-gray-300 rounded-md p-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notlar
                </label>
                <textarea
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({...paymentForm, notes: e.target.value})}
                  className="w-full border border-gray-300 rounded-md p-2 h-20 resize-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <Button
                variant="outline"
                onClick={() => {
                  setShowEditPaymentModal(false);
                  setSelectedPayment(null);
                }}
              >
                İptal
              </Button>
              <Button
                onClick={handleEditPayment}
                disabled={!paymentForm.amount || actionLoading === 'edit_payment'}
                leftIcon={actionLoading === 'edit_payment' ? 
                  <RefreshCw className="w-4 h-4 animate-spin" /> : 
                  <Edit className="w-4 h-4" />
                }
                className="bg-blue-600 text-white hover:bg-blue-700"
              >
                Güncelle
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {showReceiptModal && receiptUrl && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <Receipt className="w-5 h-5 mr-2 text-purple-600" />
                Ödeme Dekontu
              </h3>
              <div className="flex items-center gap-2">
                <a
                  href={receiptUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-sm"
                >
                  <ExternalLink className="w-4 h-4" />
                  Yeni Sekmede Aç
                </a>
                <button
                  onClick={() => {
                    setShowReceiptModal(false);
                    setReceiptUrl(null);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XCircle className="w-6 h-6" />
                </button>
              </div>
            </div>
            
            <div className="border rounded-lg overflow-hidden bg-gray-100">
              {receiptUrl.toLowerCase().includes('.pdf') ? (
                <iframe
                  src={receiptUrl}
                  className="w-full h-[70vh]"
                  title="Ödeme Dekontu"
                />
              ) : (
                <img
                  src={receiptUrl}
                  alt="Ödeme Dekontu"
                  className="max-w-full h-auto mx-auto"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Rejection Modal */}
      {showUpdateModal && selectedPayment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Ödemeyi Reddet</h3>
            <p className="text-gray-600 mb-4">
              {selectedPayment.first_name} {selectedPayment.last_name} kullanıcısının ödemesini neden reddediyorsunuz?
            </p>
            <textarea
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Red sebebini açıklayın..."
              className="w-full border border-gray-300 rounded-md p-3 text-sm h-24 resize-none"
            />
            <div className="flex justify-end gap-3 mt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setShowUpdateModal(false);
                  setSelectedPayment(null);
                  setRejectionReason('');
                }}
              >
                İptal
              </Button>
              <Button
                onClick={() => handleUpdatePaymentStatus(selectedPayment.payment_id!, 'rejected', rejectionReason)}
                disabled={!rejectionReason.trim() || actionLoading === selectedPayment.payment_id}
                leftIcon={actionLoading === selectedPayment.payment_id ? 
                  <RefreshCw className="w-4 h-4 animate-spin" /> : 
                  <XCircle className="w-4 h-4" />
                }
                className="bg-red-600 text-white hover:bg-red-700"
              >
                Reddet
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DuesManagement;
