# Droplet KB

Droplet AI 内部知识库。文档管理 + RAG 问答 + 多语言。

## Stack

- **Frontend**: Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 4
- **UI**: shadcn/ui (base-nova preset) + lucide-react
- **Backend**: Supabase (Postgres + Auth + Storage)
- **AI**: MiniMax M3 (chat/translation) + OpenAI text-embedding-3-small (RAG embedding)
- **i18n**: next-intl (zh / en) — Round 4
- **Hosting**: Vercel

## Setup

### 1. Provision Supabase

1. Create a new Supabase project
2. Run `supabase/migrations/0001_initial_schema.sql` in the SQL editor
3. Enable Google OAuth in Auth → Providers
4. Copy URL + anon key + service role key

### 2. Local development

```bash
cp .env.example .env.local
# Fill in:
#   NEXT_PUBLIC_SUPABASE_URL
#   NEXT_PUBLIC_SUPABASE_ANON_KEY
#   SUPABASE_SERVICE_ROLE_KEY
#   CONFIG_ENCRYPTION_KEY (generate: openssl rand -hex 32)
#   ADMIN_EMAILS (already prefilled)
#   OPENAI_API_KEY (or set in /admin/settings after first login)
#   MINIMAX_API_KEY (or set in /admin/settings after first login)

pnpm install
pnpm dev
```

Open http://localhost:3000

### 3. First admin login

1. Sign in with one of the three admin emails (nathan.cao / yibo.wang / operation @dropletai.services)
2. Go to `/admin/settings`
3. Set OpenAI + minimax API keys (test connection to verify)

## Scripts

- `pnpm dev` — dev server
- `pnpm build` — production build
- `pnpm start` — production server
- `pnpm lint` — ESLint

## Project structure

See `AGENTS.md` for the full layout.
