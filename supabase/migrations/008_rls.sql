-- ==============================================================================
-- MIGRATION 008: ROW LEVEL SECURITY (RLS) & POLÍTICAS ANTI-IDOR
-- ==============================================================================
-- Nenhuma tabela é acessível publicamente.
-- Todas as operações são estritamente isoladas pelo auth.uid() do Supabase Auth.
-- ==============================================================================

-- 1. Habilita RLS em todas as entidades
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_publications ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------------------------
-- 2. POLÍTICAS: PROFILES
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own" 
    ON public.profiles FOR SELECT 
    USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" 
    ON public.profiles FOR UPDATE 
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" 
    ON public.profiles FOR INSERT 
    WITH CHECK (auth.uid() = id);

-- ------------------------------------------------------------------------------
-- 3. POLÍTICAS: USER_SETTINGS
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "user_settings_all_own" ON public.user_settings;
CREATE POLICY "user_settings_all_own" 
    ON public.user_settings FOR ALL 
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- ------------------------------------------------------------------------------
-- 4. POLÍTICAS: SOCIAL_ACCOUNTS
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "social_accounts_all_own" ON public.social_accounts;
CREATE POLICY "social_accounts_all_own" 
    ON public.social_accounts FOR ALL 
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- ------------------------------------------------------------------------------
-- 5. POLÍTICAS: POSTS
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "posts_all_own" ON public.posts;
CREATE POLICY "posts_all_own" 
    ON public.posts FOR ALL 
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- ------------------------------------------------------------------------------
-- 6. POLÍTICAS: POST_MEDIA
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "post_media_select_own" ON public.post_media;
CREATE POLICY "post_media_select_own" 
    ON public.post_media FOR SELECT 
    USING (
        auth.uid() = user_id 
        OR post_id IN (SELECT id FROM public.posts WHERE user_id = auth.uid())
    );

DROP POLICY IF EXISTS "post_media_insert_own" ON public.post_media;
CREATE POLICY "post_media_insert_own" 
    ON public.post_media FOR INSERT 
    WITH CHECK (
        auth.uid() = user_id 
        AND post_id IN (SELECT id FROM public.posts WHERE user_id = auth.uid())
    );

DROP POLICY IF EXISTS "post_media_update_own" ON public.post_media;
CREATE POLICY "post_media_update_own" 
    ON public.post_media FOR UPDATE 
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "post_media_delete_own" ON public.post_media;
CREATE POLICY "post_media_delete_own" 
    ON public.post_media FOR DELETE 
    USING (auth.uid() = user_id);

-- ------------------------------------------------------------------------------
-- 7. POLÍTICAS: POST_PUBLICATIONS
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "post_publications_select_own" ON public.post_publications;
CREATE POLICY "post_publications_select_own" 
    ON public.post_publications FOR SELECT 
    USING (
        post_id IN (SELECT id FROM public.posts WHERE user_id = auth.uid())
    );

DROP POLICY IF EXISTS "post_publications_insert_own" ON public.post_publications;
CREATE POLICY "post_publications_insert_own" 
    ON public.post_publications FOR INSERT 
    WITH CHECK (
        post_id IN (SELECT id FROM public.posts WHERE user_id = auth.uid())
        AND (
            social_account_id IS NULL 
            OR social_account_id IN (SELECT id FROM public.social_accounts WHERE user_id = auth.uid())
        )
    );

DROP POLICY IF EXISTS "post_publications_update_own" ON public.post_publications;
CREATE POLICY "post_publications_update_own" 
    ON public.post_publications FOR UPDATE 
    USING (
        post_id IN (SELECT id FROM public.posts WHERE user_id = auth.uid())
    )
    WITH CHECK (
        post_id IN (SELECT id FROM public.posts WHERE user_id = auth.uid())
    );

DROP POLICY IF EXISTS "post_publications_delete_own" ON public.post_publications;
CREATE POLICY "post_publications_delete_own" 
    ON public.post_publications FOR DELETE 
    USING (
        post_id IN (SELECT id FROM public.posts WHERE user_id = auth.uid())
    );
