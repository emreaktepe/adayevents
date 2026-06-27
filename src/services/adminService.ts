import { supabase } from '../lib/supabase';
import { getDerbisDeadlineInfo } from '../utils/derbis';

export interface UserFilters {
  role?: 'admin' | 'moderator' | 'alumni' | 'student' | 'all';
  status?: 'active' | 'inactive' | 'all';
  duesStatus?: 'paid' | 'pending' | 'not_paid' | 'overdue' | 'all';
  verificationStatus?: 'verified' | 'unverified' | 'all';
  derbisStatus?: 'all' | 'registered' | 'pending' | 'overdue' | 'urgent';
  memberType?: 'all' | 'legacy' | 'new';
  searchTerm?: string;
  year?: number;
  faculty?: string;
  department?: string;
  graduationYear?: number | 'all';
  registrationPeriod?: 'all' | 'week' | 'month';
  /** Sistem Kullanıcıları sekmesi — onboarding pipeline durumu */
  systemUserStatus?: SystemUserPipelineStatus;
}

export type SystemUserPipelineStatus =
  | 'all'
  | 'email_pending'
  | 'onboarding_pending'
  | 'rejected_reapply';

export function getSystemUserPipelineStatus(
  user: SystemUser
): Exclude<SystemUserPipelineStatus, 'all'> | null {
  if (user.alumni?.admin_approval_status === 'rejected') {
    return 'rejected_reapply';
  }
  if (!user.alumni && !user.is_verified) {
    return 'email_pending';
  }
  if (!user.alumni && user.is_verified) {
    return 'onboarding_pending';
  }
  return null;
}

export function matchesSystemUserPipelineFilter(
  user: SystemUser,
  filter?: SystemUserPipelineStatus
): boolean {
  const status = getSystemUserPipelineStatus(user);
  if (status === null) return false;
  if (!filter || filter === 'all') return true;
  return status === filter;
}

export interface PendingAlumniFilters {
  searchTerm?: string;
  profileCompletion?: 'all' | 'high' | 'low';
  applicationPeriod?: 'all' | 'week' | 'month';
  duesStatus?: 'all' | 'paid' | 'pending' | 'not_paid';
  hasReceipt?: 'all' | 'yes' | 'no';
}

export interface SystemUser {
  id: string;
  email: string;
  role: 'admin' | 'moderator' | 'alumni' | 'student';
  is_active: boolean;
  is_verified: boolean;
  last_login: string | null;
  created_at: string;
  alumni?: {
    id: string;
    first_name: string;
    last_name: string;
    member_id: string;
    membership_status?: string;
    admin_approval_status?: 'pending' | 'approved' | 'rejected' | 'under_review';
    admin_approval_date?: string | null;
    graduation_year?: number;
    department?: string;
    faculty?: string;
    is_legacy_member?: boolean;
    derbis_registered?: boolean;
    derbis_registered_at?: string | null;
    derbis_notes?: string | null;
  };
  duesStatus?: {
    currentYearStatus: 'paid' | 'pending' | 'not_paid';
    totalOwed: number;
    paidYears: number[];
    overdueYears: number[];
    lastPaymentDate: string | null;
    membershipStatusAffected: boolean;
    referenceNumber?: string | null;
    paymentMethod?: string | null;
    paymentNotes?: string | null;
  };
  /**
   * Kullanıcının aidat durumundan dolayı erişimi kısıtlı mı?
   * (gerçek `is_active` alanını EZMEK YERİNE ayrı bir bayrak olarak tutulur)
   */
  isDuesRestricted?: boolean;
  documents?: Array<{
    id: string;
    verification_status: 'pending' | 'verified' | 'rejected';
    document_type: string;
    document_name: string;
  }>;
}

export interface PendingAlumniAdmin {
  id: string;
  member_id: string;
  first_name: string;
  last_name: string;
  email: string;
  faculty: string;
  department: string;
  graduation_year: number;
  phone_number: string;
  created_at: string;
  profile_completion_percentage: number;
  tc_no?: string;
  birth_date?: string;
  current_job?: unknown;
  bio?: string;
  user_id: string;
  reference_member_ids?: string[] | string;
  nationality?: string;
  degree?: string;
  is_legacy_member?: boolean;
  derbis_registered?: boolean;
  derbis_registered_at?: string | null;
  derbis_notes?: string | null;
  admin_approval_status?: string;
  admin_approval_date?: string | null;
  documents?: Array<{
    id: string;
    document_type: 'membershipForm' | 'diplomaDocument';
    document_name: string;
    file_path?: string;
    file_size?: number;
    upload_date: string;
    verification_status: 'pending' | 'verified' | 'rejected';
  }>;
  reference_alumni?: {
    id: string;
    member_id: string;
    first_name: string;
    last_name: string;
    department: string;
    graduation_year: number;
    current_job?: unknown;
    profile_photo?: string;
    membership_status: string;
  };
  duesStatus?: {
    currentYearStatus: 'paid' | 'pending' | 'not_paid' | 'approved' | 'unpaid';
    totalOwed: number;
    overdueYears: number[];
    lastPaymentDate?: string;
  };
  receiptInfo?: {
    paymentId: string;
    receiptFilePath: string;
    paymentDate: string;
    amount: number;
    status: string;
  };
}

const DERBIS_SUMMARY_TTL_MS = 60_000;
const ONBOARDING_ALUMNI_IDS_TTL_MS = 60_000;

let derbisSummaryCache: {
  at: number;
  data: { registered: number; pending: number; urgent: number; overdue: number };
} | null = null;

let onboardingExcludedUserIdsCache: { at: number; ids: Set<string> } | null = null;

const ALUMNI_ADMIN_COLUMNS =
  'id, first_name, last_name, member_id, membership_status, admin_approval_status, admin_approval_date, graduation_year, department, faculty, is_legacy_member, derbis_registered, derbis_registered_at, derbis_notes, user_id, created_at';

/** Admin onay kuyruğunda gösterilecek durumlar */
const PENDING_APPROVAL_STATUSES = ['pending', 'under_review'] as const;

const PENDING_ALUMNI_SELECT = `
  id,
  member_id,
  first_name,
  last_name,
  faculty,
  department,
  graduation_year,
  phone_number,
  created_at,
  profile_completion_percentage,
  tc_no,
  birth_date,
  updated_at,
  onboarding_completed_at,
  current_job,
  bio,
  user_id,
  reference_member_ids,
  nationality,
  degree,
  is_legacy_member,
  derbis_registered,
  derbis_registered_at,
  derbis_notes,
  admin_approval_status,
  admin_approval_date
`;

const DUES_STATUS_COLUMNS =
  'user_id, dues_year, overall_status, payment_date, dues_amount, reference_number, payment_method, payment_notes';

function parseReferenceMemberIds(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        return JSON.parse(trimmed);
      } catch {
        const matches = trimmed.match(/['"]([^'"]+)['"]/g);
        if (matches) return matches.map((m) => m.replace(/['"]/g, ''));
      }
    }
    return trimmed.split(',').map((id) => id.trim()).filter(Boolean);
  }
  return [];
}

function chunkIds(ids: string[], size = 100): string[][] {
  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += size) {
    chunks.push(ids.slice(i, i + size));
  }
  return chunks;
}

async function fetchRowsByIn<T extends Record<string, unknown>>(
  table: string,
  column: string,
  ids: string[],
  select: string
): Promise<T[]> {
  if (ids.length === 0) return [];
  const rows: T[] = [];
  for (const chunk of chunkIds(ids)) {
    const { data, error } = await supabase.from(table).select(select).in(column, chunk);
    if (error) throw error;
    rows.push(...((data || []) as T[]));
  }
  return rows;
}

