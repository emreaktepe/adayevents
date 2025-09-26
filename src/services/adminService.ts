import { supabase } from '../lib/supabase';

export interface UserFilters {
  role?: 'admin' | 'moderator' | 'alumni' | 'student' | 'all';
  status?: 'active' | 'inactive' | 'all';
  duesStatus?: 'paid' | 'pending' | 'not_paid' | 'overdue' | 'all';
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
    graduation_year?: number;
    department?: string;
    faculty?: string;
  };
  duesStatus?: {
    currentYearStatus: 'paid' | 'pending' | 'not_paid';
    totalOwed: number;
    paidYears: number[];
    overdueYears: number[];
    lastPaymentDate: string | null;
    membershipStatusAffected: boolean;
  };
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
        let userWithAlumni: SystemUser = {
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
              .select('id, first_name, last_name, member_id, membership_status, graduation_year, department, faculty, reference_member_ids')
              .eq('user_id', user.id)
              .maybeSingle();

            if (alumniData && !alumniError) {
              userWithAlumni.alumni = {
                id: alumniData.id,
                first_name: alumniData.first_name,
                last_name: alumniData.last_name,
                member_id: alumniData.member_id,
                membership_status: alumniData.membership_status,
                graduation_year: alumniData.graduation_year,
                department: alumniData.department,
                faculty: alumniData.faculty,
              };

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

      return {
        currentYearStatus,
        totalOwed,
        paidYears: paidYears.sort((a, b) => b - a), // Most recent first
        overdueYears: overdueYears.sort((a, b) => a - b), // Oldest first
        lastPaymentDate,
        membershipStatusAffected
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
        let userWithData: SystemUser = {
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
              .select('id, first_name, last_name, member_id, membership_status, graduation_year, department, faculty')
              .eq('user_id', user.id)
              .maybeSingle();

            if (alumniData) {
              userWithData.alumni = {
                id: alumniData.id,
                first_name: alumniData.first_name,
                last_name: alumniData.last_name,
                member_id: alumniData.member_id,
                membership_status: alumniData.membership_status,
                graduation_year: alumniData.graduation_year,
                department: alumniData.department,
                faculty: alumniData.faculty,
              };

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
}

// Export a singleton instance
export const adminService = new AdminService();

// Also export the class for potential future use
export default AdminService;
