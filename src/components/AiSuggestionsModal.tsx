import React, { useState } from 'react';
import { X, Sparkles, Wand2, Copy, Check, Hash, RefreshCw } from 'lucide-react';

interface AiSuggestionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCaption: string;
  onApplyCaption: (newCaption: string) => void;
}

export const AiSuggestionsModal: React.FC<AiSuggestionsModalProps> = ({
  isOpen,
  onClose,
  currentCaption,
  onApplyCaption,
}) => {
  const [topic, setTopic] = useState(currentCaption || 'Lançamento de produto e dicas de produtividade');
  const [tone, setTone] = useState<'inspirador' | 'promocional' | 'educativo' | 'minimalista'>('inspirador');
  const [generating, setGenerating] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  if (!isOpen) return null;

  const suggestions = [
    {
      tone: 'Inspirador',
      text: `O segredo para alcançar grandes resultados está na consistência dos pequenos hábitos diários. Comece hoje, ajuste amanhã e colha os frutos do seu esforço. ✨💡\n\nO que você está priorizando esta semana? Conta pra gente nos comentários! 👇`,
      hashtags: ['#produtividade', '#foco', '#inspiracao', '#crescimento', '#mindset', '#lumina']
    },
    {
      tone: 'Promocional',
      text: `🚀 Leve a presença digital da sua marca para outro patamar! Com agendamento inteligente e publicação multicanal, você poupa mais de 10 horas semanais.\n\nExperimente agora o Lumina e transforme sua rotina de marketing. Link na bio! 🔗`,
      hashtags: ['#marketingdigital', '#redessociais', '#agendamentodeposts', '#gestaoderedes', '#socialmedia', '#saas']
    },
    {
      tone: 'Educativo / Dicas',
      text: `📌 3 Regras de ouro para engajar seu público nas redes:\n1. Consistência de postagens nos horários de pico.\n2. Imagens com contraste nítido e tipografia limpa.\n3. Perguntas abertas na legenda para gerar conversas reais.`,
      hashtags: ['#dicasdemarketing', '#conteudodevalor', '#engajamento', '#comunicacao', '#estratégiadigital']
    }
  ];

  const handleGenerateNew = () => {
    setGenerating(true);
    setTimeout(() => {
      setGenerating(false);
    }, 450);
  };

  const handleCopy = (text: string, tags: string[], idx: number) => {
    const full = `${text}\n\n${tags.join(' ')}`;
    navigator.clipboard?.writeText?.(full);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1800);
  };

  const handleApply = (text: string, tags: string[]) => {
    const full = `${text}\n\n${tags.join(' ')}`;
    onApplyCaption(full);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-100 relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Assistente de Conteúdo com IA</h3>
            <p className="text-xs text-slate-500">Gere legendas cativantes e hashtags otimizadas com um clique</p>
          </div>
        </div>

        {/* Prompt configuration */}
        <div className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Sobre o que é seu post?
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="ex: Dicas de produtividade para criadores de conteúdo..."
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
            />
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-500 mr-1">Tom de voz:</span>
              {(['inspirador', 'promocional', 'educativo', 'minimalista'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTone(t)}
                  className={`px-2.5 py-1 text-xs rounded-lg font-medium capitalize transition-colors ${
                    tone === t ? 'bg-purple-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <button
              onClick={handleGenerateNew}
              disabled={generating}
              className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
              <span>Regenerar Opções</span>
            </button>
          </div>
        </div>

        {/* Generated Cards */}
        <div className="mt-5 space-y-3">
          {suggestions.map((item, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl border border-slate-200/90 bg-slate-50/60 hover:border-purple-300 hover:bg-purple-50/20 transition-all space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700 bg-purple-100/70 px-2 py-0.5 rounded">
                  {item.tone}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleCopy(item.text, item.hashtags, idx)}
                    className="text-xs text-slate-500 hover:text-slate-800 p-1.5 hover:bg-white rounded-lg flex items-center gap-1 border border-transparent hover:border-slate-200 transition-all"
                  >
                    {copiedIdx === idx ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedIdx === idx ? 'Copiado' : 'Copiar'}</span>
                  </button>

                  <button
                    onClick={() => handleApply(item.text, item.hashtags)}
                    className="text-xs bg-purple-600 hover:bg-purple-700 text-white font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1 shadow-xs transition-colors"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>Usar esta Legenda</span>
                  </button>
                </div>
              </div>

              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                {item.text}
              </p>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {item.hashtags.map((tag, tIdx) => (
                  <span key={tIdx} className="text-[11px] font-medium text-purple-600 bg-purple-50 px-2 py-0.5 rounded-md">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
