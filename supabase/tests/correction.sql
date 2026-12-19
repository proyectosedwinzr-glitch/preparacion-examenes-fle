\set ON_ERROR_STOP 1
\pset tuples_only on
-- Grille d’évaluation du professeur (migration 006). Suite des autres tests : t_ok et t_refus existent déjà.

reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('60000000-0000-0000-0000-0000000000a1', 'karine@test.fr', '{"role":"professeur","nom":"Karine"}'),
 ('60000000-0000-0000-0000-0000000000a2', 'louis@test.fr', '{"role":"professeur","nom":"Louis"}'),
 ('60000000-0000-0000-0000-0000000000e1', 'maya@test.fr', '{"role":"eleve","nom":"Maya"}');
insert into liens (professeur_id, eleve_id, email_invite, initiateur_id, statut) values
 ('60000000-0000-0000-0000-0000000000a1', '60000000-0000-0000-0000-0000000000e1', 'maya@test.fr', '60000000-0000-0000-0000-0000000000a1', 'actif');

-- ─── L’élève enregistre sa production, sans pouvoir se corriger lui-même ───
set role authenticated; select set_config('request.jwt.claim.sub','60000000-0000-0000-0000-0000000000e1',false);
insert into tentatives (activite_id, titre, niveau, competence, examens, score, max, production, correction)
  values ('b1-pe-forum', 'Forum', 'B1', 'PE', '{delf}', 12, 20, 'À mon avis, ce projet est une bonne idée.', '{"note": 12}');
select id as tent from tentatives limit 1 \gset
select t_ok((select eleve_id = auth.uid() and faite_le > now() - interval '1 minute' from tentatives where id = :'tent'), 'l’élève enregistre sa production (identifiant et date fixés par la base)');
select t_refus($$insert into tentatives (activite_id, titre, niveau, competence, score, max, note_prof) values ('x','X','B1','PE',1,20,20)$$, 'l’élève enregistre un résultat avec une note du professeur');
select t_refus($$insert into tentatives (activite_id, titre, niveau, competence, score, max, commentaire_prof) values ('x','X','B1','PE',1,20,'Parfait')$$, 'l’élève enregistre un résultat avec un commentaire du professeur');
select t_refus($$insert into tentatives (activite_id, titre, niveau, competence, score, max, grille_prof) values ('x','X','B1','PE',1,20,'[{"critere":"Lexique","niveau":3}]')$$, 'l’élève enregistre un résultat avec une grille du professeur');
select t_refus($$insert into tentatives (activite_id, titre, niveau, competence, score, max, faite_le) values ('x','X','B1','CE',1,5,now() - interval '30 days')$$, 'l’élève antidate un résultat (série de jours)');
select t_refus(format($$select commenter_tentative(%L, 'Très bien', 20, '[{"critere":"Lexique","niveau":3}]')$$, :'tent'), 'l’élève remplit lui-même la grille');
select t_refus(format($$update tentatives set grille_prof = '[{"critere":"Lexique","niveau":3}]' where id = %L$$, :'tent'), 'l’élève modifie la grille');

-- ─── Le professeur lié remplit la grille ───
select set_config('request.jwt.claim.sub','60000000-0000-0000-0000-0000000000a1',false);
select commenter_tentative(:'tent', 'Bon plan, relis les accords.', 13.5,
  '[{"critere":"Respect de la consigne","niveau":2},{"critere":"Lexique","niveau":3},{"critere":"Correction grammaticale","niveau":1}]');
select t_ok((select jsonb_array_length(grille_prof) = 3 and note_prof = 13.5 and commentaire_prof = 'Bon plan, relis les accords.' from tentatives where id = :'tent'),
  'le professeur remplit la grille, note et commente');
