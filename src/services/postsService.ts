import { getSupabaseClient } from './supabaseClient';
import { 
  DbPost, 
  DbPostWithRelations, 
  DbPostType, 
  DbPostStatus, 
  mapDbPostToUiPost 
} from '../types/supabase';
import { Post, SocialNetwork, PostType, MediaItem } from '../types';
import { mediaService } from './mediaService';

export interface PostFilters {
  status?: string;
  type?: string;
  search?: string;
}

export const postsService = {
  /**
   * Busca todas as publicações do usuário com mídias e publicações em redes relacionadas
   */
  async getPosts(userId: string, filters?: PostFilters): Promise<{ posts: Post[]; error: string | null }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { posts: [], error: 'Supabase não configurado.' };
    }

    try {
      let query = supabase
        .from('posts')
        .select(`
          *,
          post_media (*),
          post_publications (
            *,
            social_accounts (*)
          )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (filters?.status && filters.status !== 'all' && filters.status !== 'todas') {
        const dbStatus = mapUiStatusToDb(filters.status);
        if (dbStatus) {
          query = query.eq('status', dbStatus);
        }
      }

      if (filters?.type && filters.type !== 'all') {
        const dbType = mapUiTypeToDb(filters.type);
        if (dbType) {
          query = query.eq('type', dbType);
        }
      }

      const { data, error } = await query;

      if (error) {
        return { posts: [], error: error.message };
      }

      const rawPosts = (data || []) as DbPostWithRelations[];
      let posts = rawPosts.map(mapDbPostToUiPost);

      if (filters?.search && filters.search.trim()) {
        const term = filters.search.toLowerCase();
        posts = posts.filter(p => 
          p.title.toLowerCase().includes(term) || 
          p.caption.toLowerCase().includes(term) ||
          p.tags.some(t => t.toLowerCase().includes(term))
        );
      }

      return { posts, error: null };
    } catch (err: any) {
      return { posts: [], error: err?.message || 'Erro ao carregar publicações' };
    }
  },

  /**
   * Cria uma nova publicação completa (posts + post_media + post_publications)
   */
  async createPost(
    userId: string,
    post: Partial<Post>,
    socialAccountMap?: { [platform: string]: string } // platform -> social_account_id
  ): Promise<{ post: Post | null; error: string | null }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { post: null, error: 'Supabase não configurado.' };
    }

    try {
      const dbType = mapUiTypeToDb(post.type || 'feed');
      const dbStatus = mapUiStatusToDb(post.status || 'rascunho');
      const scheduledAt = post.scheduledDate && post.scheduledTime 
        ? new Date(`${post.scheduledDate}T${post.scheduledTime}:00`).toISOString()
        : new Date().toISOString();

      // 1. Insere o Post na tabela posts
      const { data: createdPost, error: postError } = await supabase
        .from('posts')
        .insert({
          user_id: userId,
          title: post.title || post.caption?.slice(0, 40) || 'Nova Publicação',
          caption: post.caption || '',
          type: dbType,
          status: dbStatus,
          scheduled_at: scheduledAt,
          timezone: 'America/Sao_Paulo',
          tags: post.tags || [],
          likes_count: post.likesCount || 0,
          comments_count: post.commentsCount || 0,
        })
        .select()
        .single();

      if (postError || !createdPost) {
        return { post: null, error: postError?.message || 'Falha ao criar post' };
      }

      const postId = createdPost.id;

      // 2. Insere as mídias associadas na tabela post_media
      if (post.media && post.media.length > 0) {
        const mediaInserts = post.media.map((m, idx) => ({
          post_id: postId,
          user_id: userId,
          media_type: m.type,
          storage_path: `${userId}/posts/${postId}/${m.name}`,
          public_url: m.url,
          file_name: m.name,
          mime_type: m.type === 'video' ? 'video/mp4' : 'image/jpeg',
          file_size: 2000000,
          sort_order: idx + 1,
        }));

        await supabase.from('post_media').insert(mediaInserts);
      }

      // 3. Insere as publicações em redes (post_publications)
      const targetPlatforms: string[] = (post.platforms || ['instagram']).map(p => p === 'facebook' ? 'facebook_page' : p);
      
      // Busca as contas sociais do usuário se não foram passadas
      let accountIds: string[] = post.targetAccountIds || [];
      if (accountIds.length === 0 && socialAccountMap) {
        accountIds = targetPlatforms
          .map(p => socialAccountMap[p as SocialNetwork])
          .filter(Boolean);
      }

      if (accountIds.length === 0) {
        const { data: accounts } = await supabase
          .from('social_accounts')
          .select('id, platform')
          .eq('user_id', userId)
          .eq('status', 'connected');

        if (accounts && accounts.length > 0) {
          const matching = accounts.filter(a => {
            const norm = a.platform === 'facebook' ? 'facebook_page' : a.platform;
            return targetPlatforms.includes(norm);
          });
          accountIds = matching.map(a => a.id);
        }
      }

      if (accountIds.length > 0) {
        const pubInserts = accountIds.map(accId => ({
          post_id: postId,
          social_account_id: accId,
          status: dbStatus === 'published' ? 'published' : 'pending',
        }));
        await supabase.from('post_publications').insert(pubInserts);
      }

      // 4. Retorna o post completo formatado
      const { data: fullPost } = await supabase
        .from('posts')
        .select(`
          *,
          post_media (*),
          post_publications (
            *,
            social_accounts (*)
          )
        `)
        .eq('id', postId)
        .single();

      if (fullPost) {
        return { post: mapDbPostToUiPost(fullPost as DbPostWithRelations), error: null };
      }

      return { post: null, error: null };
    } catch (err: any) {
      return { post: null, error: err?.message || 'Erro ao persistir publicação no banco' };
    }
  },

  /**
   * Cria múltiplos posts em lote
   */
  async createBulkPosts(userId: string, posts: Post[]): Promise<{ count: number; error: string | null }> {
    let createdCount = 0;
    for (const post of posts) {
      const res = await this.createPost(userId, post);
      if (res.post) createdCount++;
    }
    return { count: createdCount, error: null };
  },

  /**
   * Atualiza uma publicação existente no Supabase
   */
  async updatePost(
    postId: string,
    post: Partial<Post>
  ): Promise<{ post: Post | null; error: string | null }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { post: null, error: 'Supabase não configurado.' };
    }

    try {
      const updates: Partial<DbPost> = {
        updated_at: new Date().toISOString(),
      };

      if (post.title !== undefined) updates.title = post.title;
      if (post.caption !== undefined) updates.caption = post.caption;
      if (post.type !== undefined) updates.type = mapUiTypeToDb(post.type);
      if (post.status !== undefined) updates.status = mapUiStatusToDb(post.status);
      if (post.tags !== undefined) updates.tags = post.tags;
      if (post.errorMessage !== undefined) updates.error_message = post.errorMessage;
      
      if (post.scheduledDate && post.scheduledTime) {
        updates.scheduled_at = new Date(`${post.scheduledDate}T${post.scheduledTime}:00`).toISOString();
      }

      const { data, error } = await supabase
        .from('posts')
        .update(updates)
        .eq('id', postId)
        .select(`
          *,
          post_media (*),
          post_publications (
            *,
            social_accounts (*)
          )
        `)
        .single();

      if (error) {
        return { post: null, error: error.message };
      }

      return { post: mapDbPostToUiPost(data as DbPostWithRelations), error: null };
    } catch (err: any) {
      return { post: null, error: err?.message || 'Erro ao atualizar publicação' };
    }
  },

  /**
   * Exclui uma publicação (cascata no banco remove mídias e publicações)
   */
  async deletePost(postId: string): Promise<{ success: boolean; error: string | null }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { success: false, error: 'Supabase não configurado.' };
    }

    try {
      const { error } = await supabase
        .from('posts')
        .delete()
        .eq('id', postId);

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, error: null };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Erro ao excluir publicação' };
    }
  },

  /**
   * Simula publicação com sucesso (atualiza posts e post_publications)
   */
  async simulatePublish(postId: string): Promise<{ success: boolean; error: string | null }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { success: false, error: 'Supabase não configurado.' };
    }

    try {
      const now = new Date().toISOString();
      
      // Atualiza post
      await supabase
        .from('posts')
        .update({
          status: 'published',
          published_at: now,
          error_message: null,
          updated_at: now,
        })
        .eq('id', postId);

      // Atualiza post_publications
      await supabase
        .from('post_publications')
        .update({
          status: 'published',
          published_at: now,
          error_message: null,
          platform_post_id: 'mock_pub_' + Date.now(),
          updated_at: now,
        })
        .eq('post_id', postId);

      return { success: true, error: null };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Erro ao simular publicação' };
    }
  },

  /**
   * Simula erro de publicação
   */
  async simulateError(postId: string, errorMessage?: string): Promise<{ success: boolean; error: string | null }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { success: false, error: 'Supabase não configurado.' };
    }

    try {
      const now = new Date().toISOString();
      const msg = errorMessage || 'Falha temporária ao comunicar com a API da plataforma. Tente novamente.';

      await supabase
        .from('posts')
        .update({
          status: 'failed',
          error_message: msg,
          updated_at: now,
        })
        .eq('id', postId);

      await supabase
        .from('post_publications')
        .update({
          status: 'failed',
          error_message: msg,
          updated_at: now,
        })
        .eq('post_id', postId);

      return { success: true, error: null };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Erro ao simular falha' };
    }
  },
};

// ==============================================================================
// HELPERS
// ==============================================================================
function mapUiTypeToDb(type: string): DbPostType {
  if (type === 'carrossel') return 'carousel';
  if (type === 'reel' || type === 'reels') return 'reel';
  if (type === 'story') return 'story';
  return 'feed';
}

function mapUiStatusToDb(status: string): DbPostStatus {
  if (status === 'agendado') return 'scheduled';
  if (status === 'publicado') return 'published';
  if (status === 'erro') return 'failed';
  if (status === 'aguardando' || status === 'parcial') return 'partial';
  if (status === 'rascunho') return 'draft';
  return 'draft';
}
