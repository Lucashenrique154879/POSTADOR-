import React, { useState, useMemo } from 'react';
import { 
  Calendar, 
  Clock, 
  Sparkles, 
  Check, 
  Image as ImageIcon, 
  Video, 
  Share2, 
  ArrowLeft,
  Trash2,
  Edit3,
  Sliders,
  Layers,
  ChevronDown,
  ChevronUp,
  Copy,
  Info,
  Save,
  X,
  Eye,
  CheckCircle2,
  CalendarDays,
  Smartphone,
  AlertCircle
} from 'lucide-react';
import { Post, ActiveTab, SocialNetwork, PostType } from '../types';
import confetti from 'canvas-confetti';

interface BulkScheduleViewProps {
  posts: Post[];
  setPosts: React.Dispatch<React.SetStateAction<Post[]>>;
  setActiveTab: (tab: ActiveTab) => void;
  onEditPost: (post: Post) => void;
}

export type DailyFrequency = '1_per_day' | '2_per_day' | '3_per_day' | '4_per_day' | '5_per_day' | 'custom_interval';

interface CalculatedSchedulePreview {
  postId: string;
  postTitle: string;
  postType: PostType;
  postMedia: string;
  calculatedDate: string;
  calculatedTime: string;
  dayLabel: string;
}

