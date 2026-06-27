import type { BilgiArchiveItem } from '../types/bilgiArchive';

export interface ArchiveShowroomFilters {
  graduationYear: string;
  faculty: string;
  search: string;
}

export interface ShowroomGroup {
  key: string;
  label: string;
  year: number | null;
  subtitle?: string;
  items: BilgiArchiveItem[];
}

function hasActiveFilters(filters: ArchiveShowroomFilters): boolean {
  return (
    filters.search.trim().length > 0 ||
    filters.graduationYear !== 'all' ||
    filters.faculty !== 'all'
  );
}

function shuffleItems(items: BilgiArchiveItem[]): BilgiArchiveItem[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildYearGroups(items: BilgiArchiveItem[]): ShowroomGroup[] {
  const map = new Map<string, ShowroomGroup>();

  items.forEach((item) => {
    const year = item.graduation_year ?? item.academic_year ?? null;
    const key = year ? String(year) : 'diger';
    const existing = map.get(key);
    if (existing) {
      existing.items.push(item);
    } else {
      map.set(key, {
        key,
        label: year ? `${year} Mezunları` : 'Diğer Anılar',
        year,
        items: [item],
      });
    }
  });

  return Array.from(map.values()).sort((a, b) => {
    if (a.year === null) return 1;
    if (b.year === null) return -1;
    return b.year - a.year;
  });
}

export function buildShowroomGroups(
  items: BilgiArchiveItem[],
  filters: ArchiveShowroomFilters
): ShowroomGroup[] {
  if (items.length === 0) return [];

  if (!hasActiveFilters(filters)) {
    return [
      {
        key: 'all-random',
        label: 'Arşiv Vitrini',
        year: null,
        subtitle: 'Tüm anılar · karışık sıra',
        items: shuffleItems(items),
      },
    ];
  }

  const parts: string[] = [];
  if (filters.graduationYear !== 'all') parts.push(`${filters.graduationYear} mezunları`);
  if (filters.faculty !== 'all') parts.push(filters.faculty);
  if (filters.search.trim()) parts.push(`"${filters.search.trim()}"`);

  if (filters.graduationYear !== 'all' && filters.faculty === 'all' && !filters.search.trim()) {
    return [{
      key: `year-${filters.graduationYear}`,
      label: `${filters.graduationYear} Mezunları`,
      year: parseInt(filters.graduationYear, 10),
      subtitle: `${items.length} anı`,
      items,
    }];
  }

  if (filters.faculty !== 'all' && filters.graduationYear === 'all' && !filters.search.trim()) {
    return [{
      key: `faculty-${filters.faculty}`,
      label: filters.faculty,
      year: null,
      subtitle: `${items.length} anı`,
      items,
    }];
  }

  if (filters.search.trim() && filters.graduationYear === 'all' && filters.faculty === 'all') {
    return [{
      key: 'search',
      label: 'Arama Sonuçları',
      year: null,
      subtitle: `"${filters.search.trim()}" · ${items.length} anı`,
      items,
    }];
  }

  if (filters.graduationYear === 'all') {
    const byYear = buildYearGroups(items);
    if (byYear.length > 1) {
      return byYear.map((g) => ({
        ...g,
        subtitle: parts.length ? parts.join(' · ') : undefined,
      }));
    }
  }

  return [{
    key: 'filtered',
    label: parts.join(' · ') || 'Filtrelenmiş Anılar',
    year: filters.graduationYear !== 'all' ? parseInt(filters.graduationYear, 10) : null,
    subtitle: `${items.length} anı`,
    items,
  }];
}
