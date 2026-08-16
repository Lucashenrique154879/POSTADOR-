-- ==============================================================================
-- MIGRATION 005: POST_MEDIA
-- ==============================================================================
-- Mídias vinculadas às publicações (fotos, vídeos, carrosséis e reels).
-- Arquivos correspondentes são armazenados no Supabase Storage (bucket privado 'media').
-- ==============================================================================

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

    -- Constraints de integridade
    CONSTRAINT post_media_type_check 
        CHECK (media_type IN ('image', 'video')),

    CONSTRAINT post_media_sort_order_check 
        CHECK (sort_order >= 0),

    CONSTRAINT post_media_file_size_check 
        CHECK (file_size IS NULL OR file_size >= 0)
);

COMMENT ON TABLE public.post_media IS 'Mídias e arquivos anexados aos posts para envio às redes sociais';
COMMENT ON COLUMN public.post_media.storage_path IS 'Caminho do arquivo no bucket privado de Storage (ex: {user_id}/posts/{post_id}/{file})';
COMMENT ON COLUMN public.post_media.sort_order IS 'Ordem da imagem/vídeo no post carrossel (>= 0)';
