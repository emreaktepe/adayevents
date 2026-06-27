import { supabase } from '../lib/supabase';
import { 
  DuesPeriod, 
  DuesPayment, 
  UserDuesStatus, 
  DuesStatistics,
  DuesPaymentFilters,
  CreateDuesPeriodForm,
  CreatePaymentForm,
  UpdatePaymentStatusForm,
  DuesDashboardStats
} from '../types/dues';

export class DuesService {
  static readonly INITIAL_MEMBERSHIP_FEE = 1000;
  static readonly ANNUAL_MEMBERSHIP_DUES = 500;

  static getInitialMembershipFee(): number {
    return this.INITIAL_MEMBERSHIP_FEE;
  }

  static getAnnualMembershipDues(): number {
    return this.ANNUAL_MEMBERSHIP_DUES;
  }

  /** Yıllık aidat ile ilgili ortak kullanıcı bilgilendirme notu (UI ve e-posta metinlerinde paylaşılır). */
  static getAidatTarifesiFootnote(): string {
    return 'Daha önce ilk üyelik aidatı ödemiş kullanıcılarımız yıllık aidat ödemesi gerçekleştirir.';
  }

  /**
   * Kullanıcının ödemesi gereken aidat tutarını ve türünü döndürür.
   *
   * Kurallar:
   *   - Eski üye (`isLegacyMember = true`)        → Yıllık aidat (giriş muafiyeti).
   *   - Daha önce giriş aidatını ödemiş kullanıcı → Yıllık aidat.
   *   - Hiç ödememiş yeni üye                     → Giriş aidatı (ilk yıl).
   */
  static getDueAmountForUser(opts: {
    isLegacyMember: boolean;
    hasPaidInitialFee: boolean;
  }): { amount: number; kind: 'initial' | 'annual' } {
    const isAnnual = opts.isLegacyMember || opts.hasPaidInitialFee;
    if (isAnnual) {
      return { amount: this.ANNUAL_MEMBERSHIP_DUES, kind: 'annual' };
    }
    return { amount: this.INITIAL_MEMBERSHIP_FEE, kind: 'initial' };
  }

  // Aidat dönemleri yönetimi
  static async getDuesPeriods(): Promise<DuesPeriod[]> {
    const { data, error } = await supabase
      .from('dues_periods')
      .select('*')
      .order('year', { ascending: false });

    if (error) throw error;
    return data;
  }

  static async getActiveDuesPeriods(): Promise<DuesPeriod[]> {
    const { data, error } = await supabase
      .from('dues_periods')
      .select('*')
      .eq('is_active', true)
      .order('year', { ascending: false });

    if (error) throw error;
    return data;
  }

