\set ON_ERROR_STOP 1
\pset tuples_only on
-- Activités créées par les professeurs (migration 004). Suite des autres tests : t_ok et t_refus existent déjà.

reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('30000000-0000-0000-0000-0000000000a1', 'paula@test.fr', '{"role":"professeur","nom":"Paula"}'),
 ('30000000-0000-0000-0000-0000000000a2', 'quentin@test.fr', '{"role":"professeur","nom":"Quentin"}'),
 ('30000000-0000-0000-0000-0000000000e1', 'eva@test.fr', '{"role":"eleve","nom":"Eva"}'),
 ('30000000-0000-0000-0000-0000000000e2', 'fanny@test.fr', '{"role":"eleve","nom":"Fanny"}');
insert into liens (professeur_id, eleve_id, email_invite, initiateur_id, statut) values
 ('30000000-0000-0000-0000-0000000000a1', '30000000-0000-0000-0000-0000000000e1', 'eva@test.fr', '30000000-0000-0000-0000-0000000000a1', 'actif');

-- ─── Paula crée une activité ───
set role authenticated; select set_config('request.jwt.claim.sub','30000000-0000-0000-0000-0000000000a1',false);
insert into activites_perso (contenu) values ('{"type":"qcm","titre":"Le passé composé au marché","niveau":"A2","items":[]}');
select t_ok((select count(*) from activites_perso) = 1 and (select professeur_id from activites_perso) = auth.uid(),
  'un professeur crée une activité, à son nom');
select id as act from activites_perso limit 1 \gset
select t_refus($$insert into activites_perso (contenu) values ('["pas", "un", "objet"]')$$, 'enregistrer un contenu qui n’est pas une activité');
select t_refus($$insert into activites_perso (contenu) values (jsonb_build_object('type', 'qcm', 'titre', repeat('x', 70000)))$$, 'enregistrer une activité démesurée');
select t_refus($$insert into activites_perso (professeur_id, contenu) values ('30000000-0000-0000-0000-0000000000a2', '{"type":"qcm","titre":"Faux"}')$$,
  'créer une activité au nom d’un autre professeur');

-- ─── Qui la lit ? ───
select set_config('request.jwt.claim.sub','30000000-0000-0000-0000-0000000000e1',false);
select t_ok((select count(*) from activites_perso) = 1, 'l’élève liée lit l’activité de son professeur');
select t_refus($$insert into activites_perso (contenu) values ('{"type":"qcm","titre":"Élève"}')$$, 'une élève crée une activité');
with m as (update activites_perso set contenu = '{"type":"qcm","titre":"Piraté"}' returning 1) select t_ok((select count(*) from m) = 0, 'l’élève ne modifie pas l’activité');
with s as (delete from activites_perso returning 1) select t_ok((select count(*) from s) = 0, 'l’élève ne supprime pas l’activité');
select set_config('request.jwt.claim.sub','30000000-0000-0000-0000-0000000000e2',false);
select t_ok((select count(*) from activites_perso) = 0, 'une élève non liée ne voit rien');
select set_config('request.jwt.claim.sub','30000000-0000-0000-0000-0000000000a2',false);
select t_ok((select count(*) from activites_perso) = 0, 'un autre professeur ne voit rien');
with m as (update activites_perso set contenu = '{"type":"qcm","titre":"Piraté"}' returning 1) select t_ok((select count(*) from m) = 0, 'un autre professeur ne modifie rien');

-- ─── Paula corrige son activité ───
select set_config('request.jwt.claim.sub','30000000-0000-0000-0000-0000000000a1',false);
update activites_perso set contenu = '{"type":"qcm","titre":"Le passé composé au marché (corrigé)","niveau":"A2","items":[]}' where id = :'act';
select t_ok((select contenu->>'titre' from activites_perso where id = :'act') like '%(corrigé)' and (select modifie_le >= cree_le from activites_perso where id = :'act'),
  'le professeur modifie son activité ; la date de modification suit');
select t_refus(format($$update activites_perso set professeur_id = '30000000-0000-0000-0000-0000000000a2' where id = %L$$, :'act'), 'donner son activité à un autre professeur');

-- ─── Accès expiré ───
reset role;
update profils set abonnement_fin = now() - interval '1 hour' where email = 'paula@test.fr';
set role authenticated; select set_config('request.jwt.claim.sub','30000000-0000-0000-0000-0000000000e1',false);
select t_ok((select count(*) from activites_perso) = 0, 'accès du professeur expiré : l’élève ne lit plus ses activités');
select set_config('request.jwt.claim.sub','30000000-0000-0000-0000-0000000000a1',false);
select t_ok((select count(*) from activites_perso) = 1, 'le professeur garde la lecture de ses activités');
select t_refus($$insert into activites_perso (contenu) values ('{"type":"qcm","titre":"Après expiration"}')$$, 'créer une activité avec un accès expiré');
reset role;
update profils set abonnement_fin = now() + interval '30 days' where email = 'paula@test.fr';

-- ─── Suppression ───
set role authenticated; select set_config('request.jwt.claim.sub','30000000-0000-0000-0000-0000000000a1',false);
insert into activites_perso (contenu) values ('{"type":"trous","titre":"Deuxième activité"}');
delete from activites_perso where id = :'act';
select t_ok((select count(*) from activites_perso) = 1, 'le professeur supprime une de ses activités');
select supprimer_mon_compte();
reset role;
select t_ok((select count(*) from activites_perso where professeur_id = '30000000-0000-0000-0000-0000000000a1') = 0,
  'suppression du compte : ses activités disparaissent aussi');
\echo 'Activités des professeurs : tous les tests sont passés.'
