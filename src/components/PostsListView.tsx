import React, { useState } from 'react';
import { 
  Search, 
  Filter, 
  MoreVertical, 
  Heart, 
  MessageCircle, 
  AlertTriangle, 
  Clock, 
  CheckCircle2, 
  Edit3, 
  Trash2, 
  RefreshCw,
  Plus,
  Share2,
  Video,
  Image as ImageIcon,
  Play,
  XCircle,
  Database
} from 'lucide-react';
import { Post, PostStatus, SocialNetwork, PostType, ActiveTab } from '../types';
import { isSupabaseConfigured } from '../services/supabaseClient';

interface PostsListViewProps {
  posts: Post[];
  setActiveTab: (tab: ActiveTab) => void;
  onEditPost: (post: Post) => void;
  onDeleteRequest: (post: Post) => void;
  onRetryPost: (post: Post) => void;
  onSimulatePublish?: (post: Post) => void;
  onSimulateError?: (post: Post) => void;
}

export const PostsListView: React.FC<PostsListViewProps> = ({
  posts,
  setActiveTab,
  onEditPost,
  onDeleteRequest,
  onRetryPost,
  onSimulatePublish,
  onSimulateError,
}) => {
  const [activeStatusTab, setActiveStatusTab] = useState<string>('todas');
  const [selectedNetwork, setSelectedNetwork] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const supabaseConnected = isSupabaseConfigured();

  const errorCount = posts.filter(p => p.status === 'erro').length;
  const scheduledCount = posts.filter(p => p.status === 'agendado').length;
  const publishedCount = posts.filter(p => p.status === 'publicado').length;
  const partialCount = posts.filter(p => p.status === 'parcial' || p.status === 'aguardando').length;
  const draftCount = posts.filter(p => p.status === 'rascunho').length;

  const filteredPosts = posts.filter((post) => {
    // Status filter
    if (activeStatusTab !== 'todas') {
      if (activeStatusTab === 'parcial' && (post.status === 'parcial' || post.status === 'aguardando')) {
        // match
      } else if (post.status !== activeStatusTab) {
        return false;
      }
    }
    // Network filter
    if (selectedNetwork !== 'all') {
      const matchNetwork = post.platforms.some(p => {
        if (selectedNetwork === 'facebook_page' || selectedNetwork === 'facebook') {
          return p === 'facebook_page' || p === 'facebook';
        }
        return p === selectedNetwork;
      });
      if (!matchNetwork) return false;
    }
    // Type filter
    if (selectedType !== 'all' && post.type !== selectedType) {
      return false;
    }
    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = post.title?.toLowerCase().includes(q);
      const matchCaption = post.caption?.toLowerCase().includes(q);
      if (!matchTitle && !matchCaption) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Publicações
            </h2>
            {supabaseConnected && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold flex items-center gap-1">
                <Database className="w-3 h-3" /> Supabase
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Gerencie seu histórico e agendamentos persistidos em tempo real.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setActiveTab('bulk')}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
          >
            Programação em Massa
          </button>
          <button
            onClick={() => setActiveTab('create')}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nova Publicação
          </button>
        </div>
      </div>

      {/* Tabs and Filters Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Status Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
            {[
              { id: 'todas', label: 'Todas', count: posts.length },
              { id: 'agendado', label: 'Agendados', count: scheduledCount },
              { id: 'publicado', label: 'Publicados', count: publishedCount },
              { id: 'parcial', label: 'Parcial', count: partialCount },
              { id: 'rascunho', label: 'Rascunhos', count: draftCount },
              { id: 'erro', label: 'Falhas', count: errorCount, alert: errorCount > 0 },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveStatusTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeStatusTab === tab.id
                    ? 'bg-indigo-50 text-indigo-700 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                    tab.alert
                      ? 'bg-rose-100 text-rose-700'
                      : activeStatusTab === tab.id
                      ? 'bg-indigo-100 text-indigo-800'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Search Bar */}
          <div className="relative w-full lg:w-64">
            <input
              type="text"
              placeholder="Buscar por título ou legenda..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          </div>
        </div>

        {/* Secondary Filter Dropdowns */}
        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
          <div className="flex items-center gap-1.5 font-semibold text-slate-500">
            <Filter className="w-3.5 h-3.5" />
            <span>Filtros:</span>
          </div>

          <select
            value={selectedNetwork}
            onChange={(e) => setSelectedNetwork(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:border-indigo-600 cursor-pointer"
          >
            <option value="all">Todas as Redes</option>
            <option value="instagram">Instagram</option>
            <option value="facebook_page">Página do Facebook</option>
            <option value="linkedin">LinkedIn</option>
            <option value="tiktok">TikTok</option>
          </select>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:border-indigo-600 cursor-pointer"
          >
            <option value="all">Todos os Formatos</option>
            <option value="feed">Feed (Post simples)</option>
            <option value="reels">Reels / Vídeo curto</option>
            <option value="story">Story</option>
            <option value="carrossel">Carrossel de imagens</option>
          </select>
        </div>
      </div>

      {/* Posts Cards Grid */}
      {filteredPosts.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-xs space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Filter className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-800">Nenhuma publicação encontrada</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Nenhum conteúdo corresponde aos filtros selecionados. Tente ajustar os termos de busca ou crie um novo post.
          </p>
          <button
            onClick={() => {
              setActiveStatusTab('todas');
              setSelectedNetwork('all');
              setSelectedType('all');
              setSearchQuery('');
            }}
            className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
          >
            Limpar Filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPosts.map((post) => {
            const hasMedia = post.media && post.media.length > 0;
            const primaryMedia = hasMedia ? post.media[0] : null;

            return (
              <div
                key={post.id}
                className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col justify-between hover:border-indigo-200 hover:shadow-sm transition-all group"
              >
                {/* Media Preview Box */}
                <div className="relative aspect-video bg-slate-100 overflow-hidden">
                  {primaryMedia ? (
                    <img
                      src={primaryMedia.url}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 text-slate-400">
                      <ImageIcon className="w-8 h-8 mb-1 opacity-50" />
                      <span className="text-[11px]">Sem imagem anexada</span>
                    </div>
                  )}

                  {/* Format pill overlay */}
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap">
                    {post.platforms.map((p) => (
                      <span
                        key={p}
                        className="px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-xs text-[10px] font-bold text-white uppercase tracking-wider"
                      >
                        {p === 'facebook_page' || p === 'facebook' ? 'Página FB' : p}
                      </span>
                    ))}
                    <span className="px-2 py-0.5 rounded-md bg-indigo-600/90 text-[10px] font-bold text-white uppercase">
                      {post.type}
                    </span>
                  </div>

                  {/* Status Badge */}
                  <div className="absolute top-3 right-3">
                    {post.status === 'agendado' && (
                      <span className="px-2.5 py-1 rounded-full bg-indigo-500/90 backdrop-blur-xs text-white text-[10px] font-bold flex items-center gap-1 shadow-sm">
                        <Clock className="w-3 h-3" />
                        Agendado
                      </span>
                    )}
                    {post.status === 'publicado' && (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-500/90 backdrop-blur-xs text-white text-[10px] font-bold flex items-center gap-1 shadow-sm">
                        <CheckCircle2 className="w-3 h-3" />
                        Publicado
                      </span>
                    )}
                    {(post.status === 'parcial' || post.status === 'aguardando') && (
                      <span className="px-2.5 py-1 rounded-full bg-amber-500/95 backdrop-blur-xs text-white text-[10px] font-bold flex items-center gap-1 shadow-sm">
                        <Clock className="w-3 h-3" />
                        Parcial
                      </span>
                    )}
                    {post.status === 'erro' && (
                      <span className="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center gap-1 shadow-sm animate-pulse">
                        <AlertTriangle className="w-3 h-3" />
                        Falha
                      </span>
                    )}
                    {post.status === 'rascunho' && (
                      <span className="px-2.5 py-1 rounded-full bg-slate-700/90 backdrop-blur-xs text-white text-[10px] font-bold flex items-center gap-1">
                        Rascunho
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-medium mb-1">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{post.scheduledDate} às {post.scheduledTime}</span>
                    </div>

                    <h4 className="text-sm font-bold text-slate-900 line-clamp-2 leading-snug">
                      {post.title || post.caption}
                    </h4>

                    <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                      {post.caption}
                    </p>
                  </div>

                  {/* Error Notification banner if status === 'erro' */}
                  {post.status === 'erro' && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                      <p className="font-semibold text-[11px] flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        {post.errorMessage || 'Erro ao publicar no canal'}
                      </p>
                      <button
                        onClick={() => onRetryPost(post)}
                        className="mt-1.5 w-full py-1 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Tentar Novamente
                      </button>
                    </div>
                  )}

                  {/* Simulation Quick Triggers for Scheduled posts */}
                  {post.status === 'agendado' && (onSimulatePublish || onSimulateError) && (
                    <div className="p-2 bg-slate-50 rounded-xl border border-slate-200/60 flex items-center justify-between text-[11px]">
                      <span className="font-medium text-slate-500">Simulador:</span>
                      <div className="flex items-center gap-1.5">
                        {onSimulatePublish && (
                          <button
                            onClick={() => onSimulatePublish(post)}
                            className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                            title="Simular publicação imediata no Supabase"
                          >
                            <Play className="w-2.5 h-2.5 fill-emerald-700" />
                            Publicar
                          </button>
                        )}
                        {onSimulateError && (
                          <button
                            onClick={() => onSimulateError(post)}
                            className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                            title="Simular falha de envio no canal"
                          >
                            <XCircle className="w-2.5 h-2.5 text-rose-600" />
                            Falhar
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Published Engagement stats */}
                  {post.status === 'publicado' && (
                    <div className="pt-2 border-t border-slate-100 flex items-center gap-4 text-xs text-slate-500">
                      <span className="flex items-center gap-1 font-semibold text-slate-700">
                        <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                        {post.likesCount || 245}
                      </span>
                      <span className="flex items-center gap-1 font-semibold text-slate-700">
                        <MessageCircle className="w-3.5 h-3.5 text-indigo-500" />
                        {post.commentsCount || 12}
                      </span>
                    </div>
                  )}

                  {/* Card Actions Footer */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <button
                      onClick={() => onEditPost(post)}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{post.status === 'rascunho' ? 'Continuar Editando' : 'Editar'}</span>
                    </button>

                    <button
                      onClick={() => onDeleteRequest(post)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="Excluir"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
