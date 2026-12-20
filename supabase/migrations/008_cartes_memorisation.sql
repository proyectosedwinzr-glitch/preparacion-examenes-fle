-- Tremplin FLE — 008 : progression des cartes de mémorisation, enregistrée sur le compte
-- Avant, elle restait sur l’appareil de l’élève. Elle le suit désormais d’un appareil à l’autre,
-- et son professeur lié la voit dans ses progrès : mots acquis, mots à revoir, mots qui résistent.
-- Une ligne par élève et par thème ; l’état de chaque mot : sa boîte (1 à 5, révision espacée),
-- le jour où il revient et le nombre de fois où il a été « à revoir ».

-- État d’un thème : { "le stage": { "boite": 1, "revoir": "2026-12-19", "echecs": 1 }, … }
create or replace function public.cartes_valides(etat jsonb)
returns boolean language plpgsql immutable as $$
declare
  mot text;
  v jsonb;
begin
  if etat is null or jsonb_typeof(etat) <> 'object' or length(etat::text) > 20000 then return false; end if;
  if (select count(*) from jsonb_object_keys(etat)) > 100 then return false; end if;
  for mot, v in select * from jsonb_each(etat) loop
    if char_length(mot) not between 1 and 100 or jsonb_typeof(v) <> 'object' then return false; end if;
    if not (v ? 'boite' and v ? 'revoir') then return false; end if;
    if exists (select 1 from jsonb_object_keys(v) c where c not in ('boite', 'revoir', 'echecs')) then return false; end if;
    if jsonb_typeof(v -> 'boite') <> 'number' or (v ->> 'boite') !~ '^[1-5]$' then return false; end if;
    if jsonb_typeof(v -> 'revoir') <> 'string' or (v ->> 'revoir') !~ '^\d{4}-\d{2}-\d{2}$' then return false; end if;
    if v ? 'echecs' and (jsonb_typeof(v -> 'echecs') <> 'number' or (v ->> 'echecs') !~ '^\d{1,4}$') then return false; end if;
    -- Une date qui n’existe pas (30 février) est refusée.
    perform make_date(substr(v ->> 'revoir', 1, 4)::int, substr(v ->> 'revoir', 6, 2)::int, substr(v ->> 'revoir', 9, 2)::int);
  end loop;
  return true;
exception when others then
  return false;
end $$;

create table if not exists public.cartes_memorisation (
  eleve_id uuid not null references public.profils on delete cascade,
  theme text not null,
  etat jsonb not null default '{}',
  maj_le timestamptz not null default now(),
  primary key (eleve_id, theme),
  constraint cartes_theme check (char_length(theme) <= 60 and theme ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint cartes_etat check (public.cartes_valides(etat))
);

alter table public.cartes_memorisation enable row level security;
revoke all on public.cartes_memorisation from anon;
-- L’écriture passe uniquement par enregistrer_cartes() : contrôles d’accès, de dates et de volume.
revoke insert, update, delete on public.cartes_memorisation from authenticated;

drop policy if exists cartes_lecture on public.cartes_memorisation;
create policy cartes_lecture on public.cartes_memorisation for select to authenticated
  using (eleve_id = auth.uid() or public.est_lie(auth.uid(), eleve_id));

-- Remplace la progression d’un thème de l’élève connecté (« {} » la remet à zéro).
create or replace function public.enregistrer_cartes(theme_id text, cartes jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  moi uuid := auth.uid();
begin
  if moi is null then raise exception 'Non connecté'; end if;
  if not exists (select 1 from profils where id = moi and role = 'eleve') then
    raise exception 'Seuls les élèves enregistrent la progression de leurs cartes.';
  end if;
  if not public.acces_valide(moi) then
    raise exception 'Votre accès a expiré : la progression n’est pas enregistrée. Renouvelez-le dans « Mon compte ».';
  end if;
  if not public.cartes_valides(cartes) then
    raise exception 'Progression des cartes invalide.';
  end if;
  -- Un mot revient au plus tard dans 30 jours (marge pour les fuseaux horaires).
  if exists (select 1 from jsonb_each(cartes) e where (e.value ->> 'revoir')::date > current_date + 35) then
    raise exception 'Progression des cartes invalide.';
  end if;
  if not exists (select 1 from cartes_memorisation c where c.eleve_id = moi and c.theme = theme_id)
     and (select count(*) from cartes_memorisation c where c.eleve_id = moi) >= 200 then
    raise exception 'Trop de thèmes enregistrés.';
  end if;
  insert into cartes_memorisation (eleve_id, theme, etat) values (moi, theme_id, cartes)
  on conflict (eleve_id, theme) do update set etat = excluded.etat, maj_le = now();
end $$;

revoke execute on function public.enregistrer_cartes(text, jsonb) from public, anon;
grant execute on function public.enregistrer_cartes(text, jsonb) to authenticated;

-- Temps réel : l’écran du professeur se met à jour quand l’élève révise.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'cartes_memorisation') then
    alter publication supabase_realtime add table public.cartes_memorisation;
  end if;
end $$;