type PendingAlumniRow = {
  id: string;
  member_id: string;
  first_name: string;
  last_name: string;
  faculty: string;
  department: string;
  graduation_year: number;
  phone_number: string;
  created_at: string;
  profile_completion_percentage: number;
  tc_no?: string;
  birth_date?: string;
  current_job?: unknown;
  bio?: string;
  user_id: string;
  reference_member_ids?: string[] | string;
  nationality?: string;
  degree?: string;
};

function periodStartDate(period: 'week' | 'month'): string {
  const d = new Date();
  if (period === 'week') d.setDate(d.getDate() - 7);
  else d.setDate(d.getDate() - 30);
  return d.toISOString();
}

async function resolvePendingUserIdRestrictions(
  filters: PendingAlumniFilters,
  currentYear: number
): Promise<string[] | null | 'empty'> {
  const sets: string[][] = [];

  if (filters.duesStatus && filters.duesStatus !== 'all') {
    let duesQuery = supabase
      .from('user_dues_status')
      .select('user_id')
      .eq('dues_year', currentYear);

    switch (filters.duesStatus) {
      case 'paid':
        duesQuery = duesQuery.eq('overall_status', 'paid');
        break;
      case 'pending':
        duesQuery = duesQuery.eq('overall_status', 'pending');
        break;
      case 'not_paid':
        duesQuery = duesQuery.eq('overall_status', 'not_paid');
        break;
    }

    const { data, error } = await duesQuery;
    if (error) throw error;
    sets.push((data || []).map((r) => r.user_id as string));
  }

  if (filters.hasReceipt && filters.hasReceipt !== 'all') {
    const { data: receiptRows, error: receiptError } = await supabase
      .from('dues_payments')
      .select('user_id')
      .not('receipt_file_path', 'is', null);
    if (receiptError) throw receiptError;

    const withReceipt = [...new Set((receiptRows || []).map((r) => r.user_id as string))];

    if (filters.hasReceipt === 'yes') {
      sets.push(withReceipt);
    } else {
      const { data: pendingRows, error: pendingError } = await supabase
        .from('alumni')
        .select('user_id')
        .in('admin_approval_status', [...PENDING_APPROVAL_STATUSES]);
      if (pendingError) throw pendingError;
      const receiptSet = new Set(withReceipt);
      sets.push(
        (pendingRows || [])
          .map((r) => r.user_id as string)
          .filter((id) => id && !receiptSet.has(id))
      );
    }
  }

  if (sets.length === 0) return null;
  if (sets.some((s) => s.length === 0)) return 'empty';

  return sets.reduce((acc, cur) => {
    const set = new Set(cur);
    return acc.filter((id) => set.has(id));
  }, sets[0]);
}

async function enrichPendingAlumniBatch(
  alumniRows: PendingAlumniRow[],
  currentYear: number
): Promise<PendingAlumniAdmin[]> {
  if (!alumniRows.length) return [];

  const alumniIds = alumniRows.map((r) => r.id);
  const userIds = alumniRows.map((r) => r.user_id).filter(Boolean);
  const firstRefMemberIds = alumniRows
    .map((r) => parseReferenceMemberIds(r.reference_member_ids)[0])
    .filter(Boolean) as string[];

  const [documentsRows, duesRows, paymentRows, refAlumniRows, userEmailRows] = await Promise.all([
    fetchRowsByIn<{
      id: string;
      alumni_id: string;
      document_type: string;
      document_name: string;
      file_path?: string;
      file_size?: number;
      upload_date: string;
      verification_status: string;
    }>('application_documents', 'alumni_id', alumniIds, `
      id, alumni_id, document_type, document_name, file_path, file_size, upload_date, verification_status
    `),
    userIds.length
      ? supabase
          .from('user_dues_status')
          .select('user_id, overall_status, dues_amount, payment_date, dues_year')
          .in('user_id', userIds)
          .eq('dues_year', currentYear)
          .then(({ data, error }) => {
            if (error) throw error;
            return data || [];
          })
      : Promise.resolve([]),
    fetchRowsByIn<{
      id: string;
      user_id: string;
      receipt_file_path?: string;
      payment_date?: string;
      amount?: number;
      status?: string;
      created_at?: string;
    }>('dues_payments', 'user_id', userIds, 'id, user_id, receipt_file_path, payment_date, amount, status, created_at'),
    firstRefMemberIds.length
      ? supabase
          .from('alumni')
          .select('id, member_id, first_name, last_name, department, graduation_year, current_job, profile_photo, membership_status')
          .in('member_id', [...new Set(firstRefMemberIds)])
          .then(({ data, error }) => {
            if (error) throw error;
            return data || [];
          })
      : Promise.resolve([]),
    userIds.length
      ? fetchRowsByIn<{ id: string; email: string }>('users', 'id', userIds, 'id, email')
      : Promise.resolve([]),
  ]);

  const emailByUserId = new Map<string, string>();
  for (const row of userEmailRows) {
    if (row.email) emailByUserId.set(row.id, row.email);
  }

  const documentsByAlumni = new Map<string, PendingAlumniAdmin['documents']>();
  for (const doc of documentsRows) {
    const list = documentsByAlumni.get(doc.alumni_id) || [];
    list.push({
      id: doc.id,
      document_type: doc.document_type as 'membershipForm' | 'diplomaDocument',
      document_name: doc.document_name,
      file_path: doc.file_path,
      file_size: doc.file_size,
      upload_date: doc.upload_date,
      verification_status: doc.verification_status as 'pending' | 'verified' | 'rejected',
    });
    documentsByAlumni.set(doc.alumni_id, list);
  }

  const duesByUser = new Map<string, (typeof duesRows)[0]>();
  for (const row of duesRows) {
    duesByUser.set(row.user_id, row);
  }

  const latestPaymentByUser = new Map<string, (typeof paymentRows)[0]>();
  for (const row of paymentRows) {
    const existing = latestPaymentByUser.get(row.user_id);
    if (!existing || (row.created_at || '') > (existing.created_at || '')) {
      latestPaymentByUser.set(row.user_id, row);
    }
  }

  const refByMemberId = new Map<string, (typeof refAlumniRows)[0]>();
  for (const ref of refAlumniRows) {
    refByMemberId.set(ref.member_id, ref);
  }

  return alumniRows.map((alumni) => {
    const userEmail =
      emailByUserId.get(alumni.user_id) ||
      `${String(alumni.first_name).toLowerCase()}.${String(alumni.last_name).toLowerCase()}@alumni.edu`;

    const referenceMemberIds = parseReferenceMemberIds(alumni.reference_member_ids);
    const referenceAlumni = referenceMemberIds[0]
      ? refByMemberId.get(referenceMemberIds[0])
      : undefined;

    let documents = documentsByAlumni.get(alumni.id);
    if (!documents?.length) {
      documents = [
        {
          id: `${alumni.id}_membership`,
          document_type: 'membershipForm',
          document_name: 'Bilgi Mezun Üyelik Formu.pdf',
          file_size: 147000,
          upload_date: alumni.created_at,
          verification_status: 'pending',
        },
        {
          id: `${alumni.id}_diploma`,
          document_type: 'diplomaDocument',
          document_name: 'Mezuniyet_Belgesi.pdf',
          file_size: 250000,
          upload_date: alumni.created_at,
          verification_status: 'pending',
        },
      ];
    }

    const duesRow = alumni.user_id ? duesByUser.get(alumni.user_id) : undefined;
    const paymentRow = alumni.user_id ? latestPaymentByUser.get(alumni.user_id) : undefined;

    return {
      ...alumni,
      email: userEmail,
      reference_member_ids: referenceMemberIds,
      reference_alumni: referenceAlumni,
      documents,
        duesStatus: duesRow
          ? {
              currentYearStatus: (duesRow.overall_status || 'not_paid') as
                | 'paid'
                | 'pending'
                | 'not_paid',
              totalOwed: duesRow.dues_amount || 0,
              overdueYears: [],
              lastPaymentDate: duesRow.payment_date,
            }
          : undefined,
      receiptInfo:
        paymentRow?.receipt_file_path
          ? {
              paymentId: paymentRow.id,
              receiptFilePath: paymentRow.receipt_file_path,
              paymentDate: paymentRow.payment_date || '',
              amount: paymentRow.amount || 0,
              status: paymentRow.status || '',
            }
          : undefined,
    } as PendingAlumniAdmin;
  });
}

