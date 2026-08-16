-- ==============================================================================
-- MIGRATION 007: ÍNDICES DE PERFORMANCE E CONSULTAS
-- ==============================================================================
-- Otimizações de consultas frequentes para listagens, agendamentos e dashboards.
-- ==============================================================================

-- 1. Índices para a tabela posts
CREATE INDEX IF NOT EXISTS idx_posts_user_id 
    ON public.posts(user_id);

CREATE INDEX IF NOT EXISTS idx_posts_user_status 
    ON public.posts(user_id, status);

CREATE INDEX IF NOT EXISTS idx_posts_user_scheduled_at 
    ON public.posts(user_id, scheduled_at);

CREATE INDEX IF NOT EXISTS idx_posts_created_at 
    ON public.posts(created_at DESC);

-- 2. Índices para a tabela social_accounts
CREATE INDEX IF NOT EXISTS idx_social_accounts_user_id 
    ON public.social_accounts(user_id);

CREATE INDEX IF NOT EXISTS idx_social_accounts_user_platform 
    ON public.social_accounts(user_id, platform);

CREATE INDEX IF NOT EXISTS idx_social_accounts_platform_account_id 
    ON public.social_accounts(platform_account_id);

-- 3. Índices para a tabela post_media
CREATE INDEX IF NOT EXISTS idx_post_media_post_id 
    ON public.post_media(post_id);

CREATE INDEX IF NOT EXISTS idx_post_media_user_id 
    ON public.post_media(user_id);

CREATE INDEX IF NOT EXISTS idx_post_media_sort_order 
    ON public.post_media(post_id, sort_order);

-- 4. Índices para a tabela post_publications
CREATE INDEX IF NOT EXISTS idx_post_publications_post_id 
    ON public.post_publications(post_id);

CREATE INDEX IF NOT EXISTS idx_post_publications_social_account_id 
    ON public.post_publications(social_account_id);

CREATE INDEX IF NOT EXISTS idx_post_publications_status 
    ON public.post_publications(status);
