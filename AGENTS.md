# Droplet KB — AGENTS.md

Internal knowledge base for Droplet AI. Multi-tenant document management with RAG-powered Q&A, multi-language support, and Google Workspace SSO.

## Tech Stack

- **Frontend**: Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 4
- **UI**: shadcn/ui (base-nova preset) + lucide-react
- **Backend**: Supabase (Postgres + Auth + Storage + Edge Functions)
- **Auth**: Google OAuth (Google Workspace domain: `dropletai.services`) + admin email whitelist
- **AI**:
  - **LLM**: MiniMax M3 (`MiniMax-M3`) via `https://api.minimax.io/v1/chat/completions` — for chat answers, translations, document summarization
  - **Embedding**: OpenAI `text-embedding-3-small` (1536 dims) — for RAG vector search
- **Vector search**: Postgres `pgvector` (via Supabase)
- **Full-text search**: Postgres FTS with `tsvector`
- **i18n**: `next-intl` (zh / en)
- **Validation**: zod
- **Forms**: react-hook-form
- **Hosting**: Vercel

## Architecture

```
Next.js (Vercel)
  ↓ server actions / route handlers
Supabase
  ├─ Auth (Google OAuth, domain allowlist)
  ├─ Postgres (documents, categories, profiles, audit_logs, system_config)
  ├─ Storage (private bucket: documents/, signed URLs)
  └─ Edge Functions (document parsing, embedding, RAG retrieval)
                                    ↓
              OpenAI (embeddings) + MiniMax (LLM)
```

## Project Structure

```
droplet-kb/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (auth)/             # Auth-related pages
│   │   │   └── login/
│   │   ├── (main)/             # Authenticated app shell
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx        # Home / recent docs
│   │   │   ├── documents/      # Doc list, detail, upload
│   │   │   ├── categories/     # Category browsing
│   │   │   ├── search/         # Search results
│   │   │   ├── chat/           # RAG chat interface
│   │   │   └── admin/          # Admin-only
│   │   │       ├── settings/   # API key config
│   │   │       ├── users/      # User management
│   │   │       ├── categories/ # Category CRUD
│   │   │       └── audit/      # Audit logs
│   │   ├── api/                # Route handlers
│   │   ├── auth/               # OAuth callback
│   │   └── layout.tsx
│   ├── components/
│   │   ├── ui/                 # shadcn primitives
│   │   ├── auth/               # Login button, etc.
│   │   ├── documents/          # Doc list, card, viewer
│   │   ├── admin/              # Admin components
│   │   └── chat/               # Chat interface
│   ├── lib/
│   │   ├── supabase/           # Supabase clients (server, browser, service)
│   │   ├── auth/               # Auth helpers, admin whitelist, role sync
│   │   ├── config/             # Encrypted config (API keys) loader
│   │   ├── audit/              # Audit log helpers
│   │   ├── ai/                 # MiniMax client, OpenAI embedding client
│   │   ├── i18n/               # next-intl config + messages
│   │   └── utils.ts            # cn() helper
│   └── middleware.ts           # Auth + locale middleware
├── supabase/
│   ├── migrations/             # SQL migrations
│   └── functions/              # Edge Functions
├── public/
├── .env.example
├── AGENTS.md                   # This file
├── PROGRESS.md                 # Build progress log
└── package.json
```

## Development Conventions

- **Commits**: small, linear, with quality gates (`pnpm lint`, `pnpm build`, `git diff --check`).
- **Branch**: work on `main`, push via `git push git@github.com:xinnnan/TideOps.git main` (TODO: replace with KB repo URL).
- **Progress**: update `PROGRESS.md` after each round / task completion.
- **Lessons**: append reusable pitfalls to this file under "Lessons learned" (date-stamped).
- **E2E testing**: after each round, smoke test the user flow (login → upload → search → admin action).

## Roles & Permissions

- **viewer** (default for any `@dropletai.services` user):
  - Read published documents
  - Search, browse categories
  - Use chat
- **admin** (whitelisted emails only):
  - All viewer permissions
  - Upload / update / delete / archive documents
  - Manage categories
  - Manage API keys (OpenAI, MiniMax)
  - View audit logs
  - Grant admin to other users

## API Key Management

Both OpenAI and MiniMax keys are loaded with this priority:
1. `system_config` table (encrypted, admin-managed via `/admin/settings`)
2. Environment variable fallback (`OPENAI_API_KEY`, `MINIMAX_API_KEY`)

Encryption: AES-256-GCM with key from `CONFIG_ENCRYPTION_KEY` env (32-byte hex).

## Lessons learned

### 2026-08-06
- **Next.js 16 renamed `middleware` to `proxy`** — old convention still works (with deprecation warning) but new code should use `src/proxy.ts` exporting a `proxy` function.
- **shadcn/ui `base-nova` preset uses base-ui, not radix-ui.** `Button`/`DropdownMenuTrigger` etc. don't support Radix's `asChild` prop. Workaround: use `render={<OtherComponent />}` to swap the underlying element, or build a `LinkButton` wrapper (we did the latter — `src/components/ui/link-button.tsx`).
- **API key security pattern:** store encrypted values in `system_config` table (AES-256-GCM with master key from env), with env-var fallback. Admin UI shows only "configured/not configured" status, never the plaintext. This way DB leaks don't expose keys, and admins can rotate keys without redeploying.
- **Supabase auth domain allowlist pattern:** Don't try to constrain the OAuth provider — Google will issue tokens for any account. Instead, validate `user.email` ends with the allowed domain in the `/auth/callback` route handler, then sign out + redirect if it doesn't match. This works for both Workspace and non-Workspace domains.
- **Audit log approach:** Don't try to enforce audit writes via RLS triggers (gets messy). Instead, have server actions / route handlers call `recordAudit({...})` explicitly, with the helper swallowing errors so the main flow never fails because of an audit issue.
