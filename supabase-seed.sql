-- ==============================================================================
-- LUMINA POST SCHEDULER - SEED DE DESENVOLVIMENTO & TESTES
-- ==============================================================================
-- Popula dados de demonstração realistas para 1 usuário de teste no Supabase.
-- 
-- CONTAS DE DEMO:
--   1. Instagram Professional: @studio_bella
--   2. Facebook Page 1: Studio Bella
--   3. Facebook Page 2: Salão da Maria
--
-- POSTS DE DEMO:
--   - Feed (published)
--   - Reel (scheduled)
--   - Carrossel (draft)
--   - Story (partial)
--   - Feed Promocional (failed)
-- ==============================================================================

DO $$
DECLARE
    target_user_id UUID;
    
    -- IDs de Contas Sociais
    ig_bella_id UUID := gen_random_uuid();
    fb_bella_id UUID := gen_random_uuid();
    fb_maria_id UUID := gen_random_uuid();
    
    -- IDs de Posts
    post_feed_id UUID := gen_random_uuid();
    post_reel_id UUID := gen_random_uuid();
    post_carousel_id UUID := gen_random_uuid();
    post_story_id UUID := gen_random_uuid();
    post_failed_id UUID := gen_random_uuid();
BEGIN
    -- 1. Identifica o usuário alvo em auth.users
    SELECT id INTO target_user_id FROM auth.users ORDER BY created_at ASC LIMIT 1;
    
    IF target_user_id IS NULL THEN
        RAISE NOTICE 'Nenhum usuário encontrado em auth.users. Crie um usuário no Supabase Auth antes de rodar o seed.';
        RETURN;
    END IF;

    RAISE NOTICE 'Carregando dados de demonstração para o usuário: %', target_user_id;

    -- 2. Garante perfil e configurações
    INSERT INTO public.profiles (
        id, 
        email, 
        name, 
        avatar_url, 
        company, 
        timezone, 
        date_format, 
        notify_status, 
        weekly_summary, 
        is_pro
    ) VALUES (
        target_user_id,
        'studio@bellabeauty.com',
        'Bella Studio & Salão',
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=250&q=80',
        'Studio Bella Corp',
        'America/Sao_Paulo',
        'DD/MM/AAAA',
        true,
        true,
        true
    )
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        company = EXCLUDED.company,
        is_pro = true;

    INSERT INTO public.user_settings (
        user_id, 
        timezone, 
        notifications_enabled, 
        weekly_summary, 
        date_format
    ) VALUES (
        target_user_id, 
        'America/Sao_Paulo', 
        true, 
        true, 
        'DD/MM/AAAA'
    )
    ON CONFLICT (user_id) DO NOTHING;

    -- 3. Insere Contas Sociais (Instagram + Páginas do Facebook)
    -- Limpa registros de seed anteriores para evitar duplicidade de unique constraint
    DELETE FROM public.social_accounts WHERE user_id = target_user_id;

    INSERT INTO public.social_accounts (
        id, 
        user_id, 
        platform, 
        platform_account_id, 
        account_name, 
        username, 
        account_type, 
        profile_picture_url, 
        followers_count, 
        status
    ) VALUES 
        (
            ig_bella_id, 
            target_user_id, 
            'instagram', 
            'ig_act_99182301', 
            'Studio Bella Oficial', 
            '@studio_bella', 
            'Conta Profissional', 
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80', 
            '18.4k', 
            'connected'
        ),
        (
            fb_bella_id, 
            target_user_id, 
            'facebook_page', 
            'page_fb_10293847', 
            'Studio Bella', 
            'fb.com/studiobellasp', 
            'Página do Facebook', 
            'https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=150&q=80', 
            '9.2k', 
            'connected'
        ),
        (
            fb_maria_id, 
            target_user_id, 
            'facebook_page', 
            'page_fb_55483920', 
            'Salão da Maria', 
            'fb.com/salaodamariabr', 
            'Página do Facebook', 
            'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=150&q=80', 
            '4.6k', 
            'connected'
        );

    -- 4. POST 1: FEED - PUBLICADO (Distribuído no Instagram e na Página Studio Bella)
    INSERT INTO public.posts (
        id, user_id, title, type, caption, status, scheduled_at, published_at, tags, likes_count, comments_count
    ) VALUES (
        post_feed_id,
        target_user_id,
        'Novo Tratamento de Hidratação Profunda no Studio Bella',
        'feed',
        'Cabelos saudáveis e com brilho espelhado! Conheça nosso novo protocolo de nutrição e agende seu horário pelo link da bio. ✨💆‍♀️ #cabelos #beleza #salaodebeleza',
        'published',
        NOW() - INTERVAL '2 days',
        NOW() - INTERVAL '2 days',
        ARRAY['BELEZA', 'CUIDADOS', 'FEED'],
        532,
        48
    );

    INSERT INTO public.post_media (
        post_id, user_id, media_type, storage_path, public_url, file_name, file_size, sort_order
    ) VALUES (
        post_feed_id,
        target_user_id,
        'image',
        target_user_id || '/posts/' || post_feed_id || '/hidratacao_studio.jpg',
        'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1000&q=80',
        'hidratacao_studio.jpg',
        2800000,
        0
    );

    INSERT INTO public.post_publications (post_id, social_account_id, status, platform_post_id, published_at)
    VALUES 
        (post_feed_id, ig_bella_id, 'published', 'ig_media_77192834', NOW() - INTERVAL '2 days'),
        (post_feed_id, fb_bella_id, 'published', 'fb_page_post_9928172', NOW() - INTERVAL '2 days');

    -- 5. POST 2: REEL - AGENDADO (Para Instagram @studio_bella)
    INSERT INTO public.posts (
        id, user_id, title, type, caption, status, scheduled_at, tags, likes_count, comments_count
    ) VALUES (
        post_reel_id,
        target_user_id,
        'Antes x Depois: Transformação Loiro Perolado',
        'reel',
        'Do castanho iluminado ao loiro dos sonhos em 4 horas! O que acharam dessa transformação? Comente sua nota de 1 a 10! 👇💇‍♀️ #reels #loirodossonhos #hairtransformation',
        'scheduled',
        NOW() + INTERVAL '1 day' + INTERVAL '3 hours',
        ARRAY['TRANSFORMAÇÃO', 'REEL', 'CABELOS'],
        0,
        0
    );

    INSERT INTO public.post_media (
        post_id, user_id, media_type, storage_path, public_url, file_name, file_size, sort_order
    ) VALUES (
        post_reel_id,
        target_user_id,
        'video',
        target_user_id || '/posts/' || post_reel_id || '/transformacao_loiro.mp4',
        'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1000&q=80',
        'transformacao_loiro.mp4',
        14500000,
        0
    );

    INSERT INTO public.post_publications (post_id, social_account_id, status)
    VALUES (post_reel_id, ig_bella_id, 'pending');

    -- 6. POST 3: CARROSSEL - RASCUNHO (Dicas de Cronograma Capilar)
    INSERT INTO public.posts (
        id, user_id, title, type, caption, status, scheduled_at, tags
    ) VALUES (
        post_carousel_id,
        target_user_id,
        'Passo a Passo do Cronograma Capilar Caseiro',
        'carousel',
        'Descubra qual etapa seu cabelo mais precisa: Hidratação, Nutrição ou Reconstrução? Salve este post para consultar depois! 📌🧴',
        'draft',
        NULL,
        ARRAY['DICAS', 'CARROSSEL', 'RASCUNHO']
    );

    INSERT INTO public.post_media (
        post_id, user_id, media_type, storage_path, public_url, file_name, file_size, sort_order
    ) VALUES 
        (post_carousel_id, target_user_id, 'image', target_user_id || '/posts/' || post_carousel_id || '/slide1.png', 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80', 'slide1.png', 1900000, 0),
        (post_carousel_id, target_user_id, 'image', target_user_id || '/posts/' || post_carousel_id || '/slide2.png', 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1000&q=80', 'slide2.png', 2100000, 1);

    INSERT INTO public.post_publications (post_id, social_account_id, status)
    VALUES 
        (post_carousel_id, ig_bella_id, 'pending'),
        (post_carousel_id, fb_bella_id, 'pending');

    -- 7. POST 4: STORY - PARCIAL (Publicado na Página Salão da Maria, pendente no IG)
    INSERT INTO public.posts (
        id, user_id, title, type, caption, status, scheduled_at, tags
    ) VALUES (
        post_story_id,
        target_user_id,
        'Horários Livres para Sexta-feira!',
        'story',
        'Últimos 3 horários disponíveis para escova e manicure nesta sexta! Chame no direct ou WhatsApp para reservar! 💅⚡',
        'partial',
        NOW() - INTERVAL '1 hour',
        ARRAY['STORY', 'AGENDA']
    );

    INSERT INTO public.post_media (
        post_id, user_id, media_type, storage_path, public_url, file_name, file_size, sort_order
    ) VALUES (
        post_story_id,
        target_user_id,
        'image',
        target_user_id || '/posts/' || post_story_id || '/story_agenda.jpg',
        'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1000&q=80',
        'story_agenda.jpg',
        1800000,
        0
    );

    INSERT INTO public.post_publications (post_id, social_account_id, status, platform_post_id, published_at)
    VALUES 
        (post_story_id, fb_maria_id, 'published', 'fb_story_8819230', NOW() - INTERVAL '1 hour'),
        (post_story_id, ig_bella_id, 'failed', NULL, NULL);

    -- 8. POST 5: FEED - FALHOU (Com mensagem de erro clara)
    INSERT INTO public.posts (
        id, user_id, title, type, caption, status, scheduled_at, error_message, tags
    ) VALUES (
        post_failed_id,
        target_user_id,
        'Campanha Especial Dia das Mães',
        'feed',
        'Surpreenda quem sempre cuidou de você com um dia de SPA exclusivo no Studio Bella. Pacotes com 20% OFF durante toda a semana! 🎁💐',
        'failed',
        NOW() - INTERVAL '4 hours',
        'Erro de autenticação na API do destino: o token de acesso expirou ou precisa de renovação de permissões.',
        ARRAY['CAMPANHA', 'ERRO']
    );

    INSERT INTO public.post_media (
        post_id, user_id, media_type, storage_path, public_url, file_name, file_size, sort_order
    ) VALUES (
        post_failed_id,
        target_user_id,
        'image',
        target_user_id || '/posts/' || post_failed_id || '/campanha_spa.jpg',
        'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1000&q=80',
        'campanha_spa.jpg',
        2200000,
        0
    );

    INSERT INTO public.post_publications (post_id, social_account_id, status, error_message, attempts, last_attempt_at)
    VALUES 
        (post_failed_id, fb_bella_id, 'failed', 'Token de acesso inválido ou expirado (Error Code 190)', 3, NOW() - INTERVAL '4 hours');

    RAISE NOTICE '--- SEED CONCLUÍDO COM SUCESSO ---';
    RAISE NOTICE 'Contas criadas: Instagram (@studio_bella), FB Page (Studio Bella), FB Page (Salão da Maria)';
    RAISE NOTICE 'Posts criados: Feed (published), Reel (scheduled), Carousel (draft), Story (partial), Feed (failed)';
END $$;
