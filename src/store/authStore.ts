import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { Database } from '../types/supabase';

type User = Database['public']['Tables']['users']['Row'];
type Alumni = Database['public']['Tables']['alumni']['Row'];

interface AuthState {
  user: User | null;
  supabaseUser: any | null;
  userRole: string | null;
  profile: Alumni | null;
  isLoading: boolean;
  error: string | null;
  setUser: (user: User | null) => void;
  setSupabaseUser: (user: any | null) => void;
  setUserRole: (role: string | null) => void;
  setProfile: (profile: Alumni | null) => void;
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

  clearAuth: () => set({
    user: null,
    supabaseUser: null,
    userRole: null,
    profile: null,
    isLoading: false,
    error: null
  }),

  initialize: async () => {
    try {
      set({ isLoading: true, error: null });

      // Get current Supabase session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        throw sessionError;
      }

      if (!session?.user) {
        get().clearAuth();
        return;
      }

      const supabaseUser = session.user;

      set({
        supabaseUser
      });

      // Get user role from public.users table (NOT from metadata)
      const { data: publicUser, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', supabaseUser.id)
        .maybeSingle();

      if (userError && userError.code !== 'PGRST116') {
        throw userError;
      }

      let role = 'alumni'; // Default role

      // If user exists in public.users, use that role
      if (publicUser) {
        role = publicUser.role || 'alumni';
        set({ user: publicUser, userRole: role });
      } else {
        // If user doesn't exist in public.users, create it with default role
        const { data: newUser, error: createError } = await supabase
          .from('users')
          .insert({
            id: supabaseUser.id,
            email: supabaseUser.email!,
            role: 'alumni',
            is_verified: !!supabaseUser.email_confirmed_at,
            created_at: supabaseUser.created_at,
            updated_at: new Date().toISOString()
          })
          .select()
          .single();

        if (createError) {
          throw createError;
        }

        set({ user: newUser, userRole: 'alumni' });
      }

      console.log('🔍 AuthStore - Role loaded from public.users:', role);

      // Get alumni profile if exists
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

      const { data: profile, error } = await supabase
        .from('alumni')
        .select('*')
        .eq('user_id', supabaseUser.id)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      set({ profile });
    } catch (error) {
      console.error('Profile refresh error:', error);
      set({ error: error instanceof Error ? error.message : 'Profile refresh error' });
    }
  }
}));