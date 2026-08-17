-- ==============================================================================
-- MIGRATION 011: VIEWS DE SEGURANÇA E PROTEÇÃO DE TOKENS SENSÍVEIS
-- ==============================================================================
-- Esta view garante que o campo 'access_token' de social_accounts nunca seja
-- exposto desnecessariamente em listagens ou consultas padrão do frontend.
-- ==============================================================================

CREATE OR REPLACE VIEW public.social_accounts_safe AS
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
    updated_at,
    -- Booleano informativo se possui token configurado, sem expor o conteúdo do token
    (access_token IS NOT NULL AND length(access_token) > 0) AS has_access_token
FROM public.social_accounts;

-- Comentários de segurança
COMMENT ON VIEW public.social_accounts_safe IS 'View segura de contas sociais que omite o access_token para consultas client-side.';
