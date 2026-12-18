\set ON_ERROR_STOP 1
\pset tuples_only on
-- Grilles officielles d’évaluation (migration 009). Suite des autres tests : t_ok et t_refus existent déjà.

reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('90000000-0000-0000-0000-0000000000a1', 'vera@test.fr', '{"role":"professeur","nom":"Vera"}'),
 ('90000000-0000-0000-0000-0000000000e1', 'wassim@test.fr', '{"role":"eleve","nom":"Wassim"}');
insert into liens (professeur_id, eleve_id, email_invite, initiateur_id, statut) values
 ('90000000-0000-0000-0000-0000000000a1', '90000000-0000-0000-0000-0000000000e1', 'wassim@test.fr', '90000000-0000-0000-0000-0000000000a1', 'actif');

set role authenticated; select set_config('request.jwt.claim.sub','90000000-0000-0000-0000-0000000000e1',false);
insert into tentatives (activite_id, titre, niveau, competence, examens, score, max, production)
  values ('b1-pe-forum', 'Forum', 'B1', 'PE', '{delf}', 10, 20, 'À mon avis, ce projet est une bonne idée.');
select id as tent from tentatives where activite_id = 'b1-pe-forum' \gset
select t_refus(format($$select commenter_tentative(%L, 'x', null, '{"grille":"delf-b1-pe","titre":"DELF B1","criteres":[{"critere":"Lexique","colonne":"B1+","niveau":3,"points":5,"max":5}],"total":5,"sur":5}')$$, :'tent'),
  'l’élève remplit lui-même une grille officielle');

-- Grille DELF B1 remplie : 5 critères, 17,5 sur 25.
select set_config('request.jwt.claim.sub','90000000-0000-0000-0000-0000000000a1',false);
select '{"grille":"delf-b1-pe","titre":"DELF B1 — production écrite","criteres":[
  {"critere":"Réalisation de la tâche","colonne":"B1","niveau":2,"points":3,"max":5},
  {"critere":"Cohérence et cohésion","colonne":"B1+","niveau":3,"points":5,"max":5},
  {"critere":"Adéquation sociolinguistique","colonne":"B1","niveau":2,"points":3,"max":5},
  {"critere":"Lexique","colonne":"B1","niveau":2,"points":3,"max":5},
  {"critere":"Morphosyntaxe","colonne":"En dessous du niveau ciblé","niveau":1,"points":1,"max":5}],
  "anomalies":["Hors-sujet thématique"],"total":15,"sur":25}' as delf \gset
select commenter_tentative(:'tent', 'Bon plan.', null, :'delf');
select t_ok((select grille_prof ->> 'grille' = 'delf-b1-pe' and (grille_prof ->> 'total')::numeric = 15 and (grille_prof ->> 'sur')::numeric = 25
  and grille_prof -> 'anomalies' ->> 0 = 'Hors-sujet thématique' and note_prof is null from tentatives where id = :'tent'),
  'le professeur enregistre une grille officielle remplie (critères, points, anomalie, note sur 25)');

