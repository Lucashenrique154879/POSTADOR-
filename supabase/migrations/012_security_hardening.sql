-- ==============================================================================
-- MIGRATION 012: HARDENING DE SEGURANÇA (VIEW, PRIVILÉGIOS DE COLUNA, RLS, SEARCH_PATH)
-- ==============================================================================
-- Correções incrementais aplicáveis sobre migrations 001-011 (sem DROP TABLE,
-- sem perda de dados). Justificativas:
--
-- 1. VIEW SEGURA COM security_invoker = true:
--    Antes: a view social_accounts_safe executava como o dono (postgres), que
--    é dono da tabela subjacente e portanto CONTORNA o RLS. Qualquer usuário
--    autenticado conseguia listar contas sociais de TODOS os usuários.
--    Depois: com security_invoker = true o RLS da tabela é aplicado ao chamador,
--    e cada usuário enxerga somente as PRÓPRIAS linhas.
--
-- 2. PRIVILÉGIOS DE COLUNA (anti Mass Assignment / anti Exposição de Tokens):
--    O access_token jamais deve ser lido, escrito ou alterado pelo client
--    (roles anon/authenticated). Operações com tokens serão feitas apenas
--    server-side (service_role ou funções SECURITY DEFINER) na etapa Meta API.
--    Campos de controle também deixam de ser alteráveis pelo cliente.
--
-- 3. HARDENING RLS:
--    - post_publications UPDATE agora valida que o social_account_id continua
--      pertencendo ao mesmo usuário (defesa em profundidade além do trigger).
--    - post_media UPDATE agora valida que o post_id continua sendo do usuário.
--
-- 4. FUNÇÕES COM SET search_path = '':
--    Previne captura de schema (search_path hijacking) em funções SECURITY DEFINER.
--    Todas as referências internas são totalmente qualificadas (public.*).
-- ==============================================================================

BEGIN;

-- ------------------------------------------------------------------------------
-- 1. VIEW SEGURA: social_accounts_safe (security_invoker = true, SEM access_token)
-- ------------------------------------------------------------------------------
-- Removida a coluna informativa has_access_token: calculá-la exigiria ler a
-- coluna access_token como o invocador, o que conflita com a revogação de
-- privilégio abaixo. A view expõe apenas colunas não sensíveis.
-- Requer PostgreSQL 15+ (Supabase usa 15/17).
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
IS 'View segura de contas sociais sem access_token. Executa como o chamador (security_invoker=true), portanto o RLS da tabela filtra as linhas por auth.uid().';

-- Acesso restrito: somente usuários autenticados podem SELECT na view.
REVOKE ALL ON public.social_accounts_safe FROM public;
REVOKE ALL ON public.social_accounts_safe FROM anon;
GRANT SELECT ON public.social_accounts_safe TO authenticated;

-- ------------------------------------------------------------------------------
-- 2. PRIVILÉGIOS DE COLUNA: TOKENS NUNCA ACESSÍVEIS PELO CLIENT (anon/authenticated)
-- ------------------------------------------------------------------------------
-- O token de acesso é gerenciado exclusivamente pelo lado servidor
-- (service_role / funções SECURITY DEFINER). Revogamos SELECT, INSERT e UPDATE
-- na coluna access_token para as roles de client.
REVOKE SELECT (access_token) ON public.social_accounts FROM anon, authenticated;
REVOKE INSERT (access_token) ON public.social_accounts FROM anon, authenticated;
REVOKE UPDATE (access_token) ON public.social_accounts FROM anon, authenticated;

-- ------------------------------------------------------------------------------
-- 3. PRIVILÉGIOS DE COLUNA: PROTEÇÃO CONTRA MASS ASSIGNMENT
-- ------------------------------------------------------------------------------
-- Campos controlados pelo servidor não podem ser alterados pelo client.
-- (As colunas usadas em UPSERT pelo frontend atual continuam permitidas para
-- manter compatibilidade; updated_at é sobrescrito pelo trigger handle_updated_at.)

-- profiles: identidade e gateway de pagamento são controlados pelo servidor.
REVOKE UPDATE (stripe_customer_id) ON public.profiles FROM anon, authenticated;
REVOKE UPDATE (created_at) ON public.profiles FROM anon, authenticated;

