import { Post, ConnectedAccount, UserProfile, NotificationItem } from './types';

// Curated high quality direct image links
export const SAMPLE_IMAGE_URLS = [
  {
    name: 'Mesa de Trabalho Minimalista',
    url: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=1200&q=80',
    type: 'image' as const,
    size: '2.4 MB',
    tag: 'Produtividade'
  },
  {
    name: 'Formas 3D Abstratas Pastel',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
    type: 'image' as const,
    size: '3.1 MB',
    tag: 'Design'
  },
  {
    name: 'Escritório Moderno Arquitetura',
    url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80',
    type: 'image' as const,
    size: '2.8 MB',
    tag: 'Corporativo'
  },
  {
    name: 'Caneca Café & Teclado Home Office',
    url: 'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=1200&q=80',
    type: 'image' as const,
    size: '1.9 MB',
    tag: 'Lifestyle'
  },
  {
    name: 'Neon Cyber Gradiente',
    url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1200&q=80',
    type: 'image' as const,
    size: '4.2 MB',
    tag: 'Tech'
  },
  {
    name: 'Setup Criativo Notebook',
    url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80',
    type: 'image' as const,
    size: '2.1 MB',
    tag: 'Equipe'
  }
];

export const INITIAL_USER: UserProfile = {
  name: 'João Silva',
  email: 'joao.silva@exemplo.com',
  avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=250&q=80',
  company: 'Lumina Studio Corp',
  timezone: '(GMT-03:00) Horário de Brasília',
  dateFormat: 'DD/MM/AAAA',
  notifyStatus: true,
  weeklySummary: true,
  isPro: false,
};

export const INITIAL_POSTS: Post[] = [
  {
    id: 'post-1',
    title: '3 formas de organizar sua mesa de trabalho para maior produtividade...',
    caption: 'Transforme seu espaço de trabalho com essas 3 dicas práticas para manter o foco e produzir mais no dia a dia. ✨ #produtividade #homeoffice #design',
    media: [
      {
        id: 'm-1',
        name: 'sala_de_estudos.jpg',
        url: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=1000&q=80',
        size: '2.4 MB',
        type: 'image',
      }
    ],
    platforms: ['instagram', 'facebook_page'],
    type: 'reel',
    status: 'agendado',
    scheduledDate: '2026-08-17',
    scheduledTime: '14:30',
    tags: ['INSTAGRAM REEL', 'PÁGINA FB', 'DICAS'],
    createdAt: '2026-08-16T10:00:00Z',
  },
  {
    id: 'post-2',
    title: 'Anúncio da nova funcionalidade de relatórios avançados',
    caption: 'Estamos animados em revelar nossa nova suite de relatórios preditivos para potencializar os resultados da sua equipe! 📊 #lumina #relatorios',
    media: [
      {
        id: 'm-2',
        name: 'dashboard_relatorios.png',
        url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80',
        size: '3.1 MB',
        type: 'image',
      }
    ],
    platforms: ['facebook_page'],
    type: 'feed',
    status: 'rascunho',
    scheduledDate: '2026-10-24',
    scheduledTime: '09:00',
    tags: ['PÁGINA FACEBOOK'],
    createdAt: '2026-08-15T15:30:00Z',
  },
  {
    id: 'post-3',
    title: 'Lançamento da nova campanha de verão',
    caption: 'Lançamento da nova campanha de verão. Confira as novidades exclusivas em nosso site oficial! ☀️ #verao #novidades #lumina',
    media: [
      {
        id: 'm-3',
        name: 'arquitetura_verao.jpg',
        url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1000&q=80',
        size: '2.8 MB',
        type: 'image',
      }
    ],
    platforms: ['instagram'],
    type: 'reel',
    status: 'agendado',
    scheduledDate: '2026-10-15',
    scheduledTime: '14:30',
    tags: ['INSTAGRAM', 'REELS'],
    createdAt: '2026-08-14T09:00:00Z',
  },
  {
    id: 'post-4',
    title: 'Dicas para otimizar seu tempo de trabalho em casa',
    caption: 'Dicas para otimizar seu tempo de trabalho em casa. Como criar blocos de foco de 45 minutos e pausas inteligentes. ☕',
    media: [
      {
        id: 'm-4',
        name: 'cafe_teclado.jpg',
        url: 'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=1000&q=80',
        size: '1.9 MB',
        type: 'image',
      }
    ],
    platforms: ['facebook_page'],
    type: 'feed',
    status: 'publicado',
    scheduledDate: '2026-10-12',
    scheduledTime: '09:00',
    tags: ['PÁGINA FACEBOOK', 'FEED'],
    likesCount: 245,
    commentsCount: 12,
    createdAt: '2026-08-12T09:00:00Z',
  },
  {
    id: 'post-5',
    title: 'Bastidores da gravação de hoje!',
    caption: 'Bastidores da gravação de hoje com nossos designers convidados!',
    media: [
      {
        id: 'm-5',
        name: 'story_bastidores.jpg',
        url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1000&q=80',
        size: '14.8 MB',
        type: 'video',
      }
    ],
    platforms: ['instagram'],
    type: 'story',
    status: 'erro',
    scheduledDate: '2026-08-16',
    scheduledTime: '10:00',
    tags: ['INSTAGRAM', 'STORY'],
    errorMessage: 'Token de acesso expirado no Instagram. Reconecte a conta.',
    createdAt: '2026-08-16T08:00:00Z',
  },
  {
    id: 'post-6',
    title: 'Ideia para post sobre design system minimalista',
    caption: 'Ideia para post sobre design system minimalista e consistência visual em apps SaaS modernos...',
    media: [],
    platforms: ['instagram', 'linkedin'],
    type: 'feed',
    status: 'rascunho',
    scheduledDate: '2026-11-20',
    scheduledTime: '16:00',
    tags: ['PENDENTE', 'RASCUNHO'],
    createdAt: '2026-08-15T11:00:00Z',
  },
  {
    id: 'post-7',
    title: 'Lançamento Novo Produto Lumina 2.0',
    caption: 'Chegou a versão 2.0 com IA generativa e agendamento turbo em todas as plataformas! 🚀',
    media: [
      {
        id: 'm-7',
        name: 'lancamento.png',
        url: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=1000&q=80',
        size: '2.4 MB',
        type: 'image',
      }
    ],
    platforms: ['instagram', 'facebook_page'],
    type: 'feed',
    status: 'agendado',
    scheduledDate: '2026-11-15',
    scheduledTime: '09:00',
    tags: ['PRODUTO', 'LANCAMENTO'],
    createdAt: '2026-08-15T14:00:00Z',
  },
  {
    id: 'post-8',
    title: 'Teaser Funcionalidade Automática',
    caption: 'Confira uma prévia das automações que chegam na próxima semana! 🎬',
    media: [
      {
        id: 'm-8',
        name: 'teaser_video.mp4',
        url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1000&q=80',
        size: '14.8 MB',
        type: 'video',
      }
    ],
    platforms: ['instagram', 'tiktok'],
    type: 'reel',
    status: 'agendado',
    scheduledDate: '2026-11-15',
    scheduledTime: '13:00',
    tags: ['VIDEO', 'TEASER'],
    createdAt: '2026-08-15T15:00:00Z',
  },
  {
    id: 'post-9',
    title: 'Citação Motivacional Dev & Design',
    caption: 'Write code that solves real problems. Build for impact with purpose. 💻 #code #inspiration',
    media: [
      {
        id: 'm-9',
        name: 'quote_card.png',
        url: 'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=1000&q=80',
        size: '1.1 MB',
        type: 'image',
      }
    ],
    platforms: ['twitter', 'linkedin'],
    type: 'feed',
    status: 'rascunho',
    scheduledDate: '2026-11-15',
    scheduledTime: '17:00',
    tags: ['CITACAO', 'DEV'],
    createdAt: '2026-08-15T16:00:00Z',
  }
];

