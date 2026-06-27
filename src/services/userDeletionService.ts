import { supabase } from '../lib/supabase';
import type { PendingDeletionRequest, UserDeletionRequest } from '../types/userDeletion';

interface DeleteUserResponse {
  success: boolean;
  message?: string;
  error?: string;
  storageWarnings?: string[];
}

class UserDeletionService {
  private async invokeDeleteUser(body: Record<string, unknown>): Promise<DeleteUserResponse> {
    const { data, error } = await supabase.functions.invoke('delete-user', { body });

    if (error) {
      let detail = error.message || 'Edge function error';
      try {
        if (error.context) {
          const errorBody = await error.context.json();
          detail = errorBody?.error || errorBody?.message || detail;
        }
      } catch {
        /* ignore */
      }
      throw new Error(detail);
    }

    if (!data?.success) {
      throw new Error(data?.error || 'Silme işlemi başarısız');
    }

    return data as DeleteUserResponse;
  }

  async getMyDeletionRequest(): Promise<UserDeletionRequest | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('user_deletion_requests')
      .select('*')
      .eq('user_id', user.id)
      .in('status', ['pending', 'rejected'])
      .order('requested_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    return data as UserDeletionRequest | null;
  }

  async createDeletionRequest(reason?: string): Promise<string> {
    const { data, error } = await supabase.rpc('create_user_deletion_request', {
      p_reason: reason?.trim() || null,
    });

    if (error) throw new Error(error.message);
    return data as string;
  }

  async cancelDeletionRequest(requestId: string): Promise<void> {
    const { error } = await supabase.rpc('cancel_user_deletion_request', {
      p_request_id: requestId,
    });

    if (error) throw new Error(error.message);
  }

  async countPendingDeletionRequests(): Promise<number> {
    const { data, error } = await supabase.rpc('count_pending_deletion_requests');
    if (error) throw error;
    return (data as number) ?? 0;
  }

  async fetchPendingDeletionRequests(page = 0, pageSize = 25): Promise<{
    requests: PendingDeletionRequest[];
    totalCount: number;
  }> {
    const from = page * pageSize;
    const to = from + pageSize - 1;

    const { count, error: countError } = await supabase
      .from('user_deletion_requests')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending');

    if (countError) throw countError;

    const { data, error } = await supabase
      .from('user_deletion_requests')
      .select('*')
      .eq('status', 'pending')
      .order('requested_at', { ascending: true })
      .range(from, to);

    if (error) throw error;

    const requests = (data || []) as UserDeletionRequest[];
    if (!requests.length) {
      return { requests: [], totalCount: count ?? 0 };
    }

    const userIds = [...new Set(requests.map((r) => r.user_id))];
    const { data: users } = await supabase
      .from('users')
      .select('id, email, role')
      .in('id', userIds);

    const { data: alumniRows } = await supabase
      .from('alumni')
      .select('user_id, first_name, last_name, member_id')
      .in('user_id', userIds);

    const userMap = new Map((users || []).map((u) => [u.id, u]));
    const alumniMap = new Map((alumniRows || []).map((a) => [a.user_id, a]));

    const enriched: PendingDeletionRequest[] = requests.map((req) => {
      const u = userMap.get(req.user_id);
      const a = alumniMap.get(req.user_id);
      return {
        ...req,
        user_email: u?.email,
        user_role: u?.role,
        alumni_first_name: a?.first_name ?? null,
        alumni_last_name: a?.last_name ?? null,
        alumni_member_id: a?.member_id ?? null,
      };
    });

    return { requests: enriched, totalCount: count ?? 0 };
  }

  async approveDeletionRequest(requestId: string): Promise<DeleteUserResponse> {
    return this.invokeDeleteUser({ mode: 'approve_request', requestId });
  }

  async rejectDeletionRequest(requestId: string, notes?: string): Promise<void> {
    const { error } = await supabase.rpc('reject_user_deletion_request', {
      p_request_id: requestId,
      p_notes: notes?.trim() || null,
    });

    if (error) throw new Error(error.message);
  }

  async deleteUserManually(userId: string, adminConfirmedName: string): Promise<DeleteUserResponse> {
    return this.invokeDeleteUser({
      mode: 'manual',
      userId,
      adminConfirmedName: adminConfirmedName.trim(),
    });
  }
}

export const userDeletionService = new UserDeletionService();
