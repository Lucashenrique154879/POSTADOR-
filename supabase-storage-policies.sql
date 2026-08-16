-- ==============================================================================
-- SUPABASE STORAGE: POLÍTICAS DE SEGURANÇA PARA O BUCKET 'media'
-- ==============================================================================
-- Este script configura o bucket privado 'media' e define políticas RLS
-- rigorosas para garantir que:
-- 1. O acesso a qualquer arquivo seja estritamente restrito por 'user_id'.
-- 2. Os caminhos de arquivos sigam obrigatoriamente a estrutura:
--    media/{user_id}/posts/{post_id}/{filename}
-- ==============================================================================

BEGIN;

-- 1. Cria ou atualiza o bucket privado 'media'
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'media',
    'media',
    false, -- Bucket PRIVADO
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
-- 2. POLÍTICAS DE SEGURANÇA (INSERT, SELECT, UPDATE, DELETE)
-- ------------------------------------------------------------------------------

-- 3.1 Upload de Arquivos (INSERT):
-- Exige autenticação e valida que:
-- - O primeiro nível do caminho é o auth.uid() do usuário logado
-- - O segundo nível do caminho é a pasta 'posts'
-- - O terceiro nível (post_id) e o nome do arquivo existem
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
-- Restringe a leitura aos arquivos pertencentes ao próprio usuário no caminho de posts
DROP POLICY IF EXISTS "storage_media_select_own" ON storage.objects;
CREATE POLICY "storage_media_select_own" 
    ON storage.objects FOR SELECT 
    TO authenticated
    USING (
        bucket_id = 'media' 
        AND auth.uid()::text = (storage.foldername(name))[1]
        AND (storage.foldername(name))[2] = 'posts'
    );

-- 3.3 Atualização / Modificação (UPDATE):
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
-- Permite remover apenas arquivos no diretório do próprio usuário
DROP POLICY IF EXISTS "storage_media_delete_own" ON storage.objects;
CREATE POLICY "storage_media_delete_own" 
    ON storage.objects FOR DELETE 
    TO authenticated
    USING (
        bucket_id = 'media' 
        AND auth.uid()::text = (storage.foldername(name))[1]
        AND (storage.foldername(name))[2] = 'posts'
    );

COMMIT;
