# Tremplin FLE

Application web de préparation aux examens de français langue étrangère, en autonomie **et** avec son professeur.

- **Élève** : test de niveau, fiches des 8 examens (DELF, DALF, TCF, TCF Québec, TEF, Ev@lang, DFP de la CCI Paris, Certificat Voltaire), niveaux A1 à C2 avec fiches pédagogiques, révisions thématiques (lexique, cartes de mémorisation en révision espacée, quiz), rubrique « À revoir aujourd’hui » (activités ratées et notions corrigées qui reviennent à 1, 3 puis 7 jours, mots du lexique en boîtes de Leitner, progression enregistrée sur le compte), banque d’activités corrigées, examens blancs notés sur 100, retours de l’IA sur l’écrit et l’oral, enregistrement de sa prise de parole (réécoute, puis envoi au professeur si l’élève le choisit), plan d’amélioration relié aux contenus, objectif et compte à rebours avant l’examen.
- **Professeur** : tableau de bord avec alertes (productions à corriger, devoirs en retard, élèves inactifs, messages non lus), mêmes progrès que l’élève (y compris le vocabulaire des cartes : mots acquis, mots qui résistent), correction des productions avec la grille officielle de l’examen préparé par l’élève (DELF, DALF, TCF, TEF, DFP : critères, niveaux, points, anomalies) ou, à défaut, la grille de l’activité, écoute des prises de parole enregistrées, commentaire et note sur chaque activité, devoirs ciblés (y compris un examen blanc entier), pistes d’exploitation en classe sous chaque fiche, messagerie.
- **Lien élève ↔ professeur par courriel, dans les deux sens.** Le lien n’opère que si les deux comptes ont un accès valide (essai de 14 jours, abonnement ou code d’activation). Aucune commission sur les cours : chacun paie seulement son propre accès.

## Démarrer

```bash
npm install
npm run dev          # http://localhost:5173
```

Sans configuration, l’application tourne en **mode démonstration** : les données restent dans le navigateur, l’IA renvoie un retour simplifié et le tuteur répond à partir des fiches. On peut créer un compte élève puis un compte professeur dans le même navigateur pour tester le lien. Codes d’activation de démonstration : `DEMO-30`, `DEMO-365`, `DEMO-EXPIRE` (simule un accès expiré). Un compte dont l’adresse commence par `editeur` (par exemple `editeur@exemple.com`) ouvre l’espace éditeur.

## Vérifications

```bash
npm run typecheck      # TypeScript
npm run check:content  # cohérence du contenu, typographie, notation, test de niveau, plan, recherche
npm run check:orthographe  # orthographe de tout le contenu (Hunspell : sudo apt-get install hunspell hunspell-fr)
npm run build && npx vite preview --port 4173 & node scripts/e2e.cjs   # parcours complet dans Chromium
PGHOST=… PGPORT=… PGUSER=postgres supabase/tests/run.sh               # migrations et règles de sécurité (PostgreSQL 16)
```

GitHub Actions exécute les vérifications de types, de contenu, la compilation et les tests de la base à chaque modification, et publie la démo sur GitHub Pages à chaque fusion dans `main`.

## Contenu

| Élément | Quantité |
| --- | --- |
| Fiches d’examen | 8 |
| Fiches pédagogiques (avec piste pour le professeur) | 121, de A1 à C2 : le programme complet de chaque niveau, numéroté dans l’ordre conseillé et classé par domaine ; chacune avec au moins 10 activités d’entraînement et la progression de l’élève (91 fiches nouvelles à relire) |
| Révisions thématiques (lexique, expressions, texte modèle, quiz) | 18, trois par niveau, chacune avec au moins 10 activités d’entraînement (trois exercices de lexique générés, puis la banque) |
| Activités corrigées (QCM, textes à trous, productions, tâches orales) | 1074, dont 10 par compétence (CO, CE, PE, PO) et par niveau, 151 exercices de langue rattachés aux fiches, 10 activités pour les révisions, 8 pour le DELF , 37 sujets d’expression au format du TEF , 78 au format du DFP Affaires A2, B1, B2 et C1 et 58 au format du TCF (brouillons à relire), plus 33 nouveaux exercices de lexique générés à partir des révisions et 379 activités du programme par niveau (brouillons à relire) |
| Examens blancs complets, notés sur 100 | 6 : DELF A1, A2, B1, B2, DALF C1 et C2 (A1 et C2 : brouillons à valider) |
| Test de niveau | 24 questions graduées (A1 à C2) |

Tous les textes et sujets sont originaux ; aucun sujet officiel n’est repris. Les durées et barèmes sont indicatifs et doivent être vérifiés sur les sites officiels. **Relecture par un examinateur humain requise avant l’ouverture au public** : le cahier de relecture, grilles officielles d’évaluation comprises, se génère avec `node --experimental-strip-types scripts/export-revision.ts sortie.html`.

### Audios