-- social_accounts: dono, ID oficial da Meta, expiração do token e timestamps.
REVOKE UPDATE (user_id, platform_account_id, token_expires_at, created_at)
    ON public.social_accounts FROM anon, authenticated;

-- posts: dono e data de criação são imutáveis pelo client.
-- NOTE: published_at permanece atualizável enquanto o frontend usa a simulação
-- de publicação; na etapa Meta API será controlado exclusivamente pelo servidor.
REVOKE UPDATE (user_id, created_at) ON public.posts FROM anon, authenticated;

-- post_media: dono, vínculo ao post e data de criação.
REVOKE UPDATE (user_id, post_id, created_at) ON public.post_media FROM anon, authenticated;

-- post_publications: contadores e timestamps de controle do servidor.
REVOKE UPDATE (created_at, attempts, last_attempt_at)
    ON public.post_publications FROM anon, authenticated;

-- ------------------------------------------------------------------------------
-- 4. HARDENING RLS: post_publications UPDATE valida propriedade do destino
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "post_publications_update_own" ON public.post_publications;
CREATE POLICY "post_publications_update_own"
    ON public.post_publications FOR UPDATE
    USING (
        post_id IN (SELECT id FROM public.posts WHERE user_id = auth.uid())
    )
    WITH CHECK (
        post_id IN (SELECT id FROM public.posts WHERE user_id = auth.uid())
        AND (
            social_account_id IS NULL
            OR social_account_id IN (SELECT id FROM public.social_accounts WHERE user_id = auth.uid())
        )
    );

-- ------------------------------------------------------------------------------
-- 5. HARDENING RLS: post_media UPDATE valida propriedade do post vinculado
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "post_media_update_own" ON public.post_media;
CREATE POLICY "post_media_update_own"
    ON public.post_media FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (
        auth.uid() = user_id
        AND post_id IN (SELECT id FROM public.posts WHERE user_id = auth.uid())
    );

-- ------------------------------------------------------------------------------
-- 6. FUNÇÕES SECURITY DEFINER: FIXAÇÃO DO search_path (anti schema hijacking)
-- ------------------------------------------------------------------------------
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

    SELECT user_id INTO post_owner_id
    FROM public.posts
    WHERE id = NEW.post_id;

    SELECT user_id INTO account_owner_id
    FROM public.social_accounts
    WHERE id = NEW.social_account_id;

    IF post_owner_id IS NULL THEN
        RAISE EXCEPTION 'O post informado (%) não foi encontrado.', NEW.post_id;
    END IF;

    IF account_owner_id IS NULL THEN
        RAISE EXCEPTION 'A conta social informada (%) não foi encontrada.', NEW.social_account_id;
    END IF;

    IF post_owner_id != account_owner_id THEN
        RAISE EXCEPTION 'Violação de segurança: o post (%) e a conta social (%) pertencem a usuários diferentes.',
            NEW.post_id, NEW.social_account_id;
    END IF;

    RETURN NEW;
END;
$$;

COMMIT;

-- ==============================================================================
-- VERIFICAÇÃO PÓS-MIGRAÇÃO (opcional, executar no SQL Editor)
-- ==============================================================================
-- -- 1. RLS ativo em todas as tabelas
-- SELECT tablename FROM pg_tables
-- WHERE schemaname = 'public' AND tablename IN ('profiles','user_settings','social_accounts','posts','post_media','post_publications')
--   AND rowsecurity = true;
--
-- -- 2. View executando com segurança do invocador
-- SELECT c.relname, c.reloptions FROM pg_class c WHERE c.relname = 'social_accounts_safe';
--
-- -- 3. Privilégios de coluna (expected: access_token sem privilégios para anon/authenticated)
-- SELECT privilege_type, column_name, grantee FROM information_schema.column_privileges
-- WHERE table_name = 'social_accounts' AND column_name = 'access_token' ORDER BY grantee;
--
-- -- 4. Policies da tabela post_publications
-- SELECT policyname, cmd, qual, with_check FROM pg_policies
-- WHERE tablename = 'post_publications';