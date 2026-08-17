# Documentação da Infraestrutura do Banco de Dados (Supabase & PostgreSQL)

Esta documentação detalha a arquitetura do banco de dados, políticas de segurança Row Level Security (RLS), configuração do Supabase Storage, integridade referencial, triggers e procedimentos para a plataforma SaaS de agendamento de posts.

---

## 1. Visão Geral da Arquitetura

O banco de dados foi projetado para suportar **múltiplos usuários (Multi-Tenancy)** de forma estritamente isolada e segura. A autenticação é gerenciada nativamente pelo **Supabase Auth (`auth.users`)**, e o `auth.uid()` atua como a âncora de segurança para todas as tabelas.

### Diagrama de Relacionamento Entidade-Relacionamento (ER)

```text
auth.users (Supabase Auth)
    │ 1:1
    ▼
public.profiles
    │
    ├── 1:1 ────► public.user_settings
    │
    ├── 1:N ────► public.social_accounts (Destinos: instagram, facebook_page)
    │                 ▲
    │                 │ (ON DELETE SET NULL - Preserva histórico)
    └── 1:N ────► public.posts
                      │
                      ├── 1:N ────► public.post_media (Mídias no bucket 'media')
                      │
                      └── 1:N ────► public.post_publications (Tracking por destino)
```

---

## 2. Dicionário de Tabelas e Schemas

### 2.1 `public.profiles`
Armazena o perfil do usuário sincronizado com `auth.users`.
- `id` (UUID, PK): Chave estrangeira direta para `auth.users(id) ON DELETE CASCADE`.
- `name` (TEXT): Nome de exibição do usuário.
- `avatar_url` (TEXT): URL do avatar.
- `email` (TEXT): Email sincronizado com `auth.users`.
- `company` (TEXT): Nome da empresa/agência.
- `timezone` (TEXT, NOT NULL, DEFAULT `'America/Sao_Paulo'`): Fuso horário do usuário.
- `date_format` (TEXT, NOT NULL, DEFAULT `'DD/MM/AAAA'`): Formato de exibição de data.
- `notify_status` (BOOLEAN, DEFAULT `true`): Notificações de publicação.
- `weekly_summary` (BOOLEAN, DEFAULT `true`): Relatório semanal.
- `is_pro` (BOOLEAN, DEFAULT `false`): Status do plano.
- `stripe_customer_id` (TEXT): ID do cliente no gateway de pagamento.
- `created_at` / `updated_at` (TIMESTAMPTZ).

### 2.2 `public.user_settings`
Configurações e preferências do usuário (relação estrita 1:1).
- `id` (UUID, PK, DEFAULT `gen_random_uuid()`).
- `user_id` (UUID, NOT NULL, UNIQUE, FK `profiles(id) ON DELETE CASCADE`).
- `timezone` (TEXT, NOT NULL, DEFAULT `'America/Sao_Paulo'`).
- `notifications_enabled` (BOOLEAN, NOT NULL, DEFAULT `true`).
- `weekly_summary` (BOOLEAN, NOT NULL, DEFAULT `true`).
- `date_format` (TEXT, NOT NULL, DEFAULT `'DD/MM/AAAA'`).
- `created_at` / `updated_at` (TIMESTAMPTZ).

### 2.3 `public.social_accounts`
Destinos de publicação conectados (Contas Profissionais do Instagram ou Páginas do Facebook).
- `id` (UUID, PK, DEFAULT `gen_random_uuid()`).
- `user_id` (UUID, NOT NULL, FK `profiles(id) ON DELETE CASCADE`).
- `platform` (TEXT, NOT NULL): `'instagram'` ou `'facebook_page'`.
- `platform_account_id` (TEXT, NOT NULL): ID da Página no Facebook ou ID da conta comercial no Instagram.
- `account_name` (TEXT, NOT NULL): Nome da Página ou Conta.
- `username` (TEXT): Handle (ex: `@studio_bella`).
- `account_type` (TEXT): Ex: `'Página do Facebook'`, `'Conta Profissional'`.
- `profile_picture_url` (TEXT): Imagem da conta.
- `followers_count` (TEXT): Contagem de seguidores formatada.
- `category` (TEXT): Categoria da Página / Negócio.
- `access_token` (TEXT): Token de acesso sensível para autenticação com a Graph API da Meta.
- `token_expires_at` (TIMESTAMPTZ): Data de expiração do token de longa duração.
- `status` (TEXT, NOT NULL, DEFAULT `'connected'`): `'connected'`, `'disconnected'`, `'expired'`, `'error'`.
- `created_at` / `updated_at` (TIMESTAMPTZ).