Les documents de compréhension orale utilisent la synthèse vocale du navigateur, avec une voix par locuteur dans les dialogues (une ligne « Nom : réplique ») et une vitesse réglable. Pour utiliser un vrai enregistrement, déposez le fichier dans `public/audio/` et indiquez-le dans l’activité : `support: { …, fichierAudio: "audio/b1-co-radio.mp3" }`. Le nombre d’écoutes reste limité.

## Architecture

| Pièce | Choix | Fichiers |
| --- | --- | --- |
| Interface | React + TypeScript (Vite), web responsive, thème clair/sombre, installable et consultable hors connexion (PWA) | `src/`, `public/sw.js` |
| Contenu pédagogique | Données typées, versionnées dans le dépôt | `src/data/` |
| Parcours | Prochaine étape, suggestions, plan d’amélioration calculé, recherche dans les fiches | `src/lib/plan.ts`, `src/lib/recherche.ts` |
| Comptes et données | Supabase : connexion par lien magique (PKCE), Postgres avec sécurité par ligne (RLS), temps réel | `supabase/migrations/`, `src/lib/supabaseBackend.ts` |
| Mode démonstration | Même interface de données, stockage local | `src/lib/localBackend.ts` |
| IA | Fonction serveur : correction de l’écrit, retour sur l’oral (transcription), tuteur, plan structuré ; clé protégée, quota mensuel | `supabase/functions/ia/index.ts`, `src/lib/ai.ts` |
| Accès payant | Essai, codes d’activation à usage unique, branchement prévu pour un prestataire de paiement | `supabase/migrations/002_acces_codes_plan.sql` |
| Espace éditeur | Création et suivi des codes par lots, statistiques d’usage (comptes désignés dans la table `editeurs`) | `supabase/migrations/003_espace_editeur.sql`, `src/pages/Editeur.tsx` |
| Activités du professeur | Le professeur crée ses activités (QCM, texte à trous, production écrite, tâche orale) ou adapte celles de la banque ; seuls ses élèves liés les voient. Le contenu est vérifié avant affichage | `supabase/migrations/004_activites_perso.sql`, `src/lib/activitePerso.ts`, `src/pages/CreerActivite.tsx` |
| Groupes d’élèves | Le professeur range ses élèves en groupes privés (une classe, un horaire, un examen visé) : suivi, devoirs et exports filtrés par groupe, groupe entier coché d’un clic pour assigner | `supabase/migrations/005_groupes.sql`, `src/pages/Groupes.tsx` |
| Analyse pédagogique | Carnet d’erreurs (questions ratées à la dernière tentative, bonne réponse et explication), même vue pour l’élève et son professeur ; résultats de la classe par activité, question par question, avec les erreurs les plus fréquentes | `src/lib/analyse.ts`, `src/components/CarnetErreurs.tsx`, `src/pages/Analyse.tsx` |
| Révision espacée | Une erreur revient le lendemain ; une notion de grammaire ou de lexique corrigée revient à 1, 3 puis 7 jours ; les mots des cartes suivent les boîtes de Leitner (1, 3, 7, 14, 30 jours) ; un mot raté revient le jour même, et s’il est réussi le même jour, il revient encore le lendemain. Calculé à partir des résultats, sans IA. La progression des cartes est enregistrée sur le compte : elle suit l’élève d’un appareil à l’autre, et l’élève comme son professeur lié voient, thème par thème, les mots acquis, ceux à revoir et ceux qui résistent | `src/lib/revision.ts`, `src/lib/cartes.ts`, `src/components/VocabulaireCartes.tsx`, `supabase/migrations/008_cartes_memorisation.sql`, `010_cartes_rate_le.sql` |
| Grilles d’évaluation | Le professeur corrige chaque production écrite ou orale avec la grille officielle de l’examen visé par l’élève, et peut choisir celle d’un autre examen de l’activité. DELF A1 à DALF C2 (grilles de 2022) : critères, niveaux de performance, points, anomalies (hors-sujet, copie blanche, manque de matière, longueur), coefficient 2 du DALF C2 ; DELF A1, exercice 1 (formulaire) : un point par rubrique, sur 10 ; la note de la grille remplace la note sur 20. Oral du DELF A1 à B1 : grille de la seule partie travaillée. TCF et TCF Québec : un niveau du CECR par tâche, avec la note sur 20 qui lui correspond ; TEF : niveau du CECR et tranche de score comme repère (pas de grille publiée) ; DFP Affaires : critères et niveaux du Guide du candidat. Sans grille officielle, la grille de l’activité (maîtrise insuffisante, fragile, satisfaisante, très bonne) propose une note sur 20. L’élève voit la grille avant d’écrire ou de parler, puis remplie ; les examens blancs sont pondérés par les points de chaque grille ; les résultats de la classe montrent, grille par grille, les critères à reprendre. La base vérifie la grille remplie | `src/data/grillesOfficielles.ts`, `src/lib/grille.ts`, `src/components/GrilleEvaluation.tsx`, `supabase/migrations/006_grille_correction.sql`, `009_grilles_officielles.sql` |
| Enregistrement des prises de parole | L’élève s’enregistre (12 minutes au plus), se réécoute et, s’il le souhaite, joint l’enregistrement à son résultat. Seuls l’élève et son professeur lié peuvent l’écouter, par des liens temporaires. Fichiers privés : 12 Mo au plus, 300 par élève, effacés avec le compte. En démonstration, ils restent dans le navigateur | `supabase/migrations/007_enregistrements_oraux.sql`, `src/lib/audio.ts`, `src/components/EcouteEnregistrement.tsx` |
| Suivi de classe | Devoirs assignés à plusieurs élèves d’un coup ; export CSV du suivi de la classe et de l’historique de chaque élève (lisible par Excel) | `src/components/Assigner.tsx`, `src/lib/util.ts` |

