import express from 'express';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const PORT = process.env.PORT || 4000;
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '';
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const META_APP_ID = process.env.META_APP_ID || '';
const META_APP_SECRET = process.env.META_APP_SECRET || '';
const APP_URL = process.env.APP_URL || 'http://localhost:3000';
const GRAPH_VERSION = 'v21.0';
const GRAPH_BASE = `https://graph.facebook.com/${GRAPH_VERSION}`;

const app = express();
app.use(express.json());

let admin = null;
function getAdmin() {
  if (!admin) {
    if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
      throw new Error('Backend sem credenciais do Supabase. Preencha SUPABASE_SERVICE_ROLE_KEY no .env.');
    }
    admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return admin;
}

const inFlight = new Set();

async function requireUser(req, res) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) {
    res.status(401).json({ error: 'Token de autenticação ausente.' });
    return null;
  }
  const { data, error } = await getAdmin().auth.getUser(token);
  if (error || !data.user) {
    res.status(401).json({ error: 'Sessão inválida ou expirada.' });
    return null;
  }
  return data.user;
}

async function metaRequest(path, params) {
  const url = new URL(`${GRAPH_BASE}/${path}`);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const res = await fetch(url.toString());
  const json = await res.json();
  if (json.error) {
    throw new Error(json.error.message || 'Erro na Graph API da Meta');
  }
  return json;
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    metaConfigured: Boolean(META_APP_ID && META_APP_SECRET),
    supabaseConfigured: Boolean(SUPABASE_URL && SERVICE_ROLE_KEY),
    time: new Date().toISOString(),
  });
});

app.get('/api/meta/config', (_req, res) => {
  res.json({
    enabled: Boolean(META_APP_ID && META_APP_SECRET),
    appId: META_APP_ID,
    redirectUri: `${APP_URL}/oauth/callback`,
    graphVersion: GRAPH_VERSION,
  });
});

