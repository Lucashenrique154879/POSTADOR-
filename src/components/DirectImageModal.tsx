import React, { useState } from 'react';
import { X, Link2, Image as ImageIcon, Check, UploadCloud } from 'lucide-react';
import { MediaItem } from '../types';

interface DirectImageModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddMedia: (media: MediaItem) => void;
}

export const DirectImageModal: React.FC<DirectImageModalProps> = ({
  isOpen,
  onClose,
  onAddMedia,
}) => {
  const [directUrl, setDirectUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [previewError, setPreviewError] = useState(false);

  if (!isOpen) return null;

  const handleAddDirectUrl = () => {
    if (!directUrl.trim()) return;
    
    const newMedia: MediaItem = {
      id: 'm-' + Date.now(),
      url: directUrl.trim(),
      name: fileName.trim() || 'imagem_link_direto.jpg',
      size: '1.8 MB',
      type: 'image',
    };

    onAddMedia(newMedia);
    setDirectUrl('');
    setFileName('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-100 relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Link2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Adicionar Imagem por Link Direto</h3>
            <p className="text-xs text-slate-500">Cole qualquer URL direta de imagem (HTML/Web)</p>
          </div>
        </div>

        {/* Input Form */}
        <div className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              URL Direta da Imagem (HTTPS)
            </label>
            <div className="relative">
              <input
                id="direct-image-url-input"
                type="url"
                placeholder="https://exemplo.com/fotos/minha-imagem.jpg"
                value={directUrl}
                onChange={(e) => {
                  setDirectUrl(e.target.value);
                  setPreviewError(false);
                }}
                className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all font-mono text-xs"
              />
              <Link2 className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Dica: Você pode usar links diretos do Unsplash, Cloudinary, AWS S3 ou seu próprio servidor web.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Nome de Referência (Opcional)
            </label>
            <input
              type="text"
              placeholder="ex: banner_promocional.png"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all"
            />
          </div>

          {/* Live URL Preview */}
          {directUrl && (
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
              <span className="text-[11px] font-semibold text-slate-500 block mb-2">Pré-visualização do Link:</span>
              <div className="relative h-36 w-full rounded-lg overflow-hidden bg-slate-200 flex items-center justify-center">
                {!previewError ? (
                  <img
                    src={directUrl}
                    alt="Preview"
                    onError={() => setPreviewError(true)}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="text-xs text-rose-500 font-medium text-center p-2">
                    Não foi possível carregar a imagem. Verifique se o link é público e direto.
                  </div>
                )}
              </div>
            </div>
          )}

          <button
            id="confirm-direct-url-btn"
            disabled={!directUrl.trim() || previewError}
            onClick={handleAddDirectUrl}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm rounded-xl transition-colors shadow-sm shadow-indigo-600/25 flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4" />
            Adicionar Imagem ao Post
          </button>
        </div>
      </div>
    </div>
  );
};
