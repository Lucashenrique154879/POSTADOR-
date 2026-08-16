import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Safe environment variables detection
const metaEnv = typeof import.meta !== 'undefined' ? (import.meta as any).env || {} : {};
const envUrl = metaEnv.VITE_SUPABASE_URL || metaEnv.NEXT_PUBLIC_SUPABASE_URL || '';
const envAnonKey = metaEnv.VITE_SUPABASE_ANON_KEY || metaEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Allow manual override stored in localStorage if user enters credentials directly in settings
const storedUrl = typeof window !== 'undefined' ? localStorage.getItem('lumina_supabase_url') : null;
const storedKey = typeof window !== 'undefined' ? localStorage.getItem('lumina_supabase_anon_key') : null;

export const SUPABASE_URL = storedUrl || envUrl || '';
export const SUPABASE_ANON_KEY = storedKey || envAnonKey || '';

export function isSupabaseConfigured(): boolean {
  return Boolean(
    SUPABASE_URL && 
    SUPABASE_URL.startsWith('http') && 
    !SUPABASE_URL.includes('your-project-id') &&
    SUPABASE_ANON_KEY && 
    !SUPABASE_ANON_KEY.includes('your-anon-key') &&
    SUPABASE_ANON_KEY.length > 20
  );
}

// Lazy/singleton client instantiation
let clientInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!clientInstance) {
    try {
      clientInstance = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      });
    } catch (err) {
      console.warn('Erro ao inicializar Supabase Client:', err);
      return null;
    }
  }
  return clientInstance;
}

export function updateSupabaseConfig(url: string, anonKey: string) {
  if (typeof window !== 'undefined') {
    if (url) localStorage.setItem('lumina_supabase_url', url);
    else localStorage.removeItem('lumina_supabase_url');

    if (anonKey) localStorage.setItem('lumina_supabase_anon_key', anonKey);
    else localStorage.removeItem('lumina_supabase_anon_key');
  }
  clientInstance = null;
}
