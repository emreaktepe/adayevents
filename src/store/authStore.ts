import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import type { User } from '@supabase/supabase-js';
import type { Database } from '../types/supabase';

type Alumni = Database['public']['Tables']['alumni']['Row'];

interface AuthState {
  user: User | null;
  profile: Alumni | null;
  isLoading: boolean;
  error: string | null;
  setUser: (user: User | null) => void;
  setProfile: (profile: Alumni | null) => void;
  setError: (error: string | null) => void;
  setLoading: (isLoading: boolean) => void;
  initialize: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  profile: null,
  isLoading: true,
  error: null,
  setUser: (user) => set({ user }),
  setProfile: (profile) => set({ profile }),
  setError: (error) => set({ error }),
  setLoading: (isLoading) => set({ isLoading }),
  initialize: async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      set({ user });
      
      if (user) {
        const { data: profile } = await supabase
          .from('alumni')
          .select('*')
          .eq('user_id', user.id)
          .single();
          
        set({ profile });
      }
    } catch (error) {
      set({ error: (error as Error).message });
    } finally {
      set({ isLoading: false });
    }
  },
}));

// Initialize auth state
useAuthStore.getState().initialize();

// Set up auth state change listener
supabase.auth.onAuthStateChange((event, session) => {
  useAuthStore.setState({ user: session?.user ?? null });
});