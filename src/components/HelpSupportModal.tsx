import React from 'react';
import { X, HelpCircle, Link2, Calendar, FileText, CheckCircle, ExternalLink } from 'lucide-react';

interface HelpSupportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HelpSupportModal: React.FC<HelpSupportModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  const faqs = [
    {
      question: 'Como adicionar imagens através de links diretos do HTML?',
      answer: 'Ao criar ou editar uma publicação, clique em "Inserir Link Direto de Imagem". Cole o link HTTP/HTTPS da imagem (como links de hospedagem web, Unsplash, CDN ou AWS S3). O Lumina fará o carregamento direto sem precisar baixar o arquivo para seu computador!'
    },
    {
      question: 'Como funciona a Programação em Massa?',
      answer: 'Carregue múltiplos arquivos ou adicione vários links de imagens. Em seguida, selecione a data inicial, o horário de início e o intervalo (ex: a cada 4 horas). O sistema distribui automaticamente cada post no seu calendário editorial.'
    },
    {
      question: 'Como reconectar uma conta social em caso de erro?',
      answer: 'Vá na aba "Contas Conectadas" ou clique diretamente no card com status de "Erro" para renovar a autorização de token com um único clique.'
    },
    {
      question: 'Quais formatos de mídia são suportados?',
      answer: 'Suportamos imagens JPG, PNG, WEBP (Feed e Carrossel) e vídeos MP4/MOV (Reels, TikTok e Stories) de até 50MB.'
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-100 relative max-h-[85vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Central de Ajuda & Dicas</h3>
            <p className="text-xs text-slate-500">Tire dúvidas sobre links diretos, agendamento e automações</p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {faqs.map((faq, idx) => (
            <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs">
              <h4 className="font-bold text-slate-800 flex items-center gap-2 mb-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                {faq.question}
              </h4>
              <p className="text-slate-600 leading-relaxed pl-5.5">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Precisa de suporte humano?</span>
          <a
            href="mailto:suporte@lumina.app"
            className="text-indigo-600 font-semibold hover:underline flex items-center gap-1"
          >
            Falar com a equipe
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};
