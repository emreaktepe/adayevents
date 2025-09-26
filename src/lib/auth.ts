import { supabase } from './supabase';
import { Database } from '../types/supabase';

type User = Database['public']['Tables']['users']['Row'];
type Alumni = Database['public']['Tables']['alumni']['Row'];

export async function signUp(email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  });
  
  if (error) throw error;
  
  if (data.user) {
    await supabase.from('users').insert({
      id: data.user.id,
      email: data.user.email,
      role: 'alumni',
      is_active: true,
      is_verified: false,
    });
  }
  
  return data;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  
  if (error) throw error;
  
  if (data.user) {
    await supabase.from('users').update({
      last_login: new Date().toISOString(),
    }).eq('id', data.user.id);
  }
  
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function resetPassword(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) throw error;
}

export async function updatePassword(newPassword: string) {
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });
  if (error) throw error;
}

export async function getCurrentUser() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) throw error;
  return user;
}

export async function getUserProfile(userId: string) {
  const { data, error } = await supabase
    .from('alumni')
    .select('*')
    .eq('user_id', userId)
    .single();
    
  if (error) throw error;
  return data;
}

export async function updateUserProfile(userId: string, profile: Partial<Alumni>) {
  const { data, error } = await supabase
    .from('alumni')
    .update(profile)
    .eq('user_id', userId)
    .select()
    .single();
    
  if (error) throw error;
  return data;
}
