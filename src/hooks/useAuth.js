import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import { useAuthStore } from '../store/auth';

// Create context
const AuthContext = createContext();

// Custom hook
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Provider component
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { setUser: setStoreUser } = useAuthStore();

  useEffect(() => {
    const getSession = async () => {
      const { data, error } = await supabase.auth.getUser();
      setUser(data?.user ?? null);
      setStoreUser(data?.user ?? null);
      setLoading(false);
    };
    getSession();
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setStoreUser(session?.user ?? null);
    });
    return () => {
      listener?.subscription.unsubscribe();
    };
  }, [setStoreUser]);

  const register = async ({ email, password }) => {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    setUser(data.user);
    setStoreUser(data.user);
    navigate('/onboarding', { replace: true });
    return data;
  };

  const login = async ({ email, password }) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('id, email, role, is_verified')
      .eq('email', email)
      .single();
    if (userError) throw userError;
    setUser(userData);
    setStoreUser(userData);
    return { user: userData };
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setStoreUser(null);
    navigate('/login', { replace: true });
  };

  const value = {
    user,
    loading,
    register,
    login,
    logout
  };

  return React.createElement(AuthContext.Provider, { value }, children);
}; 