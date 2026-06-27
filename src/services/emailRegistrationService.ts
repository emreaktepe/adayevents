import { supabase } from '../lib/supabase';

export const EMAIL_DUPLICATE_MESSAGE =
  'Bu e-posta adresi ile kayıtlı bir kullanıcı bulunmaktadır.';

export const EMAIL_CHECK_UNAVAILABLE_MESSAGE =
  'E-posta doğrulaması şu an yapılamıyor. Lütfen daha sonra tekrar deneyin.';

export const normalizeEmail = (value?: string | null): string =>
  (value || '').trim().toLowerCase();

const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmailFormat(email: string): boolean {
  return EMAIL_FORMAT.test(normalizeEmail(email));
}

export async function isEmailRegistered(email: string): Promise<boolean> {
  const normalized = normalizeEmail(email);
  if (!isValidEmailFormat(normalized)) return false;

  const { data, error } = await supabase.rpc('is_email_registered', {
    p_email: normalized,
  });

  if (error) {
    console.error('is_email_registered RPC error:', error);
    throw new Error(EMAIL_CHECK_UNAVAILABLE_MESSAGE);
  }

  return Boolean(data);
}