**Constraints:**
- `social_accounts_platform_check`: `platform IN ('instagram', 'facebook_page')`
- `social_accounts_status_check`: `status IN ('connected', 'disconnected', 'expired', 'error')`
- `social_accounts_user_platform_account_unique`: `UNIQUE (user_id, platform, platform_account_id)`

### 2.4 `public.posts`
Publicação central criada pelo usuário.
- `id` (UUID, PK, DEFAULT `gen_random_uuid()`).
- `user_id` (UUID, NOT NULL, FK `profiles(id) ON DELETE CASCADE`).
- `title` (TEXT): Título ou resumo do post.
- `type` (TEXT, NOT NULL): `'feed'`, `'carousel'`, `'reel'`, `'story'`.
- `caption` (TEXT): Texto e legenda com hashtags.
- `status` (TEXT, NOT NULL, DEFAULT `'draft'`): `'draft'`, `'scheduled'`, `'published'`, `'partial'`, `'failed'`, `'cancelled'`.
- `scheduled_at` (TIMESTAMPTZ): Data e horário programados para envio.
- `timezone` (TEXT, NOT NULL, DEFAULT `'America/Sao_Paulo'`).
- `published_at` (TIMESTAMPTZ): Data e horário em que foi publicado com sucesso.
- `tags` (TEXT[], DEFAULT `'{}'`).
- `likes_count` / `comments_count` (INTEGER, DEFAULT `0`).
- `error_message` (TEXT): Mensagem de erro caso o disparo falhe.
- `created_at` / `updated_at` (TIMESTAMPTZ).

**Constraints:**
- `posts_type_check`: `type IN ('feed', 'carousel', 'reel', 'story')`
- `posts_status_check`: `status IN ('draft', 'scheduled', 'published', 'partial', 'failed', 'cancelled')`
- `posts_scheduled_check`: `((status != 'scheduled') OR (scheduled_at IS NOT NULL))`
- `posts_published_check`: `((status != 'published') OR (published_at IS NOT NULL OR scheduled_at IS NOT NULL))`

### 2.5 `public.post_media`
Arquivos de imagem e vídeo anexados à publicação.
- `id` (UUID, PK, DEFAULT `gen_random_uuid()`).
- `post_id` (UUID, NOT NULL, FK `posts(id) ON DELETE CASCADE`).
- `user_id` (UUID, NOT NULL, FK `profiles(id) ON DELETE CASCADE`).
- `media_type` (TEXT, NOT NULL): `'image'` ou `'video'`.
- `storage_path` (TEXT, NOT NULL): Caminho no bucket privado `media` (ex: `{user_id}/posts/{post_id}/{filename}`).
- `public_url` (TEXT): URL de exibição (ou Signed URL gerada pelo servidor).
- `file_name` (TEXT): Nome original do arquivo.
- `mime_type` (TEXT): MIME Type (ex: `image/jpeg`, `video/mp4`).
- `file_size` (BIGINT): Tamanho em bytes.
- `sort_order` (INTEGER, NOT NULL, DEFAULT `0`): Ordem nos carrosséis.
- `width` / `height` (INTEGER).
- `duration_seconds` (NUMERIC): Duração do vídeo/reel.
- `created_at` (TIMESTAMPTZ).

**Constraints:**
- `post_media_type_check`: `media_type IN ('image', 'video')`
- `post_media_sort_order_check`: `sort_order >= 0`
- `post_media_file_size_check`: `file_size IS NULL OR file_size >= 0`

### 2.6 `public.post_publications`
Representa a tentativa e o status individual de envio para cada destino conectado.
- `id` (UUID, PK, DEFAULT `gen_random_uuid()`).
- `post_id` (UUID, NOT NULL, FK `posts(id) ON DELETE CASCADE`).
- `social_account_id` (UUID, FK `social_accounts(id) ON DELETE SET NULL`): Destino conectado.
- `status` (TEXT, NOT NULL, DEFAULT `'pending'`): `'pending'`, `'publishing'`, `'published'`, `'failed'`.
- `platform_post_id` (TEXT): ID retornado pela API da Meta após a publicação.
- `published_at` (TIMESTAMPTZ): Timestamp do envio no destino.
- `error_message` (TEXT): Detalhes da falha caso ocorra.
- `attempts` (INTEGER, NOT NULL, DEFAULT `0`): Contador de tentativas.
- `last_attempt_at` (TIMESTAMPTZ): Data da última tentativa de envio.
- `created_at` / `updated_at` (TIMESTAMPTZ).

**Constraints:**
- `post_publications_status_check`: `status IN ('pending', 'publishing', 'published', 'failed')`
- `post_publications_attempts_check`: `attempts >= 0`

