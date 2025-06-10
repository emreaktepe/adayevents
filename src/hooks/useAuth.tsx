import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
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
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [supabaseUser, setSupabaseUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isCheckingRole, setIsCheckingRole] = useState(false); // Prevent multiple simultaneous checks
  const navigate = useNavigate();
  const { initialize, setUserRole: setAuthStoreUserRole, setProfile: setAuthStoreProfile } = useAuthStore();

  const clearAuth = () => {
    setUser(null);
    setSupabaseUser(null);
    setProfile(null);
    setUserRole(null);
  };

  const checkUserRoleAndRedirect = async (user) => {
    // Prevent multiple simultaneous checks
    if (isCheckingRole) {
      console.log('Role check already in progress, skipping...');
      return;
    }

    // Don't redirect if user is on onboarding page (allow reapplication)
    const currentPath = window.location.pathname;
    if (currentPath === '/onboarding') {
      console.log('User on onboarding page, skipping redirect checks');
      setIsCheckingRole(false);
      return;
    }

    try {
      setIsCheckingRole(true);
      
      if (!user) return;

      console.log('=== DEBUG: checkUserRoleAndRedirect started ===');
      console.log('User ID:', user.id);
      console.log('User email:', user.email);
      console.log('User app_metadata:', user.app_metadata);

      // Get role from public.users table (NOT from app_metadata)
      let role = 'alumni'; // Default role
      
      try {
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('role')
          .eq('id', user.id)
          .maybeSingle();

        if (userData && !userError) {
          role = userData.role || 'alumni';
          console.log('Role loaded from public.users table:', role);
        } else {
          console.log('No user found in public.users, using default role:', role);
        }
      } catch (error) {
        console.log('Error fetching role from public.users, using default:', role);
      }

      console.log('Final determined role:', role);
      setUserRole(role);
      setAuthStoreUserRole(role);

      // For admin and moderator roles, let them go to dashboard for role-based rendering
      // The UniversalDashboard will handle showing the correct dashboard based on role

      // Always check for alumni profile, even if user has admin role
      // This allows admin users to also have alumni profiles
      console.log('Checking for alumni profile for all users...');
      
      try {
        const { data: alumniData, error: alumniError } = await supabase
          .from('alumni')
          .select('*')
          .eq('user_id', user.id)
          .eq('admin_approval_status', 'approved')
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        console.log('Alumni profile query result:', alumniData ? 'Profile found' : 'No profile', alumniError);

        if (alumniData && !alumniError) {
          setProfile(alumniData);
          setAuthStoreProfile(alumniData);
          console.log('Alumni profile found. Status:', alumniData.admin_approval_status);
          
          // Only override role to alumni if user is not admin/moderator
          if (alumniData.admin_approval_status === 'approved' && !['admin', 'moderator'].includes(role)) {
            role = 'alumni';
            setUserRole(role);
            setAuthStoreUserRole(role);
            console.log('Role overridden to alumni due to approved profile');
          } else if (['admin', 'moderator'].includes(role)) {
            console.log('Keeping admin/moderator role, not overriding to alumni');
          }
        }
      } catch (profileError) {
        console.log('No alumni profile found or error:', profileError);
      }

      // Get alumni profile if role is alumni
      if (role === 'alumni') {
        console.log('Alumni role detected, checking for existing profile...');
        
        try {
          // Priority-based profile search: approved > pending > rejected
          let alumniData = null;
          let alumniError = null;
          
          // First, try to find approved profile
          const { data: approvedData, error: approvedError } = await supabase
            .from('alumni')
            .select('*')
            .eq('user_id', user.id)
            .eq('admin_approval_status', 'approved')
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();
          
          if (approvedData) {
            alumniData = approvedData;
            console.log('✅ Found approved profile');
          } else {
            // If no approved, try pending
            const { data: pendingData, error: pendingError } = await supabase
              .from('alumni')
              .select('*')
              .eq('user_id', user.id)
              .eq('admin_approval_status', 'pending')
              .order('created_at', { ascending: false })
              .limit(1)
              .maybeSingle();
            
            if (pendingData) {
              alumniData = pendingData;
              console.log('⏳ Found pending profile');
            } else {
              // Finally, try rejected (only if no other options)
              const { data: rejectedData, error: rejectedError } = await supabase
                .from('alumni')
                .select('*')
                .eq('user_id', user.id)
                .eq('admin_approval_status', 'rejected')
                .order('created_at', { ascending: false })
                .limit(1)
                .maybeSingle();
              
              if (rejectedData) {
                alumniData = rejectedData;
                console.log('❌ Only rejected profile found');
              }
              alumniError = rejectedError;
            }
            alumniError = pendingError;
          }
          alumniError = approvedError;

          console.log('Alumni profile query result:', alumniData ? 'Profile found' : 'No profile', alumniError);

          if (alumniError && alumniError.code !== 'PGRST116') {
            console.error('Error fetching alumni profile:', alumniError);
          }

          if (alumniData) {
            setProfile(alumniData);
            setAuthStoreProfile(alumniData);
            console.log('Alumni profile loaded, status:', alumniData.admin_approval_status);

            // Navigate based on profile status
            if (alumniData.admin_approval_status === 'rejected') {
              console.log('Profile rejected, navigating to rejection page');
              navigate('/membership-rejected');
              return;
            } else if (alumniData.admin_approval_status === 'pending') {
              console.log('Profile pending approval, navigating to pending page');
              navigate('/pending-approval');
              return;
            } else if (alumniData.admin_approval_status === 'approved') {
              // Check if we're on auth pages and redirect to dashboard
              const currentPath = window.location.pathname;
              console.log('Profile approved, current path:', currentPath);
              if (currentPath.includes('/auth/') || currentPath === '/login' || currentPath === '/') {
                console.log('Navigating to dashboard');
                navigate('/dashboard');
              } else {
                console.log('Already on appropriate page, no redirect needed');
              }
              return;
            }
          } else {
            // No alumni profile exists, redirect to onboarding
            const currentPath = window.location.pathname;
            console.log('No alumni profile found, current path:', currentPath);
            if (!currentPath.includes('/onboarding')) {
              console.log('Redirecting to onboarding...');
              navigate('/onboarding');
            } else {
              console.log('Already on onboarding page, no redirect needed');
            }
            return;
          }
        } catch (alumniProfileError) {
          console.error('Exception while checking alumni profile:', alumniProfileError);
          // If there's an error checking the profile, assume no profile and redirect to onboarding
          const currentPath = window.location.pathname;
          console.log('Alumni profile check failed, redirecting to onboarding from path:', currentPath);
          if (!currentPath.includes('/onboarding')) {
            navigate('/onboarding');
          }
          return;
        }
      }

      // Handle other roles
      console.log('Handling other roles or final fallback');
      const currentPath = window.location.pathname;
      if (currentPath.includes('/auth/') || currentPath === '/login' || currentPath === '/') {
        console.log('On auth page, redirecting to dashboard for role:', role);
        // All authenticated users go to dashboard - UniversalDashboard will handle role-based rendering
        navigate('/dashboard');
      } else {
        console.log('Not on auth page, staying on current page:', currentPath);
      }

    } catch (error) {
      console.error('Error in checkUserRoleAndRedirect:', error);
      console.error('Error stack:', error.stack);
      
      // Fallback: if everything fails, try to redirect to onboarding for new users
      const currentPath = window.location.pathname;
      if (!currentPath.includes('/onboarding') && !currentPath.includes('/auth/') && !currentPath.includes('/login')) {
        console.log('Fallback: redirecting to onboarding due to error');
        navigate('/onboarding');
      }
    } finally {
      setIsCheckingRole(false);
    }
  };

  useEffect(() => {
    const getSession = async () => {
      try {
        setLoading(true);
        
        // Initialize auth store
        await initialize();
        
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Session error:', error);
          return;
        }

        if (session?.user) {
          console.log('Found existing session:', session.user.email);
          setUser({
            id: session.user.id,
            email: session.user.email,
            role: session.user.app_metadata?.role || 'alumni',
            is_active: true,
            is_verified: session.user.email_confirmed_at ? true : false,
            created_at: session.user.created_at,
            updated_at: session.user.updated_at
          });
          setSupabaseUser(session.user);
          
          if (session.user.email_confirmed_at) {
            await checkUserRoleAndRedirect(session.user);
          }
        } else {
          console.log('No existing session found');
        }
      } catch (error) {
        console.error('Error getting session:', error);
      } finally {
        setLoading(false);
      }
    };

    getSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session?.user?.email);

        if (event === 'SIGNED_IN' && session?.user) {
          // Skip SIGNED_IN events during logout process or if already checking role
          if (isLoggingOut || isCheckingRole) {
            console.log('Ignoring SIGNED_IN event during logout or role check');
            return;
          }
          
          // Check if we're not in the middle of a logout process
          // by verifying if user state is already cleared
          if (!user || user.id !== session.user.id) {
            setUser({
              id: session.user.id,
              email: session.user.email,
              role: session.user.app_metadata?.role || 'alumni',
              is_active: true,
              is_verified: session.user.email_confirmed_at ? true : false,
              created_at: session.user.created_at,
              updated_at: session.user.updated_at
            });
            setSupabaseUser(session.user);
            
            if (session.user.email_confirmed_at) {
              // Add a small delay to prevent rapid consecutive calls
              setTimeout(() => {
                checkUserRoleAndRedirect(session.user);
              }, 100);
            } else {
              navigate('/auth/email-verification');
            }
          }
        } else if (event === 'SIGNED_OUT') {
          console.log('Auth state change: SIGNED_OUT detected');
          clearAuth();
          navigate('/login');
        } else if (event === 'TOKEN_REFRESHED' && session?.user) {
          setSupabaseUser(session.user);
          // Don't redirect on token refresh unless user state is inconsistent
          if (!user) {
            setUser({
              id: session.user.id,
              email: session.user.email,
              role: session.user.app_metadata?.role || 'alumni',
              is_active: true,
              is_verified: session.user.email_confirmed_at ? true : false,
              created_at: session.user.created_at,
              updated_at: session.user.updated_at
            });
          }
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const register = async ({ email, password, role = 'alumni' }) => {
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
      return { data, error: null };
    } catch (error) {
      console.error('Registration error:', error);
      return { data: null, error };
    }
  };

  const login = async ({ email, password }) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('Login error:', error);
      return { data: null, error };
    }
  };

  const logout = async () => {
    try {
      console.log('Starting logout process...');
      setIsLoggingOut(true);
      setIsCheckingRole(false); // Reset role checking state
      
      // Clear auth state immediately to prevent any UI issues
      clearAuth();
      
      // Attempt Supabase signOut
      const { error } = await supabase.auth.signOut();
      
      if (error) {
        console.error('Supabase signOut error:', error);
        // Don't throw error, we already cleared local state
      }
      
      // Navigate to login page
      console.log('Logout completed, navigating to login');
      navigate('/login');
      
    } catch (error) {
      console.error('Logout error:', error);
      // Ensure auth is cleared and navigate to login
      clearAuth();
      navigate('/login');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const resetPassword = async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    return { error };
  };

  const resendEmailVerification = async () => {
    const { error } = await supabase.auth.resend({ type: 'signup' });
    return { error };
  };

  const value = {
    user,
    supabaseUser,
    profile,
    userRole,
    loading,
    isLoading: loading,
    register,
    login,
    logout,
    resetPassword,
    resendEmailVerification
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}; 