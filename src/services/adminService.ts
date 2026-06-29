import { supabase } from '../lib/supabase';
import type { Member } from '../types/member';

export interface AdminUserRow {
  id: string;
  email: string;
  role: 'admin' | 'member';
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
  member?: Member | null;
}

export interface UserFilters {
  role?: 'admin' | 'member' | 'all';
  status?: 'active' | 'inactive' | 'all';
  approvalStatus?: 'pending' | 'approved' | 'rejected' | 'all';
  searchTerm?: string;
}

export const adminService = {
  async fetchUsers(filters: UserFilters = {}): Promise<AdminUserRow[]> {
    const { data: users, error } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;

    const userIds = (users || []).map((u) => u.id);
    const { data: members } = userIds.length
      ? await supabase.from('members').select('*').in('user_id', userIds)
      : { data: [] };

    const memberMap = new Map((members || []).map((m) => [m.user_id, m as Member]));

    let rows: AdminUserRow[] = (users || []).map((u) => ({
      ...(u as AdminUserRow),
      member: memberMap.get(u.id) || null,
    }));

    if (filters.role && filters.role !== 'all') {
      rows = rows.filter((r) => r.role === filters.role);
    }
    if (filters.status && filters.status !== 'all') {
      rows = rows.filter((r) => (filters.status === 'active' ? r.is_active : !r.is_active));
    }
    if (filters.approvalStatus && filters.approvalStatus !== 'all') {
      rows = rows.filter((r) => r.member?.admin_approval_status === filters.approvalStatus);
    }
    if (filters.searchTerm?.trim()) {
      const q = filters.searchTerm.trim().toLowerCase();
      rows = rows.filter(
        (r) =>
          r.email.toLowerCase().includes(q) ||
          r.member?.full_name?.toLowerCase().includes(q) ||
          r.member?.phone?.includes(q)
      );
    }
    return rows;
  },

  async updateUserRole(userId: string, role: 'admin' | 'member'): Promise<void> {
    const { error } = await supabase.from('users').update({ role }).eq('id', userId);
    if (error) throw error;
  },

  async toggleUserActive(userId: string, isActive: boolean): Promise<void> {
    const { error } = await supabase.from('users').update({ is_active: isActive }).eq('id', userId);
    if (error) throw error;
  },

  async updateMemberAdminNotes(memberId: string, notes: string): Promise<void> {
    const { error } = await supabase.from('members').update({ admin_notes: notes }).eq('id', memberId);
    if (error) throw error;
  },

  async batchApproveMembers(memberIds: string[], adminId: string): Promise<void> {
    const { error } = await supabase
      .from('members')
      .update({
        admin_approval_status: 'approved',
        membership_status: 'active',
        approved_by: adminId,
        approved_at: new Date().toISOString(),
      })
      .in('id', memberIds);
    if (error) throw error;
  },

  async batchRejectMembers(memberIds: string[], reason: string): Promise<void> {
    const { error } = await supabase
      .from('members')
      .update({
        admin_approval_status: 'rejected',
        membership_status: 'inactive',
        rejection_reason: reason,
      })
      .in('id', memberIds);
    if (error) throw error;
  },
};
