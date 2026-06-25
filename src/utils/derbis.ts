/**
 * DERBİS (Dernekler Bilgi Sistemi) takibi için yardımcı fonksiyonlar.
 *
 * Yasal kural: Onaylanan yeni üyenin DERBİS kaydı, admin onay tarihinden
 * itibaren 2 ay içerisinde yapılmalıdır.
 *
 * Eski üyeler (`is_legacy_member = true`) zaten DERBİS'te kayıtlı olduğu için
 * sayaç işletilmez.
 */

export const DERBIS_DEADLINE_MONTHS = 2;
/** Sürenin son N gününde kullanıcı kritik kabul edilir (turuncu uyarı). */
export const DERBIS_URGENT_THRESHOLD_DAYS = 14;

export interface DerbisInput {
  is_legacy_member?: boolean | null;
  admin_approval_status?: string | null;
  admin_approval_date?: string | null;
  derbis_registered?: boolean | null;
  derbis_registered_at?: string | null;
}

export interface DerbisDeadlineInfo {
  /** Sayaç bu kullanıcı için işletiliyor mu? */
  applicable: boolean;
  /** DERBİS kaydı yapılmış mı? */
  registered: boolean;
  /** Yasal süre bitiş tarihi (admin onay tarihi + 2 ay). */
  deadline: Date | null;
  /** Bugünden teslim tarihine kalan gün sayısı. Negatifse süre aşılmış. */
  daysRemaining: number | null;
  /** Süre aşılmış mı? */
  isOverdue: boolean;
  /** Süre kritik aralıkta mı? (kalan gün ≤ DERBIS_URGENT_THRESHOLD_DAYS) */
  isUrgent: boolean;
}

const NOT_APPLICABLE: DerbisDeadlineInfo = {
  applicable: false,
  registered: false,
  deadline: null,
  daysRemaining: null,
  isOverdue: false,
  isUrgent: false,
};

/**
 * DERBİS sürecindeki kullanıcı için durum bilgisi döndürür.
 *
 * Senaryolar:
 *   - Eski üye (`is_legacy_member`)             → applicable=false, registered=true
 *   - DERBİS kaydı yapılmış                     → applicable=false, registered=true
 *   - Henüz onaylanmamış / onay tarihi yok       → applicable=false, registered=false
 *   - Onaylanmış yeni üye, DERBİS yapılmamış    → applicable=true, sayaç işler
 */
export function getDerbisDeadlineInfo(alumni: DerbisInput): DerbisDeadlineInfo {
  if (alumni.derbis_registered) {
    return {
      ...NOT_APPLICABLE,
      registered: true,
    };
  }

  if (alumni.is_legacy_member) {
    return {
      ...NOT_APPLICABLE,
      registered: true,
    };
  }

  if (alumni.admin_approval_status !== 'approved' || !alumni.admin_approval_date) {
    return NOT_APPLICABLE;
  }

  const approvalDate = new Date(alumni.admin_approval_date);
  if (Number.isNaN(approvalDate.getTime())) {
    return NOT_APPLICABLE;
  }

  const deadline = new Date(approvalDate);
  deadline.setMonth(deadline.getMonth() + DERBIS_DEADLINE_MONTHS);

  const now = new Date();
  const msPerDay = 1000 * 60 * 60 * 24;
  const daysRemaining = Math.ceil((deadline.getTime() - now.getTime()) / msPerDay);

  return {
    applicable: true,
    registered: false,
    deadline,
    daysRemaining,
    isOverdue: daysRemaining < 0,
    isUrgent: daysRemaining >= 0 && daysRemaining <= DERBIS_URGENT_THRESHOLD_DAYS,
  };
}

/**
 * Admin paneli/badge için kısa metin üretir.
 */
export function getDerbisStatusLabel(info: DerbisDeadlineInfo): string {
  if (info.registered) return 'DERBİS Kayıtlı';
  if (!info.applicable) return 'DERBİS Bekleniyor';
  if (info.isOverdue) {
    const days = Math.abs(info.daysRemaining ?? 0);
    return `DERBİS Süresi Aşıldı — ${days} gün gecikme`;
  }
  if (info.isUrgent) {
    return `DERBİS Kritik — ${info.daysRemaining ?? 0} gün kaldı`;
  }
  return `DERBİS Beklemede — ${info.daysRemaining ?? 0} gün kaldı`;
}

/**
 * Badge rengi için Tailwind ton kategorisi döner.
 */
export function getDerbisStatusTone(
  info: DerbisDeadlineInfo
): 'success' | 'warning' | 'danger' | 'critical' | 'neutral' {
  if (info.registered) return 'success';
  if (!info.applicable) return 'neutral';
  if (info.isOverdue) return 'danger';
  if (info.isUrgent) return 'critical';
  return 'warning';
}
