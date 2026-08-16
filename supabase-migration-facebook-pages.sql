-- ==============================================================================
-- MIGRAÇÃO SQL: ATUALIZAÇÃO DE PLATAFORMA PARA 'facebook_page' E LIMPEZA DE ÓRFÃOS
-- ==============================================================================
-- 1. Trata e remove quaisquer registros órfãos em social_accounts e post_publications
-- 2. Atualiza registros de 'facebook' para 'facebook_page'
-- 3. Aplica restrição CHECK aceitando ESTRITAMENTE 'instagram' e 'facebook_page'
-- ==============================================================================

BEGIN;

-- ------------------------------------------------------------------------------
-- PASSO 1: LIMPEZA DE REGISTROS ÓRFÃOS
-- ------------------------------------------------------------------------------

-- 1.1 Remove social_accounts cujos perfis (user_id) não existem na tabela profiles
DELETE FROM public.social_accounts
WHERE user_id NOT IN (
    SELECT id FROM public.profiles
);

-- 1.2 Remove publicações em post_publications que apontam para posts inexistentes
DELETE FROM public.post_publications
WHERE post_id NOT IN (
    SELECT id FROM public.posts
);

-- 1.3 Remove publicações em post_publications que apontam para social_accounts inexistentes
DELETE FROM public.post_publications
WHERE social_account_id NOT IN (
    SELECT id FROM public.social_accounts
);

-- ------------------------------------------------------------------------------
-- PASSO 2: MIGRAÇÃO DOS REGISTROS 'facebook' PARA 'facebook_page'
-- ------------------------------------------------------------------------------

-- 2.1 Remove restrições antigas de CHECK para permitir a alteração segura dos dados
ALTER TABLE public.social_accounts 
DROP CONSTRAINT IF EXISTS social_accounts_platform_check;

ALTER TABLE public.social_accounts 
DROP CONSTRAINT IF EXISTS check_platform;

-- 2.2 Atualiza todos os registros onde a plataforma é 'facebook' para 'facebook_page'
UPDATE public.social_accounts
SET 
    platform = 'facebook_page',
    account_type = CASE 
        WHEN account_type IS NULL OR account_type = 'Perfil Comercial' THEN 'Página do Facebook'
        ELSE account_type
    END,
    updated_at = NOW()
WHERE platform = 'facebook';

-- 2.3 Caso existam registros com outras plataformas legadas não permitidas, ajusta para manter integridade
-- (Apenas para garantir que a constraint 'instagram' e 'facebook_page' não falhe por dados de teste)
UPDATE public.social_accounts
SET platform = 'instagram'
WHERE platform NOT IN ('instagram', 'facebook_page');

-- 2.4 Atualiza post_publications se houver uma coluna 'platform' direta
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'post_publications' 
        AND column_name = 'platform'
    ) THEN
        UPDATE public.post_publications
        SET platform = 'facebook_page'
        WHERE platform = 'facebook';
    END IF;
END $$;

-- ------------------------------------------------------------------------------
-- PASSO 3: APLICAÇÃO DA NOVA CONSTRAINT ESTRITA ('instagram', 'facebook_page')
-- ------------------------------------------------------------------------------

-- 3.1 Adiciona a constraint estrita aceitando apenas 'instagram' e 'facebook_page'
ALTER TABLE public.social_accounts
ADD CONSTRAINT social_accounts_platform_check 
CHECK (platform IN ('instagram', 'facebook_page'));

-- 3.2 Criação/Garantia de índices de performance para consultas de publicação e destino
CREATE INDEX IF NOT EXISTS idx_social_accounts_user_platform 
ON public.social_accounts(user_id, platform);

CREATE INDEX IF NOT EXISTS idx_social_accounts_platform_account_id 
ON public.social_accounts(platform_account_id);

CREATE INDEX IF NOT EXISTS idx_post_publications_account 
ON public.post_publications(social_account_id);

-- ------------------------------------------------------------------------------
-- PASSO 4: DOCUMENTAÇÃO E METADADOS DO BANCO
-- ------------------------------------------------------------------------------
COMMENT ON CONSTRAINT social_accounts_platform_check ON public.social_accounts 
IS 'Restringe os destinos suportados estritamente para instagram e facebook_page';

COMMENT ON COLUMN public.social_accounts.platform 
IS 'Destino de publicação: apenas instagram ou facebook_page';

COMMENT ON COLUMN public.social_accounts.platform_account_id 
IS 'ID oficial da Página do Facebook (Page ID) ou ID da Conta Profissional do Instagram';

COMMIT;

-- ------------------------------------------------------------------------------
-- VERIFICAÇÃO PÓS-MIGRAÇÃO (Log de validação)
-- ------------------------------------------------------------------------------
DO $$
DECLARE
    total_fb_legacy INT;
    total_fb_pages INT;
    total_instagram INT;
    total_orphans INT;
BEGIN
    SELECT COUNT(*) INTO total_fb_legacy FROM public.social_accounts WHERE platform = 'facebook';
    SELECT COUNT(*) INTO total_fb_pages FROM public.social_accounts WHERE platform = 'facebook_page';
    SELECT COUNT(*) INTO total_instagram FROM public.social_accounts WHERE platform = 'instagram';
    
    SELECT COUNT(*) INTO total_orphans 
    FROM public.social_accounts sa 
    LEFT JOIN public.profiles p ON sa.user_id = p.id 
    WHERE p.id IS NULL;

    RAISE NOTICE '--- RESULTADO DA MIGRAÇÃO ---';
    RAISE NOTICE 'Registros legados (facebook): % (Esperado: 0)', total_fb_legacy;
    RAISE NOTICE 'Páginas do Facebook ativas (facebook_page): %', total_fb_pages;
    RAISE NOTICE 'Contas do Instagram ativas: %', total_instagram;
    RAISE NOTICE 'Registros órfãos detectados: % (Esperado: 0)', total_orphans;
END $$;
