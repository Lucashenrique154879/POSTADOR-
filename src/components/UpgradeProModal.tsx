import React from 'react';
import { X, Sparkles, Check, Zap, Shield, Rocket } from 'lucide-react';
import confetti from 'canvas-confetti';

interface UpgradeProModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpgradeSuccess: () => void;
  isPro: boolean;
}

export const UpgradeProModal: React.FC<UpgradeProModalProps> = ({
  isOpen,
  onClose,
  onUpgradeSuccess,
  isPro,
}) => {
  if (!isOpen) return null;

  const handleUpgrade = () => {
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 }
    });
    onUpgradeSuccess();
    onClose();
  };

  const proFeatures = [
    'Contas sociais ilimitadas (Instagram, FB, LinkedIn, TikTok, X)',
    'Programação em massa com IA sem limite de posts',
    'Assistente de Legendas e Hashtags ilimitado com Gemini AI',
    'Agendamento direto de Reels, Vídeos 4K e Carrosséis',
    'Relatórios avançados de engajamento e métricas preditivas',
    'Suporte prioritário 24/7 com onboarding dedicado'
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-indigo-100 relative overflow-hidden">
        {/* Glow decoration */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl" />

        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            Lumina Pro
          </div>
          <h3 className="text-2xl font-black text-slate-900 tracking-tight">
            Escale sua gestão de redes sociais
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Automatize o fluxo editorial da sua agência ou perfil criador com ferramentas de nível profissional.
          </p>
        </div>

        {/* Pricing tag */}
        <div className="my-6 p-4 rounded-2xl bg-gradient-to-r from-indigo-50 via-purple-50 to-indigo-50 border border-indigo-100/80 flex items-center justify-between">
          <div>
            <span className="text-xs text-indigo-900 font-medium">Plano Mensal Pro</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-2xl font-extrabold text-indigo-950">R$ 59</span>
              <span className="text-xs text-indigo-600 font-semibold">/ mês</span>
            </div>
          </div>
          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
            7 dias grátis
          </span>
        </div>

        {/* Features List */}
        <div className="space-y-2.5 mb-6">
          {proFeatures.map((feat, idx) => (
            <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 font-medium">
              <div className="w-4 h-4 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
              <span>{feat}</span>
            </div>
          ))}
        </div>

        {/* Upgrade Action */}
        <button
          id="confirm-upgrade-btn"
          onClick={handleUpgrade}
          className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-indigo-600/30 flex items-center justify-center gap-2 cursor-pointer"
        >
          <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
          <span>{isPro ? 'Você já é Pro (Renovar)' : 'Ativar 7 Dias de Acesso Gratuito'}</span>
        </button>

        <p className="text-[11px] text-center text-slate-400 mt-3 flex items-center justify-center gap-1.5">
          <Shield className="w-3.5 h-3.5 text-slate-400" />
          Sem fidelidade. Cancele a qualquer momento com um clique.
        </p>
      </div>
    </div>
  );
};
