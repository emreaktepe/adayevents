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
    let query = supabase.from('user_dues_status').select('*');

    if (filters.year) {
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
      query = query.or(`first_name.ilike.%${filters.searchTerm}%,last_name.ilike.%${filters.searchTerm}%,email.ilike.%${filters.searchTerm}%,student_number.ilike.%${filters.searchTerm}%`);
    }

    const { data, error } = await query.order('payment_date', { ascending: false, nullsFirst: false });

    if (error) throw error;
    return data;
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