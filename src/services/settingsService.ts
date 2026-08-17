import { getSupabaseClient } from './supabaseClient';
import { DbUserSettings } from '../types/supabase';

export const settingsService = {
  /**
   * Obtém as configurações do usuário
   */
  async getSettings(userId: string): Promise<{ settings: DbUserSettings | null; error: string | null }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { settings: null, error: 'Supabase não configurado.' };
    }

    try {
      const { data, error } = await supabase
        .from('user_settings')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return { settings: null, error: null };
        }
        return { settings: null, error: error.message };
      }

      return { settings: data as DbUserSettings, error: null };
    } catch (err: any) {
      return { settings: null, error: err?.message || 'Erro ao buscar configurações' };
    }
  },

  /**
   * Atualiza as configurações do usuário
   */
  async updateSettings(
    userId: string,
    updates: Partial<{ timezone: string; notifications_enabled: boolean; weekly_summary: boolean; date_format: string; post_schedule: string[]; post_schedule_mode: string }>
  ): Promise<{ settings: DbUserSettings | null; error: string | null }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { settings: null, error: 'Supabase não configurado.' };
    }

    try {
      const { data, error } = await supabase
        .from('user_settings')
        .upsert({
          user_id: userId,
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) {
        return { settings: null, error: error.message };
      }

      return { settings: data as DbUserSettings, error: null };
    } catch (err: any) {
      return { settings: null, error: err?.message || 'Erro ao atualizar configurações' };
    }
  },
};
