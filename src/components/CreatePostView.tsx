import React, { useState, useRef, useEffect } from 'react';
import { 
  UploadCloud, 
  Link2, 
  Image as ImageIcon, 
  Video, 
  X, 
  Sparkles, 
  ArrowLeft,
  Check, 
  Calendar, 
  Clock,
  Layers, 
  Trash2,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Sliders,
  FileText,
  Copy,
  Plus,
  ArrowLeftRight,
  Instagram,
  Facebook,
  Linkedin,
  AlertCircle
} from 'lucide-react';
import { Post, MediaItem, PostType, ActiveTab, SocialNetwork } from '../types';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { settingsService } from '../services/settingsService';
import confetti from 'canvas-confetti';

interface CreatePostViewProps {
  userId?: string;
  initialSchedule?: { mode: string; slots: string[] };
  onScheduleSettingsChange?: (settings: { mode: string; slots: string[] }) => void;
  onSaveNewPost: (newPost: Post) => void;
  onSaveMultiplePosts?: (newPosts: Post[]) => void;
  setActiveTab: (tab: ActiveTab) => void;
  onOpenDirectImageModal: (onAddMedia: (media: MediaItem) => void) => void;
  onOpenAiSuggestions: (currentCaption: string, onApply: (newCaption: string) => void) => void;
}

// Editable item state for each uploaded file
interface UploadedItemConfig {
  id: string;
  media: MediaItem;
  title: string;
  caption: string;
  type: PostType;
  platforms: SocialNetwork[];
  scheduledDate: string;
  scheduledTime: string;
  tags: string[];
}

export type DailyFrequency = '1_per_day' | '2_per_day' | '3_per_day' | '4_per_day' | '5_per_day' | 'custom_interval' | 'custom_schedule';

