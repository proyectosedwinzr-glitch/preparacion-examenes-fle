-- Grilles officielles d’évaluation (DELF, DALF, TCF, TEF, DFP).
-- Le professeur corrige une production avec la grille de l’examen que prépare l’élève. La grille
-- remplie est enregistrée avec ses intitulés, ses niveaux, ses points et les anomalies cochées :
--   { "grille": "delf-b1-pe", "titre": "DELF B1 — production écrite",
--     "criteres": [{ "critere": "Lexique", "colonne": "B1", "niveau": 2, "points": 3, "max": 5 }, …],
--     "anomalies": ["Hors-sujet thématique"], "total": 17.5, "sur": 25 }
-- Les points vont par demi-points ; total et sur doivent être exactement la somme des critères.
-- Une grille sans points (TCF, TEF : un niveau du CECR ; DFP : niveaux de performance) n’a ni total ni sur.
-- L’ancien format (liste de critères notés de 0 à 3, migration 006) reste accepté.

create or replace function public.grille_valide(g jsonb)
returns boolean language plpgsql immutable as $$
declare
  e jsonb;
  nb int;
  avec_points int := 0;
  somme numeric := 0;
  somme_max numeric := 0;
  p numeric;
  m numeric;
begin
  if g is null then return true; end if;

  -- Ancien format : une liste de 1 à 12 critères { "critere": texte, "niveau": 0 à 3 }.
  if jsonb_typeof(g) = 'array' then
    return jsonb_array_length(g) between 1 and 12
      and length(g::text) <= 6000
      and not exists (
        select 1 from jsonb_array_elements(g) x
        where case
          when jsonb_typeof(x) <> 'object' then true
          else coalesce(jsonb_typeof(x -> 'critere'), '') <> 'string'
            or coalesce(jsonb_typeof(x -> 'niveau'), '') <> 'number'
            or (x ->> 'niveau') not in ('0', '1', '2', '3')
            or length(btrim(x ->> 'critere')) not between 1 and 300
            or exists (select 1 from jsonb_object_keys(x) k where k not in ('critere', 'niveau'))
        end
      );
  end if;

  if jsonb_typeof(g) <> 'object' or length(g::text) > 8000 then return false; end if;
  if exists (select 1 from jsonb_object_keys(g) k where k not in ('grille', 'titre', 'criteres', 'anomalies', 'total', 'sur')) then return false; end if;
  if coalesce(jsonb_typeof(g -> 'grille'), '') <> 'string' or length(g ->> 'grille') > 60
     or (g ->> 'grille') !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then return false; end if;
  if coalesce(jsonb_typeof(g -> 'titre'), '') <> 'string' or length(btrim(g ->> 'titre')) not between 1 and 200 then return false; end if;
  if coalesce(jsonb_typeof(g -> 'criteres'), '') <> 'array' then return false; end if;
  nb := jsonb_array_length(g -> 'criteres');
  if nb not between 1 and 12 then return false; end if;

  for e in select x from jsonb_array_elements(g -> 'criteres') x loop
    if jsonb_typeof(e) <> 'object' then return false; end if;
    if exists (select 1 from jsonb_object_keys(e) k where k not in ('critere', 'colonne', 'niveau', 'points', 'max')) then return false; end if;
    if coalesce(jsonb_typeof(e -> 'critere'), '') <> 'string' or length(btrim(e ->> 'critere')) not between 1 and 300 then return false; end if;
    if coalesce(jsonb_typeof(e -> 'colonne'), '') <> 'string' or length(btrim(e ->> 'colonne')) not between 1 and 100 then return false; end if;
    if coalesce(jsonb_typeof(e -> 'niveau'), '') <> 'number' or (e ->> 'niveau') !~ '^[0-6]$' then return false; end if;
    if (e ? 'points') <> (e ? 'max') then return false; end if;
    if e ? 'points' then
      if jsonb_typeof(e -> 'points') <> 'number' or jsonb_typeof(e -> 'max') <> 'number' then return false; end if;
      p := (e ->> 'points')::numeric;
      m := (e ->> 'max')::numeric;
      if m <= 0 or m > 50 or p < 0 or p > m or p * 2 <> trunc(p * 2) or m * 2 <> trunc(m * 2) then return false; end if;
      avec_points := avec_points + 1;
      somme := somme + p;
      somme_max := somme_max + m;
    end if;
  end loop;

  -- Tous les critères ont des points, ou aucun.
  if avec_points not in (0, nb) then return false; end if;
  if avec_points = 0 then
    if g ? 'total' or g ? 'sur' then return false; end if;
  else
    if coalesce(jsonb_typeof(g -> 'total'), '') <> 'number' or coalesce(jsonb_typeof(g -> 'sur'), '') <> 'number' then return false; end if;
    if (g ->> 'total')::numeric <> somme or (g ->> 'sur')::numeric <> somme_max then return false; end if;
  end if;

  if g ? 'anomalies' then
    if jsonb_typeof(g -> 'anomalies') <> 'array' or jsonb_array_length(g -> 'anomalies') > 8 then return false; end if;
    if exists (select 1 from jsonb_array_elements(g -> 'anomalies') a
               where jsonb_typeof(a) <> 'string' or length(btrim(a #>> '{}')) not between 1 and 200) then return false; end if;
  end if;
  return true;
exception when others then
  return false;
end $$;

-- Grille : null la laisse telle quelle, une liste vide l’efface, une grille remplie la remplace.
create or replace function public.commenter_tentative(tentative_id uuid, commentaire text, note numeric, grille jsonb default null)
returns void language plpgsql security definer set search_path = public as $$
declare g jsonb := grille; garder boolean := grille is null;
begin
  if note is not null and (note < 0 or note > 20) then raise exception 'La note doit être comprise entre 0 et 20.'; end if;
  if g is not null then
    if jsonb_typeof(g) = 'array' and jsonb_array_length(g) = 0 then g := null;
    elsif not grille_valide(g) then raise exception 'Grille d’évaluation invalide.';
    end if;
  end if;
  update tentatives
     set commentaire_prof = nullif(trim(commentaire), ''),
         note_prof = note,
         grille_prof = case when garder then grille_prof else g end
   where id = tentative_id and est_lie(auth.uid(), eleve_id);
  if not found then raise exception 'Action non autorisée.'; end if;
end $$;
