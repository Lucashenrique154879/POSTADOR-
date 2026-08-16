import React, { useState } from 'react';
import { 
  ArrowLeft, 
  Sparkles, 
  Calendar, 
  Clock, 
  Heart, 
  MessageCircle, 
  Send, 
  Bookmark, 
  MoreHorizontal, 
  Check, 
  Image as ImageIcon,
  Link2,
  Trash2,
  Video
} from 'lucide-react';
import { Post, SocialNetwork, ActiveTab, MediaItem } from '../types';
import confetti from 'canvas-confetti';

interface PostEditorViewProps {
  post: Post | null;
  onSavePost: (updatedPost: Post) => void;
  setActiveTab: (tab: ActiveTab) => void;
  onOpenDirectImageModal: (onAddMedia: (media: MediaItem) => void) => void;
  onOpenAiSuggestions: (currentCaption: string, onApply: (newCaption: string) => void) => void;
}

export const PostEditorView: React.FC<PostEditorViewProps> = ({
  post,
  onSavePost,
  setActiveTab,
  onOpenDirectImageModal,
  onOpenAiSuggestions,
}) => {
  if (!post) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
        <p className="text-sm text-slate-500">Nenhuma publicação selecionada para edição.</p>
        <button
          onClick={() => setActiveTab('posts')}
          className="mt-3 text-xs font-bold text-indigo-600 underline"
        >
          Voltar para Publicações
        </button>
      </div>
    );
  }

  const [title, setTitle] = useState(post.title || '');
  const [caption, setCaption] = useState(post.caption || '');
  const [scheduledDate, setScheduledDate] = useState(post.scheduledDate || new Date().toISOString().split('T')[0]);
  const [scheduledTime, setScheduledTime] = useState(post.scheduledTime || '14:30');
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialNetwork[]>(post.platforms || ['instagram']);
  const [mediaList, setMediaList] = useState<MediaItem[]>(post.media || []);
  const [likedPreview, setLikedPreview] = useState(false);

  const togglePlatform = (plat: SocialNetwork) => {
    if (selectedPlatforms.includes(plat)) {
      if (selectedPlatforms.length > 1) {
        setSelectedPlatforms(selectedPlatforms.filter(p => p !== plat));
      }
    } else {
      setSelectedPlatforms([...selectedPlatforms, plat]);
    }
  };

  const handleAddHashtag = (tag: string) => {
    if (!caption.includes(tag)) {
      setCaption(prev => prev ? `${prev} ${tag}` : tag);
    }
  };

  const handleSave = (status: 'agendado' | 'rascunho') => {
    const updated: Post = {
      ...post,
      title: title.trim() || caption.slice(0, 45),
      caption,
      scheduledDate,
      scheduledTime,
      platforms: selectedPlatforms,
      media: mediaList,
      status,
    };
    onSavePost(updated);
    if (status === 'agendado') {
      confetti({ particleCount: 60, spread: 60 });
    }
    setActiveTab('posts');
  };

  const currentMedia = mediaList.length > 0 ? mediaList[0] : null;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header with Back button matching Image 9 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('posts')}
            className="p-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Editar Publicação
            </h2>
            <p className="text-xs text-slate-500">
              Ajuste legendas, mídias, redes e horários com preview em tempo real.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenDirectImageModal((newMedia) => setMediaList(prev => [...prev, newMedia]))}
          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors"
        >
          <Link2 className="w-3.5 h-3.5 text-indigo-600" />
          <span>Trocar Mídia por Link Direto</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Device Mockup Smartphone Preview matching Image 9 */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3">
            Pré-visualização no Feed (Smartphone)
          </span>

          {/* iPhone Frame */}
          <div className="w-[320px] bg-slate-950 p-3.5 rounded-[44px] shadow-2xl border-4 border-slate-800 relative">
            {/* Speaker notch */}
            <div className="absolute top-5 left-1/2 -translate-x-1/2 w-28 h-4 bg-slate-900 rounded-full z-20 flex items-center justify-center">
              <div className="w-3 h-3 rounded-full bg-slate-950/80 mr-3" />
              <div className="w-10 h-1 bg-slate-800 rounded-full" />
            </div>

            {/* Inner Phone Screen */}
            <div className="bg-white rounded-[34px] overflow-hidden text-slate-900 flex flex-col min-h-[580px]">
              {/* Phone Status Bar */}
              <div className="pt-3 px-6 pb-2 flex items-center justify-between text-[11px] font-bold text-slate-800">
                <span>9:41</span>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-slate-800" />
                  <span className="w-3.5 h-2 rounded-sm border border-slate-800 relative">
                    <span className="absolute inset-0.5 bg-slate-800 rounded-2xs" />
                  </span>
                </div>
              </div>

              {/* Instagram Feed Header */}
              <div className="p-3 flex items-center justify-between border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 p-0.5">
                    <div className="w-full h-full rounded-full bg-white p-0.5">
                      <img
                        src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80"
                        alt="Avatar"
                        className="w-full h-full rounded-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-900 block leading-tight">
                      sua_marca
                    </span>
                    <span className="text-[10px] text-slate-400">Patrocinado • São Paulo</span>
                  </div>
                </div>
                <MoreHorizontal className="w-4 h-4 text-slate-500" />
              </div>

              {/* Media Container */}
              <div className="relative aspect-square bg-slate-900 overflow-hidden flex items-center justify-center">
                {currentMedia ? (
                  <img
                    src={currentMedia.url}
                    alt="Post Media"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="text-center p-4 text-slate-400">
                    <ImageIcon className="w-10 h-10 mx-auto mb-2 opacity-50" />
                    <span className="text-xs">Nenhuma imagem selecionada</span>
                  </div>
                )}

                {post.type === 'reel' && (
                  <div className="absolute top-2 right-2 p-1.5 bg-black/60 backdrop-blur-xs rounded-full text-white">
                    <Video className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>

              {/* Action Bar (Heart, Comment, Share, Bookmark) */}
              <div className="p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setLikedPreview(!likedPreview)}
                      className="transition-transform active:scale-125"
                    >
                      <Heart
                        className={`w-5 h-5 ${
                          likedPreview ? 'text-rose-500 fill-rose-500' : 'text-slate-800'
                        }`}
                      />
                    </button>
                    <MessageCircle className="w-5 h-5 text-slate-800" />
                    <Send className="w-5 h-5 text-slate-800" />
                  </div>
                  <Bookmark className="w-5 h-5 text-slate-800" />
                </div>

                <p className="text-[11px] font-bold text-slate-900 mb-1">
                  {likedPreview ? '246 curtidas' : '245 curtidas'}
                </p>

                {/* Caption live synchronized */}
                <div className="text-xs text-slate-800 leading-snug">
                  <span className="font-bold mr-1.5">sua_marca</span>
                  <span className="whitespace-pre-line">
                    {caption || 'Escreva a legenda para visualizar em tempo real...'}
                  </span>
                </div>

                <span className="text-[10px] text-slate-400 uppercase tracking-wider block mt-2">
                  Há 2 horas • Ver tradução
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Editor Form matching Image 9 */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs space-y-6">
          {/* REDES SOCIAIS Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
              Redes Sociais
            </label>
            <div className="flex items-center gap-2.5 flex-wrap">
              {[
                { id: 'instagram' as SocialNetwork, label: 'Instagram' },
                { id: 'facebook_page' as SocialNetwork, label: 'Página do Facebook' },
                { id: 'linkedin' as SocialNetwork, label: 'LinkedIn' },
                { id: 'tiktok' as SocialNetwork, label: 'TikTok' },
              ].map((item) => {
                const isSelected = selectedPlatforms.includes(item.id) || (item.id === 'facebook_page' && selectedPlatforms.includes('facebook' as any));
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => togglePlatform(item.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border ${
                      isSelected
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                      isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-300 text-slate-600'
                    }`}>
                      {isSelected ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : null}
                    </div>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* LEGENDA Editor */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Legenda
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenAiSuggestions(caption, setCaption)}
                  className="text-xs text-indigo-600 hover:text-indigo-700 font-semibold flex items-center gap-1 bg-indigo-50 px-2.5 py-1 rounded-lg transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>✨ IA Sugestões</span>
                </button>
                <span className="text-[11px] text-slate-400 font-mono">
                  {caption.length}/2200
                </span>
              </div>
            </div>

            <textarea
              rows={6}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Escreva algo inspirador para suas redes..."
              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all resize-none leading-relaxed"
            />

            {/* Quick Hashtag Chips */}
            <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-semibold text-slate-400">Inserir tags:</span>
              {['#design', '#minimalism', '#lumina', '#marketing', '#tecnologia', '#produtividade'].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleAddHashtag(tag)}
                  className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 text-[11px] font-medium transition-colors"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* DATA & HORÁRIO */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Data de Publicação
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                />
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Horário
              </label>
              <div className="relative">
                <input
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                />
                <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Action Buttons Footer matching Image 9 */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-end gap-3">
            <button
              id="save-draft-btn"
              type="button"
              onClick={() => handleSave('rascunho')}
              className="w-full sm:w-auto px-5 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
            >
              Salvar Rascunho
            </button>

            <button
              id="confirm-schedule-post-btn"
              type="button"
              onClick={() => handleSave('agendado')}
              className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Agendar Publicação</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
