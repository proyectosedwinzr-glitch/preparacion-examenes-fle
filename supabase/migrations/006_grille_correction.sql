-- Grille d’évaluation du professeur.
-- Le professeur évalue chaque critère de la grille de l’activité sur une échelle de maîtrise
-- (0 insuffisante, 1 fragile, 2 satisfaisante, 3 très bonne). L’élève voit la grille remplie
-- avec le commentaire et la note.
--
-- Faille fermée au passage : l’élève ne pouvait pas modifier la note du professeur, mais il
-- pouvait en écrire une (ou un commentaire, ou une date passée) en enregistrant son résultat.
-- Il n’écrit plus désormais que les colonnes de son résultat.

-- Une grille valide : une liste de 1 à 12 critères { "critere": texte, "niveau": 0 à 3 }.
create or replace function public.grille_valide(g jsonb)
returns boolean language sql immutable as $$
  select g is null or (
    jsonb_typeof(g) = 'array'
    and jsonb_array_length(g) between 1 and 12
    and length(g::text) <= 6000
    and not exists (
      select 1 from jsonb_array_elements(g) e
      where case
        when jsonb_typeof(e) <> 'object' then true
        else coalesce(jsonb_typeof(e -> 'critere'), '') <> 'string'
          or coalesce(jsonb_typeof(e -> 'niveau'), '') <> 'number'
          or (e ->> 'niveau') not in ('0', '1', '2', '3')
          or length(btrim(e ->> 'critere')) not between 1 and 300
          or exists (select 1 from jsonb_object_keys(e) k where k not in ('critere', 'niveau'))
      end
    )
  );
$$;

alter table public.tentatives add column if not exists grille_prof jsonb;
alter table public.tentatives drop constraint if exists tentatives_grille_prof_valide;
alter table public.tentatives add constraint tentatives_grille_prof_valide check (public.grille_valide(grille_prof));

-- Grille : null la laisse telle quelle (appel d’une ancienne version de l’application),
-- une liste vide l’efface, une liste de critères la remplace.
drop function if exists public.commenter_tentative(uuid, text, numeric);
create or replace function public.commenter_tentative(tentative_id uuid, commentaire text, note numeric, grille jsonb default null)
returns void language plpgsql security definer set search_path = public as $$
declare g jsonb := grille; garder boolean := grille is null;
begin
  if note is not null and (note < 0 or note > 20) then raise exception 'La note doit être comprise entre 0 et 20.'; end if;
  if g is not null then
    if jsonb_typeof(g) <> 'array' then raise exception 'Grille d’évaluation invalide.'; end if;
    if jsonb_array_length(g) = 0 then g := null;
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

-- L’élève enregistre son résultat : ni note, ni commentaire, ni grille du professeur,
-- ni date ou identifiant choisis par lui (valeurs par défaut).
revoke insert on public.tentatives from authenticated;
grant insert (activite_id, titre, niveau, competence, examens, score, max, reponses, production, correction, devoir_id)
  on public.tentatives to authenticated;
