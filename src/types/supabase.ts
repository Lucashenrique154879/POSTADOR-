import { Post, ConnectedAccount, UserProfile, SocialNetwork, PostType, PostStatus, MediaItem } from '../types';

export type DbPostType = 'feed' | 'carousel' | 'reel' | 'story';
export type DbPostStatus = 'draft' | 'scheduled' | 'published' | 'partial' | 'failed' | 'cancelled';
export type DbSocialPlatform = 'instagram' | 'facebook_page' | 'facebook' | 'linkedin' | 'tiktok' | 'twitter';
export type DbSocialStatus = 'connected' | 'disconnected' | 'expired' | 'error';
export type DbPublicationStatus = 'pending' | 'publishing' | 'published' | 'failed';
export type DbMediaType = 'image' | 'video';

export interface DbProfile {
  id: string; // auth.users(id)
  name: string | null;
  avatar_url: string | null;
  email: string | null;
  company: string | null;
  timezone: string;
  date_format: string;
  notify_status: boolean;
  weekly_summary: boolean;
  is_pro: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbUserSettings {
  id: string;
  user_id: string;
  timezone: string;
  notifications_enabled: boolean;
  weekly_summary?: boolean;
  date_format?: string;
  created_at: string;
  updated_at: string;
}

export interface DbSocialAccount {
  id: string;
  user_id: string;
  platform: DbSocialPlatform;
  platform_account_id: string | null;
  account_name: string | null;
  username: string | null;
  account_type: string | null;
  profile_picture_url: string | null;
  followers_count: string | null;
  access_token: string | null;
  token_expires_at: string | null;
  status: DbSocialStatus;
  created_at: string;
  updated_at: string;
}

export interface DbPost {
  id: string;
  user_id: string;
  title: string | null;
  type: DbPostType;
  caption: string | null;
  status: DbPostStatus;
  scheduled_at: string | null;
  timezone: string | null;
  tags: string[] | null;
  likes_count: number | null;
  comments_count: number | null;
  error_message: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbPostMedia {
  id: string;
  post_id: string;
  user_id: string;
  media_type: DbMediaType;
  storage_path: string;
  public_url: string | null;
  file_name: string | null;
  mime_type: string | null;
  file_size: number | null;
  sort_order: number;
  width: number | null;
  height: number | null;
  duration_seconds: number | null;
  created_at: string;
}

export interface DbPostPublication {
  id: string;
  post_id: string;
  social_account_id: string;
  status: DbPublicationStatus;
  platform_post_id: string | null;
  published_at: string | null;
  error_message: string | null;
  attempts: number;
  last_attempt_at: string | null;
  created_at: string;
  updated_at: string;
  // Optional join
  social_accounts?: DbSocialAccount;
}

export interface DbPostWithRelations extends DbPost {
  post_media?: DbPostMedia[];
  post_publications?: (DbPostPublication & {
    social_accounts?: DbSocialAccount;
  })[];
}

// ==============================================================================
// CONVERTERS: Supabase DB Models <-> Application UI Models
// ==============================================================================

/**
 * Normaliza o nome da plataforma para garantir que 'facebook' seja sempre tratado como 'facebook_page'
 */
export function normalizePlatform(platform: string | null | undefined): SocialNetwork {
  if (!platform) return 'instagram';
  if (platform === 'facebook' || platform === 'facebook_page') return 'facebook_page';
  return platform as SocialNetwork;
}

/**
 * Calcula o status geral do post a partir das publicações individuais de cada destino (Página FB, Instagram, etc)
 */
export function computePostStatusFromPublications(publications: DbPostPublication[]): DbPostStatus {
  if (!publications || publications.length === 0) return 'scheduled';

  const statuses = publications.map(p => p.status);
  const total = statuses.length;
  const publishedCount = statuses.filter(s => s === 'published').length;
  const failedCount = statuses.filter(s => s === 'failed').length;
  const pendingCount = statuses.filter(s => s === 'pending' || s === 'publishing').length;

  if (publishedCount === total) return 'published';
  if (failedCount === total) return 'failed';
  if (publishedCount > 0 && failedCount > 0) return 'partial';
  if (publishedCount > 0 && pendingCount > 0) return 'partial';
  if (pendingCount > 0) return 'scheduled';

  return 'scheduled';
}

export function mapDbPostToUiPost(dbPost: DbPostWithRelations): Post {
  const mediaItems: MediaItem[] = (dbPost.post_media || [])
    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
    .map(m => ({
      id: m.id,
      url: m.public_url || '',
      name: m.file_name || 'arquivo',
      size: m.file_size ? `${(m.file_size / (1024 * 1024)).toFixed(1)} MB` : '1.5 MB',
      type: m.media_type,
    }));

  const publications = dbPost.post_publications || [];
  const platforms: SocialNetwork[] = publications
    .map(pub => normalizePlatform(pub.social_accounts?.platform))
    .filter((v, i, a) => a.indexOf(v) === i); // unique

  // Destinos específicos vinculados (IDs de social_accounts)
  const targetAccountIds: string[] = publications
    .map(pub => pub.social_account_id)
    .filter(Boolean);

  // If no publications linked yet, default to instagram
  const finalPlatforms: SocialNetwork[] = platforms.length > 0 ? platforms : ['instagram'];

  // Status mapping
  let uiStatus: PostStatus = 'rascunho';
  if (dbPost.status === 'scheduled') uiStatus = 'agendado';
  else if (dbPost.status === 'published') uiStatus = 'publicado';
  else if (dbPost.status === 'failed') uiStatus = 'erro';
  else if (dbPost.status === 'partial') uiStatus = 'parcial';
  else if (dbPost.status === 'draft') uiStatus = 'rascunho';

  // Format scheduled date and time
  let scheduledDate = new Date().toISOString().split('T')[0];
  let scheduledTime = '09:00';
  if (dbPost.scheduled_at) {
    try {
      const d = new Date(dbPost.scheduled_at);
      if (!isNaN(d.getTime())) {
        scheduledDate = d.toISOString().split('T')[0];
        scheduledTime = d.toTimeString().slice(0, 5);
      }
    } catch {
      // fallback
    }
  }

  // Map type
  let uiType: PostType = 'feed';
  if (dbPost.type === 'carousel') uiType = 'carrossel';
  else if (dbPost.type === 'reel') uiType = 'reel';
  else if (dbPost.type === 'story') uiType = 'story';
  else uiType = 'feed';

  return {
    id: dbPost.id,
    title: dbPost.title || dbPost.caption?.slice(0, 50) || 'Sem título',
    caption: dbPost.caption || '',
    media: mediaItems,
    platforms: finalPlatforms,
    targetAccountIds,
    type: uiType,
    status: uiStatus,
    scheduledDate,
    scheduledTime,
    tags: dbPost.tags || [],
    likesCount: dbPost.likes_count || 0,
    commentsCount: dbPost.comments_count || 0,
    errorMessage: dbPost.error_message || undefined,
    createdAt: dbPost.created_at || new Date().toISOString(),
  };
}

export function mapDbSocialAccountToUi(dbAcc: DbSocialAccount): ConnectedAccount {
  const normPlatform = normalizePlatform(dbAcc.platform);
  const defaultAccountType = normPlatform === 'facebook_page' ? 'Página do Facebook' : 'Instagram Profissional';

  return {
    id: dbAcc.id,
    platform: normPlatform,
    name: dbAcc.account_name || (normPlatform === 'facebook_page' ? 'Página do Facebook' : 'Conta Instagram'),
    username: dbAcc.username || (normPlatform === 'facebook_page' ? 'facebook.com/pagina' : '@usuario'),
    accountType: dbAcc.account_type || defaultAccountType,
    avatarUrl: dbAcc.profile_picture_url || (normPlatform === 'facebook_page' 
      ? 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=150&q=80'
      : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'),
    connected: dbAcc.status === 'connected',
    followers: dbAcc.followers_count || (normPlatform === 'facebook_page' ? '12.4k seguidores' : '15.8k'),
    platformAccountId: dbAcc.platform_account_id || undefined,
  };
}

export function mapDbProfileToUi(profile: DbProfile, settings?: DbUserSettings | null): UserProfile {
  return {
    name: profile.name || 'Usuário',
    email: profile.email || '',
    avatarUrl: profile.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=250&q=80',
    company: profile.company || undefined,
    timezone: profile.timezone || settings?.timezone || 'America/Sao_Paulo',
    dateFormat: (profile.date_format as any) || 'DD/MM/AAAA',
    notifyStatus: profile.notify_status ?? settings?.notifications_enabled ?? true,
    weeklySummary: profile.weekly_summary ?? true,
    isPro: profile.is_pro ?? false,
  };
}
