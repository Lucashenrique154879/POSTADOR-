export type SocialNetwork = 'instagram' | 'facebook_page' | 'facebook' | 'linkedin' | 'tiktok' | 'twitter';

export type PostType = 'feed' | 'carrossel' | 'reel' | 'story';

export type PostStatus = 'agendado' | 'publicado' | 'aguardando' | 'erro' | 'rascunho' | 'parcial';

export interface MediaItem {
  id: string;
  url: string;
  name: string;
  size: string;
  type: 'image' | 'video';
  thumbnailUrl?: string;
  file?: File;
}

export interface Post {
  id: string;
  title: string;
  caption: string;
  media: MediaItem[];
  platforms: SocialNetwork[];
  type: PostType;
  status: PostStatus;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // HH:mm
  tags: string[];
  likesCount?: number;
  commentsCount?: number;
  errorMessage?: string;
  targetAccountIds?: string[]; // IDs específicos de destinos (social_accounts)
  createdAt: string;
}

export interface ConnectedAccount {
  id: string;
  platform: SocialNetwork;
  name: string; // Nome da Página do Facebook ou Perfil do Instagram
  username: string; // @handle ou slug da página
  accountType: string; // ex: "Página do Facebook", "Instagram Profissional"
  avatarUrl: string;
  connected: boolean;
  followers?: string;
  description?: string;
  platformAccountId?: string; // ID da Página no Facebook (Page ID) ou ID no Instagram
  pageCategory?: string; // ex: "Agência de Marketing", "Comércio", "Criador de Conteúdo"
}

export interface UserProfile {
  name: string;
  email: string;
  avatarUrl: string;
  company?: string;
  timezone: string;
  dateFormat: 'DD/MM/AAAA' | 'MM/DD/AAAA';
  notifyStatus: boolean;
  weeklySummary: boolean;
  isPro: boolean;
}

export type ActiveTab = 
  | 'dashboard'
  | 'calendar'
  | 'create'
  | 'bulk'
  | 'edit'
  | 'posts'
  | 'accounts'
  | 'settings';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  type: 'success' | 'warning' | 'info' | 'error';
  read: boolean;
}
