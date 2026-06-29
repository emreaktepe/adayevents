import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { Database } from '../types/supabase';
import type { Member } from '../types/member';

type User = Database['public']['Tables']['users']['Row'];

interface AuthState {
  user: User | null;
  supabaseUser: unknown | null;
  userRole: string | null;
  profile: Member | null;
  isLoading: boolean;
  error: string | null;
  setUser: (user: User | null) => void;
  setSupabaseUser: (user: unknown | null) => void;
  setUserRole: (role: string | null) => void;
  setProfile: (profile: Member | null) => void;
  setError: (error: string | null) => void;
  setLoading: (isLoading: boolean) => void;
  initialize: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  supabaseUser: null,
  userRole: null,
  profile: null,
  isLoading: true,
  error: null,

  setUser: (user) => set({ user }),
  setSupabaseUser: (user) => set({ supabaseUser: user }),
  setUserRole: (role) => set({ userRole: role }),
  setProfile: (profile) => set({ profile }),
  setError: (error) => set({ error }),
  setLoading: (isLoading) => set({ isLoading }),

  clearAuth: () =>
    set({
      user: null,
      supabaseUser: null,
      userRole: null,
      profile: null,
      isLoading: false,
      error: null,
    }),

  initialize: async () => {
    try {
      set({ isLoading: true, error: null });

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      if (!session?.user) {
        get().clearAuth();
        return;
      }

      const supabaseUser = session.user;
      set({ supabaseUser });

      const { data: publicUser, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', supabaseUser.id)
        .maybeSingle();

      if (userError && userError.code !== 'PGRST116') throw userError;

      if (publicUser) {
        set({ user: publicUser as User, userRole: publicUser.role || 'member' });
      } else {
        const { data: newUser, error: createError } = await supabase
          .from('users')
          .insert({
            id: supabaseUser.id,
            email: supabaseUser.email!,
            role: 'member',
            is_verified: !!supabaseUser.email_confirmed_at,
          })
          .select()
          .single();

        if (createError) throw createError;
        set({ user: newUser as User, userRole: 'member' });
      }

      await get().refreshProfile();
    } catch (error) {
      console.error('Auth initialization error:', error);
      set({ error: error instanceof Error ? error.message : 'Authentication error' });
      get().clearAuth();
    } finally {
      set({ isLoading: false });
    }
  },

  refreshProfile: async () => {
    try {
      const { supabaseUser } = get();
      if (!supabaseUser) {
        set({ profile: null });
        return;
      }

      const userId = (supabaseUser as { id: string }).id;
      const { data: profile, error } = await supabase
        .from('members')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') throw error;
      set({ profile: profile as Member | null });
    } catch (error) {
      console.error('Profile refresh error:', error);
      set({ error: error instanceof Error ? error.message : 'Profile refresh error' });
    }
  },
}));
