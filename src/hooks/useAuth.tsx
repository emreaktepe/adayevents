import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

interface AuthContextType {
  user: any;
  supabaseUser: any;
  profile: any;
  userRole: string | null;
  loading: boolean;
  isLoggingOut: boolean;
  login: (credentials: { email: string; password: string }) => Promise<any>;
  register: (data: { email: string; password: string; role?: string }) => Promise<any>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<any>;
  resendEmailVerification: () => Promise<any>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    user,
    supabaseUser,
    profile,
    userRole,
    isAdmin,
    isLoading,
    initialize,
    clearAuth: clearAuthStore,
    setProfile,
    setUserRole,
  } = useAuthStore();

  const [isCheckingRole, setIsCheckingRole] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const checkUserRoleAndRedirect = async (sUser: any) => {
    if (isCheckingRole || !sUser) return;

    const currentPath = location.pathname;
    const specialPages = ['/onboarding', '/membership-rejected', '/pending-approval'];
    if (specialPages.some(page => currentPath.startsWith(page))) {
      console.log('On a special page, skipping redirect checks.');
      setIsCheckingRole(false);
      return;
    }

    try {
      setIsCheckingRole(true);
      console.log('=== DEBUG: checkUserRoleAndRedirect started ===');
      console.log('User ID:', sUser.id);

      // Step 1: Get user role from public.users table
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('role')
        .eq('id', sUser.id)
        .maybeSingle();

      if (userError) throw new Error(`Error fetching user role: ${userError.message}`);

      const role = userData?.role || 'alumni';
      if (userRole !== role || isAdmin !== (role === 'admin')) {
        setUserRole(role);
      }
      console.log(`Role determined: ${role}, isAdmin: ${role === 'admin'}`);

      // Step 2: If user is an admin or moderator, we stop here. They can access everything.
      if (role === 'admin' || role === 'moderator') {
        console.log('Admin/Moderator role detected. No further checks needed.');
        
        // İlk login kontrolü - sadece login sayfasından geliyorsa dashboard'a yönlendir
        const isFirstLogin = localStorage.getItem(`first_login_${sUser.id}`);
        console.log('Admin/Moderator - isFirstLogin:', isFirstLogin, 'currentPath:', currentPath);
        
        // Debug: localStorage'ı temizlemek için (geçici)
        if (currentPath === '/' && isFirstLogin) {
          console.log('Clearing first login flag for debugging');
          localStorage.removeItem(`first_login_${sUser.id}`);
        }
        
        if (!isFirstLogin && (currentPath === '/login' || currentPath.startsWith('/auth'))) {
          console.log('First login detected for admin/moderator. Navigating to dashboard.');
          localStorage.setItem(`first_login_${sUser.id}`, 'true');
          navigate(role === 'admin' ? '/admin' : '/moderation');
        }
        return;
      }
      
      // Step 3: For 'alumni' role, check for a profile.
      console.log('Alumni role detected, checking for profile...');
      const { data: alumniProfile, error: profileError } = await supabase
        .from('alumni')
        .select('*')
        .eq('user_id', sUser.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (profileError) {
        throw new Error(`Error fetching alumni profile: ${profileError.message}`);
      }
      
      setProfile(alumniProfile);

      // Step 4: Redirect based on profile status
      if (alumniProfile) {
        console.log(`Profile found. Status: ${alumniProfile.admin_approval_status}`);
        switch (alumniProfile.admin_approval_status) {
          case 'approved':
            // İlk login kontrolü - sadece login sayfasından geliyorsa dashboard'a yönlendir
            const isFirstLoginAlumni = localStorage.getItem(`first_login_${sUser.id}`);
            console.log('Alumni - isFirstLogin:', isFirstLoginAlumni, 'currentPath:', currentPath);
            
            // Debug: localStorage'ı temizlemek için (geçici)
            if (currentPath === '/' && isFirstLoginAlumni) {
              console.log('Clearing first login flag for debugging');
              localStorage.removeItem(`first_login_${sUser.id}`);
            }
            
            if (!isFirstLoginAlumni && (currentPath === '/login' || currentPath.startsWith('/auth'))) {
              console.log('First login detected for approved alumni. Navigating to dashboard.');
              localStorage.setItem(`first_login_${sUser.id}`, 'true');
              navigate('/dashboard');
            }
            break;
          case 'pending':
            if (!currentPath.startsWith('/pending-approval')) {
              console.log('Pending profile. Navigating to pending page.');
              navigate('/pending-approval');
            }
            break;
          case 'reapplying':
            if (!currentPath.startsWith('/onboarding')) {
                console.log('Re-application in progress. Forcing navigation to onboarding.');
                navigate('/onboarding');
            }
            break;
          case 'rejected':
            if (!currentPath.startsWith('/membership-rejected')) {
              console.log('Rejected profile. Navigating to rejection page.');
              navigate('/membership-rejected');
            }
            break;
        }
      } else {
        console.log('No alumni profile found. Navigating to onboarding.');
        navigate('/onboarding');
      }
    } catch (error) {
      console.error('Error in checkUserRoleAndRedirect:', error);
    } finally {
      setIsCheckingRole(false);
    }
  };
  
  useEffect(() => {
    // Initialize auth state from store
    initialize();
  }, [initialize]);

  useEffect(() => {
    if (!isLoading && supabaseUser) {
      checkUserRoleAndRedirect(supabaseUser);
    }
  }, [isLoading, supabaseUser, location.pathname]);


  // Login function
  const login = async ({ email, password }: any) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    await initialize();
    // Successful login: role-based dashboard landing
    if (location.pathname === '/login' || location.pathname.startsWith('/auth')) {
      const role = useAuthStore.getState().userRole;
      if (role === 'admin') {
        navigate('/admin');
      } else if (role === 'moderator') {
        navigate('/moderation');
      } else {
        navigate('/dashboard');
      }
    }
    return data; // return supabase auth data directly (shape: { user, session })
  };

  // Register function
  const register = async ({ email, password, role = 'alumni' }: any) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            role: role
          }
        }
      });

      if (error) throw error;
      await initialize(); // Re-initialize auth state after registration
      return { data, error: null };
    } catch (error) {
      console.error('Registration error:', error);
      return { data: null, error };
    }
  };

  // Logout function
  const logout = async () => {
    setIsLoggingOut(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Error logging out:', error);
      }
      clearAuthStore();
      window.location.replace('/login');
    } catch (err) {
      console.error('Logout error:', err);
      setIsLoggingOut(false);
    }
  };
  
  // Expose state and functions through context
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
    resendEmailVerification: () => supabase.auth.resend({ type: 'signup', email: supabaseUser?.email }),
    refreshSession: initialize,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}; 