Règles de sécurité clés (dans la base, pas seulement dans l’interface) : un professeur ne lit que les données des élèves liés par un lien accepté **et** dont les deux accès sont valides ; seule la personne invitée peut accepter ; sans accès valide, un élève n’enregistre plus de résultats ; personne ne peut modifier son propre accès, générer des codes, lire le journal des paiements ni écrire la note de son professeur ; la suppression d’un compte efface toutes ses données.

## Mise en production

Voir le guide pas à pas (en espagnol) : [docs/PUESTA-EN-LINEA.md](docs/PUESTA-EN-LINEA.md).

## État des tests

- **Navigateur** (`scripts/e2e.cjs`, mode démonstration) : 106 vérifications lors de la dernière exécution, avant la mise à jour des étapes de correction pour les grilles officielles (parcours à relancer), dont la progression des cartes enregistrée sur le compte (reprise de celle gardée sur l’appareil, mot qui résiste, même bilan pour l’élève et le professeur, effacée avec le compte), la typographie française des textes fixes de l’interface, l’enregistrement de la prise de parole (micro simulé : chronomètre, réécoute, enregistrement joint au résultat, écouté par le professeur puis par l’élève, effacé avec le compte), la révision espacée (horloge avancée de deux jours : activités et mots qui reviennent), la grille d’évaluation (note proposée, lecture par l’élève, synthèse de la classe, affichage sur téléphone), les groupes d’élèves (création, filtre, export, assignation), l’espace éditeur (création de codes, utilisation unique, suivi), l’activité créée par le professeur puis faite par l’élève, le carnet d’erreurs (une erreur réussie en refaisant l’activité sort de la liste), les résultats de la classe question par question, l’adaptation d’une activité de la banque et les exports CSV — pages légales sans compte, test de niveau, objectif et compte à rebours, invitation à partager, QCM, texte à trous, production écrite, prise de parole transcrite et commentée, cartes de mémorisation et quiz, plan relié aux contenus, menu mobile, accès expiré puis code d’activation, alertes du professeur, filtre « à corriger », commentaire et note, devoir assigné puis retiré, examen blanc assigné, pastille de message non lu, tuteur sans IA, export et suppression du compte, absence de défilement horizontal sur téléphone, aucune erreur JavaScript.
- **Orthographe** (`scripts/orthographe.ts`) : les 4 400 textes du contenu passent par le dictionnaire français Hunspell ; les mots volontairement absents (noms propres, fautes proposées comme pièges) sont listés avec leur raison dans `scripts/orthographe-exceptions.txt`.
- **Base de données** (`supabase/tests/`, PostgreSQL 16) : 226 scénarios de sécurité, dont l’espace éditeur, les activités des professeurs (lecture réservée aux élèves liés, modification par l’auteur seul), les groupes (invisibles des élèves) et la grille d’évaluation (remplie par le professeur lié seul, validée par la base ; l’élève n’écrit ni note, ni commentaire, ni grille, ni date dans son résultat) et les enregistrements oraux (dépôt dans son propre dossier seulement, 300 au plus ; écoute réservée à l’élève et à son professeur lié, qui la perd quand l’accès de l’élève expire ; aucun autre élève ou professeur n’y accède ; seul l’élève les efface ; chemin du fichier vérifié dans le résultat) et la progression des cartes (écrite par l’élève seul, au moyen d’une fonction qui vérifie les boîtes, les dates et le volume ; lue par l’élève et son professeur lié) et les grilles officielles (mêmes règles que l’application : points, niveaux, anomalies, total).
- **Contenu et logique** (`scripts/check-content.ts`) : identifiants, bonnes réponses, typographie française de tous les textes (apostrophes, espaces avant la ponctuation haute, guillemets, points de suspension), notation façon DELF, estimation du niveau, références du plan, recherche, découpage des dialogues.

**Non testé** : la connexion par lien magique et le temps réel sur un vrai projet Supabase, et les appels réels à l’IA (aucune clé API dans l’environnement de développement).
