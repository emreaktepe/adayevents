import { supabase } from '../lib/supabase';
import { DEFAULT_PLATFORM_SETTINGS, PlatformSettings } from '../types/brand';

export const settingsService = {
  async getSettings(): Promise<PlatformSettings> {
    const { data, error } = await supabase.from('platform_settings').select('*').limit(1).maybeSingle();
    if (error) throw error;
    return { ...DEFAULT_PLATFORM_SETTINGS, ...(data || {}) } as PlatformSettings;
  },

  async updateSettings(
    updates: Partial<Omit<PlatformSettings, 'id' | 'updated_at'>>,
    userId: string
  ): Promise<void> {
    const settings = await this.getSettings();
    const { error } = await supabase
      .from('platform_settings')
      .update({ ...updates, updated_by: userId, updated_at: new Date().toISOString() })
      .eq('id', settings.id);
    if (error) throw error;
  },
};
