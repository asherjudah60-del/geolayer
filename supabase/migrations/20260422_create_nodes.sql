create table if not exists public.nodes (
  id text primary key,
  latitude double precision not null,
  longitude double precision not null,
  type text not null check (type in ('user', 'intent', 'service')),
  title text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create or replace function public.set_nodes_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists set_nodes_updated_at on public.nodes;

create trigger set_nodes_updated_at
before update on public.nodes
for each row
execute function public.set_nodes_updated_at();

alter table public.nodes enable row level security;
alter table public.nodes replica identity full;

drop policy if exists "nodes_select_public" on public.nodes;

create policy "nodes_select_public"
on public.nodes
for select
to anon, authenticated
using (true);

alter publication supabase_realtime add table public.nodes;
