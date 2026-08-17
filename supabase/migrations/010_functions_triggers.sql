-- ==============================================================================
-- MIGRATION 010: FUNÇÕES E TRIGGERS POSTGRESQL
-- ==============================================================================
-- 1. Atualização automática de timestamps 'updated_at'
-- 2. Criação automática de perfil e configurações ao cadastrar usuário no Auth
-- 3. Validação de integridade estrita entre dono do post e dono da conta social
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. FUNÇÃO: ATUALIZAÇÃO AUTOMÁTICA DE updated_at
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Triggers de updated_at para todas as tabelas relevantes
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

-- ------------------------------------------------------------------------------
-- 2. FUNÇÃO & TRIGGER: CRIAÇÃO AUTOMÁTICA DE PROFILE E SETTINGS NO CADASTRO
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    user_name TEXT;
    user_avatar TEXT;
BEGIN
    -- Extrai metadados enviados no cadastro ou define valores padrão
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

    -- Cria o perfil público do usuário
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

    -- Cria as configurações iniciais de preferência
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger disparada na criação de um usuário em auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ------------------------------------------------------------------------------
-- 3. FUNÇÃO & TRIGGER: INTEGRIDADE DE PROPRIETÁRIO (ANTI-IDOR EM PUBLICAÇÕES)
-- ------------------------------------------------------------------------------
-- Impede que um post pertencente ao Usuário A agende uma publicação
-- utilizando a conta social conectada do Usuário B.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.validate_post_publication_ownership()
RETURNS TRIGGER AS $$
DECLARE
    post_owner_id UUID;
    account_owner_id UUID;
BEGIN
    -- Se não houver conta social associada (ex: desvinculada), permite
    IF NEW.social_account_id IS NULL THEN
        RETURN NEW;
    END IF;

    -- Busca o dono do post
    SELECT user_id INTO post_owner_id 
    FROM public.posts 
    WHERE id = NEW.post_id;

    -- Busca o dono da conta social
    SELECT user_id INTO account_owner_id 
    FROM public.social_accounts 
    WHERE id = NEW.social_account_id;

    IF post_owner_id IS NULL THEN
        RAISE EXCEPTION 'O post informado (%) não foi encontrado.', NEW.post_id;
    END IF;

    IF account_owner_id IS NULL THEN
        RAISE EXCEPTION 'A conta social informada (%) não foi encontrada.', NEW.social_account_id;
    END IF;

    -- Compara se pertencem ao mesmo usuário
    IF post_owner_id != account_owner_id THEN
        RAISE EXCEPTION 'Violação de segurança: o post (%) e a conta social (%) pertencem a usuários diferentes.', 
            NEW.post_id, NEW.social_account_id;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_validate_post_publication_ownership ON public.post_publications;
CREATE TRIGGER trigger_validate_post_publication_ownership
    BEFORE INSERT OR UPDATE ON public.post_publications
    FOR EACH ROW EXECUTE FUNCTION public.validate_post_publication_ownership();
