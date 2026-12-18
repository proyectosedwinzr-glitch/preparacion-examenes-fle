\set ON_ERROR_STOP 1
\pset tuples_only on
-- Progression des cartes de mémorisation (migration 008). Suite des autres tests : t_ok et t_refus existent déjà.

reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('80000000-0000-0000-0000-0000000000a1', 'rose@test.fr', '{"role":"professeur","nom":"Rose"}'),
 ('80000000-0000-0000-0000-0000000000a2', 'simon@test.fr', '{"role":"professeur","nom":"Simon"}'),
 ('80000000-0000-0000-0000-0000000000e1', 'tania@test.fr', '{"role":"eleve","nom":"Tania"}'),
 ('80000000-0000-0000-0000-0000000000e2', 'ugo@test.fr', '{"role":"eleve","nom":"Ugo"}');
insert into liens (professeur_id, eleve_id, email_invite, initiateur_id, statut) values
 ('80000000-0000-0000-0000-0000000000a1', '80000000-0000-0000-0000-0000000000e1', 'tania@test.fr', '80000000-0000-0000-0000-0000000000a1', 'actif');

-- ─── L’élève enregistre sa progression ───
set role authenticated; select set_config('request.jwt.claim.sub','80000000-0000-0000-0000-0000000000e1',false);
select enregistrer_cartes('b1-travail', jsonb_build_object(
  'le stage', jsonb_build_object('boite', 1, 'revoir', current_date::text, 'echecs', 1, 'rateLe', current_date::text),
  'le salaire', jsonb_build_object('boite', 2, 'revoir', (current_date + 3)::text)));
select t_ok((select count(*) from cartes_memorisation) = 1
  and (select etat -> 'le stage' ->> 'echecs' from cartes_memorisation where theme = 'b1-travail') = '1'
  and (select etat -> 'le stage' ->> 'rateLe' from cartes_memorisation where theme = 'b1-travail') = current_date::text,
  'l’élève enregistre la progression d’un thème (boîte, retour, nombre d’échecs, jour du dernier échec)');
select maj_le as avant from cartes_memorisation where theme = 'b1-travail' \gset
select enregistrer_cartes('b1-travail', jsonb_build_object('le stage', jsonb_build_object('boite', 2, 'revoir', (current_date + 3)::text, 'echecs', 1)));
select t_ok((select count(*) from cartes_memorisation) = 1
  and (select etat ? 'le salaire' from cartes_memorisation where theme = 'b1-travail') = false
  and (select maj_le from cartes_memorisation where theme = 'b1-travail') > :'avant'::timestamptz,
  'enregistrer un thème remplace sa progression (une ligne par thème)');
select enregistrer_cartes('a1-famille', jsonb_build_object('la sœur', jsonb_build_object('boite', 5, 'revoir', (current_date + 30)::text)));
select enregistrer_cartes('a1-famille', '{}');
select t_ok((select etat = '{}' from cartes_memorisation where theme = 'a1-famille'), 'recommencer les cartes : la progression du thème est remise à zéro');

select t_refus($$insert into cartes_memorisation (eleve_id, theme) values ('80000000-0000-0000-0000-0000000000e1', 'b2-ecologie')$$, 'écrire directement dans la table, sans contrôle');
select t_refus($$update cartes_memorisation set etat = '{}'$$, 'modifier directement la table');
select t_refus($$delete from cartes_memorisation$$, 'effacer directement la table');

