-- ==============================================================================
-- MIGRATION 002: USER_SETTINGS
-- ==============================================================================
-- Configurações e preferências individuais de cada usuário do SaaS.
-- Cada usuário possui exatamente 1 registro de configurações (1:1 com profiles).
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.user_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
    timezone TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
    notifications_enabled BOOLEAN NOT NULL DEFAULT true,
    weekly_summary BOOLEAN NOT NULL DEFAULT true,
    date_format TEXT NOT NULL DEFAULT 'DD/MM/AAAA',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.user_settings IS 'Preferências e configurações do usuário no sistema';
COMMENT ON COLUMN public.user_settings.user_id IS 'Chave estrangeira única 1:1 para profiles.id';
