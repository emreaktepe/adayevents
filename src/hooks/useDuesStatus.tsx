import { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { DuesService } from '../services/duesService';
import { supabase } from '../lib/supabase';

export interface UserDuesInfo {
  isActive: boolean;
  hasOverduePayment: boolean;
  hasAccessRestriction: boolean;
  currentYearPaid: boolean;
  overdueYears: number[];
  nextPaymentDue: Date | null;
  daysSinceOverdue: number;
  /**
   * Kullanıcının daha önce dernek giriş aidatı (ilk üyelik) ödemesi yapıp yapmadığını gösterir.
   * - false ise: Kullanıcı yeni üye, ödenecek tutar GİRİŞ AİDATI (1000 TL).
   * - true ise: Kullanıcı mevcut üye, ödenecek tutar YILLIK YENİLEME AİDATI (500 TL).
   */
  hasPaidInitialFee: boolean;
  /** Pending durumda admin onayı bekleyen kullanıcılar için true. */
  isPendingApproval: boolean;
  /**
   * Sisteme excel ile aktarılmış mevcut üye mi? (true → giriş aidatı muafiyeti)
   */
  isLegacyMember: boolean;
}

export const useDuesStatus = () => {
  const { user, profile } = useAuthStore();
  const [duesInfo, setDuesInfo] = useState<UserDuesInfo>({
    isActive: true,
    hasOverduePayment: false,
    hasAccessRestriction: false,
    currentYearPaid: true,
    overdueYears: [],
    nextPaymentDue: null,
    daysSinceOverdue: 0,
    hasPaidInitialFee: true,
    isPendingApproval: false,
    isLegacyMember: false,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && profile) {
      checkDuesStatus();
    }
  }, [user, profile]);

  const checkDuesStatus = async () => {
    if (!user || !profile) return;

    try {
      setLoading(true);

      // Kullanıcının üyelik tarihi
      const membershipDate = new Date(profile.created_at);
      const currentDate = new Date();
      const currentYear = currentDate.getFullYear();

      // Üyelik yılından itibaren her yıl aidat ödenmeli
      const membershipYear = membershipDate.getFullYear();

      // Kullanıcının ödemelerini kontrol et
      const userPayments = await DuesService.getUserPayments(user.id);
      const periods = await DuesService.getDuesPeriods();

      // Ödenmesi gereken yılları hesapla (üyelik yılından başlayarak mevcut yıla kadar)
      const requiredYears = [];
      for (let year = membershipYear; year <= currentYear; year++) {
        requiredYears.push(year);
      }

      // Ödenen yılları bul
      const paidYears = userPayments
        .filter(payment => payment.payment_status === 'approved')
        .map(payment => payment.dues_year);

      // Kullanıcı sisteme excel ile aktarılmış mevcut üye mi?
      // (true → giriş aidatından muaf, doğrudan yıllık yenileme aidatı öder)
      const isLegacyMember = (profile as any).is_legacy_member === true;

      // Kullanıcı daha önce GİRİŞ AİDATI ödemesi yapmış mı?
      // 1) Eski üye (legacy)                       → giriş aidatı muafiyeti var, yenileme aidatı (500 TL).
      // 2) Onaylanmış herhangi bir ödemesi varsa   → mevcut üye, yenileme aidatı (500 TL).
      // 3) Hiç onaylanmış ödemesi yoksa            → yeni üye, giriş aidatı (1000 TL).
      const hasPaidInitialFee = isLegacyMember || paidYears.length > 0;

      // Onboarding tamamlandı fakat admin henüz onaylamadıysa pending kabul edilir.
      const isPendingApproval =
        profile.admin_approval_status === 'pending' ||
        profile.membership_status === 'pending';

      // Ödenmemiş yılları bul (SADECE aktif dönemler sayılır)
      const activeYears = periods.filter(p => (p as any).is_active === true).map(p => p.year);
      const overdueYears = requiredYears.filter(year => activeYears.includes(year) && !paidYears.includes(year));

      // Mevcut yıl ödenmiş mi?
      const currentYearPaid = paidYears.includes(currentYear);
      
      // Debug: Ödeme durumunu logla
      console.log('🔍 Dues Status Debug:', {
        membershipDate: membershipDate.toISOString().split('T')[0],
        membershipYear,
        currentYear,
        requiredYears,
        paidYears,
        overdueYears,
        currentYearPaid,
        hasOverduePayment: overdueYears.length > 0,
        userPayments: userPayments.map(p => ({
          year: p.dues_year,
          status: p.payment_status,
          amount: p.amount
        }))
      });

      // Vadesi geçen ödeme var mı?
      const hasOverduePayment = overdueYears.length > 0;

      // Kaç gündür vadesi geçmiş?
      let daysSinceOverdue = 0;
      if (hasOverduePayment) {
        const oldestOverdueYear = Math.min(...overdueYears);
        // Aidat her yıl başında ödenmeli (Ocak ayında)
        const overdueDate = new Date(oldestOverdueYear, 11, 31); // O yılın sonu
        daysSinceOverdue = Math.floor((currentDate.getTime() - overdueDate.getTime()) / (1000 * 60 * 60 * 24));
      }

      // Kullanıcı aktif mi? (vadesi 30 günden fazla geçmişse pasif)
      const isActive = !hasOverduePayment || daysSinceOverdue < 30;

      // Sonraki ödeme tarihi
      let nextPaymentDue = null;
      if (!hasOverduePayment && currentYearPaid) {
        nextPaymentDue = new Date(currentYear + 1, 0, 1); // Gelecek yıl Ocak 1
      } else if (!currentYearPaid && activeYears.includes(currentYear)) {
        nextPaymentDue = new Date(currentYear, 11, 31); // Bu yıl sonu
      }

      // hasAccessRestriction: Kullanıcının erişimi kısıtlanmış mı? (geçmiş yıl borcu VEYA mevcut yıl ödenmemiş)
      const hasAccessRestriction = hasOverduePayment || !currentYearPaid;

      setDuesInfo({
        isActive,
        hasOverduePayment,
        hasAccessRestriction,
        currentYearPaid,
        overdueYears,
        nextPaymentDue,
        daysSinceOverdue,
        hasPaidInitialFee,
        isPendingApproval,
        isLegacyMember,
      });

      // Eğer kullanıcı pasif duruma geçmişse, veritabanında güncelle
      if (!isActive && profile.membership_status === 'active') {
        await supabase
          .from('alumni')
          .update({ membership_status: 'inactive' })
          .eq('user_id', user.id);
      }

    } catch (error) {
      console.error('Error checking dues status:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshDuesStatus = () => {
    checkDuesStatus();
  };

  return {
    duesInfo,
    loading,
    refreshDuesStatus
  };
};
