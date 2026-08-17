-- ==============================================================================
-- MIGRATION 006: POST_PUBLICATIONS
-- ==============================================================================
-- Representa a tentativa e status individual de publicação em um destino específico.
-- Cada publicação possui um registro por conta/página de destino selecionada.
--
-- DECISÃO DE ARQUITETURA (DELETE & CASCADE):
-- social_account_id utiliza 'ON DELETE SET NULL'. Isso garante que a desconexão
-- ou eventual remoção de uma conta social NÃO apague o histórico de posts
-- e publicações passadas do usuário.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.post_publications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
    social_account_id UUID REFERENCES public.social_accounts(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    platform_post_id TEXT,
    published_at TIMESTAMPTZ,
    error_message TEXT,
    attempts INTEGER NOT NULL DEFAULT 0,
    last_attempt_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    -- Constraints de integridade e status
    CONSTRAINT post_publications_status_check 
        CHECK (status IN ('pending', 'publishing', 'published', 'failed')),

    CONSTRAINT post_publications_attempts_check 
        CHECK (attempts >= 0)
);

COMMENT ON TABLE public.post_publications IS 'Status e tracking individual de publicação para cada destino conectado';
COMMENT ON COLUMN public.post_publications.social_account_id IS 'ID da conta/página de destino (ON DELETE SET NULL para preservar histórico)';
COMMENT ON COLUMN public.post_publications.platform_post_id IS 'ID do post retornado pela Graph API da Meta após publicação';
COMMENT ON COLUMN public.post_publications.attempts IS 'Quantidade de tentativas de publicação realizadas';