export const CreatePostView: React.FC<CreatePostViewProps> = ({
  userId,
  initialSchedule,
  onScheduleSettingsChange,
  onSaveNewPost,
  onSaveMultiplePosts,
  setActiveTab,
  onOpenDirectImageModal,
  onOpenAiSuggestions,
}) => {
  // Uploaded media items
  const [items, setItems] = useState<UploadedItemConfig[]>([]);

  // Edit Mode: 'batch' (em lote) vs 'individual' (individual)
  const [editMode, setEditMode] = useState<'batch' | 'individual'>('batch');

  // Post grouping mode: 'separate' (1 file = 1 post) vs 'carousel' (all files in 1 post)
  const [groupingMode, setGroupingMode] = useState<'separate' | 'carousel'>('separate');

  // Batch shared state
  const [batchCaption, setBatchCaption] = useState('Confira nosso novo conteúdo especial feito para você! Acompanhe as dicas e transforme seus resultados. ✨🚀');
  const [batchType, setBatchType] = useState<PostType>('feed');
  const [batchPlatforms, setBatchPlatforms] = useState<SocialNetwork[]>(['instagram', 'facebook_page']);
  const [batchStartDate, setBatchStartDate] = useState(new Date().toISOString().split('T')[0]);

  // Frequency options: 1 por dia, 2 por dia, 3 por dia, 4 por dia, 5 por dia, ou intervalo em horas
  const [frequency, setFrequency] = useState<DailyFrequency>('1_per_day');
  const [intervalHours, setIntervalHours] = useState<number>(4);

  // Time slots per frequency
  const [customTimeSlots, setCustomTimeSlots] = useState<{ [key: string]: string[] }>({
    '1_per_day': ['09:00'],
    '2_per_day': ['09:00', '18:00'],
    '3_per_day': ['09:00', '14:00', '19:00'],
    '4_per_day': ['09:00', '12:00', '16:00', '20:00'],
    '5_per_day': ['08:00', '11:00', '14:00', '17:00', '20:00'],
    'custom_schedule': ['09:00', '12:00', '18:00'],
  });

  const [isDragging, setIsDragging] = useState(false);
  const [activeItemIndex, setActiveItemIndex] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!initialSchedule) return;

    const nextMode = initialSchedule.mode as DailyFrequency;
    if (nextMode && ['1_per_day', '2_per_day', '3_per_day', '4_per_day', '5_per_day', 'custom_interval', 'custom_schedule'].includes(nextMode)) {
      setFrequency(nextMode);
    }

    if (Array.isArray(initialSchedule.slots) && initialSchedule.slots.length > 0) {
      setCustomTimeSlots(prev => ({
        ...prev,
        '1_per_day': prev['1_per_day'],
        '2_per_day': prev['2_per_day'],
        '3_per_day': prev['3_per_day'],
        '4_per_day': prev['4_per_day'],
        '5_per_day': prev['5_per_day'],
        'custom_schedule': initialSchedule.slots,
      }));
    }
  }, [initialSchedule]);

  // Max limit of 20 media items
  const MAX_MEDIA = 20;

  // Calculate schedule dates and times based on selected frequency
  const recalculateSchedule = (
    currentItems: UploadedItemConfig[], 
    freq: DailyFrequency, 
    startDate: string,
    intHours: number
  ): UploadedItemConfig[] => {
    if (currentItems.length === 0) return currentItems;

    let baseDate = new Date(`${startDate}T09:00:00`);
    if (isNaN(baseDate.getTime())) {
      baseDate = new Date();
    }

    if (freq === 'custom_interval') {
      let currentDateTime = new Date(`${startDate}T${customTimeSlots['1_per_day']?.[0] || '09:00'}:00`);
      return currentItems.map((item, idx) => {
        const itemDate = new Date(currentDateTime.getTime() + idx * intHours * 3600 * 1000);
        const yyyy = itemDate.getFullYear();
        const mm = String(itemDate.getMonth() + 1).padStart(2, '0');
        const dd = String(itemDate.getDate()).padStart(2, '0');
        const hh = String(itemDate.getHours()).padStart(2, '0');
        const min = String(itemDate.getMinutes()).padStart(2, '0');

        return {
          ...item,
          scheduledDate: `${yyyy}-${mm}-${dd}`,
          scheduledTime: `${hh}:${min}`,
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

    if (freq === 'custom_schedule') {
      const slots = customTimeSlots[freq] || ['09:00'];
      return currentItems.map((item, idx) => {
        const dayOffset = Math.floor(idx / slots.length);
        const slotIndex = idx % slots.length;
        const slotTime = slots[slotIndex] || '09:00';

        const targetDate = new Date(baseDate.getTime() + dayOffset * 24 * 3600 * 1000);
        const yyyy = targetDate.getFullYear();
        const mm = String(targetDate.getMonth() + 1).padStart(2, '0');
        const dd = String(targetDate.getDate()).padStart(2, '0');

        return {
          ...item,
          scheduledDate: `${yyyy}-${mm}-${dd}`,
          scheduledTime: slotTime,
        };
      });
    }

    const countPerDay = postsPerDayMap[freq] || 1;
    const slots = customTimeSlots[freq] || ['09:00'];

    return currentItems.map((item, idx) => {
      const dayOffset = Math.floor(idx / countPerDay);
      const slotIndex = idx % countPerDay;
      const slotTime = slots[slotIndex] || '09:00';

      const targetDate = new Date(baseDate.getTime() + dayOffset * 24 * 3600 * 1000);
      const yyyy = targetDate.getFullYear();
      const mm = String(targetDate.getMonth() + 1).padStart(2, '0');
      const dd = String(targetDate.getDate()).padStart(2, '0');

      return {
        ...item,
        scheduledDate: `${yyyy}-${mm}-${dd}`,
        scheduledTime: slotTime,
      };
    });
  };

  // Recompute schedules whenever frequency or start date changes
  const syncScheduleSettings = (nextMode?: DailyFrequency, nextSlots?: string[]) => {
    const currentMode = nextMode || frequency;
    const currentSlots = nextSlots || customTimeSlots[currentMode] || ['09:00'];

    setCustomTimeSlots(prev => ({
      ...prev,
      [currentMode]: currentSlots,
    }));

    if (onScheduleSettingsChange) {
      onScheduleSettingsChange({ mode: currentMode, slots: currentSlots });
    }

    if (userId && isSupabaseConfigured()) {
      settingsService.updateSettings(userId, {
        post_schedule: currentSlots,
        post_schedule_mode: currentMode,
      }).catch(() => undefined);
    }
  };

  const handleApplyScheduleFrequency = (newFreq?: DailyFrequency, newDate?: string, newHours?: number) => {
    const f = newFreq || frequency;
    const d = newDate || batchStartDate;
    const h = newHours !== undefined ? newHours : intervalHours;
    setItems(prev => recalculateSchedule(prev, f, d, h));
    syncScheduleSettings(f, customTimeSlots[f] || ['09:00']);
  };

  const handleUpdateCustomTimeSlot = (slotIndex: number, nextTime: string) => {
    const cleanedTime = nextTime || '09:00';
    const slots = customTimeSlots[frequency] || ['09:00'];
    const updatedSlots = [...slots];
    updatedSlots[slotIndex] = cleanedTime;

    const nextSlots = updatedSlots;
    setCustomTimeSlots(prev => ({
      ...prev,
      [frequency]: nextSlots,
    }));

    syncScheduleSettings(frequency, nextSlots);
    handleApplyScheduleFrequency(undefined, undefined, intervalHours);
  };

  const handleAddCustomTimeSlot = () => {
    const slots = customTimeSlots[frequency] || ['09:00'];
    const updatedSlots = [...slots, '09:00'];

    setCustomTimeSlots(prev => ({
      ...prev,
      [frequency]: updatedSlots,
    }));

    handleApplyScheduleFrequency(undefined, undefined, intervalHours);
  };

  const handleRemoveCustomTimeSlot = (slotIndex: number) => {
    const slots = customTimeSlots[frequency] || ['09:00'];
    if (slots.length <= 1) return;

    const updatedSlots = slots.filter((_, idx) => idx !== slotIndex);
    const nextSlots = updatedSlots;
    setCustomTimeSlots(prev => ({
      ...prev,
      [frequency]: nextSlots,
    }));

    syncScheduleSettings(frequency, nextSlots);
    handleApplyScheduleFrequency(undefined, undefined, intervalHours);
  };

  const handleAddMediaItem = (item: MediaItem) => {
    if (items.length >= MAX_MEDIA) {
      alert(`Limite máximo de ${MAX_MEDIA} arquivos atingido.`);
      return;
    }

    const newItem: UploadedItemConfig = {
      id: 'cfg-' + Date.now() + Math.random().toString(36).substring(2, 6),
      media: item,
      title: item.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
      caption: batchCaption,
      type: item.type === 'video' ? 'reel' : batchType,
      platforms: [...batchPlatforms],
      scheduledDate: batchStartDate,
      scheduledTime: '09:00',
      tags: ['NOVO', item.type === 'video' ? 'REEL' : 'FEED'],
    };

    const updated = [...items, newItem];
    setItems(recalculateSchedule(updated, frequency, batchStartDate, intervalHours));
  };

  const handleRemoveItem = (id: string) => {
    const updated = items.filter(i => i.id !== id);
    setItems(recalculateSchedule(updated, frequency, batchStartDate, intervalHours));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (items.length + files.length > MAX_MEDIA) {
      alert(`Você pode carregar no máximo ${MAX_MEDIA} arquivos por vez. Selecionando apenas os que cabem no limite.`);
    }

    const remainingSlots = MAX_MEDIA - items.length;
    const filesToProcess = Array.from(files).slice(0, remainingSlots);

    filesToProcess.forEach((file: File) => {
      const isVideo = file.type.startsWith('video');
      const reader = new FileReader();
      reader.onload = () => {
        const media: MediaItem = {
          id: 'm-' + Date.now() + Math.random().toString(36).substring(2, 6),
          name: file.name,
          size: (file.size / (1024 * 1024)).toFixed(1) + ' MB',
          type: isVideo ? 'video' : 'image',
          url: reader.result as string,
          file: file,
        };
        handleAddMediaItem(media);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (!files || files.length === 0) return;

    const remainingSlots = MAX_MEDIA - items.length;
    const filesToProcess = Array.from(files).slice(0, remainingSlots);

    filesToProcess.forEach((file: File) => {
      const isVideo = file.type.startsWith('video');
      const reader = new FileReader();
      reader.onload = () => {
        const media: MediaItem = {
          id: 'm-' + Date.now() + Math.random().toString(36).substring(2, 6),
          name: file.name,
          size: (file.size / (1024 * 1024)).toFixed(1) + ' MB',
          type: isVideo ? 'video' : 'image',
          url: reader.result as string,
          file: file,
        };
        handleAddMediaItem(media);
      };
      reader.readAsDataURL(file);
    });
  };

  // Batch actions
  const handleApplyBatchCaptionToAll = () => {
    setItems(prev => prev.map(item => ({
      ...item,
      caption: batchCaption,
    })));
    confetti({ particleCount: 30, spread: 40 });
  };

  const handleApplyBatchPlatformsToAll = (platforms: SocialNetwork[]) => {
    setBatchPlatforms(platforms);
    setItems(prev => prev.map(item => ({
      ...item,
      platforms: [...platforms],
    })));
  };

  const handleApplyBatchTypeToAll = (type: PostType) => {
    setBatchType(type);
    setItems(prev => prev.map(item => ({
      ...item,
      type: item.media.type === 'video' ? 'reel' : type,
    })));
  };

  // Reorder items
  const handleMoveItem = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === items.length - 1) return;

    const newIndex = direction === 'up' ? index - 1 : index + 1;
    const updated = [...items];
    const temp = updated[index];
    updated[index] = updated[newIndex];
    updated[newIndex] = temp;

    setItems(recalculateSchedule(updated, frequency, batchStartDate, intervalHours));
  };

  // Toggle individual platform
  const handleTogglePlatformForOne = (index: number, plat: SocialNetwork) => {
    setItems(prev => prev.map((item, idx) => {
      if (idx !== index) return item;
      const current = item.platforms;
      const next = current.includes(plat)
        ? current.filter(p => p !== plat)
        : [...current, plat];
      return { ...item, platforms: next.length > 0 ? next : [plat] };
    }));
  };

  // Toggle batch platform
  const handleToggleBatchPlatform = (plat: SocialNetwork) => {
    const next = batchPlatforms.includes(plat)
      ? batchPlatforms.filter(p => p !== plat)
      : [...batchPlatforms, plat];
    const safeNext = next.length > 0 ? next : [plat];
    setBatchPlatforms(safeNext);
    handleApplyBatchPlatformsToAll(safeNext);
  };

  // Final Schedule execution
  const handleFinalSchedule = () => {
    if (items.length === 0) {
      alert('Por favor, faça upload de pelo menos 1 imagem ou vídeo para agendar.');
      return;
    }

    if (groupingMode === 'carousel') {
      // 1 single carousel post with all media
      const newPost: Post = {
        id: 'post-' + Date.now(),
        title: batchCaption.slice(0, 50) + (batchCaption.length > 50 ? '...' : ''),
        caption: batchCaption,
        media: items.map(i => i.media),
        platforms: batchPlatforms,
        type: 'carrossel',
        status: 'agendado',
        scheduledDate: batchStartDate,
        scheduledTime: customTimeSlots[frequency]?.[0] || '09:00',
        tags: ['CARROSSEL', 'LOTE'],
        createdAt: new Date().toISOString(),
      };
      onSaveNewPost(newPost);
    } else {
      // Multiple individual posts
      const createdPosts: Post[] = items.map((item, idx) => ({
        id: 'post-' + Date.now() + '-' + idx,
        title: item.title || item.caption.slice(0, 45) || `Publicação #${idx + 1}`,
        caption: item.caption,
        media: [item.media],
        platforms: item.platforms.length > 0 ? item.platforms : ['instagram', 'facebook'],
        type: item.type,
        status: 'agendado',
        scheduledDate: item.scheduledDate,
        scheduledTime: item.scheduledTime,
        tags: item.tags || [item.type.toUpperCase()],
        createdAt: new Date().toISOString(),
      }));

      if (onSaveMultiplePosts) {
        onSaveMultiplePosts(createdPosts);
      } else {
        createdPosts.forEach(p => onSaveNewPost(p));
      }
    }

    confetti({ particleCount: 80, spread: 70 });
    setActiveTab('calendar');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium mb-1">
            <span>Workspaces</span>
            <span>/</span>
            <span>Lumina</span>
            <span>/</span>
            <span className="text-slate-900 font-semibold">Nova Publicação</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            Criar e Agendar Publicações
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Faça upload de conteúdos e escolha entre edição individual ou em lote com distribuição inteligente.
          </p>
        </div>

        {/* Counter of media files */}
        <div className="flex items-center gap-3">
          <div className="px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold flex items-center gap-1.5 shadow-2xs">
            <Layers className="w-3.5 h-3.5" />
            <span>{items.length} de {MAX_MEDIA} conteúdos</span>
          </div>
        </div>
      </div>

      {/* Main Upload Dropzone Container */}
      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs space-y-6">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-2xl p-6 sm:p-8 border-2 border-dashed transition-all text-center flex flex-col items-center justify-center min-h-[200px] ${
            isDragging ? 'border-indigo-600 bg-indigo-50/40 scale-[0.99]' : 'border-slate-300/80 hover:border-indigo-400'
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            multiple
            accept="image/*,video/*"
            className="hidden"
          />

          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-2.5 shadow-2xs">
            <UploadCloud className="w-6 h-6" />
          </div>

          <h4 className="text-sm font-bold text-slate-800">
            Arraste seus arquivos aqui ou{' '}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-indigo-600 hover:text-indigo-700 underline font-semibold cursor-pointer"
            >
              selecione arquivos do computador
            </button>
          </h4>
          <p className="text-xs text-slate-400 mt-1">
            Suporta JPG, PNG, MP4 até 50MB por arquivo • Limite de {MAX_MEDIA} conteúdos por envio
          </p>

          {/* Direct HTML/Web link modal button */}
          <div className="mt-3 pt-3 border-t border-slate-100 w-full flex items-center justify-center">
            <button
              type="button"
              id="direct-image-btn"
              onClick={() => onOpenDirectImageModal(handleAddMediaItem)}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl flex items-center gap-2 transition-colors cursor-pointer border border-slate-200/80"
            >
              <Link2 className="w-4 h-4 text-indigo-600" />
              <span>Inserir Link Direto de Imagem (HTML / Web URL)</span>
            </button>
          </div>
        </div>

        {/* Grouping Strategy: Separate Posts vs 1 Carousel */}
        {items.length > 1 && (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-indigo-600" />
                Como você deseja organizar esses {items.length} arquivos?
              </span>
              <p className="text-[11px] text-slate-500">
                {groupingMode === 'separate' 
                  ? 'Cada imagem/vídeo será agendado como uma publicação separada na grade.' 
                  : 'Todas as imagens serão agrupadas em 1 publicação no formato Carrossel de slides.'}
              </p>
            </div>

            <div className="flex items-center gap-1.5 p-1 bg-white border border-slate-200 rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => setGroupingMode('separate')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  groupingMode === 'separate'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Publicações Separadas ({items.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setGroupingMode('carousel');
                  setBatchType('carrossel');
                }}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  groupingMode === 'carousel'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Carrossel Único (1 Post)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Tabs for EDIT MODE: "Edição em Lote" vs "Edição Individual" */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditMode('batch')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              editMode === 'batch'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Edição em Lote (Geral)</span>
          </button>

          <button
            type="button"
            onClick={() => setEditMode('individual')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              editMode === 'individual'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Edição Individual (Item por Item)</span>
            <span className="px-1.5 py-0.5 rounded-md bg-indigo-100 text-indigo-800 text-[10px] font-extrabold">
              {items.length}
            </span>
          </button>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={() => setItems([])}
            className="text-xs text-rose-500 hover:text-rose-700 hover:underline flex items-center gap-1 font-semibold"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Limpar todos
          </button>
        )}
      </div>

      {/* SECTION A: EDIÇÃO EM LOTE */}
      {editMode === 'batch' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Schedule Strategy (1/day, 2/day, 3/day, 4/day, 5/day) */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-indigo-600" />
                  Frequência & Agendamento Automático
                </h3>
                <span className="text-[11px] text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded-full">
                  Distribuição Inteligente
                </span>
              </div>

              {/* Frequency Selector: 1 por dia, 2 por dia, 3 por dia, 4 por dia, 5 por dia */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Quantas publicações postar por dia?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { id: '1_per_day', label: '1 por dia', desc: '09:00' },
                    { id: '2_per_day', label: '2 por dia', desc: '09:00, 18:00' },
                    { id: '3_per_day', label: '3 por dia', desc: '09:00, 14:00, 19:00' },
                    { id: '4_per_day', label: '4 por dia', desc: '09:00, 12:00, 16:00, 20:00' },
                    { id: '5_per_day', label: '5 por dia', desc: '08:00, 11:00, 14:00, 17:00, 20:00' },
                    { id: 'custom_schedule', label: 'Horários Livres', desc: 'Defina a lista manualmente' },
                    { id: 'custom_interval', label: 'Intervalo em Horas', desc: `A cada ${intervalHours}h` },
                  ].map((option) => {
                    const isSelected = frequency === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => {
                          setFrequency(option.id as DailyFrequency);
                          handleApplyScheduleFrequency(option.id as DailyFrequency);
                        }}
                        className={`p-3 rounded-2xl border text-left transition-all ${
                          isSelected
                            ? 'bg-indigo-50 border-indigo-300 ring-2 ring-indigo-500/20 shadow-2xs'
                            : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100/80 text-slate-700'
                        }`}
                      >
                        <p className={`text-xs font-bold ${isSelected ? 'text-indigo-900' : 'text-slate-800'}`}>
                          {option.label}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5 font-medium">
                          {option.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Start Date & Custom Slot Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Data Inicial
                  </label>
                  <div className="relative">
                    <input
                      type="date"
                      value={batchStartDate}
                      onChange={(e) => {
                        setBatchStartDate(e.target.value);
                        handleApplyScheduleFrequency(undefined, e.target.value);
                      }}
                      className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                    />
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  </div>
                </div>

                {frequency === 'custom_interval' ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Intervalo entre Posts
                    </label>
                    <select
                      value={intervalHours}
                      onChange={(e) => {
                        const h = parseInt(e.target.value, 10);
                        setIntervalHours(h);
                        handleApplyScheduleFrequency(undefined, undefined, h);
                      }}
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
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Horários Configurados ({customTimeSlots[frequency]?.length || 1} slots)
                    </label>
                    <div className="space-y-2">
                      {(customTimeSlots[frequency] || ['09:00']).map((slot, sIdx) => (
                        <div key={sIdx} className="flex items-center gap-2">
                          <span className="w-7 text-[10px] font-bold text-slate-600">#{sIdx + 1}</span>
                          <input
                            type="time"
                            value={slot}
                            onChange={(e) => handleUpdateCustomTimeSlot(sIdx, e.target.value)}
                            className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveCustomTimeSlot(sIdx)}
                            className="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors"
                            aria-label={`Remover horário ${sIdx + 1}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={handleAddCustomTimeSlot}
                        className="w-full mt-2 px-3 py-2 rounded-xl border border-dashed border-indigo-300 bg-indigo-50 text-indigo-700 text-[11px] font-bold flex items-center justify-center gap-2 hover:bg-indigo-100 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Adicionar horário
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Schedule Preview Timeline */}
              <div className="pt-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Pré-visualização da Linha do Tempo ({items.length} postagens)
                </label>
                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1 text-xs">
                  {items.map((item, idx) => (
                    <div 
                      key={item.id}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="w-7 h-7 rounded-lg bg-slate-200 overflow-hidden shrink-0">
                          <img 
                            src={item.media.url} 
                            alt="thumb" 
                            className="w-full h-full object-cover" 
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <p className="font-semibold text-slate-800 truncate text-xs max-w-[160px]">
                          {item.title}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="font-bold text-indigo-900 block">{item.scheduledDate}</span>
                        <span className="text-[10px] text-slate-500 font-medium">às {item.scheduledTime}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Batch Caption, Channels & Format */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-5">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Sliders className="w-4 h-4 text-indigo-600" />
                Configurações Compartilhadas do Lote
              </h3>

              {/* Redes Sociais Compartilhadas */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Publicar em quais canais?
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'instagram', label: 'Instagram' },
                    { id: 'facebook_page', label: 'Página Facebook' },
                    { id: 'linkedin', label: 'LinkedIn' },
                    { id: 'tiktok', label: 'TikTok' },
                  ].map((net) => {
                    const isChecked = batchPlatforms.includes(net.id as SocialNetwork);
                    return (
                      <button
                        key={net.id}
                        type="button"
                        onClick={() => handleToggleBatchPlatform(net.id as SocialNetwork)}
                        className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                          isChecked
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <Check className={`w-3.5 h-3.5 ${isChecked ? 'opacity-100' : 'opacity-0'}`} />
                        <span>{net.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Formato Padrão */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Formato Padrão
                </label>
                <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-xl">
                  {(['feed', 'reel', 'story', 'carrossel'] as PostType[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => handleApplyBatchTypeToAll(t)}
                      className={`py-2 text-xs font-bold rounded-lg capitalize transition-all ${
                        batchType === t
                          ? 'bg-white text-indigo-700 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Legenda Geral em Lote */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Legenda Padrão para todos
                  </label>
                  <button
                    type="button"
                    onClick={() => onOpenAiSuggestions(batchCaption, setBatchCaption)}
                    className="text-xs text-indigo-600 hover:text-indigo-700 font-semibold flex items-center gap-1 bg-indigo-50 px-2 py-0.5 rounded-md"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    ✨ IA Legenda
                  </button>
                </div>

                <textarea
                  rows={4}
                  value={batchCaption}
                  onChange={(e) => setBatchCaption(e.target.value)}
                  placeholder="Escreva a legenda base que será aplicada aos conteúdos..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all resize-none leading-relaxed"
                />

                <div className="mt-2 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    {batchCaption.length}/2200 caracteres
                  </span>
                  <button
                    type="button"
                    onClick={handleApplyBatchCaptionToAll}
                    className="text-xs text-indigo-600 hover:underline font-bold flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Aplicar este texto a todos os {items.length} itens
                  </button>
                </div>
              </div>

              {/* Final Schedule Button */}
              <div className="pt-4 border-t border-slate-100">
                <button
                  type="button"
                  id="final-schedule-batch-btn"
                  onClick={handleFinalSchedule}
                  disabled={items.length === 0}
                  className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {groupingMode === 'carousel'
                      ? `Programar Carrossel (${items.length} fotos)`
                      : `Programar ${items.length} Publicações (${frequency.replace('_', ' ').replace('_', ' ')})`}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* SECTION B: EDIÇÃO INDIVIDUAL (ITEM POR ITEM) */
        <div className="space-y-4">
          <div className="p-3.5 bg-indigo-50/70 border border-indigo-100 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-indigo-950 font-medium">
              <Sliders className="w-4 h-4 text-indigo-600" />
              <span>Personalize individualmente a legenda, canais, formato, data e horário de cada publicação.</span>
            </div>
            <button
              type="button"
              onClick={handleFinalSchedule}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-2xs transition-all flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              Programar Todos ({items.length})
            </button>
          </div>

          {items.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-200">
              <p className="text-xs text-slate-400">Nenhum item carregado. Adicione arquivos acima para editar individualmente.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item, idx) => (
                <div
                  key={item.id}
                  className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4 transition-all hover:border-indigo-200"
                >
                  {/* Card Header & Controls */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) => {
                            const val = e.target.value;
                            setItems(prev => prev.map((it, i) => i === idx ? { ...it, title: val } : it));
                          }}
                          className="text-sm font-bold text-slate-900 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-indigo-600 focus:outline-none px-1"
                          placeholder="Título do post"
                        />
                        <p className="text-[11px] text-slate-400 px-1">{item.media.name} • {item.media.size}</p>
                      </div>
                    </div>

                    {/* Move up / Move down / Delete */}
                    <div className="flex items-center gap-1.5 self-end sm:self-auto">
                      <button
                        type="button"
                        onClick={() => handleMoveItem(idx, 'up')}
                        disabled={idx === 0}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 disabled:opacity-30 rounded-lg hover:bg-slate-100"
                        title="Mover para cima"
                      >
                        <ChevronUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveItem(idx, 'down')}
                        disabled={idx === items.length - 1}
                        className="p-1.5 text-slate-400 hover:text-indigo-600 disabled:opacity-30 rounded-lg hover:bg-slate-100"
                        title="Mover para baixo"
                      >
                        <ChevronDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                        title="Excluir este item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Card Body: Grid with Media Preview and Editable Fields */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                    {/* Media Thumbnail & Format */}
                    <div className="md:col-span-3 space-y-3">
                      <div className="aspect-square rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 relative group">
                        {item.media.type === 'video' ? (
                          <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-white p-3">
                            <Video className="w-8 h-8 text-indigo-400 mb-1" />
                            <span className="text-[10px] text-slate-300 font-semibold">{item.media.name}</span>
                          </div>
                        ) : (
                          <img
                            src={item.media.url}
                            alt="preview"
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        )}
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold uppercase">
                          {item.type}
                        </span>
                      </div>

                      {/* Format selector for this single post */}
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Formato</label>
                        <div className="grid grid-cols-3 gap-1 p-0.5 bg-slate-100 rounded-xl">
                          {(['feed', 'reel', 'story'] as PostType[]).map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => {
                                setItems(prev => prev.map((it, i) => i === idx ? { ...it, type: t } : it));
                              }}
                              className={`py-1 text-[11px] font-bold rounded-lg capitalize transition-all ${
                                item.type === t ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
                              }`}
                            >
                              {t}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Middle: Caption & AI */}
                    <div className="md:col-span-5 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[10px] font-bold text-slate-600 uppercase">
                          Legenda Individual
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            onOpenAiSuggestions(item.caption, (newCaption) => {
                              setItems(prev => prev.map((it, i) => i === idx ? { ...it, caption: newCaption } : it));
                            });
                          }}
                          className="text-[11px] text-indigo-600 font-bold flex items-center gap-1 bg-indigo-50 px-2 py-0.5 rounded-md"
                        >
                          <Sparkles className="w-3 h-3" />
                          IA Legenda
                        </button>
                      </div>

                      <textarea
                        rows={4}
                        value={item.caption}
                        onChange={(e) => {
                          const val = e.target.value;
                          setItems(prev => prev.map((it, i) => i === idx ? { ...it, caption: val } : it));
                        }}
                        className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 resize-none leading-relaxed"
                        placeholder="Escreva a legenda para esta publicação..."
                      />
                      <span className="text-[10px] text-slate-400 block text-right">
                        {item.caption.length}/2200 caracteres
                      </span>
                    </div>

                    {/* Right: Date, Time & Social Platforms */}
                    <div className="md:col-span-4 space-y-3">
                      {/* Date & Time */}
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                            Data
                          </label>
                          <input
                            type="date"
                            value={item.scheduledDate}
                            onChange={(e) => {
                              const val = e.target.value;
                              setItems(prev => prev.map((it, i) => i === idx ? { ...it, scheduledDate: val } : it));
                            }}
                            className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                            Horário
                          </label>
                          <input
                            type="time"
                            value={item.scheduledTime}
                            onChange={(e) => {
                              const val = e.target.value;
                              setItems(prev => prev.map((it, i) => i === idx ? { ...it, scheduledTime: val } : it));
                            }}
                            className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                          />
                        </div>
                      </div>

                      {/* Platforms for this post */}
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">
                          Canais de Envio
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            { id: 'instagram', label: 'Instagram' },
                            { id: 'facebook_page', label: 'Página Facebook' },
                            { id: 'linkedin', label: 'LinkedIn' },
                            { id: 'tiktok', label: 'TikTok' },
                          ].map((plat) => {
                            const active = item.platforms.includes(plat.id as SocialNetwork);
                            return (
                              <button
                                key={plat.id}
                                type="button"
                                onClick={() => handleTogglePlatformForOne(idx, plat.id as SocialNetwork)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                                  active
                                    ? 'bg-indigo-600 text-white shadow-2xs'
                                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                                }`}
                              >
                                {plat.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Final Submit in individual mode */}
          {items.length > 0 && (
            <div className="pt-4 flex justify-end">
              <button
                type="button"
                onClick={handleFinalSchedule}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Salvar e Agendar {items.length} Publicações</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