---

## 3. Row Level Security (RLS) & Políticas Anti-IDOR

100% das tabelas possuem Row Level Security ativo (`ENABLE ROW LEVEL SECURITY`). Nenhum dado de outro usuário pode ser lido, inserido, atualizado ou excluído.

| Tabela | Operação | Regra de Política RLS |
| :--- | :--- | :--- |
| `profiles` | SELECT, UPDATE, INSERT | `auth.uid() = id` |
| `user_settings` | ALL | `auth.uid() = user_id` |
| `social_accounts` | ALL | `auth.uid() = user_id` |
| `posts` | ALL | `auth.uid() = user_id` |
| `post_media` | SELECT, INSERT, UPDATE, DELETE | `auth.uid() = user_id` (e verificação cruzada com `posts.user_id`) |
| `post_publications` | ALL | `post_id IN (SELECT id FROM public.posts WHERE user_id = auth.uid())` |

---

## 4. Supabase Storage (Bucket Privado `media`)

- **Visibilidade**: **PRIVADO** (`public = false`). Arquivos de usuários não são acessíveis publicamente sem autorização.
- **Convenção de Caminho**:
  ```text
  media/{user_id}/posts/{post_id}/{unique_prefix}_{file_name}
  ```
- **Políticas de Storage em `storage.objects`**:
  - `storage_media_insert_own`: Permite upload apenas se `(storage.foldername(name))[1] = auth.uid()::text`.
  - `storage_media_select_own`: Permite leitura apenas se o path pertencer ao `auth.uid()`.
  - `storage_media_update_own`: Permite alteração apenas pelo dono do arquivo.
  - `storage_media_delete_own`: Permite exclusão apenas pelo dono do arquivo.

---

## 5. Triggers e Funções do PostgreSQL

1. **`handle_updated_at()`**:
   - Atualiza automaticamente a coluna `updated_at = NOW()` em `profiles`, `user_settings`, `social_accounts`, `posts` e `post_publications`.
2. **`handle_new_user()`**:
   - Disparado após `INSERT` em `auth.users`. Cria de forma atômica e segura os registros iniciais em `public.profiles` e `public.user_settings`.
3. **`validate_post_publication_ownership()`**:
   - Trigger `BEFORE INSERT OR UPDATE` em `post_publications`.
   - Impede ataques de **Insecure Direct Object Reference (IDOR)** ao validar que o dono do post (`posts.user_id`) é estritamente o mesmo dono da conta social vinculada (`social_accounts.user_id`).

---

## 6. Decisões de Segurança & Boas Práticas

1. **Preservação de Histórico (`ON DELETE SET NULL`)**:
   - Ao desconectar ou remover uma Página do Facebook ou Conta do Instagram em `social_accounts`, os posts e publicações históricas não são destruídos. A FK `post_publications.social_account_id` é ajustada para `NULL`, preservando métricas e histórico.
2. **Desconexão Lógica (`status = 'disconnected'`)**:
   - A desconexão preferencial altera o status para `'disconnected'` em vez de deletar a linha do banco.
3. **Proteção de Tokens Sensíveis (`access_token`)**:
   - O client **nunca** possui privilégio sobre a coluna `access_token` (SELECT/INSERT/UPDATE revogados para `anon` e `authenticated` na migration 012).
   - A view `social_accounts_safe` é a única fonte de leitura segura das contas e **não contém** a coluna de token.
   - A view é criada com **`security_invoker = true`**, ou seja, executa como o chamador e o RLS da tabela é aplicado — cada usuário enxerga apenas as PRÓPRIAS contas (sem risco de vazamento cross-user).
   - O frontend consulta exclusivamente a view (`social_accounts_safe`) e utiliza listas explícitas de colunas nos joins aninhados.
   - Tokens nunca devem trafegar em respostas públicas, logs ou localStorage. Operações com tokens serão feitas **server-side** (service_role ou funções `SECURITY DEFINER`) na etapa Meta API.
4. **Proteção contra Mass Assignment**:
   - Campos de controle do servidor são protegidos por políticas RLS (`user_id` sempre deve ser `auth.uid()`) **e** por privilégios de coluna revogados na migration 012:

   | Tabela | Colunas revogadas (UPDATE) para `anon`/`authenticated` |
   | :--- | :--- |
   | `profiles` | `stripe_customer_id`, `created_at` |
   | `social_accounts` | `user_id`, `platform_account_id`, `token_expires_at`, `created_at`, e `access_token` (também SELECT/INSERT) |
   | `posts` | `user_id`, `created_at` |
   | `post_media` | `user_id`, `post_id`, `created_at` |
   | `post_publications` | `created_at`, `attempts`, `last_attempt_at` |

   > **`posts.published_at`**: permanece atualizável pelo client enquanto existe a simulação de publicação no frontend; na etapa Meta API passará a ser controlado exclusivamente pelo servidor (endpoint de publicação).

