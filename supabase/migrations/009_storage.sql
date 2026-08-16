-- ==============================================================================
-- MIGRATION 009: SUPABASE STORAGE (BUCKET PRIVADO 'media')
-- ==============================================================================
-- Criação do bucket privado 'media' e políticas de acesso a arquivos.
-- Estrutura estrita de caminhos: {user_id}/posts/{post_id}/{filename}
-- O acesso entre diferentes usuários é bloqueado em nível de storage policy.
-- ==============================================================================

-- 1. Cria ou atualiza o bucket privado de mídia
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'media',
    'media',
    false, -- Bucket PRIVADO (acesso apenas via políticas RLS ou URLs assinadas)
    52428800, -- Limite de 50MB por arquivo
    ARRAY[
        'image/jpeg', 
        'image/png', 
        'image/webp', 
        'image/gif', 
        'video/mp4', 
        'video/quicktime', 
        'video/webm'
    ]
)
ON CONFLICT (id) DO UPDATE SET
    public = false,
    file_size_limit = 52428800,
    allowed_mime_types = ARRAY[
        'image/jpeg', 
        'image/png', 
        'image/webp', 
        'image/gif', 
        'video/mp4', 
        'video/quicktime', 
        'video/webm'
    ];

-- NOTA: O RLS já vem habilitado por padrão em storage.objects pelo Supabase.
-- (Não executar 'ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;' pois a tabela pertence ao usuário do sistema supabase_storage_admin).

-- ------------------------------------------------------------------------------
-- 2. POLÍTICAS DE ACESSO AO STORAGE COM VALIDAÇÃO DE CAMINHO
--    Estrutura obrigatória: {user_id}/posts/{post_id}/{filename}
-- ------------------------------------------------------------------------------

-- 3.1 Upload de Arquivos (INSERT):
-- Exige:
--   1. Bucket 'media'
--   2. user_id inicial idêntico ao auth.uid() do usuário autenticado
--   3. Subpasta intermediária estritamente igual a 'posts'
--   4. Identificador do post no terceiro nível
DROP POLICY IF EXISTS "storage_media_insert_own" ON storage.objects;
CREATE POLICY "storage_media_insert_own" 
    ON storage.objects FOR INSERT 
    TO authenticated
    WITH CHECK (
        bucket_id = 'media' 
        AND auth.uid()::text = (storage.foldername(name))[1]
        AND (storage.foldername(name))[2] = 'posts'
        AND (storage.foldername(name))[3] IS NOT NULL
        AND length((storage.foldername(name))[3]) > 0
    );

-- 3.2 Visualização e Download (SELECT):
-- Restringe a leitura estritamente aos arquivos pertencentes ao user_id autenticado no padrão de posts
DROP POLICY IF EXISTS "storage_media_select_own" ON storage.objects;
CREATE POLICY "storage_media_select_own" 
    ON storage.objects FOR SELECT 
    TO authenticated
    USING (
        bucket_id = 'media' 
        AND auth.uid()::text = (storage.foldername(name))[1]
        AND (storage.foldername(name))[2] = 'posts'
    );

-- 3.3 Atualização / Substituição (UPDATE):
-- Permite modificar apenas mídias do próprio usuário no caminho de posts
DROP POLICY IF EXISTS "storage_media_update_own" ON storage.objects;
CREATE POLICY "storage_media_update_own" 
    ON storage.objects FOR UPDATE 
    TO authenticated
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

-- 3.4 Exclusão de Arquivos (DELETE):
-- Permite remover apenas mídias no diretório do próprio usuário
DROP POLICY IF EXISTS "storage_media_delete_own" ON storage.objects;
CREATE POLICY "storage_media_delete_own" 
    ON storage.objects FOR DELETE 
    TO authenticated
    USING (
        bucket_id = 'media' 
        AND auth.uid()::text = (storage.foldername(name))[1]
        AND (storage.foldername(name))[2] = 'posts'
    );

