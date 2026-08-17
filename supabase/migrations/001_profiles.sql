-- ==============================================================================
-- MIGRATION 001: PROFILES
-- ==============================================================================
-- Tabela de perfis sincronizada diretamente com Supabase Auth (auth.users).
-- O id da tabela é a Foreign Key direta para auth.users(id).
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT,
    avatar_url TEXT,
    email TEXT,
    company TEXT,
    timezone TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
    date_format TEXT NOT NULL DEFAULT 'DD/MM/AAAA',
    notify_status BOOLEAN NOT NULL DEFAULT true,
    weekly_summary BOOLEAN NOT NULL DEFAULT true,
    is_pro BOOLEAN NOT NULL DEFAULT false,
    stripe_customer_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.profiles IS 'Perfis dos usuários vinculados à autenticação do Supabase (auth.users)';
COMMENT ON COLUMN public.profiles.id IS 'ID único do usuário correspondente a auth.users.id';
COMMENT ON COLUMN public.profiles.timezone IS 'Timezone padrão do usuário (ex: America/Sao_Paulo)';
