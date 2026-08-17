-- ==============================================================================
-- LUMINA POST SCHEDULER - SUPABASE POSTGRESQL CONSOLIDATED SCHEMA
-- ==============================================================================
-- Arquitetura completa de banco de dados para PostgreSQL + Supabase:
--  - Autenticação e Perfis (auth.users <-> public.profiles)
--  - Configurações do Usuário (user_settings)
--  - Destinos Sociais (social_accounts: 'instagram' e 'facebook_page')
--  - Publicações & Mídias (posts, post_media)
--  - Rastreamento Individual de Envios (post_publications)
--  - Row Level Security (RLS) em 100% das tabelas (Proteção Anti-IDOR)
--  - Storage Privado com Políticas por Usuário (bucket 'media')
--  - Triggers de updated_at, cadastro automático e validação de propriedade
--  - Views seguras para proteção de tokens sensíveis
-- ==============================================================================

BEGIN;

-- ------------------------------------------------------------------------------
-- 1. EXTENSÕES POSTGRESQL
-- ------------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ------------------------------------------------------------------------------
-- 2. TABELA: PROFILES
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- 3. TABELA: USER_SETTINGS
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- 4. TABELA: SOCIAL_ACCOUNTS
-- ------------------------------------------------------------------------------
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

    -- Constraints
    CONSTRAINT social_accounts_platform_check 
        CHECK (platform IN ('instagram', 'facebook_page')),

    CONSTRAINT social_accounts_status_check 
        CHECK (status IN ('connected', 'disconnected', 'expired', 'error')),

    CONSTRAINT social_accounts_user_platform_account_unique 
        UNIQUE (user_id, platform, platform_account_id)
);

COMMENT ON TABLE public.social_accounts IS 'Contas e Páginas sociais conectadas pelo usuário (Instagram ou Facebook Page)';
COMMENT ON COLUMN public.social_accounts.platform IS 'Tipo de plataforma: instagram ou facebook_page';
COMMENT ON COLUMN public.social_accounts.access_token IS 'Token de acesso sensível para autenticação com as APIs da Meta (nunca exposto ao client)';

-- ------------------------------------------------------------------------------
-- 5. TABELA: POSTS
-- ------------------------------------------------------------------------------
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

    -- Constraints
    CONSTRAINT posts_type_check 
        CHECK (type IN ('feed', 'carousel', 'reel', 'story')),

    CONSTRAINT posts_status_check 
        CHECK (status IN ('draft', 'scheduled', 'published', 'partial', 'failed', 'cancelled')),

    CONSTRAINT posts_scheduled_check 
        CHECK ((status != 'scheduled') OR (scheduled_at IS NOT NULL)),

    CONSTRAINT posts_published_check 
        CHECK ((status != 'published') OR (published_at IS NOT NULL OR scheduled_at IS NOT NULL))
);

COMMENT ON TABLE public.posts IS 'Publicações centrais que serão distribuídas para um ou mais destinos';

-- ------------------------------------------------------------------------------
-- 6. TABELA: POST_MEDIA
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.post_media (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    media_type TEXT NOT NULL,
    storage_path TEXT NOT NULL,
    public_url TEXT,
    file_name TEXT,
    mime_type TEXT,
    file_size BIGINT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    width INTEGER,
    height INTEGER,
    duration_seconds NUMERIC,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    -- Constraints
    CONSTRAINT post_media_type_check 
        CHECK (media_type IN ('image', 'video')),

    CONSTRAINT post_media_sort_order_check 
        CHECK (sort_order >= 0),

    CONSTRAINT post_media_file_size_check 
        CHECK (file_size IS NULL OR file_size >= 0)
);

COMMENT ON TABLE public.post_media IS 'Mídias e arquivos anexados aos posts para envio às redes sociais';

-- ------------------------------------------------------------------------------
-- 7. TABELA: POST_PUBLICATIONS
-- ------------------------------------------------------------------------------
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

    -- Constraints
    CONSTRAINT post_publications_status_check 
        CHECK (status IN ('pending', 'publishing', 'published', 'failed')),

    CONSTRAINT post_publications_attempts_check 
        CHECK (attempts >= 0)
);

COMMENT ON TABLE public.post_publications IS 'Status e tracking individual de publicação para cada destino conectado';

