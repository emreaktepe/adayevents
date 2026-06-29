import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { isAuthOnboardingRedirectExempt } from '../config/navigationPages';

interface AuthContextType {
  user: unknown;
  supabaseUser: unknown;
  profile: unknown;
  userRole: string | null;
  loading: boolean;
  isLoggingOut: boolean;
  login: (credentials: { email: string; password: string }) => Promise<unknown>;
  register: (data: { email: string; password: string }) => Promise<unknown>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<unknown>;
  resendEmailVerification: () => Promise<unknown>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, supabaseUser, profile, userRole, isLoading, initialize, clearAuth, setProfile, setUserRole } =
    useAuthStore();
  const [isCheckingRole, setIsCheckingRole] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const checkUserRoleAndRedirect = async (sUser: { id: string }) => {
    if (isCheckingRole || !sUser) return;
    const currentPath = location.pathname;
    if (isAuthOnboardingRedirectExempt(currentPath)) {
      setIsCheckingRole(false);
      return;
    }

    try {
      setIsCheckingRole(true);
      const { data: userData } = await supabase.from('users').select('role').eq('id', sUser.id).maybeSingle();
      const role = userData?.role || 'member';
      if (userRole !== role) setUserRole(role);

      if (role === 'admin') {
        if (currentPath === '/login' || currentPath === '/giris') navigate('/admin');
        return;
      }

      const { data: memberProfile } = await supabase
        .from('members')
        .select('*')
        .eq('user_id', sUser.id)
        .maybeSingle();

      setProfile(memberProfile);

      if (memberProfile) {
        switch (memberProfile.admin_approval_status) {
          case 'approved':
            if (currentPath === '/login' || currentPath === '/giris') navigate('/panel');
            break;
          case 'pending':
            if (!currentPath.startsWith('/onay-bekliyor')) navigate('/onay-bekliyor');
            break;
          case 'rejected':
            if (!['/membership-rejected', '/uyelik'].includes(currentPath)) navigate('/membership-rejected');
            break;
        }
      } else if (!['/uyelik', '/register', '/kayit'].includes(currentPath)) {
        navigate('/uyelik');
      }
    } catch (error) {
      console.error('Redirect error:', error);
    } finally {
      setIsCheckingRole(false);
    }
  };

  useEffect(() => {
    initialize();
  }, [initialize]);

  useEffect(() => {
    if (!isLoading && supabaseUser) {
      checkUserRoleAndRedirect(supabaseUser as { id: string });
    }
  }, [isLoading, supabaseUser, location.pathname]);

  const login = async ({ email, password }: { email: string; password: string }) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    await initialize();
    const role = useAuthStore.getState().userRole;
    if (role === 'admin') navigate('/admin');
    else navigate('/panel');
    return data;
  };

  const register = async ({ email, password }: { email: string; password: string }) => {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    await initialize();
    return { data, error: null };
  };

  const logout = async () => {
    setIsLoggingOut(true);
    try {
      await supabase.auth.signOut();
      clearAuth();
      window.location.replace('/giris');
    } catch {
      setIsLoggingOut(false);
    }
  };

  const value = {
    user,
    supabaseUser,
    profile,
    userRole,
    loading: isLoading || isCheckingRole,
    isLoggingOut,
    login,
    register,
    logout,
    resetPassword: (email: string) => supabase.auth.resetPasswordForEmail(email),
    resendEmailVerification: () =>
      supabase.auth.resend({ type: 'signup', email: (supabaseUser as { email?: string })?.email || '' }),
    refreshSession: initialize,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
