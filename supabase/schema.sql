-- ============================================================================
-- J&T Express — Hub de Retidos & Cobrança (Etapa 4: Produção)
-- Execute este script no SQL Editor do seu projeto Supabase
-- ============================================================================

-- 1. Perfis de Usuários (vinculado ao auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique not null,
  display_name text not null,
  role text not null default 'Analista de Operações',
  selected_rms text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists selected_rms text[] not null default '{}';
alter table public.profiles
  add column if not exists updated_at timestamptz not null default now();

alter table public.profiles enable row level security;

drop policy if exists "Usuários autenticados podem visualizar perfis" on public.profiles;
create policy "Usuários autenticados podem visualizar perfis"
  on public.profiles
  for select
  to authenticated
  using (true);

drop policy if exists "Usuário pode inserir o próprio perfil" on public.profiles;
create policy "Usuário pode inserir o próprio perfil"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Usuário pode atualizar o próprio perfil" on public.profiles;
create policy "Usuário pode atualizar o próprio perfil"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create index if not exists idx_profiles_username on public.profiles (username);

-- 2. Snapshots Diários (alimenta o Ranking de Bases Ofensoras: Dia / Semana / Mês / Ano)
create table if not exists public.daily_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  snapshot_date date not null default current_date,
  file_name text not null,
  sheet_kind text not null check (sheet_kind in ('Retidos', 'Sem Mov')),
  unit_type text not null,
  rm text not null default '',
  base text not null,
  tratativa text not null,
  qtd integer not null default 0 check (qtd >= 0),
  valor numeric(14, 2) not null default 0 check (valor >= 0),
  created_at timestamptz not null default now()
);

alter table public.daily_snapshots enable row level security;

drop policy if exists "Autenticados podem ler snapshots" on public.daily_snapshots;
create policy "Autenticados podem ler snapshots"
  on public.daily_snapshots
  for select
  to authenticated
  using (true);

drop policy if exists "Usuário insere seus próprios snapshots" on public.daily_snapshots;
create policy "Usuário insere seus próprios snapshots"
  on public.daily_snapshots
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Usuário deleta seus próprios snapshots" on public.daily_snapshots;
create policy "Usuário deleta seus próprios snapshots"
  on public.daily_snapshots
  for delete
  to authenticated
  using (auth.uid() = user_id);

create index if not exists idx_snapshots_date on public.daily_snapshots (snapshot_date desc);
create index if not exists idx_snapshots_base_rm on public.daily_snapshots (base, rm);

-- 3. Histórico de Cobranças por Usuário
create table if not exists public.collection_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  base text not null,
  mention text,
  template_id text not null,
  remessas_count integer not null default 1 check (remessas_count > 0),
  total_valor numeric(14, 2) not null default 0 check (total_valor >= 0),
  message_preview text not null,
  created_at timestamptz not null default now()
);

alter table public.collection_logs enable row level security;

drop policy if exists "Autenticados podem ler cobranças" on public.collection_logs;
create policy "Autenticados podem ler cobranças"
  on public.collection_logs
  for select
  to authenticated
  using (true);

drop policy if exists "Usuário registra suas próprias cobranças" on public.collection_logs;
create policy "Usuário registra suas próprias cobranças"
  on public.collection_logs
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create index if not exists idx_collection_logs_user_date
  on public.collection_logs (user_id, created_at desc);
create index if not exists idx_collection_logs_base
  on public.collection_logs (base);

-- 4. Feedbacks & Oportunidades de Melhoria (com resposta do administrador)
create table if not exists public.feedbacks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  user_name text not null,
  user_email text not null,
  category text not null default 'Melhoria',
  message text not null,
  status text not null default 'aberto' check (status in ('aberto', 'em_analise', 'concluido')),
  admin_reply text,
  replied_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.feedbacks enable row level security;

drop policy if exists "Autenticados podem ler feedbacks" on public.feedbacks;
create policy "Autenticados podem ler feedbacks"
  on public.feedbacks
  for select
  to authenticated
  using (true);

drop policy if exists "Usuário pode enviar feedback" on public.feedbacks;
create policy "Usuário pode enviar feedback"
  on public.feedbacks
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Autenticados podem atualizar feedback" on public.feedbacks;
create policy "Autenticados podem atualizar feedback"
  on public.feedbacks
  for update
  to authenticated
  using (true)
  with check (true);

create index if not exists idx_feedbacks_created_at
  on public.feedbacks (created_at desc);
