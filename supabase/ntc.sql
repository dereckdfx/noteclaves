-- Ejecutar una vez en el proyecto de No Te Claves.
begin;
create table public.ntc_editors (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table public.ntc_site (
  id smallint primary key check (id = 1),
  revision integer not null default 1,
  content jsonb not null default '{}'::jsonb
    check (jsonb_typeof(content) = 'object' and octet_length(content::text) <= 65536)
);
insert into public.ntc_site(id) values (1);
alter table public.ntc_editors enable row level security;
alter table public.ntc_site enable row level security;
revoke all on public.ntc_editors, public.ntc_site from public, anon, authenticated;
grant select on public.ntc_site to anon, authenticated;
grant select on public.ntc_editors to authenticated;
grant update(content) on public.ntc_site to authenticated;
create policy own_membership on public.ntc_editors for select to authenticated
  using (user_id = (select auth.uid()));
create policy published on public.ntc_site for select to anon, authenticated using (true);
create policy coach_only on public.ntc_site for update to authenticated
  using (exists (select 1 from public.ntc_editors where user_id = (select auth.uid())))
  with check (exists (select 1 from public.ntc_editors where user_id = (select auth.uid())));
create function public.ntc_revision() returns trigger language plpgsql
set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  return new;
end;
$$;
revoke execute on function public.ntc_revision() from public, anon, authenticated;
create trigger advance_revision before update on public.ntc_site
  for each row execute function public.ntc_revision();
commit;
