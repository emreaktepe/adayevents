import { Database } from './supabase';

// Aidat dönemleri için tip tanımları
export type DuesPeriod = Database['public']['Tables']['dues_periods']['Row'];
export type DuesPeriodsInsert = Database['public']['Tables']['dues_periods']['Insert'];
export type DuesPeriodsUpdate = Database['public']['Tables']['dues_periods']['Update'];

// Aidat ödemeleri için tip tanımları
export type DuesPayment = Database['public']['Tables']['dues_payments']['Row'];
export type DuesPaymentInsert = Database['public']['Tables']['dues_payments']['Insert'];
export type DuesPaymentUpdate = Database['public']['Tables']['dues_payments']['Update'];

// View tipleri
export type UserDuesStatus = Database['public']['Views']['user_dues_status']['Row'];
export type DuesStatistics = Database['public']['Views']['dues_statistics']['Row'];

// Ödeme yöntemleri enum
export type PaymentMethod = 'bank_transfer' | 'credit_card' | 'cash' | 'check' | 'other';

// Ödeme durumları enum
export type PaymentStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

// Genel ödeme durumu enum
export type OverallPaymentStatus = 'paid' | 'pending' | 'not_paid';

// Filtreleme için interface'ler
export interface DuesPaymentFilters {
  year?: number;
  status?: PaymentStatus | 'not_paid';
  paymentMethod?: PaymentMethod;
  startDate?: string;
  endDate?: string;
  searchTerm?: string;
  memberType?: 'all' | 'legacy' | 'new';
  datePeriod?: 'all' | 'month' | '30days';
}

export interface DuesStatisticsFilters {
  year?: number;
  startYear?: number;
  endYear?: number;
}

// Excel export için interface
export interface DuesPaymentExportData {
  user_name: string;
  email: string;
  student_number: string | null;
  graduation_year: number | null;
  dues_year: number;
  dues_amount: number;
  paid_amount: number | null;
  payment_date: string | null;
  payment_method: string | null;
  reference_number: string | null;
  payment_status: string;
  approved_by_email: string | null;
  approved_at: string | null;
  overall_status: string;
}

// Admin panel için form interface'leri
export interface CreateDuesPeriodForm {
  year: number;
  amount: number;
  description?: string;
  start_date: string;
  end_date: string;
  is_active?: boolean;
}

export interface UpdatePaymentStatusForm {
  payment_id: string;
  status: PaymentStatus;
  rejection_reason?: string;
}

export interface CreatePaymentForm {
  user_id: string;
  dues_period_id: string;
  amount: number;
  payment_date: string;
  payment_method?: PaymentMethod;
  reference_number?: string;
  notes?: string;
  receipt_file_path?: string;
}

// Dashboard için istatistik interface'i
export interface DuesDashboardStats {
  currentYear: {
    year: number;
    totalUsers: number;
    paidUsers: number;
    pendingUsers: number;
    notPaidUsers: number;
    totalCollected: number;
    paymentPercentage: number;
  };
  yearlyStats: DuesStatistics[];
  recentPayments: UserDuesStatus[];
  pendingPayments: UserDuesStatus[];
}
