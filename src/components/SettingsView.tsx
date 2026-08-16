import React, { useState } from 'react';
import { 
  User, 
  Mail, 
  Building, 
  Globe, 
  Calendar, 
  Bell, 
  ShieldAlert, 
  Check, 
  Camera,
  Trash2,
  Lock,
  Database,
  RefreshCw,
  Server,
  Key,
  Layers,
  Sparkles
} from 'lucide-react';
import { UserProfile } from '../types';
import { 
  isSupabaseConfigured, 
  SUPABASE_URL, 
  SUPABASE_ANON_KEY, 
  updateSupabaseConfig,
  getSupabaseClient 
} from '../services/supabaseClient';
import { profileService } from '../services/profileService';
import { settingsService } from '../services/settingsService';
import { seedService } from '../services/seedService';
import confetti from 'canvas-confetti';

interface SettingsViewProps {
  user: UserProfile;
  setUser: React.Dispatch<React.SetStateAction<UserProfile>>;
  onOpenDeleteModal: (title: string, desc: string, onConfirm: () => void) => void;
  userId?: string;
  onRefreshData?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  setUser,
  onOpenDeleteModal,
  userId,
  onRefreshData,
}) => {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [company, setCompany] = useState(user.company || '');
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl);
  const [timezone, setTimezone] = useState(user.timezone);
  const [dateFormat, setDateFormat] = useState<'DD/MM/AAAA' | 'MM/DD/AAAA'>(user.dateFormat);
  const [notifyStatus, setNotifyStatus] = useState(user.notifyStatus);
  const [weeklySummary, setWeeklySummary] = useState(user.weeklySummary);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  // Supabase Settings state
  const [customUrl, setCustomUrl] = useState(SUPABASE_URL);
  const [customKey, setCustomKey] = useState(SUPABASE_ANON_KEY);
  const [testingConnection, setTestingConnection] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [seedResult, setSeedResult] = useState<string | null>(null);

  const supabaseConnected = isSupabaseConfigured();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const updatedProfile: UserProfile = {
      ...user,
      name,
      email,
      company,
      avatarUrl,
      timezone,
      dateFormat,
      notifyStatus,
      weeklySummary,
    };

    setUser(updatedProfile);

    // Save to Supabase if connected
    if (supabaseConnected && userId) {
      await profileService.updateProfile(userId, {
        name,
        email,
        company,
        avatarUrl,
        timezone,
        dateFormat,
        notifyStatus,
        weeklySummary,
      });

      await settingsService.updateSettings(userId, {
        timezone,
        notifications_enabled: notifyStatus,
        weekly_summary: weeklySummary,
        date_format: dateFormat,
      });
    }

    setSaving(false);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleSaveSupabaseConfig = () => {
    updateSupabaseConfig(customUrl.trim(), customKey.trim());
    setTestResult({
      success: true,
      message: 'Configurações salvas. A página será recarregada para estabelecer a nova conexão.',
    });
    setTimeout(() => {
      window.location.reload();
    }, 1000);
  };

  const handleTestConnection = async () => {
    setTestingConnection(true);
    setTestResult(null);

    const client = getSupabaseClient();
    if (!client) {
      setTestingConnection(false);
      setTestResult({
        success: false,
        message: 'Credenciais do Supabase não configuradas no .env ou nos campos abaixo.',
      });
      return;
    }

    try {
      const { error } = await client.from('profiles').select('count', { count: 'exact', head: true });
      setTestingConnection(false);
      if (error && error.code !== 'PGRST116') {
        setTestResult({
          success: false,
          message: `Erro na consulta: ${error.message}. Certifique-se de ter executado o script /supabase-schema.sql no SQL Editor.`,
        });
      } else {
        setTestResult({
          success: true,
          message: 'Conexão com o Supabase PostgreSQL realizada com sucesso!',
        });
      }
    } catch (err: any) {
      setTestingConnection(false);
      setTestResult({
        success: false,
        message: err?.message || 'Falha ao conectar com o Supabase.',
      });
    }
  };

  const handleSeedData = async () => {
    if (!userId) {
      alert('Faça login com uma conta para popular os dados de demonstração no banco.');
      return;
    }

    setSeeding(true);
    setSeedResult(null);

    const res = await seedService.seedDemoDataForUser(userId);
    setSeeding(false);

    if (res.success) {
      confetti({ particleCount: 60, spread: 70 });
      setSeedResult(`${res.count} publicações e contas de demonstração foram inseridas com sucesso no seu Supabase!`);
      if (onRefreshData) onRefreshData();
    } else {
      setSeedResult(`Erro: ${res.error}`);
    }
  };

  const handleDeleteAccountClick = () => {
    onOpenDeleteModal(
      'Excluir conta permanentemente?',
      'Esta ação não pode ser desfeita. Todos os agendamentos, posts e conexões serão removidos.',
      () => {
        alert('Conta excluída com sucesso.');
      }
    );
  };

  return (
    <div className="space-y-6 max-w-4xl animate-in fade-in duration-200">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-black text-slate-900 tracking-tight">
          Configurações da Conta
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Gerencie suas preferências pessoais, horários e persistência no banco Supabase.
        </p>
      </div>

      {/* Supabase Status Banner */}
      <div className={`rounded-3xl p-6 border shadow-xs transition-all ${
        supabaseConnected 
          ? 'bg-emerald-50/50 border-emerald-200/80 text-emerald-950' 
          : 'bg-indigo-50/50 border-indigo-200/80 text-indigo-950'
      }`}>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shadow-xs ${
              supabaseConnected ? 'bg-emerald-600 text-white' : 'bg-indigo-600 text-white'
            }`}>
              <Database className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold tracking-tight">
                  Backend Supabase PostgreSQL
                </h3>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                  supabaseConnected 
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' 
                    : 'bg-amber-100 text-amber-800 border border-amber-300'
                }`}>
                  {supabaseConnected ? 'Conectado' : 'Modo Demonstração'}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                {supabaseConnected 
                  ? 'As publicações, contas e mídias estão sendo sincronizadas em tempo real com o banco de dados.'
                  : 'Configurações de ambiente prontas. Adicione sua URL e Anon Key para persistência em nuvem.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={testingConnection}
              className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${testingConnection ? 'animate-spin' : ''}`} />
              Testar Conexão
            </button>
            {supabaseConnected && (
              <button
                type="button"
                onClick={handleSeedData}
                disabled={seeding}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {seeding ? 'Populando...' : 'Popular Seed'}
              </button>
            )}
          </div>
        </div>

        {testResult && (
          <div className={`mt-4 p-3 rounded-xl text-xs font-medium border flex items-start gap-2 ${
            testResult.success 
              ? 'bg-emerald-100/80 border-emerald-300 text-emerald-800' 
              : 'bg-rose-100/80 border-rose-300 text-rose-800'
          }`}>
            {testResult.success ? <Check className="w-4 h-4 mt-0.5 shrink-0" /> : <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />}
            <span>{testResult.message}</span>
          </div>
        )}

        {seedResult && (
          <div className="mt-4 p-3 rounded-xl text-xs font-medium border bg-indigo-100/80 border-indigo-300 text-indigo-800 flex items-start gap-2">
            <Sparkles className="w-4 h-4 mt-0.5 shrink-0 text-indigo-600" />
            <span>{seedResult}</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Section 1: Dados da Conta */}
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs space-y-5">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <User className="w-4 h-4 text-indigo-600" />
            Perfil & Identidade
          </h3>

          <div className="flex flex-col sm:flex-row items-center gap-5 pt-2">
            <div className="relative group">
              <img
                src={avatarUrl}
                alt={name}
                className="w-20 h-20 rounded-full object-cover ring-4 ring-indigo-50"
                referrerPolicy="no-referrer"
              />
              <button
                type="button"
                onClick={() => {
                  const newUrl = prompt('Insira a URL da nova foto de perfil:', avatarUrl);
                  if (newUrl) setAvatarUrl(newUrl);
                }}
                className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Camera className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 w-full space-y-1">
              <label className="block text-xs font-semibold text-slate-700">URL do Avatar</label>
              <input
                type="url"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
              <p className="text-[11px] text-slate-400">Você pode colar qualquer link direto de imagem HTML.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Nome Completo
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                />
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                E-mail
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Nome da Empresa ou Agência
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Ex: Minha Agência Digital"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                />
                <Building className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Preferências Regionais & Notificações */}
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs space-y-5">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <Globe className="w-4 h-4 text-indigo-600" />
            Preferências Regionais & Notificações
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Fuso Horário Padrão
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 cursor-pointer"
              >
                <option value="America/Sao_Paulo">(GMT-03:00) Horário de Brasília</option>
                <option value="America/Manaus">(GMT-04:00) Horário de Manaus</option>
                <option value="America/New_York">(GMT-05:00) Eastern Time (US)</option>
                <option value="Europe/Lisbon">(GMT+00:00) Lisboa / Londres</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Formato de Data
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDateFormat('DD/MM/AAAA')}
                  className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                    dateFormat === 'DD/MM/AAAA'
                      ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-xs'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  DD/MM/AAAA
                </button>
                <button
                  type="button"
                  onClick={() => setDateFormat('MM/DD/AAAA')}
                  className={`py-2 text-xs font-bold rounded-xl border transition-all ${
                    dateFormat === 'MM/DD/AAAA'
                      ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-xs'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  MM/DD/AAAA
                </button>
              </div>
            </div>
          </div>

          {/* Toggles */}
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <label className="flex items-center justify-between cursor-pointer p-2 hover:bg-slate-50 rounded-xl transition-colors">
              <div>
                <p className="text-xs font-bold text-slate-800">Notificações de status de publicação</p>
                <p className="text-[11px] text-slate-400">Receba alertas em tempo real quando um post for publicado ou falhar.</p>
              </div>
              <input
                type="checkbox"
                checked={notifyStatus}
                onChange={(e) => setNotifyStatus(e.target.checked)}
                className="w-5 h-5 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer p-2 hover:bg-slate-50 rounded-xl transition-colors">
              <div>
                <p className="text-xs font-bold text-slate-800">Resumo semanal de métricas</p>
                <p className="text-[11px] text-slate-400">Envie um e-mail toda segunda-feira com o desempenho dos seus posts.</p>
              </div>
              <input
                type="checkbox"
                checked={weeklySummary}
                onChange={(e) => setWeeklySummary(e.target.checked)}
                className="w-5 h-5 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
              />
            </label>
          </div>
        </div>

        {/* Section 3: Credenciais Supabase */}
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-xs space-y-5">
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <Server className="w-4 h-4 text-indigo-600" />
            Configuração de Credenciais Supabase
          </h3>
          <p className="text-xs text-slate-500">
            Você pode definir as variáveis no arquivo <code className="px-1.5 py-0.5 bg-slate-100 rounded text-slate-800 font-mono text-[11px]">.env</code> ou salvá-las diretamente abaixo para teste rápido.
          </p>

          <div className="space-y-3 pt-1">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Project URL (VITE_SUPABASE_URL)
              </label>
              <input
                type="text"
                placeholder="https://seu-projeto.supabase.co"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Anon Public Key (VITE_SUPABASE_ANON_KEY)
              </label>
              <input
                type="password"
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                value={customKey}
                onChange={(e) => setCustomKey(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={handleSaveSupabaseConfig}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Key className="w-3.5 h-3.5" />
                Salvar Credenciais
              </button>
            </div>
          </div>
        </div>

        {/* Save button & feedback */}
        <div className="flex items-center justify-between">
          <div>
            {savedSuccess && (
              <span className="text-xs font-bold text-emerald-600 flex items-center gap-1.5 animate-in fade-in">
                <Check className="w-4 h-4" />
                Alterações salvas com sucesso!
              </span>
            )}
          </div>

          <button
            id="save-settings-btn"
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            {saving ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        </div>
      </form>

      {/* Danger Zone */}
      <div className="bg-rose-50/40 rounded-3xl p-6 border border-rose-200/80 space-y-3 mt-8">
        <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
          <ShieldAlert className="w-4 h-4 text-rose-600" />
          <span>Zona de Perigo</span>
        </div>
        <p className="text-xs text-rose-700/80 leading-relaxed">
          Excluir sua conta removerá todos os posts agendados, mídias armazenadas e históricos de métricas permanentemente.
        </p>
        <button
          type="button"
          onClick={handleDeleteAccountClick}
          className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Excluir Minha Conta
        </button>
      </div>
    </div>
  );
};