async function exchangeCodeAndUpsert(userId, code, redirectUri) {
  if (!META_APP_ID || !META_APP_SECRET) {
    throw new Error('Meta App não configurado no servidor (META_APP_ID/META_APP_SECRET).');
  }

  const shortToken = await metaRequest('oauth/access_token', {
    client_id: META_APP_ID,
    client_secret: META_APP_SECRET,
    redirect_uri: redirectUri,
    code,
  });

  const longToken = await metaRequest('oauth/access_token', {
    grant_type: 'fb_exchange_token',
    client_id: META_APP_ID,
    client_secret: META_APP_SECRET,
    fb_exchange_token: shortToken.access_token,
  });

  const accessToken = longToken.access_token;
  const expiresAt = longToken.expires_in
    ? new Date(Date.now() + longToken.expires_in * 1000).toISOString()
    : null;

  const me = await metaRequest('me', {
    fields: 'id,name,username,instagram_business_account{id,username,followers_count,profile_picture_url,account_type,category_name}',
    access_token: accessToken,
  });

  const results = [];

  if (me.instagram_business_account) {
    const ig = me.instagram_business_account;
    const { data: account, error } = await getAdmin()
      .from('social_accounts')
      .upsert(
        {
          user_id: userId,
          platform: 'instagram',
          platform_account_id: ig.id,
          account_name: ig.username || me.name,
          username: ig.username || null,
          account_type: ig.account_type || 'BUSINESS',
          profile_picture_url: ig.profile_picture_url || null,
          followers_count: ig.followers_count != null ? String(ig.followers_count) : null,
          category: ig.category_name || null,
          access_token: accessToken,
          token_expires_at: expiresAt,
          status: 'connected',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,platform,platform_account_id' }
      )
      .select('id,platform,platform_account_id,account_name,username,account_type,profile_picture_url,followers_count,status');
    if (error) throw new Error(error.message);
    results.push(account[0]);
  }

  const pages = await metaRequest('me/accounts', {
    fields: 'id,name,username,category,access_token,instagram_business_account{id},picture{url},followers_count',
    access_token: accessToken,
  });

  for (const page of pages.data || []) {
    const { data: account, error } = await getAdmin()
      .from('social_accounts')
      .upsert(
        {
          user_id: userId,
          platform: 'facebook_page',
          platform_account_id: page.id,
          account_name: page.name,
          username: page.username || null,
          account_type: 'page',
          profile_picture_url: page.picture?.data?.url || null,
          followers_count: page.followers_count != null ? String(page.followers_count) : null,
          category: page.category || null,
          access_token: page.access_token || accessToken,
          token_expires_at: expiresAt,
          status: 'connected',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,platform,platform_account_id' }
      )
      .select('id,platform,platform_account_id,account_name,username,account_type,profile_picture_url,followers_count,status');
    if (error) throw new Error(error.message);
    results.push(account[0]);
  }

  if (results.length === 0) {
    throw new Error('Nenhuma Página ou conta de Instagram encontrada para este usuário da Meta.');
  }

  return results;
}

const OAUTH_RESULT_HTML = (ok, message) => `<!doctype html>
<html lang="pt-BR">
<head><meta charset="utf-8"><title>Lumina - Conexão Meta</title></head>
<body style="font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#f1f5f9;">
  <div style="text-align:center;padding:32px;background:#fff;border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.08);">
    <h2 style="margin:0 0 8px;color:${ok ? '#059669' : '#dc2626'};font-size:18px;">${ok ? 'Conexão concluída!' : 'Falha na conexão'}</h2>
    <p style="margin:0;color:#475569;font-size:14px;">${message || ''}</p>
    <p style="margin:16px 0 0;color:#94a3b8;font-size:12px;">Você já pode fechar esta janela.</p>
  </div>
  <script>
    if (window.opener) {
      window.opener.postMessage({ type: 'lumina:meta-oauth', ok: ${ok}, error: ${ok ? 'null' : JSON.stringify(message || '')} }, '*');
    }
  </script>
</body>
</html>`;

app.post('/api/meta/oauth/callback', async (req, res) => {
  try {
    const user = await requireUser(req, res);
    if (!user) return;

    const { code, redirectUri } = req.body;
    if (!code || !redirectUri) {
      return res.status(400).json({ error: 'Parâmetros code e redirectUri são obrigatórios.' });
    }

    const accounts = await exchangeCodeAndUpsert(user.id, code, redirectUri);
    res.json({ accounts });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/oauth/callback', async (req, res) => {
  const { code, state } = req.query;
  if (!code || !state) {
    return res.status(400).send(OAUTH_RESULT_HTML(false, 'Parâmetros de autorização ausentes.'));
  }

  try {
    const { data: user, error } = await getAdmin().auth.getUser(state);
    if (error || !user.user) {
      return res.status(401).send(OAUTH_RESULT_HTML(false, 'Sessão inválida ou expirada. Tente conectar novamente.'));
    }
    await exchangeCodeAndUpsert(user.user.id, code, `${APP_URL}/oauth/callback`);
    res.send(OAUTH_RESULT_HTML(true, 'Suas páginas e contas foram conectadas.'));
  } catch (err) {
    res.status(400).send(OAUTH_RESULT_HTML(false, err.message));
  }
});

app.get('/api/meta/accounts', async (req, res) => {
  try {
    const user = await requireUser(req, res);
    if (!user) return;

    const { data, error } = await getAdmin()
      .from('social_accounts')
      .select('id,platform,platform_account_id,account_name,username,account_type,profile_picture_url,followers_count,category,status,token_expires_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true });

    if (error) throw new Error(error.message);
    res.json({ accounts: data });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/meta/accounts/:id/refresh', async (req, res) => {
  try {
    const user = await requireUser(req, res);
    if (!user) return;

    const { data: account, error: fetchError } = await getAdmin()
      .from('social_accounts')
      .select('id,platform,access_token,token_expires_at')
      .eq('id', req.params.id)
      .eq('user_id', user.id)
      .single();
    if (fetchError || !account) {
      return res.status(404).json({ error: 'Conta não encontrada.' });
    }
    if (!account.access_token) {
      return res.status(400).json({ error: 'Conta sem token para renovar; reconecte.' });
    }

    const refreshed = await metaRequest('oauth/access_token', {
      grant_type: 'fb_exchange_token',
      client_id: META_APP_ID,
      client_secret: META_APP_SECRET,
      fb_exchange_token: account.access_token,
    });

    const expiresAt = refreshed.expires_in
      ? new Date(Date.now() + refreshed.expires_in * 1000).toISOString()
      : null;

    const { error } = await getAdmin()
      .from('social_accounts')
      .update({ access_token: refreshed.access_token, token_expires_at: expiresAt, status: 'connected', updated_at: new Date().toISOString() })
      .eq('id', account.id);

    if (error) throw new Error(error.message);
    res.json({ ok: true, tokenExpiresAt: expiresAt });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

async function publishToInstagram(account, post, media) {
  const caption = post.caption || '';

  if (post.type === 'reel') {
    const video = media.find((m) => m.media_type === 'video') || media[0];
    if (!video?.public_url) throw new Error('Vídeo sem URL pública para publicação de Reel.');
    const container = await metaRequest(`${account.platform_account_id}/media`, {
      media_type: 'REELS',
      video_url: video.public_url,
      caption,
      share_to_feed: 'true',
      access_token: account.access_token,
    });
    const published = await metaRequest(`${account.platform_account_id}/media_publish`, {
      creation_id: container.id,
      access_token: account.access_token,
    });
    return published.id;
  }

  if (post.type === 'carousel') {
    const children = [];
    for (const m of media) {
      if (!m.public_url) continue;
      const child = await metaRequest(`${account.platform_account_id}/media`, {
        image_url: m.public_url,
        access_token: account.access_token,
      });
      children.push(child.id);
    }
    if (children.length === 0) throw new Error('Nenhuma imagem com URL pública para o carrossel.');
    const container = await metaRequest(`${account.platform_account_id}/media`, {
      media_type: 'CAROUSEL',
      children: children.join(','),
      caption,
      access_token: account.access_token,
    });
    const published = await metaRequest(`${account.platform_account_id}/media_publish`, {
      creation_id: container.id,
      access_token: account.access_token,
    });
    return published.id;
  }

  const image = media.find((m) => m.media_type !== 'video') || media[0];
  if (!image?.public_url) throw new Error('Imagem sem URL pública para publicação.');
  const container = await metaRequest(`${account.platform_account_id}/media`, {
    image_url: image.public_url,
    caption,
    access_token: account.access_token,
  });
  const published = await metaRequest(`${account.platform_account_id}/media_publish`, {
    creation_id: container.id,
    access_token: account.access_token,
  });
  return published.id;
}

async function publishToFacebookPage(account, post, media) {
  const video = media.find((m) => m.media_type === 'video');
  if (video?.public_url) {
    const published = await metaRequest(`${account.platform_account_id}/videos`, {
      file_url: video.public_url,
      description: post.caption || '',
      access_token: account.access_token,
    });
    return published.id;
  }
  const image = media[0];
  if (image?.public_url) {
    const published = await metaRequest(`${account.platform_account_id}/photos`, {
      url: image.public_url,
      caption: post.caption || '',
      access_token: account.access_token,
    });
    return published.id;
  }
  const published = await metaRequest(`${account.platform_account_id}/feed`, {
    message: post.caption || '',
    access_token: account.access_token,
  });
  return published.id;
}

async function publishPublication(publicationId) {
  if (inFlight.has(publicationId)) return;
  inFlight.add(publicationId);

  try {
    const { data: publication, error } = await getAdmin()
      .from('post_publications')
      .select('id,status,attempts,post_id,social_accounts(id,platform,access_token,status,token_expires_at),posts(id,status,caption,type,timezone,post_media(media_type,public_url))')
      .eq('id', publicationId)
      .single();

    if (error || !publication) return;
    if (publication.status === 'published' || publication.status === 'publishing') return;

    const account = publication.social_accounts;
    const post = publication.posts;
if (!account?.access_token || account.status !== 'connected') {
      await getAdmin()
        .from('post_publications')
        .update({ status: 'failed', error_message: 'Conta sem token válido. Reconecte a conta.', attempts: (publication.attempts || 0) + 1, last_attempt_at: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq('id', publicationId);
      await syncPostStatus(post.id);
      return;
    }

    await getAdmin()
      .from('post_publications')
      .update({ status: 'publishing', attempts: (publication.attempts || 0) + 1, last_attempt_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq('id', publicationId);

    let platformPostId;
    if (account.platform === 'instagram') {
      platformPostId = await publishToInstagram(account, post, post.post_media);
    } else {
      platformPostId = await publishToFacebookPage(account, post, post.post_media);
    }

    await getAdmin()
      .from('post_publications')
      .update({ status: 'published', platform_post_id: platformPostId, published_at: new Date().toISOString(), error_message: null, updated_at: new Date().toISOString() })
      .eq('id', publicationId);

    await syncPostStatus(post.id);
  } catch (err) {
    await getAdmin()
      .from('post_publications')
      .update({ status: 'failed', error_message: err.message?.slice(0, 500) || 'Erro desconhecido', updated_at: new Date().toISOString() })
      .eq('id', publicationId);
    const { data: publication } = await getAdmin().from('post_publications').select('post_id').eq('id', publicationId).single();
    if (publication) await syncPostStatus(publication.post_id);
  } finally {
    inFlight.delete(publicationId);
  }
}

async function syncPostStatus(postId) {
  const { data: publications } = await getAdmin()
    .from('post_publications')
    .select('status')
    .eq('post_id', postId);

  if (!publications) return;
  const failed = publications.filter((p) => p.status === 'failed');
  const published = publications.filter((p) => p.status === 'published');

  if (published.length === publications.length && publications.length > 0) {
    await getAdmin().from('posts').update({ status: 'published', updated_at: new Date().toISOString() }).eq('id', postId);
  } else if (failed.length > 0) {
    await getAdmin().from('posts').update({ status: failed.length === publications.length ? 'failed' : 'partial', updated_at: new Date().toISOString() }).eq('id', postId);
  }
}

app.post('/api/publish/:publicationId', async (req, res) => {
  try {
    const user = await requireUser(req, res);
    if (!user) return;

    const { data: publication, error } = await getAdmin()
      .from('post_publications')
      .select('id,posts(user_id,status)')
      .eq('id', req.params.id || req.params.publicationId)
      .single();

    if (error || !publication || publication.posts?.user_id !== user.id) {
      return res.status(404).json({ error: 'Publicação não encontrada.' });
    }

    await publishPublication(publication.id);
    const { data: updated } = await getAdmin().from('post_publications').select('status,error_message,published_at,platform_post_id').eq('id', publication.id).single();
    res.json({ ok: updated?.status === 'published', publication: updated });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

async function checkDuePosts() {
  const now = new Date().toISOString();
  const { data: posts, error } = await getAdmin()
    .from('posts')
    .select('id,status,scheduled_at')
    .eq('status', 'scheduled')
    .lte('scheduled_at', now)
    .limit(20);

  if (error) {
    console.error('[scheduler]', error.message);
    return;
  }

  for (const post of posts || []) {
    const { data: publications } = await getAdmin()
      .from('post_publications')
      .select('id,status')
      .eq('post_id', post.id)
      .eq('status', 'pending');

    for (const pub of publications || []) {
      await publishPublication(pub.id);
    }
  }
}

setInterval(() => {
  checkDuePosts().catch((err) => console.error('[scheduler]', err.message));
}, 60000);

checkDuePosts().catch((err) => console.error('[scheduler]', err.message));

app.listen(PORT, () => {
  console.log(`Lumina backend rodando em http://localhost:${PORT}`);
  console.log(`Meta configurada: ${Boolean(META_APP_ID && META_APP_SECRET)} | Supabase service role: ${Boolean(SUPABASE_URL && SERVICE_ROLE_KEY)}`);
});



