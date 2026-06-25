/** Etkinlikte admin tarafından tanımlanmış özel kayıt alanı var mı (ör. TC Kimlik No) */
export const hasCustomFields = (event: any): boolean =>
  Array.isArray(event?.custom_fields) && event.custom_fields.some((f: any) => f?.label);

/** DB'de kolon adı attendance_status; eski kayıtlarla uyum için status'a da bakılır */
export const getRegistrationStatus = (reg: any): string =>
  reg?.attendance_status || reg?.status || 'registered';

/** Kontenjan dolu mu */
export const isEventAtCapacity = (event: any): boolean => {
  const capacity = event?.max_attendees || event?.capacity;
  if (!capacity) return false;
  const registeredCount =
    event.registered_count ??
    (event.event_registrations || []).filter((reg) => getRegistrationStatus(reg) === 'registered').length;
  return registeredCount >= capacity;
};

/** Zorunlu özel alan tanımlı mı */
export const hasRequiredCustomFields = (event: any): boolean =>
  Array.isArray(event?.custom_fields) &&
  event.custom_fields.some((f: any) => f?.required && f?.label);

/** Dekont veya özel alan nedeniyle ek kayıt adımı gerekli mi */
export const needsRegistrationExtraStep = (event: any): boolean =>
  !!event?.requires_receipt || hasCustomFields(event);

/** Kayıt verisinde zorunlu özel alanlar dolu mu; eksik alan varsa döner */
export const findMissingRequiredCustomField = (
  customFields: any[] | null | undefined,
  extraData: Record<string, unknown> | null | undefined
): { label: string } | undefined => {
  const fields = Array.isArray(customFields) ? customFields : [];
  const extra = extraData || {};
  return fields
    .filter((f) => f?.required && f?.label)
    .find((f) => !String(extra[f.label] ?? '').trim());
};
