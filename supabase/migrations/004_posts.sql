-- ==============================================================================
-- MIGRATION 004: POSTS
-- ==============================================================================
-- Tabela principal de publicações criadas e agendadas pelo usuário.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT,
    type TEXT NOT NULL,
    caption TEXT,
    status TEXT NOT NULL DEFAULT 'draft',
    scheduled_at TIMESTAMPTZ,
    timezone TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
    published_at TIMESTAMPTZ,
    tags TEXT[] DEFAULT '{}',
    likes_count INTEGER NOT NULL DEFAULT 0,
    comments_count INTEGER NOT NULL DEFAULT 0,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    -- Constraints de integridade e tipo
    CONSTRAINT posts_type_check 
        CHECK (type IN ('feed', 'carousel', 'reel', 'story')),

    CONSTRAINT posts_status_check 
        CHECK (status IN ('draft', 'scheduled', 'published', 'partial', 'failed', 'cancelled')),

    -- Regra de agendamento: se estiver agendado, scheduled_at não pode ser nulo
    CONSTRAINT posts_scheduled_check 
        CHECK ((status != 'scheduled') OR (scheduled_at IS NOT NULL)),

    -- Regra de publicação: se estiver publicado, exige data de publicação ou de agendamento
    CONSTRAINT posts_published_check 
        CHECK ((status != 'published') OR (published_at IS NOT NULL OR scheduled_at IS NOT NULL))
);

COMMENT ON TABLE public.posts IS 'Publicações centrais que serão distribuídas para um ou mais destinos';
COMMENT ON COLUMN public.posts.type IS 'Formato de publicação: feed, carousel, reel, story';
COMMENT ON COLUMN public.posts.status IS 'Status da publicação: draft, scheduled, published, partial, failed, cancelled';