let duesPeriodCache: { year: number; period: Record<string, unknown> | null } | null = null;

async function getActiveDuesPeriod(year: number) {
  if (duesPeriodCache?.year === year) return duesPeriodCache.period;
  const { data, error } = await supabase
    .from('dues_periods')
    .select('*')
    .eq('year', year)
    .eq('is_active', true)
    .maybeSingle();
  if (error) console.warn('Error fetching dues period:', error);
  duesPeriodCache = { year, period: data };
  return data;
}

class AdminService {
  /**
   * Fetch all users with optional filtering
   * @deprecated N+1 sorgu kullanır — fetchAlumniUsers kullanın
   */
  async fetchAllUsers(filters: UserFilters = {}): Promise<SystemUser[]> {
    try {
      console.log('🔍 AdminService: Fetching all users with filters:', filters);
      console.log('🔍 Status filter value:', filters.status);
      
      // Build query with filters
      let query = supabase
        .from('users')
        .select(`
          id,
          email,
          role,
          is_active,
          is_verified,
          last_login,
          created_at
        `);

      // Apply role filter
      if (filters.role && filters.role !== 'all') {
        query = query.eq('role', filters.role);
      }

      // Note: Status filter will be applied after processing dues status
      // because dues status can change user active status

      // Apply search filter
      if (filters.searchTerm) {
        query = query.ilike('email', `%${filters.searchTerm}%`);
      }

      const { data: usersData, error: usersError } = await query
        .order('created_at', { ascending: false });

      if (usersError) {
        console.error('❌ Error fetching users from users table:', usersError);
        throw usersError;
      }

      if (!usersData || usersData.length === 0) {
        console.log('⚠️ No users found in users table');
        return [];
      }

      console.log(`📊 Found ${usersData.length} users from users table`);

      // Fetch alumni data for users with alumni role
      const usersWithAlumni: SystemUser[] = [];
      
      for (const user of usersData) {
        const userWithAlumni: SystemUser = {
          id: user.id,
          email: user.email,
          role: user.role,
          is_active: user.is_active,
          is_verified: user.is_verified,
          last_login: user.last_login,
          created_at: user.created_at,
        };

        // If user is an alumni, fetch their alumni data and dues status
        if (user.role === 'alumni') {
          try {
            // Fetch alumni profile data
              const { data: alumniData, error: alumniError } = await supabase
              .from('alumni')
              .select('id, first_name, last_name, member_id, membership_status, graduation_year, department, faculty, reference_member_ids, admin_approval_status')
              .eq('user_id', user.id)
              .maybeSingle();

            if (alumniData && !alumniError) {
              userWithAlumni.alumni = {
                id: alumniData.id,
                first_name: alumniData.first_name,
                last_name: alumniData.last_name,
                member_id: alumniData.member_id,
                membership_status: alumniData.membership_status,
                admin_approval_status: alumniData.admin_approval_status,
                graduation_year: alumniData.graduation_year,
                department: alumniData.department,
                faculty: alumniData.faculty,
              };

              // ⚠️ IMPORTANT: Override is_active based on admin approval status
              // A user should NOT be considered active if admin hasn't approved them yet
              if (alumniData.admin_approval_status !== 'approved') {
                console.log(`⚠️ User ${user.email} is_active overridden to false due to admin_approval_status: ${alumniData.admin_approval_status}`);
                userWithAlumni.is_active = false;
              }

              // Fetch dues status
              try {
                const duesStatus = await this.fetchUserDuesStatus(user.id, filters.year);
                userWithAlumni.duesStatus = duesStatus;
                
                // Update user status based on dues status
                if (duesStatus) {
                  // Kullanıcı pasif olmalı eğer:
                  // 1. Current year ödenmedi veya
                  // 2. Current year beklemede veya  
                  // 3. Geçmiş yıl gecikmeleri var
                  const shouldBeInactive = 
                    duesStatus.currentYearStatus === 'not_paid' || 
                    duesStatus.currentYearStatus === 'pending' ||
                    duesStatus.overdueYears.length > 0;
                  
                  if (shouldBeInactive && userWithAlumni.is_active) {
                    console.log(`⚠️ User ${user.email} should be inactive due to dues status: ${duesStatus.currentYearStatus}`);
                    userWithAlumni.is_active = false;
                  }
                }
              } catch (duesError) {
                console.warn(`⚠️ Could not fetch dues status for user ${user.id}:`, duesError);
              }
            }
          } catch (error) {
            console.warn(`⚠️ Could not fetch alumni data for user ${user.id}:`, error);
          }
        }

        // Apply dues status filter if specified
        if (filters.duesStatus && filters.duesStatus !== 'all' && userWithAlumni.duesStatus) {
          const duesStatus = userWithAlumni.duesStatus;
          
          switch (filters.duesStatus) {
            case 'paid':
              if (duesStatus.currentYearStatus !== 'paid') continue;
              break;
            case 'pending':
              if (duesStatus.currentYearStatus !== 'pending') continue;
              break;
            case 'not_paid':
              if (duesStatus.currentYearStatus !== 'not_paid') continue;
              break;
            case 'overdue':
              if (duesStatus.overdueYears.length === 0) continue;
              break;
          }
        }

        usersWithAlumni.push(userWithAlumni);
      }

      console.log(`✅ AdminService: Successfully processed ${usersWithAlumni.length} users`);
      
      // Apply filters after processing all user data
      let filteredUsers = usersWithAlumni;
      
      // Apply status filter (after dues processing which may change is_active)
      if (filters.status && filters.status !== 'all') {
        const isActive = filters.status === 'active';
        console.log(`🔍 Status filter: ${filters.status} → is_active = ${isActive}`);
        filteredUsers = filteredUsers.filter(user => user.is_active === isActive);
        console.log(`📊 After status filter: ${filteredUsers.length} users`);
      }
      
      // Apply dues status filter
      if (filters.duesStatus && filters.duesStatus !== 'all') {
        filteredUsers = filteredUsers.filter(user => {
          if (!user.duesStatus) return filters.duesStatus === 'not_paid';
          
          switch (filters.duesStatus) {
            case 'paid':
              return user.duesStatus.currentYearStatus === 'paid';
            case 'pending':
              return user.duesStatus.currentYearStatus === 'pending';
            case 'not_paid':
              return user.duesStatus.currentYearStatus === 'not_paid' || user.duesStatus.overdueYears.length > 0;
            default:
              return true;
          }
        });
        console.log(`📊 After dues filter: ${filteredUsers.length} users`);
      }
      
      console.log(`📊 Final filtered users: ${filteredUsers.length} users`);
      return filteredUsers;
    } catch (error: any) {
      console.error('💥 AdminService: Error in fetchAllUsers:', {
        message: error?.message,
        details: error?.details,
        hint: error?.hint,
        code: error?.code,
      });
      throw new Error(`Kullanıcılar alınırken hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    }
  }

  /**
   * Update a user's role using direct table access (requires admin role)
   */
  async updateUserRole(userId: string, newRole: string): Promise<void> {
    try {
      console.log(`🔄 AdminService: Updating user ${userId} role to ${newRole}...`);
      
      // Check dues status if assigning moderator role
      if (newRole === 'moderator') {
        console.log('🔍 Checking dues status for moderator role assignment...');
        
        const duesStatus = await this.fetchUserDuesStatus(userId);
        if (!duesStatus || duesStatus.currentYearStatus !== 'paid') {
          throw new Error('Moderatör rolü atayabilmek için kullanıcının aidat ödemesi güncel olmalıdır. Kullanıcının aidat durumu: ' + 
            (duesStatus?.currentYearStatus === 'pending' ? 'Beklemede' : 
             duesStatus?.currentYearStatus === 'not_paid' ? 'Ödenmedi' : 'Bilinmiyor'));
        }
        
        if (duesStatus.overdueYears.length > 0) {
          throw new Error(`Moderatör rolü atayabilmek için kullanıcının geçmiş yıl borçları olmamalıdır. Gecikmiş yıllar: ${duesStatus.overdueYears.join(', ')}`);
        }
        
        console.log('✅ Dues status check passed for moderator role');
      }
      
      const { data, error } = await supabase
        .from('users')
        .update({
          role: newRole,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId)
        .select();

      if (error) {
        console.error('❌ Error updating user role:', error);
        throw error;
      }

      if (!data || data.length === 0) {
        throw new Error('Kullanıcı rolü güncellenemedi. Kullanıcı bulunamadı veya yetkiniz yok.');
      }

      console.log(`✅ AdminService: Successfully updated user ${userId} role to ${newRole}`);
    } catch (error: any) {
      console.error('💥 AdminService: Error in updateUserRole:', {
        message: error?.message,
        details: error?.details,
        hint: error?.hint,
        code: error?.code,
      });
      throw new Error(`Kullanıcı rolü güncellenirken hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    }
  }

  /**
   * Toggle a user's active status using direct table access (requires admin role)
   */
  async toggleUserStatus(userId: string, newStatus: boolean): Promise<void> {
    try {
      console.log(`🔄 AdminService: Toggling user ${userId} status to ${newStatus}...`);
      
      const { data, error } = await supabase
        .from('users')
        .update({
          is_active: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId)
        .select();

      if (error) {
        console.error('❌ Error updating user status:', error);
        throw error;
      }

      if (!data || data.length === 0) {
        throw new Error('Kullanıcı durumu güncellenemedi. Kullanıcı bulunamadı veya yetkiniz yok.');
      }

      console.log(`✅ AdminService: Successfully toggled user ${userId} status to ${newStatus}`);
    } catch (error: any) {
      console.error('💥 AdminService: Error in toggleUserStatus:', {
        message: error?.message,
        details: error?.details,
        hint: error?.hint,
        code: error?.code,
      });
      throw new Error(`Kullanıcı durumu güncellenirken hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    }
  }

  /**
   * DERBİS kayıt durumunu günceller ve `application_timeline` tablosuna iz kaydı bırakır.
   *
   * @param alumniId   alumni.id (users.id değil!)
   * @param registered true → kayıt yapıldı, false → kayıt sıfırlandı
   * @param notes      Opsiyonel admin notu
   */
  async updateDerbisStatus(
    alumniId: string,
    registered: boolean,
    notes?: string
  ): Promise<void> {
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();

      // Önce mevcut alumni durumunu çek (timeline öncesi/sonrası snapshot için)
      const { data: previous, error: prevError } = await supabase
        .from('alumni')
        .select('derbis_registered, derbis_registered_at, derbis_notes, user_id, first_name, last_name')
        .eq('id', alumniId)
        .maybeSingle();

      if (prevError || !previous) {
        throw new Error('Mezun kaydı bulunamadı');
      }

      const updatePayload: Record<string, unknown> = {
        derbis_registered: registered,
        updated_at: new Date().toISOString(),
      };

      if (registered) {
        // Kayıt yapıldıysa tarihi yoksa şu anı yaz, varsa koru
        updatePayload.derbis_registered_at = previous.derbis_registered_at || new Date().toISOString();
      } else {
        // Kayıt sıfırlandıysa tarihi temizle
        updatePayload.derbis_registered_at = null;
      }

      if (typeof notes === 'string') {
        updatePayload.derbis_notes = notes.trim() === '' ? null : notes.trim();
      }

      const { error: updateError } = await supabase
        .from('alumni')
        .update(updatePayload)
        .eq('id', alumniId);

      if (updateError) throw updateError;

      // İz takibi: application_timeline'a olay kaydı düş
      try {
        await supabase.from('application_timeline').insert({
          alumni_id: alumniId,
          event_type: registered ? 'derbis_registered' : 'derbis_unregistered',
          event_description: registered
            ? 'DERBİS kaydı yapıldı olarak işaretlendi'
            : 'DERBİS kaydı yapılmadı olarak güncellendi',
          event_data: {
            previous: {
              derbis_registered: previous.derbis_registered,
              derbis_registered_at: previous.derbis_registered_at,
              derbis_notes: previous.derbis_notes,
            },
            next: {
              derbis_registered: registered,
              derbis_registered_at: updatePayload.derbis_registered_at,
              derbis_notes: updatePayload.derbis_notes ?? previous.derbis_notes,
            },
          },
          performed_by: authUser?.id ?? null,
        });
      } catch (timelineError) {
        // Timeline kaydı zorunlu değil — fail edersek de update başarılı sayılır
        console.warn('⚠️ DERBİS timeline kaydı eklenemedi:', timelineError);
      }

      console.log(`✅ AdminService: DERBİS durumu güncellendi (${alumniId} → ${registered})`);
    } catch (error: any) {
      console.error('💥 AdminService: Error in updateDerbisStatus:', error);
      throw new Error(`DERBİS durumu güncellenirken hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    }
  }

  /**
   * Admin panelinin üst metrik kartı için DERBİS özet sayıları.
   * 60 saniye session cache kullanır.
   */
  async getDerbisSummary(forceRefresh = false): Promise<{
    registered: number;
    pending: number;
    urgent: number;
    overdue: number;
  }> {
    const now = Date.now();
    if (!forceRefresh && derbisSummaryCache && now - derbisSummaryCache.at < DERBIS_SUMMARY_TTL_MS) {
      return derbisSummaryCache.data;
    }

    try {
      const { data: rpcRows, error: rpcError } = await supabase.rpc('get_derbis_summary');

      if (!rpcError && rpcRows?.length) {
        const row = rpcRows[0] as {
          registered?: number | string;
          pending?: number | string;
          urgent?: number | string;
          overdue?: number | string;
        };
        const result = {
          registered: Number(row.registered) || 0,
          pending: Number(row.pending) || 0,
          urgent: Number(row.urgent) || 0,
          overdue: Number(row.overdue) || 0,
        };
        derbisSummaryCache = { at: now, data: result };
        return result;
      }

      const { data, error } = await supabase
        .from('alumni')
        .select('admin_approval_status, admin_approval_date, derbis_registered, is_legacy_member')
        .eq('admin_approval_status', 'approved');

      if (error) throw error;

      let registered = 0;
      let pending = 0;
      let urgent = 0;
      let overdue = 0;

      for (const row of data ?? []) {
        const info = getDerbisDeadlineInfo(row as Parameters<typeof getDerbisDeadlineInfo>[0]);
        if (info.registered) {
          registered += 1;
          continue;
        }
        if (!info.applicable) continue;
        if (info.isOverdue) overdue += 1;
        else if (info.isUrgent) urgent += 1;
        else pending += 1;
      }

      const result = { registered, pending, urgent, overdue };
      derbisSummaryCache = { at: now, data: result };
      return result;
    } catch (error: unknown) {
      console.error('AdminService: Error in getDerbisSummary:', error);
      return { registered: 0, pending: 0, urgent: 0, overdue: 0 };
    }
  }

  /**
   * Onay bekleyen mezunları batch sorgularla yükler (N+1 yok).
   */
  async fetchPendingAlumniForAdmin(
    page = 0,
    pageSize = 50,
    filters: PendingAlumniFilters = {}
  ): Promise<{ items: PendingAlumniAdmin[]; totalCount: number }> {
    const currentYear = new Date().getFullYear();

    const userIdRestriction = await resolvePendingUserIdRestrictions(filters, currentYear);
    if (userIdRestriction === 'empty') {
      return { items: [], totalCount: 0 };
    }

    let query = supabase
      .from('alumni')
      .select(PENDING_ALUMNI_SELECT, { count: 'exact' })
      .in('admin_approval_status', [...PENDING_APPROVAL_STATUSES])
      .order('updated_at', { ascending: false });

    if (userIdRestriction?.length) {
      query = query.in('user_id', userIdRestriction);
    }

    if (filters.profileCompletion === 'high') {
      query = query.gte('profile_completion_percentage', 80);
    } else if (filters.profileCompletion === 'low') {
      query = query.lt('profile_completion_percentage', 50);
    }

    if (filters.applicationPeriod === 'week') {
      query = query.gte('created_at', periodStartDate('week'));
    } else if (filters.applicationPeriod === 'month') {
      query = query.gte('created_at', periodStartDate('month'));
    }

    const term = filters.searchTerm?.trim();
    if (term) {
      const safeTerm = term.replace(/[,()]/g, '');
      if (safeTerm.includes('@')) {
        const { data: emailUsers, error: emailError } = await supabase
          .from('users')
          .select('id')
          .ilike('email', `%${safeTerm}%`);
        if (emailError) throw emailError;
        const userIds = (emailUsers || []).map((u) => u.id);
        if (!userIds.length) return { items: [], totalCount: 0 };
        query = query.in('user_id', userIds);
      } else {
        query = query.or(
          `first_name.ilike.%${safeTerm}%,last_name.ilike.%${safeTerm}%,member_id.ilike.%${safeTerm}%,reference_member_ids.ilike.%${safeTerm}%,faculty.ilike.%${safeTerm}%,department.ilike.%${safeTerm}%`
        );
      }
    }

    const from = page * pageSize;
    const to = from + pageSize - 1;
    const { data: alumniRows, error: alumniError, count } = await query.range(from, to);

    if (alumniError) throw alumniError;
    if (!alumniRows?.length) return { items: [], totalCount: count ?? 0 };

    try {
      const items = await enrichPendingAlumniBatch(alumniRows as PendingAlumniRow[], currentYear);
      return { items, totalCount: count ?? 0 };
    } catch (enrichError) {
      console.error('AdminService: enrichPendingAlumniBatch failed:', enrichError);
      // Ana kayıtlar geldi — enrichment hatasında yine de listeyi göster
      return {
        items: (alumniRows as PendingAlumniRow[]).map((row) => ({
          ...row,
          email: `${String(row.first_name).toLowerCase()}.${String(row.last_name).toLowerCase()}@alumni.edu`,
          reference_member_ids: parseReferenceMemberIds(row.reference_member_ids),
        })) as PendingAlumniAdmin[],
        totalCount: count ?? 0,
      };
    }
  }

  /** Tek mezun başvuru detayı (modal yenileme için). */
  async fetchPendingAlumniDetail(alumniId: string): Promise<PendingAlumniAdmin | null> {
    const currentYear = new Date().getFullYear();
    const { data, error } = await supabase
      .from('alumni')
      .select(PENDING_ALUMNI_SELECT)
      .eq('id', alumniId)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    try {
      const items = await enrichPendingAlumniBatch([data as PendingAlumniRow], currentYear);
      return items[0] ?? null;
    } catch (enrichError) {
      console.error('AdminService: fetchPendingAlumniDetail enrich failed:', enrichError);
      const row = data as PendingAlumniRow;
      return {
        ...row,
        email: `${String(row.first_name).toLowerCase()}.${String(row.last_name).toLowerCase()}@alumni.edu`,
        reference_member_ids: parseReferenceMemberIds(row.reference_member_ids),
      } as PendingAlumniAdmin;
    }
  }

  /** @deprecated N+1 sorgu kullanır — fetchAlumniUsers kullanın */
  private async fetchUserDuesStatus(userId: string, year?: number): Promise<SystemUser['duesStatus']> {
    try {
      const currentYear = year || new Date().getFullYear();
      const currentPeriod = await getActiveDuesPeriod(currentYear);

      const { data: duesData, error: duesError } = await supabase
        .from('user_dues_status')
        .select('*')
        .eq('user_id', userId)
        .order('dues_year', { ascending: false });

      if (duesError) {
        console.warn('Error fetching dues data:', duesError);
        return undefined;
      }

      if (!duesData || duesData.length === 0) {
        return {
          currentYearStatus: 'not_paid',
          totalOwed: 0,
          paidYears: [],
          overdueYears: [],
          lastPaymentDate: null,
          membershipStatusAffected: false,
        };
      }

      const paidYears: number[] = [];
      const overdueYears: number[] = [];
      let totalOwed = 0;
      let lastPaymentDate: string | null = null;
      let currentYearStatus: 'paid' | 'pending' | 'not_paid' = 'not_paid';

      const currentYearPayment = duesData.find((dues) => dues.dues_year === currentYear);

      if (currentYearPayment) {
        switch (currentYearPayment.overall_status) {
          case 'paid':
            currentYearStatus = 'paid';
            break;
          case 'pending':
            currentYearStatus = 'pending';
            break;
          default:
            currentYearStatus = 'not_paid';
            break;
        }
      } else if (currentPeriod) {
        currentYearStatus = 'not_paid';
      }

      duesData.forEach((dues) => {
        if (dues.overall_status === 'paid') {
          paidYears.push(dues.dues_year);
          if (dues.payment_date && (!lastPaymentDate || dues.payment_date > lastPaymentDate)) {
            lastPaymentDate = dues.payment_date;
          }
        } else if (dues.overall_status === 'not_paid') {
          if (dues.dues_year < currentYear) {
            overdueYears.push(dues.dues_year);
            totalOwed += dues.dues_amount || 0;
          }
        }
      });

      const previousYearOverdue = overdueYears.includes(currentYear - 1);
      const multipleYearsOverdue = overdueYears.length >= 2;
      const currentYearNotPaid = currentYearStatus === 'not_paid';
      const membershipStatusAffected = multipleYearsOverdue || (currentYearNotPaid && previousYearOverdue);

      return {
        currentYearStatus,
        totalOwed,
        paidYears: paidYears.sort((a, b) => b - a),
        overdueYears: overdueYears.sort((a, b) => a - b),
        lastPaymentDate,
        membershipStatusAffected,
        referenceNumber: currentYearPayment?.reference_number || null,
        paymentMethod: currentYearPayment?.payment_method || null,
        paymentNotes: currentYearPayment?.payment_notes || null,
      };
    } catch (error: unknown) {
      console.error('Error fetching user dues status:', error);
      return undefined;
    }
  }

  /** @deprecated N+1 sorgu kullanır — fetchAlumniUsers kullanın */
  async fetchUsersWithFilters(filters: {
    role?: string;
    status?: string;
    duesStatus?: string;
    membershipStatus?: string;
    searchTerm?: string;
    graduationYear?: number;
    department?: string;
  }): Promise<SystemUser[]> {
    try {
      console.log('🔍 AdminService: Fetching users with filters:', filters);
      
      // Start with base query
      let query = supabase
        .from('users')
        .select(`
          id,
          email,
          role,
          is_active,
          is_verified,
          last_login,
          created_at
        `);

      // Apply role filter
      if (filters.role && filters.role !== 'all') {
        query = query.eq('role', filters.role);
      }

      // Apply status filter
      if (filters.status && filters.status !== 'all') {
        if (filters.status === 'active') {
          query = query.eq('is_active', true);
        } else if (filters.status === 'inactive') {
          query = query.eq('is_active', false);
        }
      }

      // Apply search term
      if (filters.searchTerm) {
        query = query.ilike('email', `%${filters.searchTerm}%`);
      }

      query = query.order('created_at', { ascending: false });

      const { data: usersData, error: usersError } = await query;

      if (usersError) {
        throw usersError;
      }

      if (!usersData || usersData.length === 0) {
        console.log('⚠️ No users found in database');
        return [];
      }

      console.log(`📊 Found ${usersData.length} users from database before processing`);

      // Process users and apply additional filters
      const processedUsers: SystemUser[] = [];
      
      for (const user of usersData) {
        const userWithData: SystemUser = {
          id: user.id,
          email: user.email,
          role: user.role,
          is_active: user.is_active,
          is_verified: user.is_verified,
          last_login: user.last_login,
          created_at: user.created_at,
        };

        let shouldIncludeUser = true;

        // Fetch alumni data if needed
        if (user.role === 'alumni') {
          try {
            const { data: alumniData } = await supabase
              .from('alumni')
              .select('id, first_name, last_name, member_id, membership_status, graduation_year, department, faculty, admin_approval_status')
              .eq('user_id', user.id)
              .maybeSingle();

            if (alumniData) {
              console.log(`📊 fetchAlumniUsers - Alumni data for ${user.email}:`, {
                member_id: alumniData.member_id,
                admin_approval_status: alumniData.admin_approval_status,
                raw_alumni_data: alumniData
              });

              userWithData.alumni = {
                id: alumniData.id,
                first_name: alumniData.first_name,
                last_name: alumniData.last_name,
                member_id: alumniData.member_id,
                membership_status: alumniData.membership_status,
                admin_approval_status: alumniData.admin_approval_status,
                graduation_year: alumniData.graduation_year,
                department: alumniData.department,
                faculty: alumniData.faculty,
              };

              console.log(`✅ fetchAlumniUsers - userWithData.alumni set:`, userWithData.alumni);

              // ⚠️ IMPORTANT: Override is_active based on admin approval status
              // A user should NOT be considered active if admin hasn't approved them yet
              if (alumniData.admin_approval_status !== 'approved') {
                console.log(`⚠️ User ${user.email} is_active overridden to false due to admin_approval_status: ${alumniData.admin_approval_status}`);
                userWithData.is_active = false;
              }

              // Apply alumni-specific filters
              if (filters.graduationYear && alumniData.graduation_year !== filters.graduationYear) {
                shouldIncludeUser = false;
              }

              if (shouldIncludeUser && filters.department && filters.department !== 'all' && alumniData.department !== filters.department) {
                shouldIncludeUser = false;
              }

              if (shouldIncludeUser && filters.membershipStatus && filters.membershipStatus !== 'all' && alumniData.membership_status !== filters.membershipStatus) {
                shouldIncludeUser = false;
              }

              // Apply search to alumni name as well
              if (shouldIncludeUser && filters.searchTerm) {
                const searchLower = filters.searchTerm.toLowerCase();
                const fullName = `${alumniData.first_name} ${alumniData.last_name}`.toLowerCase();
                const memberIdMatch = alumniData.member_id?.toLowerCase().includes(searchLower);
                const emailMatch = user.email.toLowerCase().includes(searchLower);
                
                if (!fullName.includes(searchLower) && !memberIdMatch && !emailMatch) {
                  shouldIncludeUser = false;
                }
              }

              // Fetch dues status
              const duesStatus = await this.fetchUserDuesStatus(user.id);
              userWithData.duesStatus = duesStatus;

              // Apply dues status filter
              if (shouldIncludeUser && filters.duesStatus && filters.duesStatus !== 'all') {
                if (!duesStatus) {
                  shouldIncludeUser = false;
                } else {
                  switch (filters.duesStatus) {
                    case 'paid':
                      if (duesStatus.currentYearStatus !== 'paid') shouldIncludeUser = false;
                      break;
                    case 'pending':
                      if (duesStatus.currentYearStatus !== 'pending') shouldIncludeUser = false;
                      break;
                    case 'not_paid':
                      if (duesStatus.currentYearStatus !== 'not_paid') shouldIncludeUser = false;
                      break;
                    case 'overdue':
                      if (duesStatus.overdueYears.length === 0) shouldIncludeUser = false;
                      break;
                    case 'membership_affected':
                      if (!duesStatus.membershipStatusAffected) shouldIncludeUser = false;
                      break;
                  }
                }
              }
            } else {
              // Alumni user but no alumni data found
              console.warn(`⚠️ Alumni user ${user.id} has no alumni profile data`);
            }
          } catch (error) {
            console.warn(`⚠️ Could not fetch alumni data for user ${user.id}:`, error);
          }
        } else {
          // Non-alumni users - apply basic search filter
          if (filters.searchTerm) {
            const searchLower = filters.searchTerm.toLowerCase();
            const emailMatch = user.email.toLowerCase().includes(searchLower);
            if (!emailMatch) {
              shouldIncludeUser = false;
            }
          }
        }

        if (shouldIncludeUser) {
          processedUsers.push(userWithData);
        }
      }

      console.log(`✅ AdminService: Successfully processed ${processedUsers.length} filtered users`);
      return processedUsers;
    } catch (error: any) {
      console.error('💥 AdminService: Error in fetchUsersWithFilters:', error);
      throw new Error(`Kullanıcılar filtrelenirken hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    }
  }

  /**
   * Dashboard kuyruğundaki (approved / pending / under_review) kullanıcılar —
   * Sistem Kullanıcıları listesinde gösterilmez.
   */
  private async getCachedExcludedSystemUserIds(): Promise<Set<string>> {
    const now = Date.now();
    if (
      onboardingExcludedUserIdsCache &&
      now - onboardingExcludedUserIdsCache.at < ONBOARDING_ALUMNI_IDS_TTL_MS
    ) {
      return onboardingExcludedUserIdsCache.ids;
    }

    const ids: string[] = [];
    let alumniPage = 0;
    const pageSize = 1000;
    while (true) {
      const { data, error } = await supabase
        .from('alumni')
        .select('user_id')
        .in('admin_approval_status', ['approved', 'pending', 'under_review'])
        .range(alumniPage * pageSize, (alumniPage + 1) * pageSize - 1);
      if (error) throw error;
      if (!data?.length) break;
      ids.push(...data.map((a) => a.user_id));
      if (data.length < pageSize) break;
      alumniPage++;
    }

    const set = new Set(ids);
    onboardingExcludedUserIdsCache = { at: now, ids: set };
    return set;
  }

  /** Sistem Kullanıcıları: alumni yok veya yalnızca rejected. */
  private filterSystemUsersPipeline(
    users: SystemUser[],
    pipelineFilter?: SystemUserPipelineStatus
  ): SystemUser[] {
    return users.filter((user) => matchesSystemUserPipelineFilter(user, pipelineFilter));
  }

  private async enrichOnboardingUsersBatch(users: SystemUser[]): Promise<SystemUser[]> {
    if (!users.length) return users;

    const userIds = users.map((u) => u.id);
    const { data: alumniRows, error } = await supabase
      .from('alumni')
      .select(
        'id, user_id, first_name, last_name, member_id, membership_status, admin_approval_status, admin_approval_date, updated_at'
      )
      .in('user_id', userIds)
      .order('created_at', { ascending: false });

    if (error) throw error;

    const latestByUserId = new Map<string, (typeof alumniRows)[number]>();
    for (const row of alumniRows || []) {
      if (!latestByUserId.has(row.user_id)) {
        latestByUserId.set(row.user_id, row);
      }
    }

    return users.map((user) => {
      const alumni = latestByUserId.get(user.id);
      if (!alumni) return user;

      return {
        ...user,
        is_active: alumni.admin_approval_status === 'approved' ? user.is_active : false,
        alumni: {
          id: alumni.id,
          first_name: alumni.first_name,
          last_name: alumni.last_name,
          member_id: alumni.member_id,
          membership_status: alumni.membership_status,
          admin_approval_status: alumni.admin_approval_status,
          admin_approval_date: alumni.admin_approval_date,
        },
      };
    });
  }

  /**
   * Onboarding kullanıcıları — RPC varsa tek sorgu, yoksa cache'li alumni filtresi + sayfalama.
   */
  async fetchOnboardingUsers(
    filters: UserFilters = {},
    page = 0,
    pageSize = 50
  ): Promise<{ users: SystemUser[]; totalCount: number; countApproximate?: boolean }> {
    try {
      const roleParam = filters.role && filters.role !== 'all' ? filters.role : null;
      const searchParam = filters.searchTerm?.trim() || null;

      const isActiveParam =
        filters.status === 'active' ? true : filters.status === 'inactive' ? false : null;
      const isVerifiedParam =
        filters.verificationStatus === 'verified'
          ? true
          : filters.verificationStatus === 'unverified'
            ? false
            : null;

      let createdSince: string | null = null;
      if (filters.registrationPeriod === 'week') {
        createdSince = periodStartDate('week');
      } else if (filters.registrationPeriod === 'month') {
        createdSince = periodStartDate('month');
      }

      const pipelineStatusParam =
        filters.systemUserStatus && filters.systemUserStatus !== 'all'
          ? filters.systemUserStatus
          : null;

      const { data: rpcRows, error: rpcError } = await supabase.rpc('get_onboarding_users', {
        p_search: searchParam,
        p_role: roleParam,
        p_is_active: isActiveParam,
        p_is_verified: isVerifiedParam,
        p_created_since: createdSince,
        p_pipeline_status: pipelineStatusParam,
        p_limit: pageSize,
        p_offset: page * pageSize,
      });

      if (!rpcError && Array.isArray(rpcRows)) {
        const baseUsers: SystemUser[] = rpcRows.map((user: Record<string, unknown>) => ({
          id: user.id as string,
          email: user.email as string,
          role: user.role as SystemUser['role'],
          is_active: user.is_active as boolean,
          is_verified: user.is_verified as boolean,
          last_login: user.last_login as string | null,
          created_at: user.created_at as string,
        }));

        const users = this.filterSystemUsersPipeline(
          await this.enrichOnboardingUsersBatch(baseUsers),
          filters.systemUserStatus
        );

        const { data: countVal } = await supabase.rpc('count_onboarding_users', {
          p_search: searchParam,
          p_role: roleParam,
          p_is_active: isActiveParam,
          p_is_verified: isVerifiedParam,
          p_created_since: createdSince,
          p_pipeline_status: pipelineStatusParam,
        });

        return { users, totalCount: Number(countVal) || users.length };
      }

      const excludedSystemUserIds = await this.getCachedExcludedSystemUserIds();
      const collected: SystemUser[] = [];
      let usersPage = 0;
      const scanPageSize = 200;
      const targetStart = page * pageSize;
      let matchedCount = 0;

      while (collected.length < pageSize) {
        let query = supabase
          .from('users')
          .select('id, email, role, is_active, is_verified, last_login, created_at')
          .order('created_at', { ascending: false })
          .range(usersPage * scanPageSize, (usersPage + 1) * scanPageSize - 1);

        if (roleParam) query = query.eq('role', roleParam);
        if (searchParam) query = query.ilike('email', `%${searchParam}%`);

        const { data, error } = await query;
        if (error) throw error;
        if (!data?.length) break;

        const candidates: SystemUser[] = [];
        for (const user of data) {
          if (excludedSystemUserIds.has(user.id)) continue;
          if (filters.status === 'active' && !user.is_active) continue;
          if (filters.status === 'inactive' && user.is_active) continue;
          if (filters.verificationStatus === 'verified' && !user.is_verified) continue;
          if (filters.verificationStatus === 'unverified' && user.is_verified) continue;
          if (createdSince && user.created_at < createdSince) continue;

          candidates.push({
            id: user.id,
            email: user.email,
            role: user.role,
            is_active: user.is_active,
            is_verified: user.is_verified,
            last_login: user.last_login,
            created_at: user.created_at,
          });
        }

        const enrichedCandidates = this.filterSystemUsersPipeline(
          await this.enrichOnboardingUsersBatch(candidates),
          filters.systemUserStatus
        );

        for (const user of enrichedCandidates) {
          if (matchedCount >= targetStart && collected.length < pageSize) {
            collected.push(user);
          }
          matchedCount++;
        }

        if (data.length < scanPageSize) break;
        usersPage++;
      }

      return { users: collected, totalCount: matchedCount, countApproximate: true };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Bilinmeyen hata';
      throw new Error(`Onboarding kullanıcıları yüklenirken hata oluştu: ${message}`);
    }
  }

  /** @deprecated fetchOnboardingUsers(filters, page, pageSize) kullanın */
  async fetchOnboardingUsersLegacy(filters: UserFilters = {}): Promise<SystemUser[]> {
    const { users } = await this.fetchOnboardingUsers(filters, 0, 10000);
    return users;
  }

  /**
   * Fetch approved alumni users with pagination + SERVER-SIDE filters.
   *
   * Tüm filtreler server-side uygulandığı için `count` ve `pagination` doğru
   * çalışır. Email/dues/DERBİS gibi yardımcı tablolardan beslenmesi gereken
   * filtreler önce ID seti olarak çekilir, sonra ana sorguya `.in()` olarak
   * eklenir.
   */
  async fetchAlumniUsers(
    filters: UserFilters = {},
    page: number = 0,
    pageSize: number = 25
  ): Promise<{ users: SystemUser[]; totalCount: number }> {
    try {
      const currentYear = filters.year || new Date().getFullYear();
      const from = page * pageSize;
      const to = from + pageSize - 1;

      // Aidat filtresi aktifse önce view üzerinde sayfala (1000+ user_id .in() URL limitini aşmamak için)
      let duesPageUserIds: string[] | null = null;
      let totalCount = 0;

      if (filters.duesStatus && filters.duesStatus !== 'all') {
        let duesQuery = supabase
          .from('user_dues_status')
          .select('user_id', { count: 'exact' });

        if (filters.duesStatus === 'overdue') {
          duesQuery = duesQuery
            .eq('overall_status', 'not_paid')
            .lt('dues_year', currentYear);
        } else {
          duesQuery = duesQuery.eq('dues_year', currentYear);
          switch (filters.duesStatus) {
            case 'paid':
              duesQuery = duesQuery.eq('overall_status', 'paid');
              break;
            case 'pending':
              duesQuery = duesQuery.eq('overall_status', 'pending');
              break;
            case 'not_paid':
              duesQuery = duesQuery.eq('overall_status', 'not_paid');
              break;
          }
        }

        const { data: duesPage, error: duesError, count } = await duesQuery
          .order('user_id')
          .range(from, to);

        if (duesError) throw duesError;
        totalCount = count ?? 0;
        duesPageUserIds = [...new Set((duesPage || []).map((d) => d.user_id))];

        if (!duesPageUserIds.length) {
          return { users: [], totalCount };
        }
      }

      let query = supabase
        .from('alumni')
        .select(
          `
          ${ALUMNI_ADMIN_COLUMNS},
          users!inner(
            id,
            email,
            role,
            is_active,
            is_verified,
            last_login,
            created_at
          )
        `,
          { count: duesPageUserIds ? undefined : 'exact' }
        )
        .eq('admin_approval_status', 'approved');

      if (duesPageUserIds) {
        query = query.in('user_id', duesPageUserIds);
      }

      // Kullanıcı alanları — join üzerinden filtrele (binlerce ID .in() kullanma)
      if (filters.role && filters.role !== 'all') {
        query = query.eq('users.role', filters.role);
      }
      if (filters.status && filters.status !== 'all') {
        query = query.eq('users.is_active', filters.status === 'active');
      }
      if (filters.verificationStatus && filters.verificationStatus !== 'all') {
        query = query.eq('users.is_verified', filters.verificationStatus === 'verified');
      }
      if (filters.searchTerm?.includes('@')) {
        const emailTerm = filters.searchTerm.replace(/[,()]/g, '');
        query = query.ilike('users.email', `%${emailTerm}%`);
      }

      if (filters.searchTerm && !filters.searchTerm.includes('@')) {
        const term = filters.searchTerm.replace(/[,()]/g, '');
        query = query.or(
          `first_name.ilike.%${term}%,last_name.ilike.%${term}%,member_id.ilike.%${term}%,faculty.ilike.%${term}%,department.ilike.%${term}%`
        );
      }

      if (filters.faculty?.trim()) {
        query = query.ilike('faculty', `%${filters.faculty.trim()}%`);
      }

      if (filters.department?.trim()) {
        query = query.ilike('department', `%${filters.department.trim()}%`);
      }

      if (filters.graduationYear && filters.graduationYear !== 'all') {
        query = query.eq('graduation_year', Number(filters.graduationYear));
      }

      if (filters.memberType && filters.memberType !== 'all') {
        query = query.eq('is_legacy_member', filters.memberType === 'legacy');
      }

      if (filters.derbisStatus && filters.derbisStatus !== 'all') {
        if (filters.derbisStatus === 'registered') {
          query = query.eq('derbis_registered', true);
        } else {
          query = query
            .eq('derbis_registered', false)
            .eq('is_legacy_member', false)
            .not('admin_approval_date', 'is', null);

          const now = new Date();
          const sixtyDaysAgo = new Date(now);
          sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);
          const fortySixDaysAgo = new Date(now);
          fortySixDaysAgo.setDate(fortySixDaysAgo.getDate() - 46);

          switch (filters.derbisStatus) {
            case 'overdue':
              query = query.lt('admin_approval_date', sixtyDaysAgo.toISOString());
              break;
            case 'urgent':
              query = query
                .gte('admin_approval_date', sixtyDaysAgo.toISOString())
                .lt('admin_approval_date', fortySixDaysAgo.toISOString());
              break;
            case 'pending':
              query = query.gte('admin_approval_date', fortySixDaysAgo.toISOString());
              break;
          }
        }
      }

      query = query.order('created_at', { ascending: false });

      const { data: alumniData, error: alumniError, count } = duesPageUserIds
        ? await query
        : await query.range(from, to);

      if (alumniError) {
        console.error('Error fetching alumni:', alumniError);
        throw alumniError;
      }

      if (!duesPageUserIds) {
        totalCount = count ?? 0;
      }

      if (!alumniData || alumniData.length === 0) {
        return { users: [], totalCount };
      }

      // ----------------------------------------------------------------------
      // 4) SystemUser'a dönüştür
      // ----------------------------------------------------------------------
      const systemUsers: SystemUser[] = alumniData.map((alumni: any) => {
        const user = alumni.users;
        return {
          id: user.id,
          email: user.email,
          role: user.role,
          is_active: user.is_active,
          is_verified: user.is_verified,
          last_login: user.last_login,
          created_at: user.created_at,
          alumni: {
            id: alumni.id,
            first_name: alumni.first_name,
            last_name: alumni.last_name,
            member_id: alumni.member_id,
            membership_status: alumni.membership_status,
            admin_approval_status: alumni.admin_approval_status,
            admin_approval_date: alumni.admin_approval_date,
            graduation_year: alumni.graduation_year,
            department: alumni.department,
            faculty: alumni.faculty,
            is_legacy_member: alumni.is_legacy_member ?? false,
            derbis_registered: alumni.derbis_registered ?? false,
            derbis_registered_at: alumni.derbis_registered_at ?? null,
            derbis_notes: alumni.derbis_notes ?? null,
          }
        };
      });

      // ----------------------------------------------------------------------
      // 5) Batch: aidat + belge bilgilerini ek (sadece bu sayfa için)
      // ----------------------------------------------------------------------
      const userIds = systemUsers.map(u => u.id);
      const alumniIds = systemUsers.map(u => u.alumni!.id);

      const [duesResult, docsResult] = await Promise.all([
        supabase
          .from('user_dues_status')
          .select(DUES_STATUS_COLUMNS)
          .in('user_id', userIds)
          .order('dues_year', { ascending: false }),
        supabase
          .from('application_documents')
          .select('id, verification_status, document_type, document_name, alumni_id')
          .in('alumni_id', alumniIds)
      ]);

      const duesByUser = new Map<string, any[]>();
      if (duesResult.data) {
        for (const d of duesResult.data) {
          const list = duesByUser.get(d.user_id) || [];
          list.push(d);
          duesByUser.set(d.user_id, list);
        }
      }

      const docsByAlumni = new Map<string, any[]>();
      if (docsResult.data) {
        for (const d of docsResult.data) {
          const list = docsByAlumni.get(d.alumni_id) || [];
          list.push(d);
          docsByAlumni.set(d.alumni_id, list);
        }
      }

      for (const su of systemUsers) {
        const duesData = duesByUser.get(su.id) || [];
        su.duesStatus = this.processDuesData(duesData, currentYear);

        // Aidat kısıtlaması bayrağı — gerçek `is_active` alanını EZME.
        if (su.role === 'alumni' && su.duesStatus) {
          su.isDuesRestricted =
            su.duesStatus.currentYearStatus === 'not_paid' ||
            su.duesStatus.currentYearStatus === 'pending' ||
            su.duesStatus.overdueYears.length > 0;
        }

        const docs = docsByAlumni.get(su.alumni!.id);
        if (docs && docs.length > 0) {
          su.documents = docs;
        }
      }

      return { users: systemUsers, totalCount };
    } catch (error: any) {
      console.error('AdminService: Error in fetchAlumniUsers:', error);
      throw new Error(`Alumni kullanıcıları yüklenirken hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    }
  }

  /**
   * Process raw dues data into DuesStatus (pure logic, no queries)
   */
  private processDuesData(duesData: any[], currentYear: number): SystemUser['duesStatus'] {
    if (!duesData || duesData.length === 0) {
      return {
        currentYearStatus: 'not_paid',
        totalOwed: 0,
        paidYears: [],
        overdueYears: [],
        lastPaymentDate: null,
        membershipStatusAffected: false
      };
    }

    const paidYears: number[] = [];
    const overdueYears: number[] = [];
    let totalOwed = 0;
    let lastPaymentDate: string | null = null;
    let currentYearStatus: 'paid' | 'pending' | 'not_paid' = 'not_paid';

    const currentYearPayment = duesData.find(d => d.dues_year === currentYear);
    if (currentYearPayment) {
      switch (currentYearPayment.overall_status) {
        case 'paid': currentYearStatus = 'paid'; break;
        case 'pending': currentYearStatus = 'pending'; break;
        default: currentYearStatus = 'not_paid'; break;
      }
    }

    duesData.forEach(dues => {
      if (dues.overall_status === 'paid') {
        paidYears.push(dues.dues_year);
        if (dues.payment_date && (!lastPaymentDate || dues.payment_date > lastPaymentDate)) {
          lastPaymentDate = dues.payment_date;
        }
      } else if (dues.overall_status === 'not_paid' && dues.dues_year < currentYear) {
        overdueYears.push(dues.dues_year);
        totalOwed += dues.dues_amount || 0;
      }
    });

    const previousYearOverdue = overdueYears.includes(currentYear - 1);
    const multipleYearsOverdue = overdueYears.length >= 2;
    const currentYearNotPaid = currentYearStatus === 'not_paid';
    const membershipStatusAffected = multipleYearsOverdue || (currentYearNotPaid && previousYearOverdue);

    return {
      currentYearStatus,
      totalOwed,
      paidYears: paidYears.sort((a, b) => b - a),
      overdueYears: overdueYears.sort((a, b) => a - b),
      lastPaymentDate,
      membershipStatusAffected,
      referenceNumber: currentYearPayment?.reference_number || null,
      paymentMethod: currentYearPayment?.payment_method || null,
      paymentNotes: currentYearPayment?.payment_notes || null
    };
  }
}

// Export a singleton instance
export const adminService = new AdminService();

// Also export the class for potential future use
export default AdminService;
