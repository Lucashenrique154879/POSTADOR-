import { getSupabaseClient } from './supabaseClient';
import { DbSocialAccount, mapDbSocialAccountToUi } from '../types/supabase';
import { ConnectedAccount, SocialNetwork } from '../types';

export const socialAccountsService = {
  /**
   * Busca todas as contas sociais vinculadas ao usuário
   */
  async getSocialAccounts(userId: string): Promise<{ accounts: ConnectedAccount[]; raw: DbSocialAccount[]; error: string | null }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { accounts: [], raw: [], error: 'Supabase não configurado.' };
    }

    try {
      const { data, error } = await supabase
        .from('social_accounts')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true });

      if (error) {
        return { accounts: [], raw: [], error: error.message };
      }

      const raw = (data || []) as DbSocialAccount[];
      const accounts = raw.map(mapDbSocialAccountToUi);
      return { accounts, raw, error: null };
    } catch (err: any) {
      return { accounts: [], raw: [], error: err?.message || 'Erro ao buscar contas sociais' };
    }
  },

  /**
   * Sincroniza contas iniciais para um usuário novo
   */
  async syncAccounts(userId: string, initialAccounts: ConnectedAccount[]): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    for (const acc of initialAccounts) {
      try {
        const platform = acc.platform === 'facebook' ? 'facebook_page' : acc.platform;
        await supabase.from('social_accounts').insert({
          user_id: userId,
          platform,
          platform_account_id: acc.platformAccountId || null,
          account_name: acc.name,
          username: acc.username,
          account_type: acc.accountType || (platform === 'facebook_page' ? 'Página do Facebook' : 'Perfil Comercial'),
          profile_picture_url: acc.avatarUrl || null,
          followers_count: acc.followers || '0',
          status: acc.connected ? 'connected' : 'disconnected',
        });
      } catch (e) {
        // Ignora erros duplicados
      }
    }
  },

  /**
   * Cria uma nova conta social conectada (ex: Página do Facebook ou Instagram)
   */
  async createSocialAccount(
    userId: string,
    account: {
      platform: SocialNetwork;
      accountName: string;
      username: string;
      accountType?: string;
      profilePictureUrl?: string;
      followersCount?: string;
      platformAccountId?: string;
      status?: 'connected' | 'disconnected' | 'expired' | 'error';
    }
  ): Promise<{ account: ConnectedAccount | null; error: string | null }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { account: null, error: 'Supabase não configurado.' };
    }

    try {
      const platform = account.platform === 'facebook' ? 'facebook_page' : account.platform;
      const { data, error } = await supabase
        .from('social_accounts')
        .insert({
          user_id: userId,
          platform,
          platform_account_id: account.platformAccountId || null,
          account_name: account.accountName,
          username: account.username,
          account_type: account.accountType || (platform === 'facebook_page' ? 'Página do Facebook' : 'Perfil Comercial'),
          profile_picture_url: account.profilePictureUrl || null,
          followers_count: account.followersCount || '0',
          status: account.status || 'connected',
        })
        .select()
        .single();

      if (error) {
        return { account: null, error: error.message };
      }

      return { account: mapDbSocialAccountToUi(data as DbSocialAccount), error: null };
    } catch (err: any) {
      return { account: null, error: err?.message || 'Erro ao criar conta social' };
    }
  },

  /**
   * Alterna status de conexão da conta (Conectado / Desconectado)
   */
  async toggleAccountConnection(
    accountId: string, 
    currentStatus: 'connected' | 'disconnected' | boolean
  ): Promise<{ success: boolean; newStatus: 'connected' | 'disconnected'; error: string | null }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { success: false, newStatus: 'disconnected', error: 'Supabase não configurado.' };
    }

    const isCurrentlyConnected = typeof currentStatus === 'boolean' ? currentStatus : currentStatus === 'connected';
    const nextStatus: 'connected' | 'disconnected' = isCurrentlyConnected ? 'disconnected' : 'connected';

    try {
      const { error } = await supabase
        .from('social_accounts')
        .update({
          status: nextStatus,
          updated_at: new Date().toISOString(),
        })
        .eq('id', accountId);

      if (error) {
        return { success: false, newStatus: isCurrentlyConnected ? 'connected' : 'disconnected', error: error.message };
      }

      return { success: true, newStatus: nextStatus, error: null };
    } catch (err: any) {
      return { success: false, newStatus: isCurrentlyConnected ? 'connected' : 'disconnected', error: err?.message || 'Erro ao atualizar status da conta' };
    }
  },

  /**
   * Remove uma conta social
   */
  async deleteSocialAccount(accountId: string): Promise<{ success: boolean; error: string | null }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { success: false, error: 'Supabase não configurado.' };
    }

    try {
      const { error } = await supabase
        .from('social_accounts')
        .delete()
        .eq('id', accountId);

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, error: null };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Erro ao remover conta social' };
    }
  },
};
