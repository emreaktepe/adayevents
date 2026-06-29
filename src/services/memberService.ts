import { supabase } from '../lib/supabase';
import type { Member, MemberProfileInput } from '../types/member';

export const memberService = {
  async getProfile(userId: string): Promise<Member | null> {
    const { data, error } = await supabase
      .from('members')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw error;
    return data as Member | null;
  },

  async submitProfile(userId: string, input: MemberProfileInput): Promise<Member> {
    const payload = {
      user_id: userId,
      full_name: input.full_name.trim(),
      phone: input.phone?.trim() || null,
      city: input.city?.trim() || null,
      bio: input.bio?.trim() || null,
      onboarding_status: 'completed' as const,
      admin_approval_status: 'pending' as const,
      membership_status: 'pending' as const,
    };

    const existing = await this.getProfile(userId);
    if (existing) {
      const { data, error } = await supabase
        .from('members')
        .update({
          ...payload,
          rejection_reason: null,
        })
        .eq('user_id', userId)
        .select()
        .single();
      if (error) throw error;
      return data as Member;
    }

    const { data, error } = await supabase.from('members').insert(payload).select().single();
    if (error) throw error;
    return data as Member;
  },

  async getPendingMembers(): Promise<Member[]> {
    const { data, error } = await supabase
      .from('members')
      .select('*')
      .eq('admin_approval_status', 'pending')
      .order('created_at', { ascending: true });
    if (error) throw error;
    return (data || []) as Member[];
  },

  async approveMember(memberId: string, adminId: string): Promise<void> {
    const { error } = await supabase
      .from('members')
      .update({
        admin_approval_status: 'approved',
        membership_status: 'active',
        approved_by: adminId,
        approved_at: new Date().toISOString(),
      })
      .eq('id', memberId);
    if (error) throw error;
  },

  async rejectMember(memberId: string, reason: string): Promise<void> {
    const { error } = await supabase
      .from('members')
      .update({
        admin_approval_status: 'rejected',
        membership_status: 'inactive',
        rejection_reason: reason,
      })
      .eq('id', memberId);
    if (error) throw error;
  },

  async getMemberStats(): Promise<{ total: number; pending: number; approved: number }> {
    const { data, error } = await supabase.from('members').select('admin_approval_status');
    if (error) throw error;
    const rows = data || [];
    return {
      total: rows.length,
      pending: rows.filter((r) => r.admin_approval_status === 'pending').length,
      approved: rows.filter((r) => r.admin_approval_status === 'approved').length,
    };
  },
};
