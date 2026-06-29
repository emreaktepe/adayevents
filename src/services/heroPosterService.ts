import { supabase } from '../lib/supabase';

export interface HeroPoster {
  id: string;
  image_url: string;
  storage_path?: string | null;
  title?: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

/** public/aday-brand içindeki hazır afişler — tablo boşsa/erişilemezse yedek */
const FALLBACK_POSTERS: HeroPoster[] = [
  { id: 'fb-1', image_url: '/aday-brand/monk-poster.png', title: 'A DAY at The Monk', is_active: true, sort_order: 0, created_at: '' },
  { id: 'fb-2', image_url: '/aday-brand/coming-soon.png', title: 'Coming Soon', is_active: true, sort_order: 1, created_at: '' },
  { id: 'fb-3', image_url: '/aday-brand/pop-up-bag.png', title: 'Pop-Up Market', is_active: true, sort_order: 2, created_at: '' },
];

export const heroPosterService = {
  fallbackPosters: FALLBACK_POSTERS,

  /** Ziyaretçi tarafı: aktif afişler (tablo yoksa yedek döner) */
  async getActivePosters(): Promise<HeroPoster[]> {
    try {
      const { data, error } = await supabase
        .from('hero_posters')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      const posters = (data || []) as HeroPoster[];
      return posters.length > 0 ? posters : FALLBACK_POSTERS;
    } catch {
      return FALLBACK_POSTERS;
    }
  },

  /** Admin tarafı: tüm afişler */
  async getAllPosters(): Promise<HeroPoster[]> {
    const { data, error } = await supabase
      .from('hero_posters')
      .select('*')
      .order('sort_order', { ascending: true });
    if (error) throw error;
    return (data || []) as HeroPoster[];
  },

  async uploadPoster(file: File, adminId: string, title?: string): Promise<HeroPoster> {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `hero/${adminId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: uploadError } = await supabase.storage.from('brand-assets').upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || `image/${ext === 'jpg' ? 'jpeg' : ext}`,
    });
    if (uploadError) {
      throw new Error(
        uploadError.message.includes('Bucket not found')
          ? "brand-assets bucket bulunamadı. Supabase'de migration'ları çalıştırın."
          : `Afiş yüklenemedi: ${uploadError.message}`
      );
    }
    const { data: urlData } = supabase.storage.from('brand-assets').getPublicUrl(path);

    const { count } = await supabase.from('hero_posters').select('id', { count: 'exact', head: true });
    const { data, error } = await supabase
      .from('hero_posters')
      .insert({
        image_url: urlData.publicUrl,
        storage_path: path,
        title: title?.trim() || null,
        is_active: true,
        sort_order: count ?? 0,
      })
      .select('*')
      .single();
    if (error) throw error;
    return data as HeroPoster;
  },

  async toggleActive(id: string, isActive: boolean): Promise<void> {
    const { error } = await supabase.from('hero_posters').update({ is_active: isActive }).eq('id', id);
    if (error) throw error;
  },

  async deletePoster(poster: HeroPoster): Promise<void> {
    if (poster.storage_path) {
      await supabase.storage.from('brand-assets').remove([poster.storage_path]);
    }
    const { error } = await supabase.from('hero_posters').delete().eq('id', poster.id);
    if (error) throw error;
  },
};

/** Diziden rastgele n eleman seç (Fisher-Yates) */
export function pickRandom<T>(arr: T[], n: number): T[] {
  if (arr.length <= n) return [...arr];
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}