-- ─── États refusés ───
select t_refus($$select enregistrer_cartes('b1-travail', jsonb_build_object('le stage', jsonb_build_object('boite', 6, 'revoir', current_date::text)))$$, 'boîte 6 (il y en a 5)');
select t_refus($$select enregistrer_cartes('b1-travail', jsonb_build_object('le stage', jsonb_build_object('boite', 0, 'revoir', current_date::text)))$$, 'boîte 0');
select t_refus($$select enregistrer_cartes('b1-travail', jsonb_build_object('le stage', jsonb_build_object('boite', '1', 'revoir', current_date::text)))$$, 'boîte écrite comme du texte');
select t_refus($$select enregistrer_cartes('b1-travail', jsonb_build_object('le stage', jsonb_build_object('boite', 1.5, 'revoir', current_date::text)))$$, 'boîte non entière');
select t_refus($$select enregistrer_cartes('b1-travail', '{"le stage": {"boite": 1, "revoir": "2026-02-30"}}')$$, 'date de retour qui n’existe pas (30 février)');
select t_refus($$select enregistrer_cartes('b1-travail', '{"le stage": {"boite": 1, "revoir": "demain"}}')$$, 'date de retour illisible');
select t_refus($$select enregistrer_cartes('b1-travail', '{"le stage": {"boite": 1, "revoir": "2026-12-18", "rateLe": "hier"}}')$$, 'jour d’échec illisible');
select t_refus($$select enregistrer_cartes('b1-travail', '{"le stage": {"boite": 1, "revoir": "2026-12-18", "rateLe": "2026-02-30"}}')$$, 'jour d’échec qui n’existe pas (30 février)');
select t_refus($$select enregistrer_cartes('b1-travail', '{"le stage": {"boite": 1, "revoir": "2026-12-18", "rateLe": 20261218}}')$$, 'jour d’échec écrit comme un nombre');
select t_refus($$select enregistrer_cartes('b1-travail', jsonb_build_object('le stage', jsonb_build_object('boite', 5, 'revoir', (current_date + 60)::text)))$$, 'retour dans 60 jours (30 au plus)');
select t_refus($$select enregistrer_cartes('b1-travail', '{"le stage": {"boite": 1}}')$$, 'mot sans date de retour');
select t_refus($$select enregistrer_cartes('b1-travail', jsonb_build_object('le stage', jsonb_build_object('boite', 1, 'revoir', current_date::text, 'note', 20)))$$, 'champ inconnu dans l’état d’un mot');
select t_refus($$select enregistrer_cartes('b1-travail', jsonb_build_object('le stage', jsonb_build_object('boite', 1, 'revoir', current_date::text, 'echecs', -1)))$$, 'nombre d’échecs négatif');
select t_refus($$select enregistrer_cartes('b1-travail', jsonb_build_object(repeat('m', 101), jsonb_build_object('boite', 1, 'revoir', current_date::text)))$$, 'mot de plus de 100 caractères');
select t_refus($$select enregistrer_cartes('b1-travail', (select jsonb_object_agg('mot ' || i, jsonb_build_object('boite', 1, 'revoir', current_date::text)) from generate_series(1, 101) i))$$, 'plus de 100 mots dans un thème');
select t_refus($$select enregistrer_cartes('b1-travail', '["le stage"]')$$, 'état qui n’est pas un objet');
select t_refus($$select enregistrer_cartes('b1-travail', null)$$, 'état vide (null)');
select t_refus($$select enregistrer_cartes('B1 travail', '{}')$$, 'identifiant de thème mal formé');
select t_refus($$select enregistrer_cartes(repeat('a', 61), '{}')$$, 'identifiant de thème de plus de 60 caractères');
select t_ok((select etat -> 'le stage' ->> 'boite' from cartes_memorisation where theme = 'b1-travail') = '2', 'après les refus, la progression enregistrée est intacte');

-- ─── Qui la voit ───
select set_config('request.jwt.claim.sub','80000000-0000-0000-0000-0000000000e2',false);
select t_ok((select count(*) from cartes_memorisation) = 0, 'un autre élève ne voit pas cette progression');
select enregistrer_cartes('b1-travail', jsonb_build_object('le contrat', jsonb_build_object('boite', 1, 'revoir', current_date::text)));
select t_ok((select count(*) from cartes_memorisation) = 1 and (select eleve_id from cartes_memorisation) = auth.uid(), 'un autre élève n’écrit que dans sa propre progression');
select set_config('request.jwt.claim.sub','80000000-0000-0000-0000-0000000000a1',false);
select t_ok((select count(*) from cartes_memorisation) = 2 and (select bool_and(eleve_id = '80000000-0000-0000-0000-0000000000e1') from cartes_memorisation),
  'le professeur lié voit la progression de son élève (et seulement elle)');
select t_refus($$select enregistrer_cartes('b1-travail', '{}')$$, 'un professeur enregistre des cartes');
select set_config('request.jwt.claim.sub','80000000-0000-0000-0000-0000000000a2',false);
select t_ok((select count(*) from cartes_memorisation) = 0, 'un professeur non lié ne voit rien');
reset role; set role anon; select set_config('request.jwt.claim.sub','',false);
select t_refus($$select count(*) from cartes_memorisation$$, 'un visiteur sans compte');

-- ─── Accès expiré ───
reset role;
update profils set abonnement_fin = now() - interval '1 hour' where email = 'tania@test.fr';
set role authenticated; select set_config('request.jwt.claim.sub','80000000-0000-0000-0000-0000000000a1',false);
select t_ok((select count(*) from cartes_memorisation) = 0, 'accès de l’élève expiré : le professeur ne voit plus sa progression');
select set_config('request.jwt.claim.sub','80000000-0000-0000-0000-0000000000e1',false);
select t_ok((select count(*) from cartes_memorisation) = 2, 'l’élève garde sa progression');
select t_refus($$select enregistrer_cartes('b1-travail', '{}')$$, 'accès expiré : enregistrer sa progression');
reset role;
update profils set abonnement_fin = now() + interval '30 days' where email = 'tania@test.fr';

-- ─── Limite : 200 thèmes par élève ───
insert into cartes_memorisation (eleve_id, theme) select '80000000-0000-0000-0000-0000000000e1', 'theme-' || i from generate_series(1, 198) i;
set role authenticated; select set_config('request.jwt.claim.sub','80000000-0000-0000-0000-0000000000e1',false);
select t_refus($$select enregistrer_cartes('theme-nouveau', '{}')$$, 'plus de 200 thèmes');
select enregistrer_cartes('b1-travail', '{}');
select t_ok((select etat = '{}' from cartes_memorisation where theme = 'b1-travail'), 'à la limite, un thème déjà commencé s’enregistre encore');

-- ─── Suppression du compte ───
select supprimer_mon_compte();
reset role;
select t_ok((select count(*) from cartes_memorisation where eleve_id = '80000000-0000-0000-0000-0000000000e1') = 0, 'compte supprimé : sa progression est effacée');
select t_ok((select count(*) from cartes_memorisation) = 1, 'la progression des autres élèves reste en place');
\echo 'Cartes : tous les tests sont passés.'
