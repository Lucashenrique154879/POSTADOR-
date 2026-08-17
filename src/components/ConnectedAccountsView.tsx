import React, { useState } from 'react';
import { 
  Check, 
  Plus, 
  ExternalLink, 
  ShieldCheck, 
  AlertCircle, 
  RefreshCw,
  Trash2,
  Lock,
  Database,
  Building2,
  Sparkles,
  Info,
  Facebook,
  Instagram
} from 'lucide-react';
import { ConnectedAccount, SocialNetwork } from '../types';
import { socialAccountsService } from '../services/socialAccountsService';
import { metaService } from '../services/metaService';
import { isSupabaseConfigured } from '../services/supabaseClient';
import confetti from 'canvas-confetti';
import { User as UserIcon } from 'lucide-react';

const FACEBOOK_SCOPE = 'pages_show_list,pages_manage_posts,pages_read_engagement,business_management';
const INSTAGRAM_SCOPE = 'instagram_basic,instagram_content_publish';

interface ConnectedAccountsViewProps {
  accounts: ConnectedAccount[];
  setAccounts: React.Dispatch<React.SetStateAction<ConnectedAccount[]>>;
  userId?: string;
}

export const ConnectedAccountsView: React.FC<ConnectedAccountsViewProps> = ({
  accounts,
  setAccounts,
  userId,
}) => {
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const [connectingMeta, setConnectingMeta] = useState(false);
  const [showAddPageModal, setShowAddPageModal] = useState(false);
  const [newPageData, setNewPageData] = useState({
    pageName: '',
    username: '',
    category: 'Comércio & Serviços',
    pageId: '',
  });

  const supabaseConnected = isSupabaseConfigured();

  const reloadAccounts = async () => {
    if (!userId || !supabaseConnected) return;
    const { accounts: fresh } = await socialAccountsService.getSocialAccounts(userId);
    if (fresh.length > 0) {
      setAccounts(fresh);
    }
  };

  const handleConnectMeta = async (scope: string) => {
    if (connectingMeta) return;
    setConnectingMeta(true);
    try {
      const config = await metaService.getConfig();
      if (!config || !config.enabled) {
        alert('Integração Meta não configurada no servidor. Preencha META_APP_ID e META_APP_SECRET no arquivo .env e inicie o backend com "npm run server".');
        return;
      }

      const token = await metaService.getSessionToken();
      if (!token) {
        alert('Faça login no Lumina antes de conectar suas redes sociais.');
        return;
      }

      const url = metaService.buildOAuthUrl(config, scope, token);
      const result = await metaService.openOAuthPopup(url);

      if (result.ok) {
        await reloadAccounts();
        confetti({ particleCount: 60, spread: 70 });
      } else if (result.error) {
        alert(result.error);
      }
    } finally {
      setConnectingMeta(false);
    }
  };

  const handleToggleConnect = async (id: string) => {
    setConnectingId(id);
    const targetAccount = accounts.find(a => a.id === id);
    const willConnect = targetAccount ? !targetAccount.connected : true;

    if (supabaseConnected && targetAccount) {
      await socialAccountsService.toggleAccountConnection(id, targetAccount.connected);
    }

    setTimeout(() => {
      setAccounts(prev => prev.map(acc => {
        if (acc.id === id) {
          if (willConnect) {
            confetti({ particleCount: 40, spread: 50 });
          }
          return { ...acc, connected: willConnect };
        }
        return acc;
      }));
      setConnectingId(null);
    }, 300);
  };

  const handleAddFacebookPage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPageData.pageName.trim()) return;

    const pageId = newPageData.pageId.trim() || `fb-page-${Date.now()}`;
    const cleanUsername = newPageData.username.trim() || `facebook.com/${newPageData.pageName.toLowerCase().replace(/\s+/g, '.')}`;

    const newAccount: ConnectedAccount = {
      id: 'acc-fb-' + Date.now(),
      platform: 'facebook_page',
      name: newPageData.pageName.trim(),
      username: cleanUsername,
      accountType: 'Página do Facebook',
      avatarUrl: '',
      connected: true,
      followers: '',
      description: `Página do Facebook para ${newPageData.pageName}`,
      platformAccountId: pageId,
      pageCategory: newPageData.category,
    };

    if (supabaseConnected && userId) {
      const { account: created } = await socialAccountsService.createSocialAccount(userId, {
        platform: 'facebook_page',
        accountName: newAccount.name,
        username: newAccount.username,
        accountType: 'Página do Facebook',
        profilePictureUrl: newAccount.avatarUrl,
        followersCount: newAccount.followers,
        platformAccountId: pageId,
        status: 'connected',
      });
      if (created) {
        setAccounts(prev => [...prev, created]);
      } else {
        setAccounts(prev => [...prev, newAccount]);
      }
    } else {
      setAccounts(prev => [...prev, newAccount]);
    }

    confetti({ particleCount: 50, spread: 60 });
    setNewPageData({ pageName: '', username: '', category: 'Comércio & Serviços', pageId: '' });
    setShowAddPageModal(false);
  };

  const handleDeleteAccount = async (id: string) => {
    if (supabaseConnected) {
      await socialAccountsService.deleteSocialAccount(id);
    }
    setAccounts(prev => prev.filter(a => a.id !== id));
  };

  const getPlatformLabel = (platform: SocialNetwork) => {
    switch (platform) {
      case 'instagram':
        return 'Instagram Profissional';
      case 'facebook_page':
      case 'facebook':
        return 'Página do Facebook';
      case 'linkedin':
        return 'LinkedIn Company';
      case 'tiktok':
        return 'TikTok Creator';
      default:
        return platform;
    }
  };

  // Separação visual: Páginas do Facebook e Outras Redes
  const facebookPages = accounts.filter(a => a.platform === 'facebook_page' || a.platform === 'facebook');
  const otherAccounts = accounts.filter(a => a.platform !== 'facebook_page' && a.platform !== 'facebook');

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            Destinos & Contas Conectadas
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 max-w-2xl leading-relaxed">
            Configure seu Instagram profissional e conecte uma ou múltiplas <span className="font-semibold text-slate-700">Páginas do Facebook</span> para programar publicações de forma centralizada.
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          {supabaseConnected && (
            <span className="px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-1.5 shadow-2xs">
              <Database className="w-3.5 h-3.5" /> Supabase Conectado
            </span>
          )}
          <button
            onClick={() => handleConnectMeta(FACEBOOK_SCOPE)}
            disabled={connectingMeta}
            className="px-3.5 py-2 bg-[#1877F2] hover:bg-[#166fe5] text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {connectingMeta ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Facebook className="w-4 h-4" />
            )}
            <span>{connectingMeta ? 'Conectando...' : 'Conectar com Facebook'}</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: PÁGINAS DO FACEBOOK */}
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200/80">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#1877F2] flex items-center justify-center text-white font-bold text-sm shadow-xs">
              f
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                Páginas do Facebook
                <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#1877F2] text-[11px] font-bold">
                  {facebookPages.filter(p => p.connected).length} ativas
                </span>
              </h3>
              <p className="text-[11px] text-slate-500">
                O SaaS publica em Páginas comerciais/institucionais que você gerencia no Facebook.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleConnectMeta(FACEBOOK_SCOPE)}
              disabled={connectingMeta}
              className="text-xs font-bold text-[#1877F2] hover:text-[#166fe5] flex items-center gap-1 bg-blue-50/70 hover:bg-blue-100/70 px-2.5 py-1 rounded-lg transition-colors disabled:opacity-60"
            >
              {connectingMeta ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Facebook className="w-3.5 h-3.5" />
              )}
              Conectar Página
            </button>
            <button
              onClick={() => setShowAddPageModal(true)}
              className="text-[11px] font-semibold text-slate-400 hover:text-slate-600 underline underline-offset-2"
            >
              Inserir manualmente
            </button>
          </div>
        </div>

        {facebookPages.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 text-center border border-dashed border-slate-200">
            <p className="text-xs text-slate-500 mb-3">Nenhuma Página do Facebook conectada ainda.</p>
            <button
              onClick={() => handleConnectMeta(FACEBOOK_SCOPE)}
              disabled={connectingMeta}
              className="px-4 py-2 bg-[#1877F2] text-white text-xs font-bold rounded-xl shadow-xs disabled:opacity-60"
            >
              {connectingMeta ? 'Conectando...' : 'Conectar Primeira Página'}
            </button>
            <button
              onClick={() => setShowAddPageModal(true)}
              className="ml-2 text-[11px] font-semibold text-slate-400 hover:text-slate-600 underline underline-offset-2"
            >
              Inserir manualmente
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {facebookPages.map((acc) => (
              <div
                key={acc.id}
                className={`bg-white rounded-3xl p-6 border shadow-xs transition-all flex flex-col justify-between ${
                  acc.connected ? 'border-blue-200/80 ring-1 ring-blue-50' : 'border-slate-200/80'
                }`}
              >
                <div>
                  {/* Account Top Row */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-[#1877F2] flex items-center justify-center text-white text-xl font-bold shadow-sm shrink-0">
                        f
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-slate-900 truncate">
                            {acc.name}
                          </h4>
                        </div>
                        <p className="text-xs text-slate-500 font-medium">{acc.accountType}</p>
                        {acc.platformAccountId && (
                          <span className="text-[10px] text-slate-400 font-mono block">
                            Page ID: {acc.platformAccountId}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Connected pill badge */}
                    {acc.connected ? (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold flex items-center gap-1 border border-emerald-100 shrink-0">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        Ativa
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-500 text-xs font-semibold shrink-0">
                        Desconectada
                      </span>
                    )}
                  </div>

                  {/* Details card */}
                  <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {acc.avatarUrl ? (
                        <img
                          src={acc.avatarUrl}
                          alt={acc.name}
                          className="w-9 h-9 rounded-full object-cover ring-2 ring-white shrink-0"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-indigo-100 ring-2 ring-white shrink-0 flex items-center justify-center text-indigo-600">
                          <UserIcon className="w-4 h-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 truncate">{acc.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{acc.username}{acc.followers ? ` • ${acc.followers}` : ''}</p>
                      </div>
                    </div>

                    {facebookPages.length > 1 && (
                      <button
                        onClick={() => handleDeleteAccount(acc.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                        title="Remover esta página"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                  <button
                    onClick={() => handleToggleConnect(acc.id)}
                    disabled={connectingId === acc.id}
                    className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      acc.connected
                        ? 'bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-600'
                        : 'bg-[#1877F2] hover:bg-[#166fe5] text-white shadow-2xs'
                    }`}
                  >
                    {connectingId === acc.id ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : acc.connected ? (
                      <span>Pausar Publicações</span>
                    ) : (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Reativar Página</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 2: INSTAGRAM & OUTRAS REDES */}
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200/80">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 flex items-center justify-center text-white font-bold text-xs shadow-xs">
              IG
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Instagram Profissional & Outras Plataformas
              </h3>
              <p className="text-[11px] text-slate-500">
                Perfis comerciais conectados para distribuição sincronizada de publicações.
              </p>
            </div>
          </div>
          {!otherAccounts.some(a => a.platform === 'instagram' && a.connected) && (
            <button
              onClick={() => handleConnectMeta(INSTAGRAM_SCOPE)}
              disabled={connectingMeta}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 bg-indigo-50/70 hover:bg-indigo-100/70 px-2.5 py-1 rounded-lg transition-colors disabled:opacity-60"
            >
              {connectingMeta ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Instagram className="w-3.5 h-3.5" />
              )}
              Conectar Instagram
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {otherAccounts.map((acc) => {
            const isInstagram = acc.platform === 'instagram';
            const isLinkedIn = acc.platform === 'linkedin';
            const isTikTok = acc.platform === 'tiktok';

            return (
              <div
                key={acc.id}
                className={`bg-white rounded-3xl p-6 border shadow-xs transition-all flex flex-col justify-between ${
                  acc.connected ? 'border-indigo-100 ring-1 ring-indigo-50' : 'border-slate-200/80'
                }`}
              >
                <div>
                  {/* Account Top Row */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3.5">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white text-xl font-bold shadow-sm ${
                        isInstagram
                          ? 'bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600'
                          : isLinkedIn
                          ? 'bg-[#0A66C2]'
                          : 'bg-black'
                      }`}>
                        {isInstagram ? 'IG' : isLinkedIn ? 'in' : 'TT'}
                      </div>

                      <div>
                        <h4 className="text-sm font-bold text-slate-900">
                          {getPlatformLabel(acc.platform)}
                        </h4>
                        <p className="text-xs text-slate-500 font-medium">{acc.accountType}</p>
                      </div>
                    </div>

                    {/* Connected pill badge */}
                    {acc.connected ? (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold flex items-center gap-1 border border-emerald-100">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        Conectado
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-500 text-xs font-semibold">
                        Desconectado
                      </span>
                    )}
                  </div>

                  {/* Account details */}
                  {acc.connected ? (
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 mb-4 flex items-center gap-3">
                      {acc.avatarUrl ? (
                        <img
                          src={acc.avatarUrl}
                          alt={acc.name}
                          className="w-10 h-10 rounded-full object-cover ring-2 ring-white"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-indigo-100 ring-2 ring-white flex items-center justify-center text-indigo-600">
                          <UserIcon className="w-4 h-4" />
                        </div>
                      )}
                      <div>
                        <p className="text-xs font-bold text-slate-900">{acc.name}</p>
                        <p className="text-[11px] text-slate-500">{acc.username}{acc.followers ? ` • ${acc.followers}` : ''}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 mb-5">
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {acc.description || 'Conecte sua conta para agendamento direto e métricas.'}
                      </p>
                    </div>
                  )}
                </div>

                {/* Action Button */}
                <div className="pt-2 border-t border-slate-100">
                  <button
                    onClick={() => handleToggleConnect(acc.id)}
                    disabled={connectingId === acc.id}
                    className={`w-full py-2.5 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      acc.connected
                        ? 'bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-600'
                        : 'bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white shadow-xs'
                    }`}
                  >
                    {connectingId === acc.id ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : acc.connected ? (
                      <span>Desconectar Perfil</span>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>Conectar {acc.platform === 'instagram' ? 'Instagram' : acc.platform}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* MODAL: Adicionar Nova Página do Facebook */}
      {showAddPageModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#1877F2] text-white flex items-center justify-center font-bold text-lg">
                  f
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">Vincular Página do Facebook</h3>
                  <p className="text-xs text-slate-500">Adicione uma nova página para agendamento</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddPageModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddFacebookPage} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                  Nome da Página do Facebook *
                </label>
                <input
                  type="text"
                  required
                  value={newPageData.pageName}
                  onChange={(e) => setNewPageData({ ...newPageData, pageName: e.target.value })}
                  placeholder="Ex: Lumina Store Brasil, Loja Central..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#1877F2]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                  Nome de Usuário / URL da Página
                </label>
                <input
                  type="text"
                  value={newPageData.username}
                  onChange={(e) => setNewPageData({ ...newPageData, username: e.target.value })}
                  placeholder="Ex: facebook.com/luminastore"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#1877F2]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                  Categoria da Página
                </label>
                <select
                  value={newPageData.category}
                  onChange={(e) => setNewPageData({ ...newPageData, category: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#1877F2]"
                >
                  <option value="Comércio & Serviços">Comércio & Serviços</option>
                  <option value="Agência de Marketing">Agência de Marketing</option>
                  <option value="E-commerce & Varejo">E-commerce & Varejo</option>
                  <option value="Criador de Conteúdo">Criador de Conteúdo</option>
                  <option value="Empresa de Tecnologia">Empresa de Tecnologia</option>
                  <option value="Saúde & Bem-Estar">Saúde & Bem-Estar</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 uppercase tracking-wider">
                  Page ID (Opcional para testes)
                </label>
                <input
                  type="text"
                  value={newPageData.pageId}
                  onChange={(e) => setNewPageData({ ...newPageData, pageId: e.target.value })}
                  placeholder="Ex: 10984920194812"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#1877F2]"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  O ID oficial da página será importado automaticamente na integração com a Meta API.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddPageModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#1877F2] hover:bg-[#166fe5] text-white text-xs font-bold rounded-xl shadow-xs"
                >
                  Adicionar Página
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Security note */}
      <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100 text-xs text-indigo-900 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <span className="font-bold">Arquitetura de Segurança Meta:</span> Tokens de acesso de Páginas do Facebook e contas de Instagram são manipulados com segurança e nunca expostos no frontend. O SaaS suporta múltiplos destinos por usuário.
        </p>
      </div>
    </div>
  );
};
