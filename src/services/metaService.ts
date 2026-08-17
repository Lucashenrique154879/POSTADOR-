import { getSupabaseClient } from './supabaseClient';

export interface MetaConfig {
  enabled: boolean;
  appId: string;
  redirectUri: string;
  graphVersion: string;
}

export const metaService = {
  async getConfig(): Promise<MetaConfig | null> {
    try {
      const res = await fetch('/api/meta/config');
      if (!res.ok) return null;
      return (await res.json()) as MetaConfig;
    } catch {
      return null;
    }
  },

  async getSessionToken(): Promise<string | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return null;
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token || null;
  },

  buildOAuthUrl(config: MetaConfig, scope: string, state: string): string {
    const params = new URLSearchParams({
      client_id: config.appId,
      redirect_uri: config.redirectUri,
      scope,
      response_type: 'code',
      state,
    });
    return `https://www.facebook.com/${config.graphVersion}/dialog/oauth?${params.toString()}`;
  },

  openOAuthPopup(url: string): Promise<{ ok: boolean; error: string | null }> {
    return new Promise((resolve) => {
      const width = 600;
      const height = 700;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;

      const popup = window.open(
        url,
        'lumina-meta-oauth',
        `width=${width},height=${height},left=${left},top=${top},popup=yes`
      );

      let settled = false;
      const finish = (result: { ok: boolean; error: string | null }) => {
        if (settled) return;
        settled = true;
        window.removeEventListener('message', onMessage);
        window.clearTimeout(timeout);
        resolve(result);
      };

      const onMessage = (event: MessageEvent) => {
        if (event.data && event.data.type === 'lumina:meta-oauth') {
          finish({ ok: event.data.ok === true, error: event.data.error || null });
        }
      };

      const timeout = window.setTimeout(() => {
        if (popup && !popup.closed) {
          finish({ ok: false, error: 'A janela de autorização foi fechada sem concluir a conexão.' });
        } else {
          finish({ ok: false, error: 'A janela de autorização foi bloqueada pelo navegador. Permita popups para este site.' });
        }
      }, 180000);

      window.addEventListener('message', onMessage);
    });
  },
};
