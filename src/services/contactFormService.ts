import { supabase } from '../lib/supabase';
import type {
  ContactFormInput,
  ContactFormStatus,
  ContactFormSubmission,
} from '../types/contactForm';

const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidContactEmail(email: string): boolean {
  return EMAIL_FORMAT.test(email.trim().toLowerCase());
}

export async function submitContactForm(
  input: ContactFormInput,
  userId?: string | null
): Promise<void> {
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();
  const message = input.message.trim();

  if (!firstName || !lastName) {
    throw new Error('Ad ve soyad zorunludur.');
  }
  if (!isValidContactEmail(email)) {
    throw new Error('Geçerli bir e-posta adresi girin.');
  }
  if (!message) {
    throw new Error('Mesaj alanı zorunludur.');
  }

  const { error } = await supabase.from('contact_form_submissions').insert({
    first_name: firstName,
    last_name: lastName,
    email,
    phone: phone || null,
    message,
    source: input.source ?? 'contact_form',
    user_id: userId ?? null,
  });

  if (error) {
    console.error('submitContactForm error:', error);
    throw new Error('Form gönderilemedi. Lütfen daha sonra tekrar deneyin.');
  }
}

export async function fetchContactFormSubmissions(
  statusFilter?: ContactFormStatus | 'all'
): Promise<ContactFormSubmission[]> {
  let query = supabase
    .from('contact_form_submissions')
    .select('*')
    .order('created_at', { ascending: false });

  if (statusFilter && statusFilter !== 'all') {
    query = query.eq('status', statusFilter);
  }

  const { data, error } = await query;

  if (error) {
    console.error('fetchContactFormSubmissions error:', error);
    throw new Error('İletişim formları yüklenemedi.');
  }

  return (data ?? []) as ContactFormSubmission[];
}

export async function fetchNewContactFormCount(): Promise<number> {
  const { count, error } = await supabase
    .from('contact_form_submissions')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'new');

  if (error) {
    console.error('fetchNewContactFormCount error:', error);
    return 0;
  }

  return count ?? 0;
}

export async function fetchContactFormStats(): Promise<Record<ContactFormStatus, number>> {
  const statuses: ContactFormStatus[] = ['new', 'read', 'resolved'];
  const counts = await Promise.all(
    statuses.map(async (status) => {
      const { count, error } = await supabase
        .from('contact_form_submissions')
        .select('*', { count: 'exact', head: true })
        .eq('status', status);

      if (error) {
        console.error('fetchContactFormStats error:', error);
        return 0;
      }
      return count ?? 0;
    })
  );

  return { new: counts[0], read: counts[1], resolved: counts[2] };
}

export async function updateContactFormStatus(
  id: string,
  status: ContactFormStatus,
  adminNotes?: string
): Promise<void> {
  const payload: { status: ContactFormStatus; admin_notes?: string } = { status };
  if (adminNotes !== undefined) {
    payload.admin_notes = adminNotes;
  }

  const { error } = await supabase
    .from('contact_form_submissions')
    .update(payload)
    .eq('id', id);

  if (error) {
    console.error('updateContactFormStatus error:', error);
    throw new Error('Durum güncellenemedi.');
  }
}
