-- Enregistrements des prises de parole.
-- L’élève peut joindre l’audio de sa prise de parole à son résultat ; son professeur lié l’écoute
-- pour l’évaluer, prononciation comprise. Les fichiers sont privés, dans le stockage de Supabase,
-- rangés par élève : productions-orales/<identifiant de l’élève>/<uuid>.<extension>.
-- Seuls l’élève et son professeur lié (les deux accès valides) peuvent les lire.

-- Identifiant tiré d’un texte, ou null s’il n’en est pas un : un nom de dossier mal formé
-- ne doit pas faire échouer la lecture des autres fichiers.
create or replace function public.uuid_ou_null(t text)
returns uuid language sql immutable as $$
  select case when t ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then t::uuid end;
$$;

-- 12 Mio par fichier (environ 12 minutes, même dans les formats les moins compressés).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('productions-orales', 'productions-orales', false, 12582912, array['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/aac'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Nombre d’enregistrements déposés par l’utilisateur connecté (limite : 300).
create or replace function public.nb_mes_enregistrements()
returns integer language sql stable security definer set search_path = public, storage as $$
  select count(*)::integer from storage.objects
   where bucket_id = 'productions-orales' and (storage.foldername(name))[1] = auth.uid()::text;
$$;

drop policy if exists tremplin_oral_depot on storage.objects;
create policy tremplin_oral_depot on storage.objects for insert to authenticated
  with check (
    bucket_id = 'productions-orales'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.acces_valide(auth.uid())
    and public.nb_mes_enregistrements() < 300
  );

drop policy if exists tremplin_oral_lecture on storage.objects;
create policy tremplin_oral_lecture on storage.objects for select to authenticated
  using (
    bucket_id = 'productions-orales'
    and ((storage.foldername(name))[1] = auth.uid()::text
         or public.est_lie(auth.uid(), public.uuid_ou_null((storage.foldername(name))[1])))
  );

-- L’élève efface ses propres enregistrements (avant la suppression de son compte, par exemple).
drop policy if exists tremplin_oral_suppression on storage.objects;
create policy tremplin_oral_suppression on storage.objects for delete to authenticated
  using (bucket_id = 'productions-orales' and (storage.foldername(name))[1] = auth.uid()::text);

-- Le résultat garde le chemin du fichier, toujours dans le dossier de l’élève.
alter table public.tentatives add column if not exists enregistrement text;
alter table public.tentatives drop constraint if exists tentatives_enregistrement_chemin;
alter table public.tentatives add constraint tentatives_enregistrement_chemin check (
  enregistrement is null
  or enregistrement ~ ('^' || eleve_id::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webm|ogg|m4a|mp3|aac)$')
);
grant insert (enregistrement) on public.tentatives to authenticated;
