import { getSupabaseClient } from './supabaseClient';
import { DbPostMedia, DbMediaType } from '../types/supabase';
import { MediaItem } from '../types';

export const mediaService = {
  /**
   * Faz upload de arquivo real para o Supabase Storage no bucket 'media'
   * Estrutura: {userId}/posts/{postId}/{fileName}
   */
  async uploadFileToStorage(
    file: File | Blob,
    fileName: string,
    userId: string,
    postId: string
  ): Promise<{ publicUrl: string; storagePath: string; error: string | null }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { publicUrl: '', storagePath: '', error: 'Supabase não configurado.' };
    }

    try {
      const sanitizedName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
      const uniqueSuffix = Date.now() + '-' + Math.random().toString(36).substring(2, 7);
      const storagePath = `${userId}/posts/${postId}/${uniqueSuffix}_${sanitizedName}`;

      const { data, error } = await supabase.storage
        .from('media')
        .upload(storagePath, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type || 'image/jpeg',
        });

      if (error) {
        return { publicUrl: '', storagePath: '', error: error.message };
      }

      // Obtém URL pública
      const { data: publicUrlData } = supabase.storage
        .from('media')
        .getPublicUrl(storagePath);

      return {
        publicUrl: publicUrlData.publicUrl,
        storagePath: storagePath,
        error: null,
      };
    } catch (err: any) {
      return { publicUrl: '', storagePath: '', error: err?.message || 'Erro no upload de mídia' };
    }
  },

  /**
   * Salva registro de mídia na tabela post_media
   */
  async createPostMediaRecord(data: {
    postId: string;
    userId: string;
    mediaType: DbMediaType;
    storagePath: string;
    publicUrl: string;
    fileName: string;
    mimeType?: string;
    fileSize?: number;
    sortOrder?: number;
    width?: number;
    height?: number;
    durationSeconds?: number;
  }): Promise<{ media: DbPostMedia | null; error: string | null }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { media: null, error: 'Supabase não configurado.' };
    }

    try {
      const { data: record, error } = await supabase
        .from('post_media')
        .insert({
          post_id: data.postId,
          user_id: data.userId,
          media_type: data.mediaType,
          storage_path: data.storagePath,
          public_url: data.publicUrl,
          file_name: data.fileName,
          mime_type: data.mimeType || (data.mediaType === 'video' ? 'video/mp4' : 'image/jpeg'),
          file_size: data.fileSize || 1024 * 1024,
          sort_order: data.sortOrder || 0,
          width: data.width || null,
          height: data.height || null,
          duration_seconds: data.durationSeconds || null,
        })
        .select()
        .single();

      if (error) {
        return { media: null, error: error.message };
      }

      return { media: record as DbPostMedia, error: null };
    } catch (err: any) {
      return { media: null, error: err?.message || 'Erro ao registrar mídia' };
    }
  },

  /**
   * Remove arquivos do Supabase Storage
   */
  async deleteStorageFiles(paths: string[]): Promise<{ error: string | null }> {
    const supabase = getSupabaseClient();
    if (!supabase || paths.length === 0) {
      return { error: null };
    }

    try {
      const { error } = await supabase.storage.from('media').remove(paths);
      if (error) return { error: error.message };
      return { error: null };
    } catch (err: any) {
      return { error: err?.message || 'Erro ao remover arquivos do Storage' };
    }
  },

  /**
   * Converte MediaItem do UI para registro no banco de dados
   */
  mapMediaItemToDb(item: MediaItem, postId: string, userId: string, sortOrder: number): Partial<DbPostMedia> {
    return {
      post_id: postId,
      user_id: userId,
      media_type: item.type,
      storage_path: `${userId}/posts/${postId}/${item.name}`,
      public_url: item.url,
      file_name: item.name,
      mime_type: item.type === 'video' ? 'video/mp4' : 'image/jpeg',
      file_size: 1500000,
      sort_order: sortOrder,
    };
  },
};
