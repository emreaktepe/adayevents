export type EventStatus = 'draft' | 'published' | 'cancelled' | 'completed';

export type EventBrandApplicationStatus = 'pending' | 'approved' | 'rejected';

export type EventRegistrationStatus = 'registered' | 'waitlist' | 'cancelled' | 'attended';

export type PopupEventRole = 'brand_application' | 'public_visitor';

export type EventType = 'public' | 'members_only';



export interface EventCustomField {

  id: string;

  label: string;

  type: 'text' | 'number';

  required: boolean;

}



export interface AdayEvent {

  id: string;

  slug: string;

  title: string;

  description?: string | null;

  start_date: string;

  end_date?: string | null;

  location?: string | null;

  venue?: string | null;

  cover_image_url?: string | null;

  status: EventStatus;

  max_brand_slots?: number | null;

  brand_applications_open: boolean;

  public_registration_open: boolean;

  max_attendees?: number | null;

  price?: number | null;

  popup_event_role?: PopupEventRole | null;

  category?: string | null;

  type?: EventType | null;

  featured?: boolean;

  show_attendee_count?: boolean;

  custom_fields?: EventCustomField[];

  requires_receipt?: boolean;

  receipt_note?: string | null;

  payment_description?: string | null;

  allow_waitlist?: boolean;

  registration_required?: boolean;

  registration_deadline?: string | null;

  created_by?: string | null;

  created_at: string;

  updated_at: string;

  registration_count?: number;

  brand_application_counts?: EventBrandApplicationCounts;

}



export interface EventFormInput {

  title: string;

  description?: string;

  start_date: string;

  end_date?: string;

  location?: string;

  venue?: string;

  cover_image_url?: string;

  status?: EventStatus;

  max_brand_slots?: number | null;

  brand_applications_open?: boolean;

  public_registration_open?: boolean;

  max_attendees?: number | null;

  price?: number | null;

  category?: string;

  type?: EventType;

  featured?: boolean;

  show_attendee_count?: boolean;

  custom_fields?: EventCustomField[];

  requires_receipt?: boolean;

  receipt_note?: string;

  payment_description?: string;

  allow_waitlist?: boolean;

  registration_required?: boolean;

  registration_deadline?: string;

}



export interface EventBrandApplicationCounts {
  pending: number;
  approved: number;
  rejected: number;
  total: number;
}

export interface EventBrandApplication {

  id: string;

  event_id: string;

  brand_id: string;

  user_id: string;

  status: EventBrandApplicationStatus;

  admin_notes?: string | null;

  booth_notes?: string | null;

  created_at: string;

  updated_at: string;

  brand?: { id: string; name: string; slug: string; logo_url?: string | null; status?: string };

  event?: AdayEvent;

  applicant_email?: string | null;

  applicant_name?: string | null;

}



export interface EventRegistration {

  id: string;

  event_id: string;

  user_id?: string | null;

  name: string;

  email: string;

  phone?: string | null;

  status: EventRegistrationStatus;

  extra_data?: Record<string, unknown>;

  receipt_file_path?: string | null;

  created_at: string;

}



export interface EventRegistrationInput {

  name: string;

  email: string;

  phone?: string;

}


