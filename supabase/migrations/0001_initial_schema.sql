-- =====================================================
-- Droplet KB — Initial Schema (Round 1)
-- =====================================================
-- Tables: profiles, admin_users, categories, documents,
--         document_versions, system_config, audit_logs
-- =====================================================

-- Enable required extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- =====================================================
-- 1. profiles — 用户档案
-- =====================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text,
  avatar_url text,
  role text not null default 'viewer' check (role in ('viewer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_profiles_role on public.profiles(role);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================
-- 2. admin_users — 显式 admin 白名单（三个固定邮箱之外的备用）
-- =====================================================
create table public.admin_users (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  granted_by uuid references public.profiles(id),
  granted_at timestamptz not null default now()
);

-- =====================================================
-- 3. categories — 分类树（行业/产品/方案/技术/通用）
-- =====================================================
create table public.categories (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  name_zh text not null,
  name_en text not null,
  description text,
  parent_id uuid references public.categories(id) on delete cascade,
  sort_order int not null default 0,
  icon text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_categories_parent on public.categories(parent_id);
create index idx_categories_slug on public.categories(slug);

-- Seed default top-level categories
insert into public.categories (slug, name_zh, name_en, description, sort_order, icon) values
  ('industry', '行业培训', 'Industry Training', '行业知识、市场动态、竞争分析', 10, 'briefcase'),
  ('product', '产品培训', 'Product Training', 'Droplet AI 产品功能、规格、定价', 20, 'package'),
  ('solution', '方案培训', 'Solution Training', '客户场景方案、最佳实践、案例', 30, 'lightbulb'),
  ('technical', '技术培训', 'Technical Training', '技术架构、API 文档、SDK 指南', 40, 'code'),
  ('general', '通用知识', 'General', '公司流程、合规、政策、文化', 50, 'book-open');

-- =====================================================
-- 4. documents — 文档主表
-- =====================================================
create table public.documents (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  slug text not null,
  summary text,
  category_id uuid references public.categories(id) on delete set null,
  source_lang text not null default 'zh' check (source_lang in ('zh', 'en')),

  -- Storage
  file_path text not null,            -- Supabase Storage path: docs/{id}/{filename}
  file_type text not null,           -- 'pdf' / 'docx' / 'xlsx' / 'md' / 'txt'
  file_size bigint not null,
  page_count int,

  -- Lifecycle
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  current_version int not null default 1,
  tags text[] default '{}',

  -- Audit
  uploaded_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique(slug, source_lang)
);

create index idx_documents_category on public.documents(category_id);
create index idx_documents_status on public.documents(status);
create index idx_documents_uploaded_by on public.documents(uploaded_by);
create index idx_documents_created_at on public.documents(created_at desc);
create index idx_documents_tags on public.documents using gin(tags);
create index idx_documents_title_search on public.documents using gin(to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(summary,'')));

-- =====================================================
-- 5. document_versions — 文档版本历史
-- =====================================================
create table public.document_versions (
  id uuid primary key default uuid_generate_v4(),
  document_id uuid not null references public.documents(id) on delete cascade,
  version_no int not null,
  file_path text not null,
  file_size bigint not null,
  change_note text,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  unique(document_id, version_no)
);

create index idx_document_versions_doc on public.document_versions(document_id);

-- =====================================================
-- 6. system_config — 加密存储的运行时配置（API keys 等）
-- =====================================================
create table public.system_config (
  key text primary key,
  value_encrypted bytea not null,
  iv bytea not null,
  auth_tag bytea not null,
  description text,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

-- =====================================================
-- 7. audit_logs — 审计日志
-- =====================================================
create table public.audit_logs (
  id uuid primary key default uuid_generate_v4(),
  actor_id uuid references public.profiles(id),
  actor_email text not null,
  action text not null,                -- 'document.create' / 'document.update' / 'document.delete' / 'document.archive' / 'auth.login' / 'config.update' / 'admin.grant' etc.
  target_type text,                    -- 'document' / 'category' / 'config' / 'user'
  target_id uuid,
  target_label text,                   -- 人类可读：文档标题、配置 key 名
  metadata jsonb default '{}'::jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now()
);

create index idx_audit_logs_actor on public.audit_logs(actor_id);
create index idx_audit_logs_action on public.audit_logs(action);
create index idx_audit_logs_target on public.audit_logs(target_type, target_id);
create index idx_audit_logs_created on public.audit_logs(created_at desc);

-- =====================================================
-- 8. updated_at trigger
-- =====================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger trg_documents_updated_at before update on public.documents
  for each row execute function public.set_updated_at();
create trigger trg_categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

-- =====================================================
-- 9. Helper: is_admin() — 简化 RLS 策略
-- =====================================================
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin',
    false
  );
$$;

-- =====================================================
-- 10. RLS Policies
-- =====================================================

-- profiles
alter table public.profiles enable row level security;

create policy "profiles: users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles: admins can read all"
  on public.profiles for select
  using (public.is_admin());

create policy "profiles: users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));

-- categories: 所有人都能读，只有 admin 能写
alter table public.categories enable row level security;

create policy "categories: everyone can read"
  on public.categories for select
  to authenticated
  using (true);

create policy "categories: admin can write"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- documents: 已发布的都能读，admin 能读写全部
alter table public.documents enable row level security;

create policy "documents: everyone can read published"
  on public.documents for select
  to authenticated
  using (status = 'published' or public.is_admin());

create policy "documents: admin can insert"
  on public.documents for insert
  with check (public.is_admin());

create policy "documents: admin can update"
  on public.documents for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "documents: admin can delete"
  on public.documents for delete
  using (public.is_admin());

-- document_versions: 跟随 documents 权限
alter table public.document_versions enable row level security;

create policy "doc_versions: read with document access"
  on public.document_versions for select
  to authenticated
  using (
    exists (
      select 1 from public.documents d
      where d.id = document_versions.document_id
      and (d.status = 'published' or public.is_admin())
    )
  );

create policy "doc_versions: admin can write"
  on public.document_versions for all
  using (public.is_admin())
  with check (public.is_admin());

-- system_config: 只有 admin 能读能写
alter table public.system_config enable row level security;

create policy "config: admin can read"
  on public.system_config for select
  using (public.is_admin());

create policy "config: admin can write"
  on public.system_config for all
  using (public.is_admin())
  with check (public.is_admin());

-- admin_users: 只有 admin 能看
alter table public.admin_users enable row level security;

create policy "admin_users: admin can read"
  on public.admin_users for select
  using (public.is_admin());

create policy "admin_users: admin can write"
  on public.admin_users for all
  using (public.is_admin())
  with check (public.is_admin());

-- audit_logs: 只有 admin 能读，写入由 service role 触发
alter table public.audit_logs enable row level security;

create policy "audit_logs: admin can read"
  on public.audit_logs for select
  using (public.is_admin());

-- =====================================================
-- 11. Storage bucket for documents
-- =====================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documents',
  'documents',
  false,  -- private bucket, signed URLs only
  104857600,  -- 100MB
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'application/msword',
    'text/markdown',
    'text/plain'
  ]
)
on conflict (id) do nothing;

-- Storage RLS: only admin can upload, authenticated can read (via signed URL)
create policy "storage: admin can upload"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'documents' and public.is_admin());

create policy "storage: admin can update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'documents' and public.is_admin());

create policy "storage: admin can delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'documents' and public.is_admin());
