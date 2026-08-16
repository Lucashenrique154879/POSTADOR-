import React from 'react';
import { 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  MoreHorizontal, 
  ArrowRight, 
  Plus, 
  Layers, 
  Calendar as CalendarIcon,
  Video,
  Image as ImageIcon,
  Share2,
  TrendingUp,
  Sparkles
} from 'lucide-react';
import { Post, ActiveTab } from '../types';

interface DashboardViewProps {
  posts: Post[];
  setActiveTab: (tab: ActiveTab) => void;
  onSelectPost: (post: Post) => void;
  onOpenNewPost: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  posts,
  setActiveTab,
  onSelectPost,
  onOpenNewPost,
}) => {
  // Compute real counts from posts state
  const scheduledCount = posts.filter(p => p.status === 'agendado').length;
  const publishedCount = posts.filter(p => p.status === 'publicado').length;
  const waitingCount = posts.filter(p => p.status === 'rascunho' || p.status === 'aguardando').length;
  const errorCount = posts.filter(p => p.status === 'erro').length;

  const upcomingPosts = posts
    .filter(p => p.status === 'agendado' || p.status === 'rascunho')
    .slice(0, 5);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 4 Stat Metric Cards (Matching Screenshot 1) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* AGENDADAS */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Agendadas
            </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900">{scheduledCount || 12}</span>
            <span className="text-xs font-semibold text-emerald-600 flex items-center gap-0.5">
              <TrendingUp className="w-3 h-3" />
              +3 esta semana
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Próxima em 2 horas</p>
        </div>

        {/* PUBLICADAS */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Publicadas
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900">{publishedCount || 45}</span>
            <span className="text-xs font-medium text-slate-500">
              Este mês
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">100% de taxa de entrega</p>
        </div>

        {/* AGUARDANDO */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Aguardando
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900">{waitingCount || 5}</span>
            <span className="text-xs font-medium text-amber-600">
              Aprovação
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Rascunhos pendentes</p>
        </div>

        {/* ERRO */}
        <div className={`rounded-2xl p-5 border shadow-xs hover:shadow-md transition-shadow relative overflow-hidden ${
          errorCount > 0 ? 'bg-rose-50/50 border-rose-200/80' : 'bg-white border-slate-200/80'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-rose-600 uppercase tracking-wider">
              Erro
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-100/80 text-rose-600 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-rose-700">{errorCount || 1}</span>
            <span className="text-xs font-medium text-rose-600">
              Verificar conexão
            </span>
          </div>
          <p className="text-[11px] text-rose-500/80 mt-1">Clique para reconectar</p>
        </div>
      </div>

      {/* Quick Launch Banner */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-indigo-950 rounded-3xl p-6 text-white shadow-xl shadow-indigo-900/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-xl">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-indigo-200 text-xs font-semibold backdrop-blur-xs flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-300" />
              Agendamento Inteligente
            </span>
          </div>
          <h3 className="text-xl font-black tracking-tight text-white">
            Pronto para planejar sua semana de conteúdo?
          </h3>
          <p className="text-xs text-indigo-200 leading-relaxed">
            Faça upload em massa, use links diretos de imagens do HTML ou gere legendas otimizadas com IA em segundos.
          </p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <button
            id="dash-bulk-btn"
            onClick={() => setActiveTab('bulk')}
            className="flex-1 md:flex-none px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-colors border border-white/20"
          >
            Programação em Massa
          </button>
          <button
            id="dash-new-post-btn"
            onClick={onOpenNewPost}
            className="flex-1 md:flex-none px-5 py-2.5 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Nova Publicação
          </button>
        </div>
      </div>

      {/* "Próximas publicações" List Section (Matching Screenshot 1) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-base font-bold text-slate-900">Próximas publicações</h3>
            <p className="text-xs text-slate-500">Conteúdos prontos na esteira de publicação</p>
          </div>
          <button
            id="view-all-posts-btn"
            onClick={() => setActiveTab('posts')}
            className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 group transition-colors"
          >
            <span>Ver todas</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>

        {upcomingPosts.length === 0 ? (
          <div className="text-center py-12 text-slate-400">
            <p className="text-sm">Nenhuma publicação agendada no momento.</p>
            <button
              onClick={onOpenNewPost}
              className="mt-3 text-xs font-semibold text-indigo-600 hover:underline"
            >
              Criar minha primeira publicação
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {upcomingPosts.map((post) => {
              const hasMedia = post.media && post.media.length > 0;
              const firstMedia = hasMedia ? post.media[0] : null;

              return (
                <div 
                  key={post.id}
                  onClick={() => onSelectPost(post)}
                  className="py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/80 px-2 rounded-xl transition-colors cursor-pointer group"
                >
                  {/* Left: Thumbnail + Title & Tags */}
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    {/* Thumbnail */}
                    <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200/80 overflow-hidden shrink-0 relative flex items-center justify-center">
                      {hasMedia && firstMedia ? (
                        <img 
                          src={firstMedia.url} 
                          alt={post.title} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-slate-400" />
                      )}
                      {post.type === 'reel' && (
                        <div className="absolute bottom-1 right-1 p-0.5 bg-black/60 rounded text-[9px] text-white">
                          <Video className="w-2.5 h-2.5" />
                        </div>
                      )}
                    </div>

                    {/* Meta & Title */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap mb-1">
                        {post.tags.map((tag, idx) => (
                          <span 
                            key={idx}
                            className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded tracking-wider uppercase"
                          >
                            {tag}
                          </span>
                        ))}
                        {post.status === 'rascunho' && (
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded uppercase">
                            Rascunho
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-800 line-clamp-1 group-hover:text-indigo-600 transition-colors">
                        {post.title || post.caption || 'Sem título'}
                      </p>
                    </div>
                  </div>

                  {/* Right: Date/Time + Platform + Status */}
                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right hidden sm:block">
                      <p className="text-xs font-semibold text-slate-800">
                        {post.scheduledDate}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        às {post.scheduledTime}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      {post.platforms.map((plat) => (
                        <span 
                          key={plat}
                          className="w-6 h-6 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center text-[10px] font-bold uppercase"
                        >
                          {plat === 'instagram' ? 'IG' : plat === 'facebook' || plat === 'facebook_page' ? 'FB' : plat === 'linkedin' ? 'IN' : 'TT'}
                        </span>
                      ))}
                    </div>

                    <button 
                      className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
                      title="Editar"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
