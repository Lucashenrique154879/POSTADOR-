-- ==============================================================================
-- MIGRATION 003: SOCIAL_ACCOUNTS
-- ==============================================================================
-- Destinos de publicação vinculados (Instagram Professional Account ou Facebook Page).
-- O Facebook representa estritamente uma Página ('facebook_page'), não perfil pessoal.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.social_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    platform TEXT NOT NULL,
    platform_account_id TEXT NOT NULL,
    account_name TEXT NOT NULL,
    username TEXT,
    account_type TEXT,
    profile_picture_url TEXT,
    followers_count TEXT,
    category TEXT,
    access_token TEXT,
    token_expires_at TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'connected',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    -- Constraints de integridade e regras de negócio
    CONSTRAINT social_accounts_platform_check 
        CHECK (platform IN ('instagram', 'facebook_page')),

    CONSTRAINT social_accounts_status_check 
        CHECK (status IN ('connected', 'disconnected', 'expired', 'error')),

    -- Impede duplicidade do mesmo destino para o mesmo usuário
    CONSTRAINT social_accounts_user_platform_account_unique 
        UNIQUE (user_id, platform, platform_account_id)
);

COMMENT ON TABLE public.social_accounts IS 'Contas e Páginas sociais conectadas pelo usuário (Instagram ou Facebook Page)';
COMMENT ON COLUMN public.social_accounts.platform IS 'Tipo de plataforma: instagram ou facebook_page';
COMMENT ON COLUMN public.social_accounts.platform_account_id IS 'ID oficial da Meta (Page ID no Facebook ou IG Business Account ID)';
COMMENT ON COLUMN public.social_accounts.access_token IS 'Token de acesso sensível para autenticação com as APIs da Meta (nunca exposto ao client)';