-- ------------------------------------------------------------------------------
-- 8. ÍNDICES DE CONSULTA E PERFORMANCE
-- ------------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_posts_user_id ON public.posts(user_id);
CREATE INDEX IF NOT EXISTS idx_posts_user_status ON public.posts(user_id, status);
CREATE INDEX IF NOT EXISTS idx_posts_user_scheduled_at ON public.posts(user_id, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON public.posts(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_social_accounts_user_id ON public.social_accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_social_accounts_user_platform ON public.social_accounts(user_id, platform);
CREATE INDEX IF NOT EXISTS idx_social_accounts_platform_account_id ON public.social_accounts(platform_account_id);

CREATE INDEX IF NOT EXISTS idx_post_media_post_id ON public.post_media(post_id);
CREATE INDEX IF NOT EXISTS idx_post_media_user_id ON public.post_media(user_id);
CREATE INDEX IF NOT EXISTS idx_post_media_sort_order ON public.post_media(post_id, sort_order);

CREATE INDEX IF NOT EXISTS idx_post_publications_post_id ON public.post_publications(post_id);
CREATE INDEX IF NOT EXISTS idx_post_publications_social_account_id ON public.post_publications(social_account_id);
CREATE INDEX IF NOT EXISTS idx_post_publications_status ON public.post_publications(status);

-- ------------------------------------------------------------------------------
-- 9. FUNÇÕES E TRIGGERS POSTGRESQL
-- ------------------------------------------------------------------------------

-- 9.1 Função para atualizar 'updated_at'
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Triggers de updated_at
DROP TRIGGER IF EXISTS trigger_profiles_updated_at ON public.profiles;
CREATE TRIGGER trigger_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trigger_user_settings_updated_at ON public.user_settings;
CREATE TRIGGER trigger_user_settings_updated_at
    BEFORE UPDATE ON public.user_settings
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trigger_social_accounts_updated_at ON public.social_accounts;
CREATE TRIGGER trigger_social_accounts_updated_at
    BEFORE UPDATE ON public.social_accounts
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trigger_posts_updated_at ON public.posts;
CREATE TRIGGER trigger_posts_updated_at
    BEFORE UPDATE ON public.posts
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trigger_post_publications_updated_at ON public.post_publications;
CREATE TRIGGER trigger_post_publications_updated_at
    BEFORE UPDATE ON public.post_publications
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 9.2 Função e Trigger: Criação automática de profile e settings no cadastro
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    user_name TEXT;
    user_avatar TEXT;
BEGIN
    user_name := COALESCE(
        NEW.raw_user_meta_data->>'name',
        NEW.raw_user_meta_data->>'full_name',
        split_part(NEW.email, '@', 1),
        'Novo Usuário'
    );
    
    user_avatar := COALESCE(
        NEW.raw_user_meta_data->>'avatar_url',
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=250&q=80'
    );

    INSERT INTO public.profiles (
        id,
        email,
        name,
        avatar_url,
        timezone,
        date_format,
        notify_status,
        weekly_summary,
        is_pro
    ) VALUES (
        NEW.id,
        NEW.email,
        user_name,
        user_avatar,
        'America/Sao_Paulo',
        'DD/MM/AAAA',
        true,
        true,
        false
    )
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        name = COALESCE(public.profiles.name, EXCLUDED.name);

    INSERT INTO public.user_settings (
        user_id,
        timezone,
        notifications_enabled,
        weekly_summary,
        date_format
    ) VALUES (
        NEW.id,
        'America/Sao_Paulo',
        true,
        true,
        'DD/MM/AAAA'
    )
    ON CONFLICT (user_id) DO NOTHING;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 9.3 Função e Trigger: Validação de integridade de proprietário (Anti-IDOR)
CREATE OR REPLACE FUNCTION public.validate_post_publication_ownership()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    post_owner_id UUID;
    account_owner_id UUID;
BEGIN
    IF NEW.social_account_id IS NULL THEN
        RETURN NEW;
    END IF;

    SELECT user_id INTO post_owner_id FROM public.posts WHERE id = NEW.post_id;
    SELECT user_id INTO account_owner_id FROM public.social_accounts WHERE id = NEW.social_account_id;

    IF post_owner_id IS NULL THEN
        RAISE EXCEPTION 'O post informado (%) não foi encontrado.', NEW.post_id;
    END IF;

    IF account_owner_id IS NULL THEN
        RAISE EXCEPTION 'A conta social informada (%) não foi encontrada.', NEW.social_account_id;
    END IF;

    IF post_owner_id != account_owner_id THEN
        RAISE EXCEPTION 'Violação de segurança: o post (%) e a conta social (%) pertencem a usuários distintos.', 
            NEW.post_id, NEW.social_account_id;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_validate_post_publication_ownership ON public.post_publications;
CREATE TRIGGER trigger_validate_post_publication_ownership
    BEFORE INSERT OR UPDATE ON public.post_publications
    FOR EACH ROW EXECUTE FUNCTION public.validate_post_publication_ownership();

-- ------------------------------------------------------------------------------
-- 10. ROW LEVEL SECURITY (RLS) & POLÍTICAS
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_publications ENABLE ROW LEVEL SECURITY;

-- 10.1 Profiles
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- 10.2 User Settings
DROP POLICY IF EXISTS "user_settings_all_own" ON public.user_settings;
CREATE POLICY "user_settings_all_own" ON public.user_settings FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 10.3 Social Accounts
DROP POLICY IF EXISTS "social_accounts_all_own" ON public.social_accounts;
CREATE POLICY "social_accounts_all_own" ON public.social_accounts FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 10.4 Posts
DROP POLICY IF EXISTS "posts_all_own" ON public.posts;
CREATE POLICY "posts_all_own" ON public.posts FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 10.5 Post Media
DROP POLICY IF EXISTS "post_media_select_own" ON public.post_media;
CREATE POLICY "post_media_select_own" ON public.post_media FOR SELECT USING (
    auth.uid() = user_id OR post_id IN (SELECT id FROM public.posts WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "post_media_insert_own" ON public.post_media;
CREATE POLICY "post_media_insert_own" ON public.post_media FOR INSERT WITH CHECK (
    auth.uid() = user_id AND post_id IN (SELECT id FROM public.posts WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "post_media_update_own" ON public.post_media;
CREATE POLICY "post_media_update_own" ON public.post_media FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (
    auth.uid() = user_id
    AND post_id IN (SELECT id FROM public.posts WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "post_media_delete_own" ON public.post_media;
CREATE POLICY "post_media_delete_own" ON public.post_media FOR DELETE USING (auth.uid() = user_id);

-- 10.6 Post Publications
DROP POLICY IF EXISTS "post_publications_select_own" ON public.post_publications;
CREATE POLICY "post_publications_select_own" ON public.post_publications FOR SELECT USING (
    post_id IN (SELECT id FROM public.posts WHERE user_id = auth.uid())
);

DROP POLICY IF EXISTS "post_publications_insert_own" ON public.post_publications;
CREATE POLICY "post_publications_insert_own" ON public.post_publications FOR INSERT WITH CHECK (
    post_id IN (SELECT id FROM public.posts WHERE user_id = auth.uid())
    AND (
        social_account_id IS NULL 
        OR social_account_id IN (SELECT id FROM public.social_accounts WHERE user_id = auth.uid())
    )
);

DROP POLICY IF EXISTS "post_publications_update_own" ON public.post_publications;
CREATE POLICY "post_publications_update_own" ON public.post_publications FOR UPDATE USING (
    post_id IN (SELECT id FROM public.posts WHERE user_id = auth.uid())
) WITH CHECK (
    post_id IN (SELECT id FROM public.posts WHERE user_id = auth.uid())
    AND (
        social_account_id IS NULL 
        OR social_account_id IN (SELECT id FROM public.social_accounts WHERE user_id = auth.uid())
    )
);

DROP POLICY IF EXISTS "post_publications_delete_own" ON public.post_publications;
CREATE POLICY "post_publications_delete_own" ON public.post_publications FOR DELETE USING (
    post_id IN (SELECT id FROM public.posts WHERE user_id = auth.uid())
);

-- ------------------------------------------------------------------------------
-- 11. SUPABASE STORAGE (BUCKET PRIVADO 'media')
-- ------------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'media',
    'media',
    false, -- Bucket PRIVADO
    52428800,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/quicktime', 'video/webm']
)
ON CONFLICT (id) DO UPDATE SET
    public = false,
    file_size_limit = 52428800,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/quicktime', 'video/webm'];

-- NOTA: O RLS já vem habilitado por padrão em storage.objects pelo Supabase.
-- (Não executar 'ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;' pois a tabela pertence ao usuário do sistema supabase_storage_admin).

-- 11.1 Upload de Arquivos (INSERT): {user_id}/posts/{post_id}/{filename}
DROP POLICY IF EXISTS "storage_media_insert_own" ON storage.objects;
CREATE POLICY "storage_media_insert_own" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'media' 
    AND auth.uid()::text = (storage.foldername(name))[1]
    AND (storage.foldername(name))[2] = 'posts'
    AND (storage.foldername(name))[3] IS NOT NULL
    AND length((storage.foldername(name))[3]) > 0
);

-- 11.2 Visualização e Download (SELECT)
DROP POLICY IF EXISTS "storage_media_select_own" ON storage.objects;
CREATE POLICY "storage_media_select_own" ON storage.objects FOR SELECT TO authenticated
USING (
    bucket_id = 'media' 
    AND auth.uid()::text = (storage.foldername(name))[1]
    AND (storage.foldername(name))[2] = 'posts'
);

-- 11.3 Atualização (UPDATE)
DROP POLICY IF EXISTS "storage_media_update_own" ON storage.objects;
CREATE POLICY "storage_media_update_own" ON storage.objects FOR UPDATE TO authenticated
USING (
    bucket_id = 'media' 
    AND auth.uid()::text = (storage.foldername(name))[1]
    AND (storage.foldername(name))[2] = 'posts'
)
WITH CHECK (
    bucket_id = 'media' 
    AND auth.uid()::text = (storage.foldername(name))[1]
    AND (storage.foldername(name))[2] = 'posts'
    AND (storage.foldername(name))[3] IS NOT NULL
    AND length((storage.foldername(name))[3]) > 0
);

-- 11.4 Exclusão (DELETE)
DROP POLICY IF EXISTS "storage_media_delete_own" ON storage.objects;
CREATE POLICY "storage_media_delete_own" ON storage.objects FOR DELETE TO authenticated
USING (
    bucket_id = 'media' 
    AND auth.uid()::text = (storage.foldername(name))[1]
    AND (storage.foldername(name))[2] = 'posts'
);

-- ------------------------------------------------------------------------------
-- 12. VIEW SEGURA PARA SOCIAL_ACCOUNTS (SEM EXPOR access_token AO CLIENT)
--     security_invoker = true: a view executa como o chamador, portanto o RLS
--     da tabela filtra as linhas por auth.uid() (cada usuário vê só o seu).
-- ------------------------------------------------------------------------------
DROP VIEW IF EXISTS public.social_accounts_safe;

CREATE VIEW public.social_accounts_safe
WITH (security_invoker = true)
AS
SELECT 
    id,
    user_id,
    platform,
    platform_account_id,
    account_name,
    username,
    account_type,
    profile_picture_url,
    followers_count,
    category,
    token_expires_at,
    status,
    created_at,
    updated_at
FROM public.social_accounts;

COMMENT ON VIEW public.social_accounts_safe
IS 'View segura de contas sociais sem access_token (security_invoker=true, RLS aplicado ao chamador).';

REVOKE ALL ON public.social_accounts_safe FROM public;
REVOKE ALL ON public.social_accounts_safe FROM anon;
GRANT SELECT ON public.social_accounts_safe TO authenticated;

-- ------------------------------------------------------------------------------
-- 13. PRIVILÉGIOS DE COLUNA (ANTI EXPOSIÇÃO DE TOKENS E ANTI MASS ASSIGNMENT)
-- ------------------------------------------------------------------------------
-- Tokens são gerenciados exclusivamente server-side (service_role ou funções
-- SECURITY DEFINER). Campos de controle do servidor não são alteráveis pelo client.
REVOKE SELECT (access_token) ON public.social_accounts FROM anon, authenticated;
REVOKE INSERT (access_token) ON public.social_accounts FROM anon, authenticated;
REVOKE UPDATE (access_token) ON public.social_accounts FROM anon, authenticated;

REVOKE UPDATE (stripe_customer_id) ON public.profiles FROM anon, authenticated;
REVOKE UPDATE (created_at) ON public.profiles FROM anon, authenticated;

REVOKE UPDATE (user_id, platform_account_id, token_expires_at, created_at)
    ON public.social_accounts FROM anon, authenticated;

REVOKE UPDATE (user_id, created_at) ON public.posts FROM anon, authenticated;

REVOKE UPDATE (user_id, post_id, created_at) ON public.post_media FROM anon, authenticated;

REVOKE UPDATE (created_at, attempts, last_attempt_at)
    ON public.post_publications FROM anon, authenticated;

COMMIT;
