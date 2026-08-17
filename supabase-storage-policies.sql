-- ==============================================================================
-- SUPABASE STORAGE: POLÍTICAS DE SEGURANÇA PARA O BUCKET 'media'
-- ==============================================================================
-- Bucket 'media' PÚBLICO para LEITURA (necessário para exibir mídias no app
-- e para a Meta Graph API baixar a imagem/vídeo na publicação real).
-- A ESCRITA é estritamente restrita ao próprio usuário (upload/update/delete).
--
-- Estrutura de caminho obrigatória:
--    media/{user_id}/posts/{post_id}/{filename}
-- ==============================================================================

BEGIN;

-- 1. Cria ou atualiza o bucket 'media' como PÚBLICO (leitura anônima permitida)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'media',
    'media',
    true, -- Bucket PÚBLICO (leitura)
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
    public = true,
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

-- ------------------------------------------------------------------------------
-- 2. POLÍTICAS DE SEGURANÇA (INSERT, SELECT, UPDATE, DELETE)
-- ------------------------------------------------------------------------------

-- 2.1 Upload de Arquivos (INSERT):
-- Exige autenticação e valida que o caminho pertence ao usuário logado
-- sob o padrão media/{auth.uid()}/posts/{post_id}/{arquivo}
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

-- 2.2 Leitura (SELECT): bucket público — qualquer pessoa autenticada ou não pode ler.
-- A leitura pública do bucket já é garantida por `public = true`;
-- mantemos policy para leitura autenticada dos próprios arquivos (uso interno).
DROP POLICY IF EXISTS "storage_media_select_own" ON storage.objects;
CREATE POLICY "storage_media_select_own"
    ON storage.objects FOR SELECT
    TO public
    USING (bucket_id = 'media');

-- 2.3 Atualização / Modificação (UPDATE):
-- Apenas arquivos do próprio usuário no padrão de caminho de posts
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

-- 2.4 Exclusão de Arquivos (DELETE):
-- Apenas arquivos do próprio usuário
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