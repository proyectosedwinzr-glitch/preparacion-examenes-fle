-- Tremplin FLE — 004 : activités créées par les professeurs
-- Un professeur crée ses propres activités (QCM, texte à trous, production écrite, tâche orale)
-- et les assigne comme les autres. Seuls lui et ses élèves liés (deux accès valides) les lisent.
-- Le contenu (JSON) est vérifié par l’application à la lecture ; la base en limite la forme et la taille.

create table if not exists public.activites_perso (
  id uuid primary key default gen_random_uuid(),
  professeur_id uuid not null default auth.uid() references public.profils on delete cascade,
  contenu jsonb not null,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  constraint activites_perso_objet check (jsonb_typeof(contenu) = 'object' and contenu ? 'type' and contenu ? 'titre'),
  constraint activites_perso_taille check (pg_column_size(contenu) <= 60000)
);
create index if not exists activites_perso_professeur on public.activites_perso (professeur_id);

alter table public.activites_perso enable row level security;
revoke all on public.activites_perso from anon;

-- Un professeur au plus 500 activités : de quoi travailler, sans remplir la base.
create or replace function public.nb_activites_perso(prof uuid)
returns integer language sql stable security definer set search_path = public as $$
  select count(*)::integer from activites_perso where professeur_id = prof;
$$;

drop policy if exists activites_perso_lecture on public.activites_perso;
create policy activites_perso_lecture on public.activites_perso for select
  using (professeur_id = auth.uid() or public.est_lie(professeur_id, auth.uid()));
drop policy if exists activites_perso_ajout on public.activites_perso;
create policy activites_perso_ajout on public.activites_perso for insert
  with check (professeur_id = auth.uid()
    and exists (select 1 from public.profils where id = auth.uid() and role = 'professeur')
    and public.acces_valide(auth.uid())
    and public.nb_activites_perso(auth.uid()) < 500);
drop policy if exists activites_perso_maj on public.activites_perso;
create policy activites_perso_maj on public.activites_perso for update
  using (professeur_id = auth.uid())
  with check (professeur_id = auth.uid() and public.acces_valide(auth.uid()));
drop policy if exists activites_perso_suppression on public.activites_perso;
create policy activites_perso_suppression on public.activites_perso for delete
  using (professeur_id = auth.uid());

-- Seul le contenu se modifie ; la date de modification suit.
revoke update on public.activites_perso from authenticated;
grant update (contenu) on public.activites_perso to authenticated;

create or replace function public.activites_perso_modifiee()
returns trigger language plpgsql as $$
begin
  new.modifie_le := now();
  return new;
end $$;
drop trigger if exists activites_perso_modifiee on public.activites_perso;
create trigger activites_perso_modifiee before update on public.activites_perso
  for each row execute function public.activites_perso_modifiee();

-- Temps réel : l’élève voit tout de suite la version corrigée par son professeur.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'activites_perso') then
    alter publication supabase_realtime add table public.activites_perso;
  end if;
end $$;