select t_refus(format($$select commenter_tentative(%L, 'x', 10, '[{"critere":"Lexique","niveau":4}]')$$, :'tent'), 'un niveau hors de l’échelle (4)');
select t_refus(format($$select commenter_tentative(%L, 'x', 10, '[{"critere":"Lexique","niveau":-1}]')$$, :'tent'), 'un niveau négatif');
select t_refus(format($$select commenter_tentative(%L, 'x', 10, '[{"critere":"Lexique","niveau":"2"}]')$$, :'tent'), 'un niveau écrit en texte');
select t_refus(format($$select commenter_tentative(%L, 'x', 10, '[{"critere":"Lexique","niveau":1.5}]')$$, :'tent'), 'un niveau non entier');
select t_refus(format($$select commenter_tentative(%L, 'x', 10, '[{"critere":"  ","niveau":1}]')$$, :'tent'), 'un critère sans intitulé');
select t_refus(format($$select commenter_tentative(%L, 'x', 10, '[{"niveau":1}]')$$, :'tent'), 'un critère absent');
select t_refus(format($$select commenter_tentative(%L, 'x', 10, %L)$$, :'tent', jsonb_build_array(jsonb_build_object('critere', repeat('x', 301), 'niveau', 1))), 'un critère de plus de 300 caractères');
select t_refus(format($$select commenter_tentative(%L, 'x', 10, '[{"critere":"Lexique","niveau":1,"note":20}]')$$, :'tent'), 'une donnée en trop dans un critère');
select t_refus(format($$select commenter_tentative(%L, 'x', 10, %L)$$, :'tent', (select jsonb_agg(jsonb_build_object('critere', 'Critère ' || i, 'niveau', 2)) from generate_series(1, 13) i)), 'plus de 12 critères');
select t_refus(format($$select commenter_tentative(%L, 'x', 10, '{"critere":"Lexique","niveau":1}')$$, :'tent'), 'une grille qui n’est pas une liste');
select t_refus(format($$select commenter_tentative(%L, 'x', 10, '[1, 2]')$$, :'tent'), 'des critères qui ne sont pas des objets');
select t_ok((select jsonb_array_length(grille_prof) = 3 and note_prof = 13.5 from tentatives where id = :'tent'), 'une grille refusée ne change rien');
select commenter_tentative(:'tent', 'Bon plan, relis les accords.', 14);
select t_ok((select jsonb_array_length(grille_prof) = 3 and note_prof = 14 from tentatives where id = :'tent'), 'appel sans grille (ancienne version de l’application) : la grille est conservée');
select commenter_tentative(:'tent', 'Bon plan, relis les accords.', 14, '[]');
select t_ok((select grille_prof is null from tentatives where id = :'tent'), 'une grille vide efface la grille');
select commenter_tentative(:'tent', 'Bon plan, relis les accords.', 14, '[{"critere":"Lexique","niveau":3},{"critere":"Correction grammaticale","niveau":1}]');

-- ─── L’élève voit la grille ; personne d’autre ne la remplit ───
select set_config('request.jwt.claim.sub','60000000-0000-0000-0000-0000000000e1',false);
select t_ok((select grille_prof -> 1 ->> 'critere' = 'Correction grammaticale' and (grille_prof -> 1 ->> 'niveau')::int = 1 from tentatives where id = :'tent'),
  'l’élève voit la grille remplie par son professeur');
select set_config('request.jwt.claim.sub','60000000-0000-0000-0000-0000000000a2',false);
select t_ok((select count(*) from tentatives) = 0, 'un professeur non lié ne voit pas la production');
select t_refus(format($$select commenter_tentative(%L, 'Bien', 15, '[{"critere":"Lexique","niveau":2}]')$$, :'tent'), 'un professeur non lié remplit la grille');
reset role;
update profils set abonnement_fin = now() - interval '1 hour' where email = 'karine@test.fr';
set role authenticated; select set_config('request.jwt.claim.sub','60000000-0000-0000-0000-0000000000a1',false);
select t_refus(format($$select commenter_tentative(%L, 'Bien', 15, '[{"critere":"Lexique","niveau":2}]')$$, :'tent'), 'professeur dont l’accès a expiré : corriger');
reset role;
select t_ok((select (grille_prof -> 0 ->> 'niveau')::int = 3 from tentatives where id = :'tent'), 'la grille n’a pas été modifiée par les refus');
\echo 'Correction : tous les tests sont passés.'
