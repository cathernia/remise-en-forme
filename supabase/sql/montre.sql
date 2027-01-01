-- Montre Garmin : un code par personne, pis les chiffres reçus de la montre.
create table if not exists public.montre_jetons (
  jeton text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  cle text not null check (cle in ('jo', 'lori')),
  cree timestamptz not null default now()
);
alter table public.montre_jetons enable row level security;
drop policy if exists "jetons du foyer" on public.montre_jetons;
create policy "jetons du foyer" on public.montre_jetons for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, delete on public.montre_jetons to authenticated;

create table if not exists public.montre (
  user_id uuid not null references auth.users on delete cascade,
  cle text not null,
  jour date not null,
  pas integer not null default 0,
  cal integer not null default 0,
  minute integer not null default 0,
  maj timestamptz not null default now(),
  primary key (user_id, cle, jour)
);
alter table public.montre enable row level security;
drop policy if exists "montre du foyer" on public.montre;
create policy "montre du foyer" on public.montre for select to authenticated
  using (user_id = auth.uid());
grant select on public.montre to authenticated;

-- La montre appelle cette fonction avec son code. Un mauvais code change rien.
create or replace function public.montre_maj(code text, jour_txt text, pas_n integer, cal_n integer, min_n integer)
returns json language plpgsql security definer set search_path = public as $$
declare j record;
begin
  select m.user_id, m.cle into j from public.montre_jetons m where m.jeton = upper(trim(code));
  if not found then return json_build_object('ok', false); end if;
  insert into public.montre (user_id, cle, jour, pas, cal, minute, maj)
  values (j.user_id, j.cle, jour_txt::date, greatest(0, least(pas_n, 200000)),
          greatest(0, least(cal_n, 20000)), greatest(0, least(min_n, 1440)), now())
  on conflict (user_id, cle, jour) do update
    set pas = excluded.pas, cal = excluded.cal, minute = excluded.minute, maj = now();
  return json_build_object('ok', true);
end $$;
revoke all on function public.montre_maj(text, text, integer, integer, integer) from public;
grant execute on function public.montre_maj(text, text, integer, integer, integer) to anon, authenticated;