export const BulkScheduleView: React.FC<BulkScheduleViewProps> = ({
  posts,
  setPosts,
  setActiveTab,
  onEditPost,
}) => {
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [frequency, setFrequency] = useState<DailyFrequency>('1_per_day');
  const [intervalHours, setIntervalHours] = useState('4');
  const [selectedIds, setSelectedIds] = useState<string[]>(posts.map(p => p.id));
  const [distributedSuccess, setDistributedSuccess] = useState(false);

  // Bulk Edit Modal/Panel state (Granular bulk editing for multiple posts)
  const [bulkEditOpen, setBulkEditOpen] = useState(false);
  const [bulkCaption, setBulkCaption] = useState('');
  const [bulkPlatforms, setBulkPlatforms] = useState<SocialNetwork[]>(['instagram', 'facebook_page']);
  const [bulkPostType, setBulkPostType] = useState<PostType | 'keep'>('keep');

  // Quick edit inside row state
  const [quickEditingId, setQuickEditingId] = useState<string | null>(null);
  const [quickEditDraft, setQuickEditDraft] = useState<Partial<Post>>({});

  // Preset time slots per daily frequency
  const timeSlotsByFreq: { [key: string]: string[] } = {
    '1_per_day': ['09:00'],
    '2_per_day': ['09:00', '18:00'],
    '3_per_day': ['09:00', '14:00', '19:00'],
    '4_per_day': ['09:00', '12:00', '16:00', '20:00'],
    '5_per_day': ['08:00', '11:00', '14:00', '17:00', '20:00'],
  };

  // Pre-calculated timeline preview table before persisting
  const calculatedTimeline = useMemo<CalculatedSchedulePreview[]>(() => {
    if (selectedIds.length === 0) return [];

    let baseDate = new Date(`${startDate}T09:00:00`);
    if (isNaN(baseDate.getTime())) {
      baseDate = new Date();
    }

    const selectedPosts = posts.filter(p => selectedIds.includes(p.id));

    if (frequency === 'custom_interval') {
      const intervalMs = parseInt(intervalHours, 10) * 3600 * 1000;
      let currentDateTime = new Date(`${startDate}T09:00:00`);

      return selectedPosts.map((post) => {
        const scheduledTimeDate = new Date(currentDateTime.getTime());
        currentDateTime = new Date(currentDateTime.getTime() + intervalMs);

        const yyyy = scheduledTimeDate.getFullYear();
        const mm = String(scheduledTimeDate.getMonth() + 1).padStart(2, '0');
        const dd = String(scheduledTimeDate.getDate()).padStart(2, '0');
        const hh = String(scheduledTimeDate.getHours()).padStart(2, '0');
        const min = String(scheduledTimeDate.getMinutes()).padStart(2, '0');

        return {
          postId: post.id,
          postTitle: post.title || post.caption || 'Sem título',
          postType: post.type,
          postMedia: post.media?.[0]?.url || '',
          calculatedDate: `${yyyy}-${mm}-${dd}`,
          calculatedTime: `${hh}:${min}`,
          dayLabel: scheduledTimeDate.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' }),
        };
      });
    }

    const postsPerDayMap: { [key in DailyFrequency]?: number } = {
      '1_per_day': 1,
      '2_per_day': 2,
      '3_per_day': 3,
      '4_per_day': 4,
      '5_per_day': 5,
    };

    const countPerDay = postsPerDayMap[frequency] || 1;
    const slots = timeSlotsByFreq[frequency] || ['09:00'];

    return selectedPosts.map((post, idx) => {
      const dayOffset = Math.floor(idx / countPerDay);
      const slotIndex = idx % countPerDay;
      const slotTime = slots[slotIndex] || '09:00';

      const targetDate = new Date(baseDate.getTime() + dayOffset * 24 * 3600 * 1000);
      const yyyy = targetDate.getFullYear();
      const mm = String(targetDate.getMonth() + 1).padStart(2, '0');
      const dd = String(targetDate.getDate()).padStart(2, '0');

      return {
        postId: post.id,
        postTitle: post.title || post.caption || 'Sem título',
        postType: post.type,
        postMedia: post.media?.[0]?.url || '',
        calculatedDate: `${yyyy}-${mm}-${dd}`,
        calculatedTime: slotTime,
        dayLabel: targetDate.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' }),
      };
    });
  }, [posts, selectedIds, startDate, frequency, intervalHours]);

  const toggleSelectAll = () => {
    if (selectedIds.length === posts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(posts.map(p => p.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(i => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  // Confirm and persist the distributed dates & times to state/localStorage
  const handleConfirmDistribution = () => {
    if (selectedIds.length === 0) return;

    const timelineMap = new Map<string, CalculatedSchedulePreview>(
      calculatedTimeline.map(t => [t.postId, t])
    );

    const updated = posts.map((post) => {
      const calc = timelineMap.get(post.id);
      if (!calc) return post;

      return {
        ...post,
        scheduledDate: calc.calculatedDate,
        scheduledTime: calc.calculatedTime,
        status: 'agendado' as const,
      };
    });

    setPosts(updated);
    setDistributedSuccess(true);
    confetti({ particleCount: 60, spread: 70 });
    setTimeout(() => setDistributedSuccess(false), 4000);
  };

  // Apply granular bulk settings (caption, platforms, type) to selected posts
  const handleApplyGranularBulkSettings = () => {
    if (selectedIds.length === 0) return;

    setPosts(prev => prev.map(p => {
      if (!selectedIds.includes(p.id)) return p;
      return {
        ...p,
        caption: bulkCaption.trim() ? bulkCaption : p.caption,
        platforms: bulkPlatforms.length > 0 ? bulkPlatforms : p.platforms,
        type: bulkPostType !== 'keep' ? bulkPostType : p.type,
      };
    }));

    setBulkEditOpen(false);
    confetti({ particleCount: 35, spread: 45 });
  };

  // Quick edit individual row helpers
  const handleStartQuickEdit = (post: Post) => {
    setQuickEditingId(post.id);
    setQuickEditDraft({
      title: post.title,
      caption: post.caption,
      scheduledDate: post.scheduledDate,
      scheduledTime: post.scheduledTime,
      type: post.type,
      platforms: [...post.platforms],
    });
  };

  const handleCancelQuickEdit = () => {
    setQuickEditingId(null);
    setQuickEditDraft({});
  };

  const handleSaveQuickEdit = (postId: string) => {
    setPosts(prev => prev.map(p => {
      if (p.id !== postId) return p;
      return {
        ...p,
        ...quickEditDraft,
      } as Post;
    }));
    setQuickEditingId(null);
    setQuickEditDraft({});
  };

  // Direct table inline updates
  const handleUpdateInlineDate = (postId: string, newDate: string) => {
    setPosts(prev => prev.map(p => p.id === postId ? { ...p, scheduledDate: newDate } : p));
  };

  const handleUpdateInlineTime = (postId: string, newTime: string) => {
    setPosts(prev => prev.map(p => p.id === postId ? { ...p, scheduledTime: newTime } : p));
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header breadcrumb & title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium mb-1">
            <button 
              onClick={() => setActiveTab('posts')}
              className="hover:text-indigo-600 flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Publicações
            </button>
            <span>/</span>
            <span className="text-slate-900 font-semibold">Programação em Massa</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            Programação & Distribuição em Massa
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure a frequência diária (1 a 5 posts por dia), revise a prévia calculada e edite individualmente ou em lote antes de salvar.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setBulkEditOpen(!bulkEditOpen)}
            className={`px-4 py-2 text-xs font-bold rounded-xl border transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer ${
              bulkEditOpen 
                ? 'bg-indigo-600 text-white border-indigo-600' 
                : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 text-indigo-500" />
            <span>Edição Granular em Lote ({selectedIds.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('create')}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            + Subir Mais Arquivos
          </button>
        </div>
      </div>

      {/* Control Grid Card with 1 to 5 posts per day options */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-600" />
            Seletor de Frequência de Postagem Automática
          </h3>
          <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-100">
            {selectedIds.length} publicações selecionadas
          </span>
        </div>

        {/* Frequência: 1 por dia, 2 por dia, 3 por dia, 4 por dia, 5 por dia */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[
            { id: '1_per_day', label: '1 por dia', times: '09:00', badge: 'Recomendado' },
            { id: '2_per_day', label: '2 por dia', times: '09h & 18h', badge: 'Alta tração' },
            { id: '3_per_day', label: '3 por dia', times: '09h, 14h & 19h', badge: 'Comunidade' },
            { id: '4_per_day', label: '4 por dia', times: '09h, 12h, 16h & 20h', badge: 'Intensivo' },
            { id: '5_per_day', label: '5 por dia', times: '08h, 11h, 14h, 17h & 20h', badge: 'Máximo' },
            { id: 'custom_interval', label: 'Intervalo Custom', times: `A cada ${intervalHours}h`, badge: 'Flexível' },
          ].map((opt) => {
            const active = frequency === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFrequency(opt.id as DailyFrequency)}
                className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-indigo-50/80 border-indigo-400 ring-2 ring-indigo-500/20 shadow-2xs'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100/80 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <p className={`text-xs font-extrabold ${active ? 'text-indigo-950' : 'text-slate-800'}`}>
                    {opt.label}
                  </p>
                  <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-md ${
                    active ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {opt.badge}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 font-semibold">
                  {opt.times}
                </p>
              </button>
            );
          })}
        </div>

        {/* Date and Interval Settings */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-100 items-end">
          {/* DATA INICIAL */}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Data Inicial da Distribuição
            </label>
            <div className="relative">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
            </div>
          </div>

          {/* INTERVALO (IF CUSTOM) OR SLOTS INFO */}
          {frequency === 'custom_interval' ? (
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Intervalo entre Cada Post
              </label>
              <select
                value={intervalHours}
                onChange={(e) => setIntervalHours(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              >
                <option value="1">A cada 1 hora</option>
                <option value="2">A cada 2 horas</option>
                <option value="4">A cada 4 horas</option>
                <option value="6">A cada 6 horas</option>
                <option value="12">A cada 12 horas</option>
                <option value="24">A cada 24 horas (1 por dia)</option>
                <option value="48">A cada 48 horas (dias alternados)</option>
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Grade Automática ({timeSlotsByFreq[frequency]?.length || 1} slots/dia)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {(timeSlotsByFreq[frequency] || ['09:00']).map((slot, sIdx) => (
                  <span
                    key={sIdx}
                    className="px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-lg text-xs font-bold"
                  >
                    #{sIdx + 1}: {slot}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* CONFIRMAR E SALVAR PROGRAMAÇÃO */}
          <div>
            <button
              id="confirm-distribution-btn"
              onClick={handleConfirmDistribution}
              disabled={selectedIds.length === 0}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Salvar Distribuição no Calendário ({selectedIds.length})</span>
            </button>
          </div>
        </div>

        {distributedSuccess && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Publicações distribuídas e salvas com sucesso! Visualização sincronizada com o calendário.</span>
            </div>
            <button
              onClick={() => setActiveTab('calendar')}
              className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
            >
              Ver no Calendário →
            </button>
          </div>
        )}
      </div>

      {/* TABELA DE VISUALIZAÇÃO PRÉVIA CALCULADA */}
      <div className="bg-white rounded-3xl border border-indigo-100 shadow-xs overflow-hidden">
        <div className="p-4 bg-indigo-50/60 border-b border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-indigo-600" />
            <span className="font-bold text-slate-900 text-xs uppercase tracking-wider">
              Visualização Prévia Calculada ({calculatedTimeline.length} itens com frequência: {frequency.replace('_', ' ').replace('_', ' ')})
            </span>
          </div>
          <span className="text-[11px] text-indigo-700 font-medium">
            Confira abaixo a data e horário simulados para cada publicação antes de aplicar.
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold text-[10px]">
                <th className="py-2.5 px-4 w-12 text-center">#</th>
                <th className="py-2.5 px-4">Item & Mídia</th>
                <th className="py-2.5 px-4">Tipo</th>
                <th className="py-2.5 px-4">Data Calculada</th>
                <th className="py-2.5 px-4">Horário Simulado</th>
                <th className="py-2.5 px-4 text-right">Dia da Semana</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {calculatedTimeline.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400 text-xs">
                    Nenhum item selecionado para a pré-visualização.
                  </td>
                </tr>
              ) : (
                calculatedTimeline.map((item, idx) => (
                  <tr key={item.postId} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-2.5 px-4 text-center font-bold text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-2.5">
                        {item.postMedia ? (
                          <div className="w-7 h-7 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                            <img src={item.postMedia} alt="thumb" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          </div>
                        ) : (
                          <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                            <ImageIcon className="w-3.5 h-3.5 text-slate-400" />
                          </div>
                        )}
                        <span className="font-semibold text-slate-800 truncate max-w-xs">{item.postTitle}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md font-bold uppercase text-[9px]">
                        {item.postType}
                      </span>
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="font-bold text-indigo-900 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                        {item.calculatedDate}
                      </span>
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="font-bold text-slate-800 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-indigo-500" />
                        {item.calculatedTime}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-medium text-slate-500 capitalize">
                      {item.dayLabel}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* INTERFACE DE EDIÇÃO GRANULAR EM LOTE (LEGENDA + REDES SOCIAIS + TIPO) */}
      {bulkEditOpen && (
        <div className="bg-white rounded-3xl p-6 border-2 border-indigo-300 shadow-sm space-y-5 animate-in fade-in">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="space-y-0.5">
              <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Sliders className="w-4 h-4 text-indigo-600" />
                Edição Granular em Lote ({selectedIds.length} publicações selecionadas)
              </h4>
              <p className="text-xs text-slate-500">
                Altere a legenda base, formato e canais de destino de múltiplos posts simultaneamente.
              </p>
            </div>
            <button
              onClick={() => setBulkEditOpen(false)}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Legenda em Massa */}
            <div className="lg:col-span-7 space-y-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Nova Legenda Compartilhada
              </label>
              <textarea
                rows={4}
                value={bulkCaption}
                onChange={(e) => setBulkCaption(e.target.value)}
                placeholder="Digite a legenda que será aplicada a todas as publicações selecionadas..."
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 resize-none leading-relaxed"
              />
              <span className="text-[10px] text-slate-400 block">
                {bulkCaption.length}/2200 caracteres • Deixe em branco se desejar manter as legendas originais.
              </span>
            </div>

            {/* Redes Sociais e Tipo em Massa */}
            <div className="lg:col-span-5 space-y-4">
              {/* Canais */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Redes Sociais de Envio
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: 'instagram', label: 'Instagram' },
                    { id: 'facebook_page', label: 'Página Facebook' },
                    { id: 'linkedin', label: 'LinkedIn' },
                    { id: 'tiktok', label: 'TikTok' },
                  ].map((plat) => {
                    const active = bulkPlatforms.includes(plat.id as SocialNetwork);
                    return (
                      <button
                        key={plat.id}
                        type="button"
                        onClick={() => {
                          setBulkPlatforms(prev => 
                            prev.includes(plat.id as SocialNetwork) 
                              ? prev.filter(p => p !== plat.id) 
                              : [...prev, plat.id as SocialNetwork]
                          );
                        }}
                        className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-between ${
                          active
                            ? 'bg-indigo-600 text-white shadow-2xs'
                            : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
                        }`}
                      >
                        <span>{plat.label}</span>
                        {active && <Check className="w-3.5 h-3.5" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Formato */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Formato de Publicação
                </label>
                <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl">
                  {[
                    { id: 'keep', label: 'Manter' },
                    { id: 'feed', label: 'Feed' },
                    { id: 'reel', label: 'Reel' },
                    { id: 'story', label: 'Story' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setBulkPostType(item.id as any)}
                      className={`py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                        bulkPostType === item.id
                          ? 'bg-white text-indigo-700 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Botão de Aplicar */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleApplyGranularBulkSettings}
                  disabled={selectedIds.length === 0}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Aplicar Alterações nos {selectedIds.length} Itens</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TABELA PRINCIPAL COM EDIÇÃO RÁPIDA DENTRO DA LISTA */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 bg-slate-50/70 border-b border-slate-200/80 flex items-center justify-between text-xs">
          <span className="font-bold text-slate-800">
            Lista Completa de Publicações ({posts.length})
          </span>
          <span className="text-[11px] text-slate-500 font-medium">
            Clique em <b>Editar Rápido</b> para modificar os detalhes de cada publicação individualmente antes da confirmação final.
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider font-bold text-[10px]">
                <th className="py-3 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={selectedIds.length === posts.length && posts.length > 0}
                    onChange={toggleSelectAll}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
                  />
                </th>
                <th className="py-3 px-4">Conteúdo</th>
                <th className="py-3 px-4">Tipo</th>
                <th className="py-3 px-4">Data & Horário</th>
                <th className="py-3 px-4">Redes</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Edição Rápida</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {posts.map((post) => {
                const isSelected = selectedIds.includes(post.id);
                const hasMedia = post.media && post.media.length > 0;
                const mediaItem = hasMedia ? post.media[0] : null;
                const isQuickEditing = quickEditingId === post.id;

                return (
                  <React.Fragment key={post.id}>
                    <tr 
                      className={`hover:bg-slate-50/70 transition-colors ${
                        isSelected ? 'bg-indigo-50/20' : ''
                      } ${isQuickEditing ? 'bg-indigo-50/40 border-l-4 border-l-indigo-600' : ''}`}
                    >
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectOne(post.id)}
                          className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
                        />
                      </td>

                      {/* Conteúdo */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 max-w-sm">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                            {mediaItem ? (
                              <img 
                                src={mediaItem.url} 
                                alt="thumb" 
                                className="w-full h-full object-cover" 
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <ImageIcon className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">
                              {post.title || post.caption || 'Sem título'}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {post.caption || 'Sem legenda'}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Tipo */}
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold uppercase text-[10px]">
                          {post.type === 'reel' ? (
                            <><Video className="w-3 h-3 text-indigo-600" /> Reel</>
                          ) : post.type === 'carrossel' ? (
                            <><Layers className="w-3 h-3 text-indigo-600" /> Carrossel</>
                          ) : (
                            <><ImageIcon className="w-3 h-3 text-slate-600" /> Feed</>
                          )}
                        </span>
                      </td>

                      {/* Data e Horário (Inline Editable) */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="date"
                            value={post.scheduledDate}
                            onChange={(e) => handleUpdateInlineDate(post.id, e.target.value)}
                            className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                          <input
                            type="time"
                            value={post.scheduledTime}
                            onChange={(e) => handleUpdateInlineTime(post.id, e.target.value)}
                            className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                        </div>
                      </td>

                      {/* Redes */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1">
                          {post.platforms.map((plat) => (
                            <span 
                              key={plat}
                              className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center text-[9px] font-bold uppercase"
                            >
                              {plat.slice(0, 2)}
                            </span>
                          ))}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          post.status === 'agendado' 
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' 
                            : post.status === 'publicado'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                            : post.status === 'erro'
                            ? 'bg-rose-50 text-rose-700 border border-rose-100'
                            : 'bg-amber-50 text-amber-700 border border-amber-100'
                        }`}>
                          {post.status}
                        </span>
                      </td>

                      {/* Actions: Quick Edit Toggle */}
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => isQuickEditing ? handleCancelQuickEdit() : handleStartQuickEdit(post)}
                          className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1 ${
                            isQuickEditing
                              ? 'bg-slate-200 text-slate-700'
                              : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200'
                          }`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>{isQuickEditing ? 'Fechar' : 'Editar'}</span>
                        </button>
                      </td>
                    </tr>

                    {/* EXPANDABLE QUICK EDIT ROW */}
                    {isQuickEditing && (
                      <tr className="bg-indigo-50/30 border-b border-indigo-100">
                        <td colSpan={7} className="p-4 sm:p-5">
                          <div className="bg-white rounded-2xl p-4 border border-indigo-200 shadow-2xs space-y-4">
                            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                              <span className="font-bold text-xs text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                                <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
                                Modificar Detalhes desta Publicação #{post.id.slice(-4)}
                              </span>
                              <span className="text-[11px] text-slate-400">Edição Individual Rápida</span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                              {/* Título & Legenda */}
                              <div className="md:col-span-6 space-y-3">
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                                    Título da Publicação
                                  </label>
                                  <input
                                    type="text"
                                    value={quickEditDraft.title || ''}
                                    onChange={(e) => setQuickEditDraft(prev => ({ ...prev, title: e.target.value }))}
                                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                    placeholder="Título descritivo"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                                    Legenda Completa
                                  </label>
                                  <textarea
                                    rows={3}
                                    value={quickEditDraft.caption || ''}
                                    onChange={(e) => setQuickEditDraft(prev => ({ ...prev, caption: e.target.value }))}
                                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none leading-relaxed"
                                    placeholder="Escreva a legenda individual..."
                                  />
                                </div>
                              </div>

                              {/* Formato, Data, Hora e Redes */}
                              <div className="md:col-span-6 space-y-3">
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Data</label>
                                    <input
                                      type="date"
                                      value={quickEditDraft.scheduledDate || ''}
                                      onChange={(e) => setQuickEditDraft(prev => ({ ...prev, scheduledDate: e.target.value }))}
                                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Horário</label>
                                    <input
                                      type="time"
                                      value={quickEditDraft.scheduledTime || ''}
                                      onChange={(e) => setQuickEditDraft(prev => ({ ...prev, scheduledTime: e.target.value }))}
                                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                                    />
                                  </div>
                                </div>

                                {/* Formato & Redes */}
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Formato</label>
                                    <select
                                      value={quickEditDraft.type || 'feed'}
                                      onChange={(e) => setQuickEditDraft(prev => ({ ...prev, type: e.target.value as PostType }))}
                                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none"
                                    >
                                      <option value="feed">Feed</option>
                                      <option value="reel">Reel</option>
                                      <option value="story">Story</option>
                                      <option value="carrossel">Carrossel</option>
                                    </select>
                                  </div>

                                  <div>
                                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Redes</label>
                                    <div className="flex flex-wrap gap-1">
                                      {(['instagram', 'facebook_page', 'linkedin', 'tiktok'] as SocialNetwork[]).map((plat) => {
                                        const active = quickEditDraft.platforms?.includes(plat) || (plat === 'facebook_page' && quickEditDraft.platforms?.includes('facebook' as any));
                                        return (
                                          <button
                                            key={plat}
                                            type="button"
                                            onClick={() => {
                                              const curr = (quickEditDraft.platforms || []).map(p => p === ('facebook' as any) ? 'facebook_page' : p);
                                              const next = curr.includes(plat) ? curr.filter(p => p !== plat) : [...curr, plat];
                                              setQuickEditDraft(prev => ({ ...prev, platforms: next.length > 0 ? next : [plat] }));
                                            }}
                                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase transition-all cursor-pointer ${
                                              active ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                                            }`}
                                          >
                                            {plat === 'facebook_page' ? 'FB' : plat.slice(0, 2)}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                </div>

                                {/* Ações de salvar/cancelar rápido */}
                                <div className="flex items-center justify-end gap-2 pt-2">
                                  <button
                                    type="button"
                                    onClick={handleCancelQuickEdit}
                                    className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                                  >
                                    Cancelar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSaveQuickEdit(post.id)}
                                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                                  >
                                    <Save className="w-3.5 h-3.5" />
                                    <span>Salvar Alterações</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