-- Grille modifiée à partir de la grille valide : chaque écart est refusé.
select t_refus(format($$select commenter_tentative(%L, 'x', null, %L)$$, :'tent', jsonb_set(:'delf'::jsonb, '{total}', '16')), 'total différent de la somme des points');
select t_refus(format($$select commenter_tentative(%L, 'x', null, %L)$$, :'tent', jsonb_set(:'delf'::jsonb, '{sur}', '20')), 'note maximale différente de la somme des maxima');
select t_refus(format($$select commenter_tentative(%L, 'x', null, %L)$$, :'tent', :'delf'::jsonb - 'total'), 'grille à points sans total');
select t_refus(format($$select commenter_tentative(%L, 'x', null, %L)$$, :'tent', jsonb_set(jsonb_set(:'delf'::jsonb, '{criteres,0,points}', '6'), '{total}', '18')), 'des points au-delà du maximum du critère');
select t_refus(format($$select commenter_tentative(%L, 'x', null, %L)$$, :'tent', jsonb_set(jsonb_set(:'delf'::jsonb, '{criteres,0,points}', '3.25'), '{total}', '15.25')), 'des points qui ne vont pas par demi-points');
select t_refus(format($$select commenter_tentative(%L, 'x', null, %L)$$, :'tent', jsonb_set(jsonb_set(:'delf'::jsonb, '{criteres,0,points}', '-1'), '{total}', '11')), 'des points négatifs');
select t_refus(format($$select commenter_tentative(%L, 'x', null, %L)$$, :'tent', jsonb_set(jsonb_set(jsonb_set(jsonb_set(:'delf'::jsonb, '{criteres,0,max}', '60'), '{criteres,0,points}', '60'), '{total}', '72'), '{sur}', '80')), 'un maximum de plus de 50 points');
select t_refus(format($$select commenter_tentative(%L, 'x', null, %L)$$, :'tent', jsonb_set(:'delf'::jsonb, '{criteres,0}', (:'delf'::jsonb #> '{criteres,0}') - 'max')), 'des points sans maximum');
select t_refus(format($$select commenter_tentative(%L, 'x', null, %L)$$, :'tent', jsonb_set(jsonb_set(jsonb_set(:'delf'::jsonb, '{criteres,0}', (:'delf'::jsonb #> '{criteres,0}') - 'points' - 'max'), '{total}', '12'), '{sur}', '20')), 'des critères avec points et d’autres sans');
select t_refus(format($$select commenter_tentative(%L, 'x', null, %L)$$, :'tent', jsonb_set(:'delf'::jsonb, '{criteres,0,niveau}', '7')), 'un niveau au-delà de 6');
select t_refus(format($$select commenter_tentative(%L, 'x', null, %L)$$, :'tent', jsonb_set(:'delf'::jsonb, '{criteres,0,niveau}', '1.5')), 'un niveau non entier');
select t_refus(format($$select commenter_tentative(%L, 'x', null, %L)$$, :'tent', jsonb_set(:'delf'::jsonb, '{criteres,0}', (:'delf'::jsonb #> '{criteres,0}') - 'colonne')), 'un critère sans intitulé de niveau');
select t_refus(format($$select commenter_tentative(%L, 'x', null, %L)$$, :'tent', jsonb_set(:'delf'::jsonb, '{criteres,0,colonne}', '"  "')), 'un intitulé de niveau vide');
select t_refus(format($$select commenter_tentative(%L, 'x', null, %L)$$, :'tent', jsonb_set(:'delf'::jsonb, '{criteres,0,critere}', to_jsonb(repeat('x', 301)))), 'un critère de plus de 300 caractères');
select t_refus(format($$select commenter_tentative(%L, 'x', null, %L)$$, :'tent', jsonb_set(:'delf'::jsonb, '{criteres,0,commentaire}', '"oui"')), 'une donnée en trop dans un critère');
select t_refus(format($$select commenter_tentative(%L, 'x', null, %L)$$, :'tent', jsonb_set(:'delf'::jsonb, '{note}', '20')), 'une donnée en trop dans la grille');
select t_refus(format($$select commenter_tentative(%L, 'x', null, %L)$$, :'tent', jsonb_set(:'delf'::jsonb, '{grille}', '"DELF B1"')), 'un identifiant de grille mal formé');
select t_refus(format($$select commenter_tentative(%L, 'x', null, %L)$$, :'tent', jsonb_set(:'delf'::jsonb, '{titre}', '""')), 'une grille sans titre');
select t_refus(format($$select commenter_tentative(%L, 'x', null, %L)$$, :'tent', jsonb_set(:'delf'::jsonb, '{criteres}', '[]')), 'une grille sans critère');
select t_refus(format($$select commenter_tentative(%L, 'x', null, %L)$$, :'tent', jsonb_set(:'delf'::jsonb, '{anomalies}', '[1]')), 'une anomalie qui n’est pas un texte');
select t_refus(format($$select commenter_tentative(%L, 'x', null, %L)$$, :'tent', jsonb_set(:'delf'::jsonb, '{anomalies}', (select jsonb_agg('Anomalie ' || i) from generate_series(1, 9) i))), 'plus de 8 anomalies');
select t_refus(format($$select commenter_tentative(%L, 'x', null, '"delf-b1-pe"')$$, :'tent'), 'une grille qui n’est ni une liste ni un objet');
select t_ok((select (grille_prof ->> 'total')::numeric = 15 from tentatives where id = :'tent'), 'une grille refusée ne change rien');

-- TCF : un niveau du CECR par tâche, sans points.
select commenter_tentative(:'tent', 'Bien.', 11, '{"grille":"tcf-ee","titre":"TCF — expression écrite","criteres":[{"critere":"Niveau attribué à la tâche","colonne":"B2","niveau":4}]}');
select t_ok((select grille_prof -> 'criteres' -> 0 ->> 'colonne' = 'B2' and not grille_prof ? 'total' and note_prof = 11 from tentatives where id = :'tent'),
  'grille du TCF : un niveau du CECR, sans points, avec une note sur 20 facultative');
select t_refus(format($$select commenter_tentative(%L, 'x', null, '{"grille":"tcf-ee","titre":"TCF","criteres":[{"critere":"Tâche","colonne":"B2","niveau":4}],"total":0,"sur":0}')$$, :'tent'),
  'une grille sans points ne porte ni total ni note maximale');

-- L’ancien format reste accepté ; une liste vide efface la grille.
select commenter_tentative(:'tent', 'Bien.', 12, '[{"critere":"Lexique","niveau":2}]');
select t_ok((select jsonb_typeof(grille_prof) = 'array' from tentatives where id = :'tent'), 'ancien format (critères notés de 0 à 3) toujours accepté');
select commenter_tentative(:'tent', 'Bien.', 12, '[]');
select t_ok((select grille_prof is null from tentatives where id = :'tent'), 'une liste vide efface la grille');
reset role;
select t_refus($$update tentatives set grille_prof = '{"grille":"delf-b1-pe","titre":"DELF B1","criteres":[{"critere":"Lexique","colonne":"B1","niveau":2,"points":3,"max":5}],"total":4,"sur":5}' where activite_id = 'b1-pe-forum'$$,
  'la base refuse une grille incohérente même sans passer par la correction');
\echo 'Grilles officielles : tous les tests sont passés.'