5. **Funções `SECURITY DEFINER` com `SET search_path = ''`** (migration 012):
   - `handle_new_user` e `validate_post_publication_ownership` são funções `SECURITY DEFINER` (executam como dono, contornando RLS). Para prevenir *search_path hijacking*, todas as referências internas são totalmente qualificadas (`public.*`) e o `search_path` é fixado em vazio.

6. **Decisão `security_invoker = true` na view `social_accounts_safe`**:
   - Sem esta opção, a view executaria como o dono (postgres), que **contorna o RLS** da tabela, vazando as contas sociais de todos os usuários. Com `security_invoker = true` (PostgreSQL 15+), o RLS é aplicado ao chamador.

---

## 7. Estrutura de Migrations

As migrations foram divididas em arquivos modulares na pasta `/supabase/migrations/`:
- `001_profiles.sql`
- `002_user_settings.sql`
- `003_social_accounts.sql`
- `004_posts.sql`
- `005_post_media.sql`
- `006_post_publications.sql`
- `007_indices.sql`
- `008_rls.sql`
- `009_storage.sql`
- `010_functions_triggers.sql`
- `011_views_security.sql`
- `012_security_hardening.sql`

O schema unificado também está disponível diretamente em `supabase-schema.sql` para execução direta no **Supabase SQL Editor**.

---

## 8. Como Executar e Testar

1. No painel do seu projeto no Supabase, abra o **SQL Editor**.
2. Cole e execute o conteúdo de `supabase-schema.sql` (execução limpa) **ou** aplique incrementalmente as migrations `001` → `012` em um projeto já existente.
3. Configure as variáveis de ambiente no `.env`:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. **Verificações pós-execução** (rodar no SQL Editor):

   ```sql
   -- 5.1 RLS ativo em todas as tabelas
   SELECT tablename FROM pg_tables
   WHERE schemaname = 'public'
     AND tablename IN ('profiles','user_settings','social_accounts','posts','post_media','post_publications')
     AND rowsecurity = true;

   -- 5.2 View com security_invoker (esperado: {security_invoker=true})
   SELECT c.relname, c.reloptions FROM pg_class c WHERE c.relname = 'social_accounts_safe';

   -- 5.3 access_token sem privilégios para anon/authenticated (esperado: 0 linhas para estas roles)
   SELECT privilege_type, column_name, grantee FROM information_schema.column_privileges
   WHERE table_name = 'social_accounts' AND column_name = 'access_token'
     AND grantee IN ('anon','authenticated');

   -- 5.4 Policies ativas por tabela
   SELECT tablename, policyname, cmd FROM pg_policies
   WHERE schemaname = 'public' ORDER BY tablename;

   -- 5.5 Constraints de integridade
   SELECT conrelid::regclass AS tabela, conname, contype
   FROM pg_constraint WHERE connamespace = 'public'::regnamespace ORDER BY tabela;
   ```

5. **Teste de isolamento multi-tenant (IDOR)**:
   - Crie **dois usuários** (A e B) no Supabase Auth.
   - Executando como A (cinto a sessão no app): tente `select` de um `posts.id`, `social_accounts.id`, `post_media.id`, `post_publications.id` ou `user_settings.user_id` do usuário B via API/PostgREST.
   - Resultado esperado: **0 linhas retornadas** (RLS bloqueia) ou **erro de permissão** (caso o ID nem exista para A).
   - Executando como A: tente inserir em `post_publications` um vínculo `post_id` do A com `social_account_id` do B: o banco deve rejeitar via política RLS e via trigger `validate_post_publication_ownership`.
   - Executando como A: tente ler `social_accounts.access_token` diretamente: deve ocorrer erro `permission denied for column access_token` (privilégio de coluna revogado).
   - **Desconexão vs exclusão**: desconectar uma conta (UPDATE `status='disconnected'`) deve preservar `post_publications` históricas; excluir a conta (`DELETE`) deve zerar `social_account_id` nas publicações históricas (`ON DELETE SET NULL`) sem apagá-las.

---

## 9. Próximos Passos (Meta API)

Com o banco de dados e a infraestrutura do Supabase 100% estruturados, a próxima etapa será:
- Criação dos endpoints server-side para Meta OAuth (Instagram Business Login & Facebook Pages Login).
- Obtenção e renovação de **Long-Lived Page Access Tokens**.
- Integração da Graph API para upload de mídias e publicação dos posts em `post_publications`.
