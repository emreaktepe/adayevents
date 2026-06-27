import { supabase } from '../lib/supabase';



export const TC_DUPLICATE_MESSAGE =

  'Bu TC Kimlik No ile kayıtlı bir üye zaten bulunmaktadır.';

export const TC_DUPLICATE_HINT =
  'Mevcut hesabınız varsa şifrenizi sıfırlayarak giriş yapabilirsiniz.';



export const TC_CHECK_UNAVAILABLE_MESSAGE =

  'TC Kimlik No doğrulaması şu an yapılamıyor. Lütfen daha sonra tekrar deneyin.';



export const normalizeTcNo = (value?: string | null): string =>

  (value || '').replace(/\D/g, '');



export async function isTcNoAvailable(

  tcNo: string,

  userId?: string | null

): Promise<boolean> {

  const normalized = normalizeTcNo(tcNo);

  if (normalized.length !== 11) return false;



  const { data, error } = await supabase.rpc('is_tc_no_available', {

    p_tc_no: normalized,

    p_user_id: userId ?? null,

  });



  if (error) {

    console.error('is_tc_no_available RPC error:', error);

    throw new Error(TC_CHECK_UNAVAILABLE_MESSAGE);

  }



  return Boolean(data);

}


