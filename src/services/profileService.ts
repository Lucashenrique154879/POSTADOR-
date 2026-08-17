import { getSupabaseClient } from './supabaseClient';
import { DbProfile, mapDbProfileToUi } from '../types/supabase';
import { UserProfile } from '../types';

export const profileService = {
  /**
   * Busca o perfil do usuário pelo seu UUID
   */
  async getProfile(userId: string): Promise<{ profile: UserProfile | null; error: string | null }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { profile: null, error: 'Supabase não configurado.' };
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        // If not found, create a fallback profile
        if (error.code === 'PGRST116') {
          return { profile: null, error: null };
        }
        return { profile: null, error: error.message };
      }

      return { profile: mapDbProfileToUi(data as DbProfile), error: null };
    } catch (err: any) {
      return { profile: null, error: err?.message || 'Erro ao buscar perfil' };
    }
  },

  /**
   * Atualiza ou cria o perfil no Supabase
   */
  async updateProfile(
    userId: string, 
    updates: Partial<UserProfile>
  ): Promise<{ profile: UserProfile | null; error: string | null }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { profile: null, error: 'Supabase não configurado.' };
    }

    try {
      const dbUpdates: Partial<DbProfile> = {
        updated_at: new Date().toISOString(),
      };

      if (updates.name !== undefined) dbUpdates.name = updates.name;
      if (updates.avatarUrl !== undefined) dbUpdates.avatar_url = updates.avatarUrl;
      if (updates.company !== undefined) dbUpdates.company = updates.company;
      if (updates.timezone !== undefined) dbUpdates.timezone = updates.timezone;
      if (updates.dateFormat !== undefined) dbUpdates.date_format = updates.dateFormat;
      if (updates.notifyStatus !== undefined) dbUpdates.notify_status = updates.notifyStatus;
      if (updates.weeklySummary !== undefined) dbUpdates.weekly_summary = updates.weeklySummary;
      if (updates.isPro !== undefined) dbUpdates.is_pro = updates.isPro;

      const { data, error } = await supabase
        .from('profiles')
        .upsert({ id: userId, ...dbUpdates })
        .select()
        .single();

      if (error) {
        return { profile: null, error: error.message };
      }

      return { profile: mapDbProfileToUi(data as DbProfile), error: null };
    } catch (err: any) {
      return { profile: null, error: err?.message || 'Erro ao atualizar perfil' };
    }
  },
};