export const INITIAL_ACCOUNTS: ConnectedAccount[] = [
  {
    id: 'acc-1',
    platform: 'instagram',
    name: 'Lumina Oficial',
    username: '@lumina.app',
    accountType: 'Instagram Profissional',
    avatarUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=150&q=80',
    connected: true,
    followers: '48.2k seguidores',
    description: 'Centralização de agendamento de posts, carrosséis, Stories e Reels no Instagram.',
    platformAccountId: '1784140001892',
    pageCategory: 'Aplicativo de Software'
  },
  {
    id: 'acc-2',
    platform: 'facebook_page',
    name: 'Lumina App Brasil',
    username: 'facebook.com/lumina.brasil',
    accountType: 'Página do Facebook (Principal)',
    avatarUrl: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=150&q=80',
    connected: true,
    followers: '18.5k curtidas',
    description: 'Página oficial de marketing e novidades para a audiência no Brasil.',
    platformAccountId: '10984293847120',
    pageCategory: 'Página Comercial & Empresa'
  },
  {
    id: 'acc-3',
    platform: 'facebook_page',
    name: 'Lumina Community & Creators',
    username: 'facebook.com/lumina.creators',
    accountType: 'Página do Facebook (Comunidade)',
    avatarUrl: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=150&q=80',
    connected: true,
    followers: '6.4k curtidas',
    description: 'Página de comunidade dedicada a criadores de conteúdo e agências parceiras.',
    platformAccountId: '20948271039418',
    pageCategory: 'Comunidade & Criadores'
  },
  {
    id: 'acc-4',
    platform: 'linkedin',
    name: 'Lumina Tech Solutions',
    username: 'linkedin.com/company/lumina-tech',
    accountType: 'Company Page',
    avatarUrl: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=150&q=80',
    connected: false,
    followers: '8.9k conexões',
    description: 'Artigos, carrosséis corporativos e anúncios para o público B2B.',
    platformAccountId: '984712390'
  },
  {
    id: 'acc-5',
    platform: 'tiktok',
    name: 'Lumina Creator Hub',
    username: '@lumina_creators',
    accountType: 'Perfil de Criador',
    avatarUrl: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=150&q=80',
    connected: false,
    followers: '23.1k seguidores',
    description: 'Vídeos curtos, Reels e trends verticais com agendamento direto.',
    platformAccountId: 'tt-82910394'
  }
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'Falha na Publicação',
    message: 'O post "Bastidores da gravação de hoje!" falhou devido a token expirado no Instagram.',
    time: 'Há 10 minutos',
    type: 'error',
    read: false,
  },
  {
    id: 'notif-2',
    title: 'Post Publicado com Sucesso',
    message: '"Dicas para otimizar seu tempo" foi publicado na Página do Facebook "Lumina App Brasil".',
    time: 'Há 2 horas',
    type: 'success',
    read: false,
  },
  {
    id: 'notif-3',
    title: 'Agendamento em Lote Concluído',
    message: '3 posts foram distribuídos no Instagram e nas Páginas do Facebook conectadas.',
    time: 'Ontem',
    type: 'info',
    read: true,
  }
];
