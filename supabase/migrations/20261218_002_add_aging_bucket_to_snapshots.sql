-- Migration: 20261218_002_add_aging_bucket_to_snapshots.sql
-- Adiciona a faixa de tempo parado (Aging) aos snapshots diários para manter
-- o card "Impacto por Tempo Parado (Aging)" persistente após atualizar a página.

alter table public.daily_snapshots
  add column if not exists aging_bucket text not null default '';

create index if not exists idx_snapshots_aging_bucket
  on public.daily_snapshots (snapshot_date, aging_bucket);
