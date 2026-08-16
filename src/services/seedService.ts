import { getSupabaseClient } from './supabaseClient';
import { INITIAL_POSTS, INITIAL_ACCOUNTS } from '../mockData';
import { postsService } from './postsService';
import { socialAccountsService } from './socialAccountsService';

export const seedService = {
  /**
   * Popula o banco do Supabase com os dados iniciais de demonstração para o usuário autenticado
   */
  async seedDemoDataForUser(userId: string): Promise<{ success: boolean; count: number; error: string | null }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { success: false, count: 0, error: 'Supabase não configurado.' };
    }

    try {
      // 1. Cria contas sociais de demonstração
      const accountMap: { [platform: string]: string } = {};

      for (const acc of INITIAL_ACCOUNTS) {
        const { account } = await socialAccountsService.createSocialAccount(userId, {
          platform: acc.platform,
          accountName: acc.name,
          username: acc.username,
          accountType: acc.accountType,
          profilePictureUrl: acc.avatarUrl,
          followersCount: acc.followers || '10k',
          platformAccountId: acc.platformAccountId,
          status: acc.connected ? 'connected' : 'disconnected',
        });

        if (account) {
          accountMap[acc.platform] = account.id;
        }
      }

      // 2. Insere os posts de demonstração
      let postCount = 0;
      for (const post of INITIAL_POSTS) {
        await postsService.createPost(userId, post, accountMap);
        postCount++;
      }

      return { success: true, count: postCount, error: null };
    } catch (err: any) {
      return { success: false, count: 0, error: err?.message || 'Erro ao popular dados de demonstração' };
    }
  },

  /**
   * Verifica se o usuário já possui publicações cadastradas no Supabase
   */
  async userHasData(userId: string): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;

    try {
      const { count } = await supabase
        .from('posts')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId);

      return (count || 0) > 0;
    } catch {
      return false;
    }
  }
};
