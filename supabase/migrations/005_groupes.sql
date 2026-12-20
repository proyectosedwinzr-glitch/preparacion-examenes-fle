-- Tremplin FLE — 005 : groupes d’élèves (classes) du professeur
-- Le professeur range ses élèves liés en groupes (« B1 mardi soir », « Préparation DELF B2 ») pour
-- assigner, suivre et exporter par groupe. Les groupes sont privés : les élèves ne les voient pas,
-- car un nom de groupe peut être une note de travail du professeur.

create table if not exists public.groupes (
  id uuid primary key default gen_random_uuid(),
  professeur_id uuid not null default auth.uid() references public.profils on delete cascade,
  nom text not null,
  eleves uuid[] not null default '{}',
  cree_le timestamptz not null default now(),
  constraint groupes_nom check (length(trim(nom)) between 1 and 60),
  constraint groupes_taille check (cardinality(eleves) <= 300)
);
-- Deux groupes du même professeur ne portent pas le même nom (majuscules et espaces ignorés).
create unique index if not exists groupes_nom_unique on public.groupes (professeur_id, lower(trim(nom)));

alter table public.groupes enable row level security;
revoke all on public.groupes from anon;

create or replace function public.nb_groupes(prof uuid)
returns integer language sql stable security definer set search_path = public as $$
  select count(*)::integer from groupes where professeur_id = prof;
$$;

drop policy if exists groupes_lecture on public.groupes;
create policy groupes_lecture on public.groupes for select using (professeur_id = auth.uid());
drop policy if exists groupes_ajout on public.groupes;
create policy groupes_ajout on public.groupes for insert
  with check (professeur_id = auth.uid()
    and exists (select 1 from public.profils where id = auth.uid() and role = 'professeur')
    and public.nb_groupes(auth.uid()) < 50);
drop policy if exists groupes_maj on public.groupes;
create policy groupes_maj on public.groupes for update
  using (professeur_id = auth.uid()) with check (professeur_id = auth.uid());
drop policy if exists groupes_suppression on public.groupes;
create policy groupes_suppression on public.groupes for delete using (professeur_id = auth.uid());

-- Seuls le nom et la liste des élèves se modifient.
revoke update on public.groupes from authenticated;
grant update (nom, eleves) on public.groupes to authenticated;

-- Un élève qui supprime son compte disparaît aussi des groupes de ses professeurs.
create or replace function public.retirer_des_groupes()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update groupes set eleves = array_remove(eleves, old.id) where old.id = any (eleves);
  return old;
end $$;
drop trigger if exists retirer_des_groupes on public.profils;
create trigger retirer_des_groupes after delete on public.profils
  for each row execute function public.retirer_des_groupes();
