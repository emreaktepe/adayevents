export type ContactFormStatus = 'new' | 'read' | 'resolved';

export type ContactFormSource =
  | 'contact_form'
  | 'iletisim_page'
  | 'onboarding_tc_duplicate';

export interface ContactFormSubmission {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  message: string;
  source: ContactFormSource | string;
  status: ContactFormStatus;
  admin_notes: string | null;
  user_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ContactFormInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  message: string;
  source?: ContactFormSource;
}
