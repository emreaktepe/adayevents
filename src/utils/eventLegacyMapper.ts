import type { AdayEvent } from '../types/event';

export type LegacyEvent = AdayEvent & {
  image_url?: string | null;
  capacity?: number | null;
  registration_required?: boolean;
  allow_waitlist?: boolean;
  requires_receipt?: boolean;
  custom_fields?: unknown[];
  featured?: boolean;
  category?: string;
  type?: string;
  registration_deadline?: string | null;
  registered_count?: number;
  waitlist_count?: number;
  popup_event_role?: string | null;
  event_registrations?: Array<{ id: string; status?: string; user_id?: string | null; email?: string }>;
  primary_date?: string;
};

export function mapEventToLegacy(
  event: AdayEvent,
  extras?: { registrations?: LegacyEvent['event_registrations']; registeredCount?: number }
): LegacyEvent {
  return {
    ...event,
    image_url: event.cover_image_url,
    capacity: event.max_attendees,
    registration_required: event.registration_required ?? event.public_registration_open,
    allow_waitlist: event.allow_waitlist ?? true,
    requires_receipt: event.requires_receipt ?? false,
    custom_fields: event.custom_fields || [],
    featured: event.featured ?? false,
    category: event.category || 'social',
    type: event.type || 'public',
    registration_deadline: event.registration_deadline || event.end_date || event.start_date,
    registered_count: extras?.registeredCount ?? 0,
    waitlist_count: 0,
    event_registrations: extras?.registrations || [],
    primary_date: event.start_date,
    popup_event_role: event.popup_event_role,
  };
}
