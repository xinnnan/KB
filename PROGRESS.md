# Droplet KB — Build Progress

## Status: ✅ Round 1 complete

## Roadmap

- [x] **Round 1** — Foundation: auth, document CRUD, admin settings (API keys), category management, audit logs
- [ ] **Round 2** — Search & archive: Postgres FTS, advanced filters, document versioning, soft-delete archive
- [ ] **Round 3** — RAG chat: document parsing, chunking, embedding pipeline, chat UI with source citations
- [ ] **Round 4** — Multi-language: UI i18n, document translation pipeline, language switching

## Round 1 — Foundation

### Tasks
- [x] Initialize Next.js 16 + Tailwind 4 + shadcn/ui (base-nova preset)
- [x] Install core dependencies (supabase, zod, react-hook-form, next-intl, etc.)
- [x] Supabase schema: 7 tables + RLS + storage bucket (0001_initial_schema.sql)
- [x] Supabase clients: browser, server, service-role
- [x] Auth helpers: domain check, admin whitelist sync, role sync to JWT
- [x] Encrypted config loader (AES-256-GCM, env fallback)
- [x] Audit log helper (auto-captures IP + user-agent)
- [x] Main layout: sidebar (categories + admin links) + topnav (search + user menu)
- [x] Login page + Google OAuth flow + signout
- [x] Documents: list, detail, upload, download, publish/archive/restore/delete
- [x] Categories: list, browse, admin CRUD
- [x] Search (Postgres FTS)
- [x] Admin settings: API key config (OpenAI + minimax) with test-connection
- [x] Admin audit log view
- [x] Next.js 16 migration: middleware → proxy
- [x] Custom LinkButton component (workaround for base-ui not having `asChild`)
- [x] AI client stubs: MiniMax M3 chat, OpenAI text-embedding-3-small
- [x] Quality gate: lint clean, build OK (18 routes)

### Known gaps (deferred)
- Real Supabase project not provisioned yet (need to create one in Supabase Dashboard)
- Real OpenAI / MiniMax keys not configured (admin will set in /admin/settings after first deploy)
- E2E smoke test (needs deployed environment)

## Round 2 — Search & Archive
_(planned)_

## Round 3 — RAG Chat
_(planned)_

## Round 4 — Multi-language
_(planned)_

---

## Changelog

### 2026-08-06
- Project initialized at `/Users/universe/Desktop/past desktop/KB/droplet-kb`
- Next.js 16.3.0 + React 19.2.8 + Tailwind 4 + shadcn/ui (base-nova preset)
- Supabase schema `0001_initial_schema.sql`: 7 tables, RLS, storage bucket, audit trigger
- AI plan: MiniMax M3 (chat/translation) + OpenAI text-embedding-3-small (RAG embedding)
- Auth: Google OAuth with `@dropletai.services` domain allowlist + 3 fixed admin emails
- API key management: encrypted DB storage with env fallback, admin UI to update + test
- 18 routes built; lint clean; proxy.ts (Next 16's middleware replacement)
