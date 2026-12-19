\set ON_ERROR_STOP 1
\pset tuples_only on
-- Espace éditeur (migration 003). Suite de rls.sql et acces.sql : t_ok et t_refus existent déjà.

reset role;
insert into auth.users (id, email, raw_user_meta_data) values
 ('20000000-0000-0000-0000-0000000000ed', 'edwin@test.fr', '{"role":"professeur","nom":"Edwin"}'),
 ('20000000-0000-0000-0000-00000000000e', 'carla@test.fr', '{"role":"eleve","nom":"Carla"}');
insert into editeurs (user_id) values ('20000000-0000-0000-0000-0000000000ed');

-- ─── Un compte ordinaire n’a accès à rien ───
set role authenticated; select set_config('request.jwt.claim.sub','20000000-0000-0000-0000-00000000000e',false);
select t_ok(not est_editeur(), 'un compte ordinaire n’est pas éditeur');
select t_refus($$select editeur_generer_codes(5, 30)$$, 'un compte ordinaire génère des codes');
select t_refus($$select * from editeur_codes()$$, 'un compte ordinaire liste les codes');
select t_refus($$select editeur_stats()$$, 'un compte ordinaire lit les statistiques');
select t_refus($$insert into editeurs (user_id) values (auth.uid())$$, 'un compte ordinaire se déclare éditeur');

-- ─── L’éditeur génère, liste et suit les codes ───
select set_config('request.jwt.claim.sub','20000000-0000-0000-0000-0000000000ed',false);
select t_ok(est_editeur(), 'l’éditeur est reconnu');
select count(*) as nb from editeur_generer_codes(3, 90, ' pilote-décembre ', 'eleve') \gset
select t_ok(:nb = 3, 'l’éditeur génère un lot de 3 codes de 90 jours réservés aux élèves');
select t_refus($$select editeur_generer_codes(501, 30)$$, 'générer plus de 500 codes d’un coup');
select t_refus($$select editeur_generer_codes(1, 30, 'x', 'administrateur')$$, 'générer des codes pour un rôle inconnu');
select t_ok((select count(*) from editeur_codes('pilote-décembre')) = 3 and (select bool_and(role = 'eleve' and jours = 90 and utilise_le is null) from editeur_codes('pilote-décembre')),
  'la liste du lot montre 3 codes libres (nom de lot nettoyé des espaces)');
select code as code_c from editeur_codes('pilote-décembre') limit 1 \gset

-- ─── Une élève utilise un code ; l’éditeur le voit ───
select set_config('request.jwt.claim.sub','20000000-0000-0000-0000-00000000000e',false);
select utiliser_code(:'code_c');
select set_config('request.jwt.claim.sub','20000000-0000-0000-0000-0000000000ed',false);
select t_ok((select utilise_par_email from editeur_codes('pilote-décembre') where code = :'code_c') = 'carla@test.fr', 'l’éditeur voit quel compte a utilisé le code');
select t_ok((editeur_stats()->>'codes_utilises')::int >= 1 and (editeur_stats()->>'eleves')::int >= 1 and (editeur_stats()->>'codes_libres')::int >= 2,
  'statistiques : comptes, codes libres et codes utilisés');
\echo 'Espace éditeur : tous les tests sont passés.'