  static async createDuesPeriod(period: CreateDuesPeriodForm): Promise<DuesPeriod> {
    const { data, error } = await supabase
      .from('dues_periods')
      .insert([period])
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  static async updateDuesPeriod(id: string, updates: Partial<DuesPeriod>): Promise<DuesPeriod> {
    const { data, error } = await supabase
      .from('dues_periods')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  static async deleteDuesPeriod(id: string): Promise<void> {
    const { error } = await supabase
      .from('dues_periods')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  // Aidat ödemeleri yönetimi
  static async getDuesPayments(filters: DuesPaymentFilters = {}): Promise<UserDuesStatus[]> {
    const { rows } = await this.getDuesPaymentsPaged(filters);
    return rows;
  }

  /**
   * Sayfalanmış aidat ödemeleri sorgusu.
   *
   * Filter parametreleri:
   *   - `page`     : 1-tabanlı sayfa numarası (default: 1)
   *   - `pageSize` : sayfa başına satır sayısı (default: 50)
   *
   * Dönüş:
   *   - `rows`       : geçerli sayfadaki kayıtlar
   *   - `totalCount` : tüm filtrelere uyan toplam kayıt sayısı (server-side)
   */
  static async getDuesPaymentsPaged(
    filters: DuesPaymentFilters & { page?: number; pageSize?: number } = {}
  ): Promise<{ rows: UserDuesStatus[]; totalCount: number }> {
    const page = Math.max(1, filters.page ?? 1);
    const pageSize = Math.max(1, Math.min(filters.pageSize ?? 50, 200));

    let query = supabase
      .from('user_dues_status')
      .select('*', { count: 'exact' });

    if (filters.year != null && Number.isFinite(filters.year)) {
      query = query.eq('dues_year', filters.year);
    }

    if (filters.status) {
      query = query.eq('payment_status', filters.status);
    }

    if (filters.paymentMethod) {
      query = query.eq('payment_method', filters.paymentMethod);
    }

    if (filters.startDate) {
      query = query.gte('payment_date', filters.startDate);
    }

    if (filters.endDate) {
      query = query.lte('payment_date', filters.endDate);
    }

    if (filters.searchTerm) {
      const term = filters.searchTerm.replace(/[,()]/g, '');
      query = query.or(
        `first_name.ilike.%${term}%,last_name.ilike.%${term}%,email.ilike.%${term}%,student_number.ilike.%${term}%`
      );
    }

    if (filters.memberType && filters.memberType !== 'all') {
      query = query.eq('is_legacy_member', filters.memberType === 'legacy');
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const { data, error, count } = await query
      .order('payment_date', { ascending: false })
      .range(from, to);

    if (error) throw error;

    return { rows: (data || []) as UserDuesStatus[], totalCount: count ?? 0 };
  }

  /**
   * Belirli bir yıl için her ödeme durumunun (pending / approved / rejected /
   * not_paid) sayısını döner. Filtre dropdown'unda her status için kaç kayıt
   * olduğunu göstermek için kullanılır; reddedilmiş kaydın gerçekten var olup
   * olmadığı bu sayede admin tarafında doğrulanabilir.
   */
  static async getDuesStatusCounts(
    year?: number
  ): Promise<{
    pending: number;
    approved: number;
    rejected: number;
    not_paid: number;
    total: number;
  }> {
    const baseFilter = (q: any) => (year ? q.eq('dues_year', year) : q);

    const [pendingRes, approvedRes, rejectedRes, notPaidRes, totalRes] =
      await Promise.all([
        baseFilter(
          supabase
            .from('user_dues_status')
            .select('payment_id', { count: 'exact', head: true })
            .eq('payment_status', 'pending')
        ),
        baseFilter(
          supabase
            .from('user_dues_status')
            .select('payment_id', { count: 'exact', head: true })
            .eq('payment_status', 'approved')
        ),
        baseFilter(
          supabase
            .from('user_dues_status')
            .select('payment_id', { count: 'exact', head: true })
            .eq('payment_status', 'rejected')
        ),
        baseFilter(
          supabase
            .from('user_dues_status')
            .select('payment_id', { count: 'exact', head: true })
            .eq('payment_status', 'not_paid')
        ),
        baseFilter(
          supabase
            .from('user_dues_status')
            .select('payment_id', { count: 'exact', head: true })
        ),
      ]);

    return {
      pending: pendingRes.count ?? 0,
      approved: approvedRes.count ?? 0,
      rejected: rejectedRes.count ?? 0,
      not_paid: notPaidRes.count ?? 0,
      total: totalRes.count ?? 0,
    };
  }

  /**
   * Aidat ödemelerini, her kullanıcının `alumni` tablosundaki üyelik tipi ve
   * DERBİS bilgileri ile birlikte döndürür.
   *
   * Bu method admin paneli (DuesManagement) için tasarlandı; aidat tutar
   * ayrımının (500/1000) ve DERBİS durumunun ödeme satırında görünmesini
   * sağlar.
   *
   * NOT: PostgREST `?user_id=in.(...)` query string'inin uzunluğu sınırlı
   * olduğundan (>1000 user için ~30KB+ URL), kullanıcı listesini 200'lük
   * batch'lere bölerek paralel sorgular atıyoruz.
   */
  static async getDuesPaymentsWithMeta(
    filters: DuesPaymentFilters & { page?: number; pageSize?: number } = {}
  ): Promise<{
    rows: Array<UserDuesStatus & {
      is_legacy_member: boolean;
      derbis_registered: boolean;
      derbis_registered_at: string | null;
      admin_approval_date: string | null;
      admin_approval_status: string | null;
    }>;
    totalCount: number;
  }> {
    const { rows: payments, totalCount } = await this.getDuesPaymentsPaged(filters);

    if (!payments || payments.length === 0) {
      return { rows: [], totalCount };
    }

    const userIds = Array.from(
      new Set(payments.map(p => p.user_id).filter((id): id is string => !!id))
    );

    // Bir sayfada normalde <= 200 kullanıcı olur; yine de güvenlik için
    // 200'lük batch'lere böl.
    const BATCH_SIZE = 200;
    const metaByUser = new Map<string, any>();

    for (let i = 0; i < userIds.length; i += BATCH_SIZE) {
      const batch = userIds.slice(i, i + BATCH_SIZE);
      const { data: alumniRows, error } = await supabase
        .from('alumni')
        .select(
          'user_id, is_legacy_member, derbis_registered, derbis_registered_at, admin_approval_date, admin_approval_status'
        )
        .in('user_id', batch);

      if (error) throw error;

      for (const row of alumniRows || []) {
        metaByUser.set(row.user_id, row);
      }
    }

    const enriched = payments.map(p => {
      const meta = metaByUser.get(p.user_id || '') || {};
      return {
        ...p,
        is_legacy_member: meta.is_legacy_member ?? false,
        derbis_registered: meta.derbis_registered ?? false,
        derbis_registered_at: meta.derbis_registered_at ?? null,
        admin_approval_date: meta.admin_approval_date ?? null,
        admin_approval_status: meta.admin_approval_status ?? null,
      };
    });

    return { rows: enriched as any, totalCount };
  }

  static async createPayment(payment: CreatePaymentForm): Promise<DuesPayment> {
    const { data, error } = await supabase
      .from('dues_payments')
      .insert([payment])
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  static async updatePaymentStatus(update: UpdatePaymentStatusForm): Promise<DuesPayment> {
    const updateData: any = {
      status: update.status,
    };

    if (update.status === 'approved') {
      updateData.approved_by = (await supabase.auth.getUser()).data.user?.id;
      updateData.approved_at = new Date().toISOString();
    } else if (update.status === 'rejected' && update.rejection_reason) {
      updateData.rejection_reason = update.rejection_reason;
    }

    const { data, error } = await supabase
      .from('dues_payments')
      .update(updateData)
      .eq('id', update.payment_id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  static async deletePayment(paymentId: string): Promise<void> {
    const { error } = await supabase
      .from('dues_payments')
      .delete()
      .eq('id', paymentId);

    if (error) throw error;
  }

  // İstatistikler
  static async getDuesStatistics(): Promise<DuesStatistics[]> {
    const { data, error } = await supabase
      .from('dues_statistics')
      .select('*')
      .order('year', { ascending: false });

    if (error) throw error;
    return data;
  }

  static async getDashboardStats(): Promise<DuesDashboardStats> {
    // Mevcut yıl istatistikleri
    const currentYear = new Date().getFullYear();
    const { data: currentYearStats } = await supabase
      .from('dues_statistics')
      .select('*')
      .eq('year', currentYear)
      .single();

    // Tüm yılların istatistikleri
    const { data: yearlyStats } = await supabase
      .from('dues_statistics')
      .select('*')
      .order('year', { ascending: false });

    // Son ödemeler
    const { data: recentPayments } = await supabase
      .from('user_dues_status')
      .select('*')
      .eq('payment_status', 'approved')
      .order('approved_at', { ascending: false })
      .limit(10);

    // Bekleyen ödemeler
    const { data: pendingPayments } = await supabase
      .from('user_dues_status')
      .select('*')
      .eq('payment_status', 'pending')
      .order('payment_date', { ascending: false })
      .limit(10);

    return {
      currentYear: currentYearStats || {
        year: currentYear,
        totalUsers: 0,
        paidUsers: 0,
        pendingUsers: 0,
        notPaidUsers: 0,
        totalCollected: 0,
        paymentPercentage: 0,
      },
      yearlyStats: yearlyStats || [],
      recentPayments: recentPayments || [],
      pendingPayments: pendingPayments || [],
    };
  }

  // Excel Export için veri hazırlama
  static async getExportData(filters: DuesPaymentFilters = {}): Promise<any[]> {
    const payments = await this.getDuesPayments(filters);
    
    return payments.map(payment => ({
      'Ad Soyad': `${payment.first_name || ''} ${payment.last_name || ''}`.trim(),
      'Email': payment.email,
      'Öğrenci No': payment.student_number || '',
      'Mezuniyet Yılı': payment.graduation_year || '',
      'Aidat Yılı': payment.dues_year,
      'Aidat Tutarı': payment.dues_amount,
      'Ödenen Tutar': payment.paid_amount || 0,
      'Ödeme Tarihi': payment.payment_date || '',
      'Ödeme Yöntemi': payment.payment_method || '',
      'Referans No': payment.reference_number || '',
      'Ödeme Durumu': payment.payment_status,
      'Onaylayan': payment.approved_by_email || '',
      'Onay Tarihi': payment.approved_at || '',
      'Genel Durum': payment.overall_status,
    }));
  }

  // Kullanıcının kendi ödemelerini getir
  static async getUserPayments(userId: string): Promise<UserDuesStatus[]> {
    const { data, error } = await supabase
      .from('user_dues_status')
      .select('*')
      .eq('user_id', userId)
      .order('dues_year', { ascending: false });

    if (error) throw error;
    return data;
  }

  // Kullanıcının belirli bir yıl için ödeme durumunu kontrol et
  static async checkUserPaymentStatus(userId: string, year: number): Promise<UserDuesStatus | null> {
    const { data, error } = await supabase
      .from('user_dues_status')
      .select('*')
      .eq('user_id', userId)
      .eq('dues_year', year)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data;
  }
}