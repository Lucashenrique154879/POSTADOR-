import React, { useState } from 'react';
import { 
  Lock, 
  Mail, 
  User, 
  ArrowRight, 
  Sparkles, 
  Check, 
  Zap, 
  ShieldCheck, 
  Globe,
  X,
  AlertCircle,
  Database
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { authService } from '../services/authService';
import { isSupabaseConfigured } from '../services/supabaseClient';

interface AuthViewProps {
  initialMode?: 'login' | 'register';
  onLoginSuccess: (userData?: { name: string; email: string; userId?: string }) => void;
  onClose?: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  initialMode = 'login',
  onLoginSuccess,
  onClose,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('joao.silva@exemplo.com');
  const [password, setPassword] = useState('senha123456');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const supabaseConnected = isSupabaseConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);
    setLoading(true);

    if (supabaseConnected) {
      if (mode === 'register') {
        const { user, session, error } = await authService.signUp(email, password, name);
        setLoading(false);
        if (error) {
          setErrorMessage(error);
          return;
        }
        confetti({ particleCount: 50, spread: 60 });
        if (session && user) {
          onLoginSuccess({
            name: name || user.user_metadata?.name || email.split('@')[0],
            email: user.email || email,
            userId: user.id,
          });
        } else {
          setInfoMessage('Conta criada com sucesso! Verifique seu e-mail para confirmar o cadastro ou faça login.');
          setMode('login');
        }
      } else {
        const { user, session, error } = await authService.signIn(email, password);
        setLoading(false);
        if (error) {
          setErrorMessage(error);
          return;
        }
        confetti({ particleCount: 50, spread: 60 });
        if (user) {
          onLoginSuccess({
            name: user.user_metadata?.name || email.split('@')[0],
            email: user.email || email,
            userId: user.id,
          });
        }
      }
    } else {
      // Fallback local / demo login
      setTimeout(() => {
        setLoading(false);
        confetti({ particleCount: 50, spread: 60 });
        onLoginSuccess({
          name: name || 'João Silva',
          email: email || 'joao.silva@exemplo.com',
        });
      }, 400);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl border border-slate-100 grid grid-cols-1 md:grid-cols-2 relative">
        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-20 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        {/* Left Side: Brand Visual (on Login) or Form (on Register) */}
        {mode === 'login' ? (
          /* Login Left Visual Side matching Image 17 */
          <div className="bg-gradient-to-br from-indigo-900 via-indigo-800 to-purple-950 p-8 sm:p-12 text-white flex flex-col justify-between relative overflow-hidden">
            <div className="absolute -bottom-16 -left-16 w-56 h-56 bg-indigo-500/20 rounded-full blur-3xl" />
            <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/20 rounded-full blur-3xl" />

            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-8">
                <div className="w-10 h-10 rounded-xl bg-white text-indigo-700 font-black text-xl flex items-center justify-center shadow-lg">
                  L
                </div>
                <div>
                  <h3 className="font-bold text-lg leading-none">Lumina</h3>
                  <span className="text-xs text-indigo-200 font-medium">Agendador de Posts</span>
                </div>
              </div>

              <div className="space-y-4 my-auto py-6">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 text-indigo-200 rounded-full text-xs font-semibold backdrop-blur-xs">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  SaaS de Gestão Multicanal
                </div>
                <h2 className="text-3xl font-black tracking-tight leading-tight">
                  Centralize e automatize seu fluxo de redes sociais.
                </h2>
                <p className="text-xs text-indigo-200/90 leading-relaxed max-w-sm">
                  Mais de 10.000 publicações agendadas e otimizadas com inteligência artificial todos os dias.
                </p>
              </div>
            </div>

            {/* Testimonial badge */}
            <div className="relative z-10 p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10">
              <p className="text-xs italic text-indigo-100">
                "O Lumina economizou 12 horas da nossa equipe toda semana no agendamento em massa."
              </p>
              <div className="flex items-center gap-2 mt-2">
                <div className="w-5 h-5 rounded-full bg-indigo-400 font-bold text-[9px] flex items-center justify-center text-slate-900">
                  MC
                </div>
                <span className="text-[11px] font-semibold text-white">Mariana Costa • Agência Pulse</span>
              </div>
            </div>
          </div>
        ) : (
          /* Register Left Form Side matching Image 19 */
          <div className="p-8 sm:p-10 flex flex-col justify-center">
            <div className="mb-5">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                  Criar sua conta
                </h2>
                {supabaseConnected && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold flex items-center gap-1">
                    <Database className="w-3 h-3" /> Supabase Ativo
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Comece gratuitamente com 7 dias de acesso Pro liberado.
              </p>
            </div>

            {errorMessage && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {infoMessage && (
              <div className="mb-4 p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs flex items-start gap-2">
                <Check className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{infoMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Nome Completo
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="Seu nome"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  E-mail Corporativo
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    placeholder="voce@empresa.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Senha Segura
                </label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    placeholder="Mínimo 8 caracteres"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                {loading ? 'Criando conta...' : 'Criar Conta Gratuita'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-5 text-center text-xs text-slate-500">
              Já possui uma conta?{' '}
              <button
                type="button"
                onClick={() => setMode('login')}
                className="text-indigo-600 hover:underline font-bold"
              >
                Fazer login
              </button>
            </div>
          </div>
        )}

        {/* Right Side: Form (on Login) or Tech Visual (on Register) */}
        {mode === 'login' ? (
          /* Login Right Form Side matching Image 17 */
          <div className="p-8 sm:p-10 flex flex-col justify-center">
            <div className="mb-5">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                  Bem-vindo de volta
                </h2>
                {supabaseConnected && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold flex items-center gap-1">
                    <Database className="w-3 h-3" /> Supabase
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Acesse sua conta para gerenciar suas publicações.
              </p>
            </div>

            {errorMessage && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {infoMessage && (
              <div className="mb-4 p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs flex items-start gap-2">
                <Check className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{infoMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  E-mail
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Senha
                  </label>
                  <a href="#forgot" onClick={(e) => { e.preventDefault(); alert('Link de recuperação enviado para seu e-mail!'); }} className="text-[11px] text-indigo-600 hover:underline">
                    Esqueceu a senha?
                  </a>
                </div>
                <div className="relative">
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? 'Acessando...' : 'Entrar no Lumina'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Social Logins matching Image 17 */}
            <div className="mt-6 pt-5 border-t border-slate-100">
              <span className="text-[11px] text-slate-400 text-center block mb-3">
                Ou continue com
              </span>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleSubmit({ preventDefault: () => {} } as any)}
                  className="py-2 px-3 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-center gap-1.5"
                >
                  <span className="text-rose-500 font-bold">G</span> Google
                </button>
                <button
                  type="button"
                  onClick={() => handleSubmit({ preventDefault: () => {} } as any)}
                  className="py-2 px-3 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-center gap-1.5"
                >
                  <span className="text-blue-600 font-bold">f</span> Facebook
                </button>
                <button
                  type="button"
                  onClick={() => handleSubmit({ preventDefault: () => {} } as any)}
                  className="py-2 px-3 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-center gap-1.5"
                >
                  <span className="text-purple-600 font-bold">IG</span> Insta
                </button>
              </div>
            </div>

            <div className="mt-6 text-center text-xs text-slate-500">
              Não tem uma conta?{' '}
              <button
                type="button"
                onClick={() => setMode('register')}
                className="text-indigo-600 hover:underline font-bold"
              >
                Cadastre-se grátis
              </button>
            </div>
          </div>
        ) : (
          /* Register Right Visual Side matching Image 19 */
          <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 p-8 sm:p-12 text-white flex flex-col justify-between relative overflow-hidden">
            <div className="relative z-10 space-y-4 my-auto">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600/30 border border-indigo-400/30 flex items-center justify-center text-indigo-300 mb-2">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-black tracking-tight">
                Agendamento Turbo com Links Diretos
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Suporte nativo para carregar imagens através de URLs HTML, CDN, AWS e arquivos locais com distribuição automática em massa.
              </p>

              <div className="space-y-2 pt-2">
                <div className="flex items-center gap-2 text-xs text-indigo-200">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Publicação simultânea no Instagram, FB e LinkedIn</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-indigo-200">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Legendas e hashtags otimizadas com IA</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-indigo-200">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Calendário editorial com grade visual interativa</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
