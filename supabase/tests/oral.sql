\set ON_ERROR_STOP 1
\pset tuples_only on
-- Enregistrements des prises de parole (migration 007). Suite des autres tests : t_ok et t_refus existent déjà.

reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('70000000-0000-0000-0000-0000000000a1', 'nadia@test.fr', '{"role":"professeur","nom":"Nadia"}'),
 ('70000000-0000-0000-0000-0000000000a2', 'olivier@test.fr', '{"role":"professeur","nom":"Olivier"}'),
 ('70000000-0000-0000-0000-0000000000e1', 'paul@test.fr', '{"role":"eleve","nom":"Paul"}'),
 ('70000000-0000-0000-0000-0000000000e2', 'rosa@test.fr', '{"role":"eleve","nom":"Rosa"}');
insert into liens (professeur_id, eleve_id, email_invite, initiateur_id, statut) values
 ('70000000-0000-0000-0000-0000000000a1', '70000000-0000-0000-0000-0000000000e1', 'paul@test.fr', '70000000-0000-0000-0000-0000000000a1', 'actif');
select t_ok((select not public and file_size_limit = 12582912 from storage.buckets where id = 'productions-orales'), 'stockage privé des enregistrements, 12 Mio par fichier');

-- ─── L’élève dépose son enregistrement et le joint à son résultat ───
set role authenticated; select set_config('request.jwt.claim.sub','70000000-0000-0000-0000-0000000000e1',false);
insert into storage.objects (bucket_id, name) values ('productions-orales', '70000000-0000-0000-0000-0000000000e1/11111111-1111-4111-8111-111111111111.webm');
select t_ok((select count(*) from storage.objects) = 1, 'l’élève dépose l’enregistrement de sa prise de parole');
insert into tentatives (activite_id, titre, niveau, competence, score, max, production, enregistrement)
  values ('b1-po-point-de-vue', 'Point de vue', 'B1', 'PO', 3, 4, 'Ce document parle des réseaux sociaux.', '70000000-0000-0000-0000-0000000000e1/11111111-1111-4111-8111-111111111111.webm');
select t_ok((select enregistrement is not null from tentatives limit 1), 'l’élève joint l’enregistrement à son résultat');
select t_refus($$insert into storage.objects (bucket_id, name) values ('productions-orales', '70000000-0000-0000-0000-0000000000e2/22222222-2222-4222-8222-222222222222.webm')$$, 'déposer dans le dossier d’un autre élève');
select t_refus($$insert into storage.objects (bucket_id, name) values ('productions-orales', '22222222-2222-4222-8222-222222222222.webm')$$, 'déposer hors de son dossier');
select t_refus($$insert into tentatives (activite_id, titre, niveau, competence, score, max, enregistrement) values ('x','X','B1','PO',1,4,'70000000-0000-0000-0000-0000000000e2/22222222-2222-4222-8222-222222222222.webm')$$, 'joindre à son résultat l’enregistrement d’un autre élève');
select t_refus($$insert into tentatives (activite_id, titre, niveau, competence, score, max, enregistrement) values ('x','X','B1','PO',1,4,'70000000-0000-0000-0000-0000000000e1/../autre.webm')$$, 'chemin d’enregistrement mal formé');
with m as (update storage.objects set name = '70000000-0000-0000-0000-0000000000e2/x.webm' returning 1) select t_ok((select count(*) from m) = 0, 'renommer ou déplacer un enregistrement : aucune règle ne le permet');

-- ─── Qui peut écouter ───
select set_config('request.jwt.claim.sub','70000000-0000-0000-0000-0000000000e2',false);
select t_ok((select count(*) from storage.objects) = 0, 'un autre élève ne voit pas l’enregistrement');
with s as (delete from storage.objects returning 1) select t_ok((select count(*) from s) = 0, 'un autre élève n’efface rien');
select set_config('request.jwt.claim.sub','70000000-0000-0000-0000-0000000000a1',false);
select t_ok((select count(*) from storage.objects) = 1, 'le professeur lié peut écouter l’enregistrement');
with s as (delete from storage.objects returning 1) select t_ok((select count(*) from s) = 0, 'le professeur n’efface pas l’enregistrement de son élève');
select t_refus($$insert into storage.objects (bucket_id, name) values ('productions-orales', '70000000-0000-0000-0000-0000000000e1/33333333-3333-4333-8333-333333333333.webm')$$, 'le professeur dépose un fichier dans le dossier de l’élève');
select set_config('request.jwt.claim.sub','70000000-0000-0000-0000-0000000000a2',false);
select t_ok((select count(*) from storage.objects) = 0, 'un professeur non lié n’y a pas accès');
reset role;
insert into storage.objects (bucket_id, name, owner) values ('productions-orales', 'pas-un-identifiant/x.webm', null);
set role authenticated; select set_config('request.jwt.claim.sub','70000000-0000-0000-0000-0000000000a1',false);
select t_ok((select count(*) from storage.objects) = 1, 'un dossier mal nommé ne bloque pas la lecture des autres');

-- ─── Accès expiré ───
reset role;
update profils set abonnement_fin = now() - interval '1 hour' where email = 'paul@test.fr';
set role authenticated; select set_config('request.jwt.claim.sub','70000000-0000-0000-0000-0000000000a1',false);
select t_ok((select count(*) from storage.objects) = 0, 'accès de l’élève expiré : le professeur ne l’écoute plus');
select set_config('request.jwt.claim.sub','70000000-0000-0000-0000-0000000000e1',false);
select t_ok((select count(*) from storage.objects) = 1, 'l’élève garde l’accès à ses enregistrements');
select t_refus($$insert into storage.objects (bucket_id, name) values ('productions-orales', '70000000-0000-0000-0000-0000000000e1/44444444-4444-4444-8444-444444444444.webm')$$, 'accès expiré : déposer un enregistrement');
reset role;
update profils set abonnement_fin = now() + interval '30 days' where email = 'paul@test.fr';

-- ─── Limite et suppression ───
insert into storage.objects (bucket_id, name, owner)
  select 'productions-orales', '70000000-0000-0000-0000-0000000000e1/' || gen_random_uuid() || '.webm', '70000000-0000-0000-0000-0000000000e1' from generate_series(1, 299);
set role authenticated; select set_config('request.jwt.claim.sub','70000000-0000-0000-0000-0000000000e1',false);
select t_refus($$insert into storage.objects (bucket_id, name) values ('productions-orales', '70000000-0000-0000-0000-0000000000e1/55555555-5555-4555-8555-555555555555.webm')$$, 'plus de 300 enregistrements');
with s as (delete from storage.objects returning 1) select t_ok((select count(*) from s) = 300, 'l’élève efface tous ses enregistrements (avant de supprimer son compte)');
reset role;
select t_ok((select count(*) from storage.objects) = 1, 'le fichier qui n’est pas à l’élève reste en place');
\echo 'Enregistrements : tous les tests sont passés.'
