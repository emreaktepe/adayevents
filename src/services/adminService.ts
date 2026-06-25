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

class AdminService {
  /**
   * Fetch all users with optional filtering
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
   *
   * - registered : DERBİS kaydı tamamlanmış toplam mezun
   * - pending    : Onaylı, DERBİS kaydı yapılmamış (süre içinde)
   * - urgent     : Onaylı, DERBİS kaydı yapılmamış, son 14 gün içinde
   * - overdue    : Onaylı, DERBİS kaydı yapılmamış, 2 aylık yasal süre aşılmış
   */
  async getDerbisSummary(): Promise<{
    registered: number;
    pending: number;
    urgent: number;
    overdue: number;
  }> {
    try {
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
        const info = getDerbisDeadlineInfo(row as any);
        if (info.registered) {
          registered += 1;
          continue;
        }
        if (!info.applicable) continue;
        if (info.isOverdue) overdue += 1;
        else if (info.isUrgent) urgent += 1;
        else pending += 1;
      }

      return { registered, pending, urgent, overdue };
    } catch (error: any) {
      console.error('💥 AdminService: Error in getDerbisSummary:', error);
      return { registered: 0, pending: 0, urgent: 0, overdue: 0 };
    }
  }

  /**
   * Fetch user's dues status and calculate membership impact
   */
  private async fetchUserDuesStatus(userId: string, year?: number): Promise<SystemUser['duesStatus']> {
    try {
      // Get current year or use provided year
      const currentYear = year || new Date().getFullYear();

      // First, get the current active dues period
      const { data: currentPeriod, error: periodError } = await supabase
        .from('dues_periods')
        .select('*')
        .eq('year', currentYear)
        .eq('is_active', true)
        .maybeSingle();

      if (periodError) {
        console.warn('⚠️ Error fetching current dues period:', periodError);
      }

      // Fetch user's dues payments from user_dues_status view
      const { data: duesData, error: duesError } = await supabase
        .from('user_dues_status')
        .select('*')
        .eq('user_id', userId)
        .order('dues_year', { ascending: false });

      if (duesError) {
        console.warn('⚠️ Error fetching dues data:', duesError);
        return undefined;
      }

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

      // Process dues data
      const paidYears: number[] = [];
      const overdueYears: number[] = [];
      let totalOwed = 0;
      let lastPaymentDate: string | null = null;
      let currentYearStatus: 'paid' | 'pending' | 'not_paid' = 'not_paid';

      // Find current year payment specifically
      const currentYearPayment = duesData.find(dues => dues.dues_year === currentYear);
      
      if (currentYearPayment) {
        // Check current year payment status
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
        // If there's an active period but no payment record, it's not paid
        currentYearStatus = 'not_paid';
      }

      // Process all dues data for other calculations
      duesData.forEach(dues => {
        if (dues.overall_status === 'paid') {
          paidYears.push(dues.dues_year);
          if (dues.payment_date && (!lastPaymentDate || dues.payment_date > lastPaymentDate)) {
            lastPaymentDate = dues.payment_date;
          }
        } else if (dues.overall_status === 'not_paid') {
          // Only count as overdue if it's a past year AND not paid
          if (dues.dues_year < currentYear) {
            overdueYears.push(dues.dues_year);
            totalOwed += dues.dues_amount || 0;
          }
        } else if (dues.overall_status === 'pending') {
          // Pending payments don't count as overdue, but may contribute to total owed
          // Don't add to overdueYears for pending status
        }
      });

      // Determine if membership status is affected
      // Risk criteria: 2+ years overdue OR current year not paid and previous year overdue
      const previousYearOverdue = overdueYears.includes(currentYear - 1);
      const multipleYearsOverdue = overdueYears.length >= 2;
      const currentYearNotPaid = currentYearStatus === 'not_paid';
      
      const membershipStatusAffected = multipleYearsOverdue || (currentYearNotPaid && previousYearOverdue);

      // Get reference number and payment details from current year payment
      const referenceNumber = currentYearPayment?.reference_number || null;
      const paymentMethod = currentYearPayment?.payment_method || null;
      const paymentNotes = currentYearPayment?.payment_notes || null;

      return {
        currentYearStatus,
        totalOwed,
        paidYears: paidYears.sort((a, b) => b - a), // Most recent first
        overdueYears: overdueYears.sort((a, b) => a - b), // Oldest first
        lastPaymentDate,
        membershipStatusAffected,
        referenceNumber,
        paymentMethod,
        paymentNotes
      };
    } catch (error: any) {
      console.error('💥 Error fetching user dues status:', error);
      return undefined;
    }
  }

  /**
   * Get users with advanced filtering including dues status
   */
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
   * Fetch users who are in onboarding process (both email confirmed and unconfirmed)
   * This is for the System Users tab - users who haven't completed onboarding yet
   */
  async fetchOnboardingUsers(filters: UserFilters = {}): Promise<SystemUser[]> {
    try {
      console.log('🔍 AdminService: Fetching onboarding users with filters:', filters);
      
      // Get all users (both verified and unverified) who haven't completed onboarding
      // Sayfalı çekme — Supabase varsayılan 1000 satır limiti var
      const allUsersData: any[] = [];
      let usersPage = 0;
      const pageSize = 1000;
      while (true) {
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
          `)
          .range(usersPage * pageSize, (usersPage + 1) * pageSize - 1)
          .order('created_at', { ascending: false });

        if (filters.role && filters.role !== 'all') {
          query = query.eq('role', filters.role);
        }
        if (filters.searchTerm) {
          query = query.ilike('email', `%${filters.searchTerm}%`);
        }

        const { data, error: usersError } = await query;

        if (usersError) {
          console.error('❌ Error fetching users from users table:', usersError);
          throw usersError;
        }
        if (!data || data.length === 0) break;
        allUsersData.push(...data);
        if (data.length < pageSize) break;
        usersPage++;
      }

      const usersData = allUsersData;

      if (usersData.length === 0) {
        console.log('⚠️ No users found in users table');
        return [];
      }

      console.log(`📊 Found ${usersData.length} users from users table`);

      // Get all alumni user_ids to filter out users who already have alumni profiles
      // Sayfalı çekme — 1000+ alumni kaydı olabilir
      const allAlumniUserIds: string[] = [];
      let alumniPage = 0;
      while (true) {
        const { data: alumniData, error: alumniError } = await supabase
          .from('alumni')
          .select('user_id')
          .range(alumniPage * pageSize, (alumniPage + 1) * pageSize - 1);

        if (alumniError) {
          console.error('❌ Error fetching alumni user_ids:', alumniError);
          throw alumniError;
        }
        if (!alumniData || alumniData.length === 0) break;
        allAlumniUserIds.push(...alumniData.map(a => a.user_id));
        if (alumniData.length < pageSize) break;
        alumniPage++;
      }

      const alumniUserIds = new Set(allAlumniUserIds);

      // Filter out users who already have alumni profiles (completed onboarding)
      const onboardingUsers = usersData.filter(user => !alumniUserIds.has(user.id));

      console.log(`📊 Found ${onboardingUsers.length} users in onboarding process`);

      // Convert to SystemUser format
      const systemUsers: SystemUser[] = onboardingUsers.map(user => ({
        id: user.id,
        email: user.email,
        role: user.role,
        is_active: user.is_active,
        is_verified: user.is_verified,
        last_login: user.last_login,
        created_at: user.created_at,
        // No alumni data since they're in onboarding
        alumni: undefined,
        duesStatus: undefined
      }));

      // Apply filters
      let filteredUsers = systemUsers;

      // Apply status filter if specified
      if (filters.status && filters.status !== 'all') {
        filteredUsers = filteredUsers.filter(user => {
          if (filters.status === 'active') {
            return user.is_active;
          } else if (filters.status === 'inactive') {
            return !user.is_active;
          }
          return true;
        });
        console.log(`📊 After status filter: ${filteredUsers.length} users`);
      }

      // Apply verification status filter if specified
      if (filters.verificationStatus && filters.verificationStatus !== 'all') {
        filteredUsers = filteredUsers.filter(user => {
          if (filters.verificationStatus === 'verified') {
            return user.is_verified;
          } else if (filters.verificationStatus === 'unverified') {
            return !user.is_verified;
          }
          return true;
        });
        console.log(`📊 After verification filter: ${filteredUsers.length} users`);
      }

      console.log(`✅ AdminService: Successfully fetched ${filteredUsers.length} onboarding users`);
      return filteredUsers;
    } catch (error: any) {
      console.error('💥 AdminService: Error in fetchOnboardingUsers:', error);
      throw new Error(`Onboarding kullanıcıları yüklenirken hata oluştu: ${error?.message || 'Bilinmeyen hata'}`);
    }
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

      // ----------------------------------------------------------------------
      // 1) Yardımcı sorgulardan elde edilen user_id kısıtlamalarını topla.
      //    Birden fazla varsa hepsinin kesişimi alınır (AND mantığı).
      // ----------------------------------------------------------------------
      const idRestrictions: string[][] = [];

      // 1a) Email araması → users tablosundan ID seti
      if (filters.searchTerm && filters.searchTerm.includes('@')) {
        const { data: emailMatches, error: emailError } = await supabase
          .from('users')
          .select('id')
          .ilike('email', `%${filters.searchTerm}%`);

        if (emailError) throw emailError;
        idRestrictions.push((emailMatches || []).map(u => u.id));
      }

      // 1b) Rol filtresi (server-side; tek seferde users tablosundan ID al)
      if (filters.role && filters.role !== 'all') {
        const { data: roleUsers, error: roleError } = await supabase
          .from('users')
          .select('id')
          .eq('role', filters.role);
        if (roleError) throw roleError;
        idRestrictions.push((roleUsers || []).map(u => u.id));
      }

      // 1c) Active/Inactive filtresi
      if (filters.status && filters.status !== 'all') {
        const { data: statusUsers, error: statusError } = await supabase
          .from('users')
          .select('id')
          .eq('is_active', filters.status === 'active');
        if (statusError) throw statusError;
        idRestrictions.push((statusUsers || []).map(u => u.id));
      }

      // 1d) Aidat (dues) filtresi → user_dues_status view'ından ID seti
      if (filters.duesStatus && filters.duesStatus !== 'all') {
        let duesQuery = supabase
          .from('user_dues_status')
          .select('user_id, overall_status, dues_year')
          .eq('dues_year', currentYear);

        switch (filters.duesStatus) {
          case 'paid':
            duesQuery = duesQuery.eq('overall_status', 'paid');
            break;
          case 'pending':
            duesQuery = duesQuery.eq('overall_status', 'pending');
            break;
          case 'not_paid':
          case 'overdue':
            duesQuery = duesQuery.eq('overall_status', 'not_paid');
            break;
        }

        const { data: duesMatches, error: duesError } = await duesQuery;
        if (duesError) throw duesError;
        idRestrictions.push((duesMatches || []).map(d => d.user_id));
      }

      // Hiçbir kullanıcı kalmadıysa erken çık
      if (idRestrictions.some(arr => arr.length === 0)) {
        return { users: [], totalCount: 0 };
      }

      // İdeal kesişim setini hesapla
      let restrictedUserIds: string[] | null = null;
      if (idRestrictions.length > 0) {
        restrictedUserIds = idRestrictions.reduce((acc, cur) => {
          if (acc === null) return cur;
          const set = new Set(cur);
          return acc.filter(id => set.has(id));
        }, null as string[] | null);

        if (!restrictedUserIds || restrictedUserIds.length === 0) {
          return { users: [], totalCount: 0 };
        }
      }

      // ----------------------------------------------------------------------
      // 2) Ana sorguyu kur. `users!inner` join sadece veriyi getirmek için.
      // ----------------------------------------------------------------------
      let query = supabase
        .from('alumni')
        .select(`
          *,
          users!inner(
            id,
            email,
            role,
            is_active,
            is_verified,
            last_login,
            created_at
          )
        `, { count: 'exact' })
        .eq('admin_approval_status', 'approved');

      if (restrictedUserIds) {
        query = query.in('user_id', restrictedUserIds);
      }

      // Ad/soyad/üye id araması (email değilse)
      if (filters.searchTerm && !filters.searchTerm.includes('@')) {
        const term = filters.searchTerm.replace(/[,()]/g, ''); // Supabase .or() ayraçları
        query = query.or(
          `first_name.ilike.%${term}%,last_name.ilike.%${term}%,member_id.ilike.%${term}%`
        );
      }

      // Üye tipi (eski/yeni)
      if (filters.memberType && filters.memberType !== 'all') {
        query = query.eq('is_legacy_member', filters.memberType === 'legacy');
      }

      // DERBİS filtresi — alumni tablosundan doğrudan
      if (filters.derbisStatus && filters.derbisStatus !== 'all') {
        if (filters.derbisStatus === 'registered') {
          query = query.eq('derbis_registered', true);
        } else {
          // pending / urgent / overdue: kayıt yapılmamış + onaylı + eski üye değil
          query = query
            .eq('derbis_registered', false)
            .eq('is_legacy_member', false)
            .not('admin_approval_date', 'is', null);

          // 2 aylık yasal süre (yaklaşık 60 gün) eşikleri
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

      // ----------------------------------------------------------------------
      // 3) Sayfalama + sorgu
      // ----------------------------------------------------------------------
      const from = page * pageSize;
      const to = from + pageSize - 1;

      const { data: alumniData, error: alumniError, count } = await query
        .order('created_at', { ascending: false })
        .range(from, to);

      if (alumniError) {
        console.error('Error fetching alumni:', alumniError);
        throw alumniError;
      }

      if (!alumniData || alumniData.length === 0) {
        return { users: [], totalCount: count || 0 };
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
          .select('*')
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

      return { users: systemUsers, totalCount: count || 0 };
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
