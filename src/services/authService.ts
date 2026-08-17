import { getSupabaseClient } from './supabaseClient';
import { User, Session } from '@supabase/supabase-js';

export interface AuthResponse {
  user: User | null;
  session: Session | null;
  error: string | null;
}

export const authService = {
  /**
   * Registra um novo usuário com Supabase Auth
   */
  async signUp(email: string, password: string, name?: string): Promise<AuthResponse> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { user: null, session: null, error: 'Supabase não configurado.' };
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name: name || splitEmail(email),
          },
        },
      });

      if (error) {
        return { user: null, session: null, error: error.message };
      }

      return {
        user: data.user,
        session: data.session,
        error: null,
      };
    } catch (err: any) {
      return { user: null, session: null, error: err?.message || 'Erro ao criar conta' };
    }
  },

  /**
   * Autentica usuário existente com e-mail e senha
   */
  async signIn(email: string, password: string): Promise<AuthResponse> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { user: null, session: null, error: 'Supabase não configurado.' };
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        return { user: null, session: null, error: error.message };
      }

      return {
        user: data.user,
        session: data.session,
        error: null,
      };
    } catch (err: any) {
      return { user: null, session: null, error: err?.message || 'Erro ao realizar login' };
    }
  },

  /**
   * Encerra a sessão ativa do usuário
   */
  async signOut(): Promise<{ error: string | null }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { error: null };
    }

    try {
      const { error } = await supabase.auth.signOut();
      if (error) return { error: error.message };
      return { error: null };
    } catch (err: any) {
      return { error: err?.message || 'Erro ao deslogar' };
    }
  },

  /**
   * Obtém a sessão atual
   */
  async getSession(): Promise<Session | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return null;

    try {
      const { data } = await supabase.auth.getSession();
      return data.session;
    } catch {
      return null;
    }
  },

  /**
   * Obtém o usuário atualmente autenticado
   */
  async getCurrentUser(): Promise<User | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return null;

    try {
      const { data } = await supabase.auth.getUser();
      return data.user;
    } catch {
      return null;
    }
  },

  /**
   * Inscreve um listener para alterações de estado de autenticação
   */
  onAuthStateChange(callback: (event: string, session: Session | null) => void) {
    const supabase = getSupabaseClient();
    if (!supabase) return { unsubscribe: () => {} };

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      callback(event, session);
    });

    return {
      unsubscribe: () => data.subscription.unsubscribe(),
    };
  },

  /**
   * Autentica com provedor OAuth (Google/Facebook via Supabase Auth)
   */
  async signInWithOAuth(provider: 'google' | 'facebook'): Promise<{ error: string | null }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { error: 'Supabase não configurado.' };

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: window.location.origin },
      });
      return { error: error ? error.message : null };
    } catch (err: any) {
      return { error: err?.message || 'Erro ao conectar com o provedor' };
    }
  },

  /**
   * Envia e-mail para redefinição de senha
   */
  async resetPassword(email: string): Promise<{ error: string | null }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { error: 'Supabase não configurado.' };

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      });
      return { error: error ? error.message : null };
    } catch (err: any) {
      return { error: err?.message || 'Erro ao enviar e-mail de recuperação' };
    }
  },
};

function splitEmail(email: string): string {
  return email.split('@')[0] || 'Usuário';
}
