-- Tremplin FLE — migration 003 : espace éditeur
-- L’éditeur (le responsable de Tremplin) génère et suit les codes d’activation depuis l’application,
-- et consulte des statistiques d’usage, sans passer par l’éditeur SQL.
-- À exécuter après 002_acces_codes_plan.sql.
--
-- Désigner un éditeur (une seule fois, dans l’éditeur SQL de Supabase) :
--   insert into editeurs (user_id) select id from profils where email = 'votre@adresse.com';

create table if not exists public.editeurs (
  user_id uuid primary key references public.profils on delete cascade,
  ajoute_le timestamptz not null default now()
);
alter table public.editeurs enable row level security;
revoke all on public.editeurs from anon, authenticated;

create or replace function public.est_editeur()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from editeurs where user_id = auth.uid());
$$;

-- Génère un lot de codes (mêmes règles que generer_codes, réservé à l’éditeur).
create or replace function public.editeur_generer_codes(
  nombre integer, nb_jours integer, nom_lot text default null, pour_role text default null, valable_jours integer default null)
returns setof text language plpgsql security definer set search_path = public as $$
begin
  if not est_editeur() then raise exception 'Réservé à l’éditeur.'; end if;
  if nombre is null or nombre < 1 or nombre > 500 then raise exception 'Nombre de codes : entre 1 et 500 par lot.'; end if;
  if pour_role is not null and pour_role not in ('eleve', 'professeur') then raise exception 'Rôle inconnu.'; end if;
  return query select * from generer_codes(nombre, nb_jours, nullif(trim(nom_lot), ''), pour_role, valable_jours);
end $$;

-- Liste des codes, avec le compte qui a utilisé chacun.
create or replace function public.editeur_codes(nom_lot text default null)
returns table (code text, jours integer, role text, lot text, cree_le timestamptz, expire_le timestamptz, utilise_le timestamptz, utilise_par_email text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not est_editeur() then raise exception 'Réservé à l’éditeur.'; end if;
  return query
    select c.code, c.jours, c.role, c.lot, c.cree_le, c.expire_le, c.utilise_le, p.email
      from codes_activation c left join profils p on p.id = c.utilise_par
     where nom_lot is null or c.lot = nom_lot
     order by c.cree_le desc, c.code
     limit 2000;
end $$;

-- Chiffres clés : comptes, accès, liens, codes, activité, usage de l’IA.
create or replace function public.editeur_stats()
returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not est_editeur() then raise exception 'Réservé à l’éditeur.'; end if;
  return json_build_object(
    'eleves', (select count(*) from profils where role = 'eleve'),
    'professeurs', (select count(*) from profils where role = 'professeur'),
    'acces_actifs', (select count(*) from profils where abonnement <> 'expire' and abonnement_fin > now()),
    'essais_en_cours', (select count(*) from profils where abonnement = 'essai' and abonnement_fin > now()),
    'liens_actifs', (select count(*) from liens where statut = 'actif'),
    'codes_libres', (select count(*) from codes_activation where utilise_le is null and (expire_le is null or expire_le > now())),
    'codes_utilises', (select count(*) from codes_activation where utilise_le is not null),
    'activites_30j', (select count(*) from tentatives where faite_le > now() - interval '30 days'),
    'appels_ia_mois', (select coalesce(sum(appels), 0) from usage_ia where mois = to_char(now(), 'YYYY-MM'))
  );
end $$;
