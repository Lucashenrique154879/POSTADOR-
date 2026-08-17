import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Safe environment variables detection
const metaEnv = typeof import.meta !== 'undefined' ? (import.meta as any).env || {} : {};
const envUrl = metaEnv.VITE_SUPABASE_URL || metaEnv.NEXT_PUBLIC_SUPABASE_URL || '';
const envAnonKey = metaEnv.VITE_SUPABASE_ANON_KEY || metaEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const SUPABASE_URL = envUrl || '';
export const SUPABASE_ANON_KEY = envAnonKey || '';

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
