/** Etkinlik konum/mekan metnini tutarlı biçimde döndürür. */
export function getEventLocationText(event: {
  location?: string | { address?: string; venue?: string; onlineLink?: string };
  venue?: string | null;
}): string {
  const location = event.location;
  const venue = event.venue?.trim();

  if (typeof location === 'string' && location.trim()) {
    return venue ? `${location.trim()}, ${venue}` : location.trim();
  }

  if (venue) return venue;

  if (location && typeof location === 'object') {
    const parts = [location.address, location.venue].filter(Boolean);
    if (parts.length > 0) return parts.join(', ');
    if (location.onlineLink) return 'Online etkinlik';
  }

  return 'Konum bilgisi yok';
}
