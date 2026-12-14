\set ON_ERROR_STOP 1
\pset tuples_only on
-- Groupes d’élèves du professeur (migration 005). Suite des autres tests : t_ok et t_refus existent déjà.

reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('40000000-0000-0000-0000-0000000000a1', 'gisele@test.fr', '{"role":"professeur","nom":"Gisèle"}'),
 ('40000000-0000-0000-0000-0000000000a2', 'hugo@test.fr', '{"role":"professeur","nom":"Hugo"}'),
 ('40000000-0000-0000-0000-0000000000e1', 'ines@test.fr', '{"role":"eleve","nom":"Inès"}'),
 ('40000000-0000-0000-0000-0000000000e2', 'jules@test.fr', '{"role":"eleve","nom":"Jules"}');
insert into liens (professeur_id, eleve_id, email_invite, initiateur_id, statut) values
 ('40000000-0000-0000-0000-0000000000a1', '40000000-0000-0000-0000-0000000000e1', 'ines@test.fr', '40000000-0000-0000-0000-0000000000a1', 'actif'),
 ('40000000-0000-0000-0000-0000000000a1', '40000000-0000-0000-0000-0000000000e2', 'jules@test.fr', '40000000-0000-0000-0000-0000000000a1', 'actif');

-- ─── Gisèle crée un groupe ───
set role authenticated; select set_config('request.jwt.claim.sub','40000000-0000-0000-0000-0000000000a1',false);
insert into groupes (nom, eleves) values ('B1 mardi soir', array['40000000-0000-0000-0000-0000000000e1', '40000000-0000-0000-0000-0000000000e2']::uuid[]);
select id as grp from groupes limit 1 \gset
select t_ok((select count(*) from groupes) = 1 and (select professeur_id from groupes) = auth.uid(), 'un professeur crée un groupe de deux élèves');
select t_refus($$insert into groupes (nom) values ('B1 mardi soir')$$, 'deux groupes du même nom');
select t_refus($$insert into groupes (nom) values ('   ')$$, 'un groupe sans nom');
select t_refus($$insert into groupes (nom) values (repeat('x', 61))$$, 'un nom de groupe de plus de 60 caractères');
select t_refus($$insert into groupes (professeur_id, nom) values ('40000000-0000-0000-0000-0000000000a2', 'Pour Hugo')$$, 'créer un groupe au nom d’un autre professeur');
update groupes set nom = 'B1 jeudi soir', eleves = array['40000000-0000-0000-0000-0000000000e1']::uuid[] where id = :'grp';
select t_ok((select nom = 'B1 jeudi soir' and cardinality(eleves) = 1 from groupes where id = :'grp'), 'le professeur renomme son groupe et en retire un élève');
select t_refus($$insert into groupes (nom) values (' b1 JEUDI SOIR')$$, 'deux groupes du même nom, aux majuscules et espaces près');
select t_refus(format($$update groupes set professeur_id = '40000000-0000-0000-0000-0000000000a2' where id = %L$$, :'grp'), 'donner son groupe à un autre professeur');

-- ─── Les groupes sont privés ───
select set_config('request.jwt.claim.sub','40000000-0000-0000-0000-0000000000e1',false);
select t_ok((select count(*) from groupes) = 0, 'l’élève ne voit pas les groupes de son professeur (nom privé)');
select t_refus($$insert into groupes (nom) values ('Mon groupe')$$, 'une élève crée un groupe');
select set_config('request.jwt.claim.sub','40000000-0000-0000-0000-0000000000a2',false);
select t_ok((select count(*) from groupes) = 0, 'un autre professeur ne voit pas ces groupes');
with m as (update groupes set nom = 'Piraté' returning 1) select t_ok((select count(*) from m) = 0, 'un autre professeur ne modifie rien');
with s as (delete from groupes returning 1) select t_ok((select count(*) from s) = 0, 'un autre professeur ne supprime rien');

-- ─── Limite : 50 groupes par professeur ───
select set_config('request.jwt.claim.sub','40000000-0000-0000-0000-0000000000a1',false);
insert into groupes (nom) select 'Groupe ' || i from generate_series(1, 49) i;
select t_refus($$insert into groupes (nom) values ('Groupe 51')$$, 'créer plus de 50 groupes');
delete from groupes where nom like 'Groupe %';
select t_ok((select count(*) from groupes) = 1, 'le professeur supprime des groupes');

-- ─── Suppression du compte d’un élève ───
reset role;
delete from auth.users where id = '40000000-0000-0000-0000-0000000000e1';
select t_ok((select cardinality(eleves) from groupes where id = :'grp') = 0, 'un élève qui supprime son compte disparaît des groupes');
delete from auth.users where id = '40000000-0000-0000-0000-0000000000a1';
select t_ok((select count(*) from groupes where professeur_id = '40000000-0000-0000-0000-0000000000a1') = 0, 'suppression du compte du professeur : ses groupes disparaissent');
\echo 'Groupes : tous les tests sont passés.'
