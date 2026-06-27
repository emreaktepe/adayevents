import { format } from 'date-fns';

/** Deterministic hash from string seed */
function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Fisher-Yates shuffle with seeded PRNG — same order all day, changes daily */
export function seededShuffle<T extends { id: string; is_featured?: boolean }>(
  items: T[],
  seed?: string
): T[] {
  const dailySeed = seed ?? format(new Date(), 'yyyy-MM-dd');
  const arr = [...items];

  // Featured items get slight boost: interleave toward front
  const featured = arr.filter((b) => b.is_featured);
  const regular = arr.filter((b) => !b.is_featured);

  const shuffle = (list: T[], offset: number): T[] => {
    const copy = [...list];
    let state = hashSeed(`${dailySeed}-${offset}`);
    for (let i = copy.length - 1; i > 0; i--) {
      state = (Math.imul(state, 1103515245) + 12345) >>> 0;
      const j = state % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const shuffledFeatured = shuffle(featured, 1);
  const shuffledRegular = shuffle(regular, 2);

  // Merge: every 3rd slot try featured if available
  const result: T[] = [];
  let fi = 0;
  let ri = 0;
  let idx = 0;
  while (fi < shuffledFeatured.length || ri < shuffledRegular.length) {
    if (idx % 3 === 0 && fi < shuffledFeatured.length) {
      result.push(shuffledFeatured[fi++]);
    } else if (ri < shuffledRegular.length) {
      result.push(shuffledRegular[ri++]);
    } else if (fi < shuffledFeatured.length) {
      result.push(shuffledFeatured[fi++]);
    }
    idx++;
  }
  return result;
}

export function slugifyBrandName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[ğ]/g, 'g')
    .replace(/[ü]/g, 'u')
    .replace(/[ş]/g, 's')
    .replace(/[ı]/g, 'i')
    .replace(/[ö]/g, 'o')
    .replace(/[ç]/g, 'c')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
}
