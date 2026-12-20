// Parcours complet en mode démonstration : node scripts/e2e.cjs [url]
// Joue l’élève puis le professeur dans le même navigateur (données locales partagées).
const { chromium } = require("playwright");
const URL = process.argv[2] || "http://localhost:4173/";
const OUT = process.env.SHOTS || "/tmp/e2e/shots";

(async () => {
  require("fs").mkdirSync(OUT, { recursive: true });
  // Micro simulé (signal de test) pour l’enregistrement des prises de parole.
  const browser = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, permissions: ["microphone"] });
  const page = await ctx.newPage();
  const erreurs = [];
  page.on("pageerror", (e) => erreurs.push(e.message));
  page.on("console", (m) => m.type() === "error" && erreurs.push(m.text()));
  let n = 0;
  const shot = (nom) => page.screenshot({ path: `${OUT}/${nom}.png`, fullPage: true });
  const ok = (cond, msg) => { if (!cond) throw new Error("ÉCHEC : " + msg); n++; console.log("✓ " + msg); };
  const voir = async (texte, msg) => { await page.getByText(texte).first().waitFor({ timeout: 6000 }); ok(true, msg); };
  const repondreQcm = async () => {
    await page.locator(".question").first().waitFor();
    const qs = page.locator(".question");
    for (let i = 0; i < (await qs.count()); i++) await qs.nth(i).locator(".option").first().click();
    await page.getByRole("button", { name: "Valider mes réponses" }).click();
  };
  const connexion = async (role, nom, email) => {
    await page.goto(URL);
    await page.getByText(role === "eleve" ? "Je prépare un examen" : "J’accompagne des élèves").click();
    await page.getByLabel("Prénom et nom").fill(nom);
    await page.getByLabel("Adresse électronique").fill(email);
    await page.getByRole("button", { name: "Entrer" }).click();
    await page.waitForSelector(".entete");
  };
  const deconnexion = async () => { await page.goto(URL + "#/compte"); await page.getByRole("button", { name: "Se déconnecter" }).click(); await page.waitForSelector(".connexion"); };
  // Nombre d’enregistrements audio gardés par le mode démonstration (IndexedDB).
  const nbAudios = () => page.evaluate(() => new Promise((res, rej) => {
    const r = indexedDB.open("tremplin-demo-audio", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("enregistrements");
    r.onerror = () => rej(r.error);
    r.onsuccess = () => {
      const c = r.result.transaction("enregistrements").objectStore("enregistrements").count();
      c.onsuccess = () => { r.result.close(); res(c.result); };
      c.onerror = () => rej(c.error);
    };
  }));
  // Lecteur d’un enregistrement : adresse locale, durée connue (≈ 1,6 s) et lecture prête au début.
  const lecteurPret = async (lecteur) => {
    await lecteur.waitFor();
    await page.waitForFunction((el) => el.readyState >= 1 && Number.isFinite(el.duration) && el.currentTime === 0 && !el.seeking, await lecteur.elementHandle(), { timeout: 6000 });
    const duree = await lecteur.evaluate((el) => el.duration);
    return (await lecteur.getAttribute("src")).startsWith("blob:") && duree > 1 && duree < 4;
  };
  const dansJours = (j) => { const d = new Date(); d.setDate(d.getDate() + j); return d.toISOString().slice(0, 10); };

  // 0. Page de connexion et pages légales accessibles sans compte
  await page.goto(URL); await shot("01-connexion");
  await page.getByRole("link", { name: "conditions d’utilisation" }).click();
  await voir("Mentions et non-affiliation", "conditions et confidentialité lisibles sans compte");
  ok((await page.locator("#confidentialite li").first().textContent()).startsWith("Compte\u00a0: adresse"), "typographie : espace insécable avant les deux-points, y compris dans les textes fixes");

  // 1. Élève : inscription, test de niveau, objectif
  await connexion("eleve", "Lucía Gómez", "lucia@exemple.com");
  await voir("Commencez par situer votre niveau", "nouvel élève : la prochaine étape est le test de niveau");
  await page.getByRole("link", { name: "Passer le test de niveau" }).click();
  await page.getByRole("button", { name: "Commencer le test" }).click();
  for (let i = 0; i < 24; i++) {
    await page.locator(".option").first().click();
    await page.getByRole("button", { name: /Question suivante|Voir mon résultat/ }).click();
  }
  await voir("Votre niveau estimé", "test de niveau terminé : niveau estimé et détail par niveau");
  await shot("02-test-niveau");
  await page.goto(URL + "#/");
  await page.getByLabel("Examen visé").selectOption("delf");
  await page.getByLabel("Niveau visé").selectOption("B1");
  await page.getByLabel("Date de l’examen").fill(dansJours(30));
  await voir("J-30", "objectif enregistré : compte à rebours avant l’examen");

  // 2. Invitation du professeur, message prêt à partager
  await page.goto(URL + "#/liens");
  await page.getByLabel("Adresse électronique").fill("prof@exemple.com");
  await page.getByRole("button", { name: "Inviter" }).click();
  await voir("Invitation enregistrée", "invitation envoyée au professeur");
  ok(await page.getByRole("link", { name: "Envoyer par WhatsApp" }).isVisible(), "message d’invitation prêt à partager (WhatsApp, courriel, copie)");

  // 3. Activités : QCM, texte à trous, production écrite, oral avec transcription
  await page.goto(URL + "#/activite/b1-ce-teletravail");
  await repondreQcm();
  await voir(/Résultat\s:\s\d \/ 5/, "QCM corrigé avec explications");
  await voir("Activité suivante", "résultat enregistré, activité suivante proposée");
  await page.goto(URL + "#/activite/b1-ls-imparfait-pc");
  const champs = ["etais", "pleuvait", "a sonné", "déjeunions", "a compris"];
  for (let i = 0; i < champs.length; i++) await page.getByLabel(`Réponse ${i + 1}`).fill(champs[i]);
  await page.getByRole("button", { name: "Valider" }).click();
  await voir("Presque : vérifiez les accents.", "faute d’accent signalée (4/5)");
  await page.goto(URL + "#/activite/b1-pe-forum");
  await page.getByLabel("Votre texte").fill(("À mon avis, ce projet est une bonne idée. D’abord, le centre-ville serait plus calme. De plus, les familles pourraient se promener sans danger. Cependant, les commerçants ont peur de perdre des clients. ").repeat(4));
  await page.getByRole("button", { name: "Envoyer à la correction IA" }).click();
  await voir("Connecteurs repérés", "production écrite corrigée (mode démo)");
  await page.goto(URL + "#/activite/b1-po-point-de-vue");
  await page.getByRole("button", { name: "● Enregistrer", exact: true }).click();
  await page.getByRole("button", { name: /■ Arrêter \(0:0\d\)/ }).waitFor();
  ok(await page.getByRole("button", { name: /Enregistrer \(note|Enregistrer mon auto-évaluation/ }).isDisabled(), "enregistrement en cours : chronomètre, résultat bloqué jusqu’à l’arrêt");
  await page.waitForTimeout(1600);
  await page.getByRole("button", { name: /■ Arrêter/ }).click();
  ok(await lecteurPret(page.getByLabel("Votre enregistrement")), "prise de parole enregistrée (micro simulé) : l’élève peut se réécouter");
  ok(await page.getByLabel(/Joindre l’enregistrement à mon résultat/).isChecked(), "l’enregistrement sera joint au résultat (choix par défaut, modifiable)");
  await page.getByLabel("Transcription (modifiable)").fill(("Ce document parle des réseaux sociaux. À mon avis, les adolescents passent trop de temps sur leur téléphone. D’abord, ils dorment moins. Ensuite, ils lisent moins. Pour conclure, il faut apprendre à les utiliser. ").repeat(2));
  await page.getByRole("button", { name: "Obtenir un retour sur ma prise de parole" }).click();
  await page.getByRole("heading", { name: "Correction" }).waitFor();
  await page.getByRole("button", { name: /Enregistrer \(note de l’IA/ }).click();
  await voir("Note enregistrée", "prise de parole transcrite, commentée et enregistrée");
  await voir("Enregistrement joint à votre résultat.", "enregistrement audio joint au résultat");
  ok((await nbAudios()) === 1, "mode démo : l’enregistrement est gardé dans le navigateur (IndexedDB)");

  // 4. Révisions thématiques : cartes et quiz
  // Progression gardée sur l’appareil par une version précédente (sans compte) : reprise sur le compte.
  await page.evaluate(() => localStorage.setItem("tremplin-cartes-b1-environnement", JSON.stringify(["le recyclage"])));
  await page.goto(URL + "#/revisions/b1-travail");
  await page.getByRole("button", { name: "Cartes de mémorisation" }).click();
  await page.locator(".carte-memoire").click();
  await page.getByRole("button", { name: "Je savais" }).click();
  await voir("1 / 8 mots acquis", "cartes de mémorisation : progression enregistrée");
  ok((await page.locator(".cartes").textContent()).startsWith("7 cartes pour aujourd’hui"), "révision espacée : le mot su sort des cartes du jour");
  await page.locator(".carte-memoire").click();
  await page.getByRole("button", { name: "À revoir" }).click();
  await page.getByText("(1 à revoir, 6 nouvelles)").waitFor();
  ok((await page.locator(".cartes").textContent()).startsWith("7 cartes pour aujourd’hui (1 à revoir, 6 nouvelles) · 1 / 8 mots acquis"), "un mot à revoir reste dans les cartes du jour");
  await shot("03-cartes");
  ok(await page.evaluate(() => localStorage.getItem("tremplin-cartes-b1-environnement") === null && JSON.parse(localStorage.getItem("tremplin-demo-v1")).cartes.length === 2),
    "progression des cartes enregistrée sur le compte, y compris celle gardée jusqu’ici sur l’appareil");
  await page.getByRole("link", { name: "Faire le quiz" }).click();
  await repondreQcm();
  await voir(/Résultat\s:\s\d \/ 8/, "quiz de lexique généré et noté");

  // 5. Progrès et plan d’amélioration structuré
  await page.goto(URL + "#/progres");
  await voir("Test de niveau :", "résultat du test visible dans les progrès");
  const vocEleve = (await page.locator(".bilan-cartes").textContent()).replace(/[\u00a0\u202f]/g, " ");
  ok(vocEleve.includes("Le travail") && vocEleve.includes("1 / 8 mots acquis · 1 mot à revoir aujourd’hui") && vocEleve.includes("Mots qui résistent : le stage") && vocEleve.includes("L’environnement"),
    "progrès : vocabulaire des cartes, thème par thème (mots acquis, à revoir, qui résistent)");
  await voir("Fiches pédagogiques", "progrès : avancement par fiche pédagogique et par révision thématique");
  await voir(/Examen visé, DELF/, "progrès : activités faites pour l’examen visé, par compétence");
  await page.getByRole("button", { name: "Créer mon plan" }).click();
  await voir("Semaine 1 : comprendre et pratiquer", "plan d’amélioration créé");
  ok((await page.locator(".lien-tache").count()) >= 3, "chaque tâche du plan renvoie à une fiche, une révision, une activité ou un examen blanc");
  await shot("04-plan");
  await page.goto(URL + "#/");
  await voir("jour d’affilée", "accueil : série et rythme de travail");
  await shot("05-accueil-eleve");
  await page.goto(URL + "#/fiche/b1-conditionnel");
  ok(await page.getByText(/activités? faites? sur \d+/).first().isVisible(), "fiche : l’élève voit combien d’activités il a faites");
  ok(await page.getByRole("link", { name: /^(Commencer|Continuer)$/ }).first().isVisible(), "fiche : un bouton mène à la prochaine activité à faire");
  ok(await page.getByText(/^Fiche \d+ sur \d+$/).first().isVisible(), "fiche : position dans le programme du niveau, avec fiche précédente et suivante");
  await page.goto(URL + "#/niveaux/A1");
  await voir("numérotées dans l’ordre conseillé", "niveau : fiches dans l’ordre de progression, filtrables par domaine");
  await page.getByRole("button", { name: "Phonétique et orthographe" }).click();
  ok(await page.getByText("L’alphabet, les accents et les sons du français").first().isVisible(), "niveau : le filtre par domaine affiche la fiche de phonétique");
  ok(await page.getByText(/\d+ \/ \d+ activités faites/).first().isVisible(), "niveau : l’élève voit son avancement dans chaque fiche");
  await page.goto(URL + "#/revisions/a1-famille");
  await voir("S’entraîner sur ce thème", "révision thématique : liste d’activités d’entraînement avec la progression de l’élève");

  // 6. Navigation mobile : menu « Plus »
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Plus" }).click();
  await page.getByRole("dialog", { name: "Toutes les rubriques" }).waitFor();
  await shot("06-menu-plus");
  await page.getByRole("dialog").getByRole("link", { name: "Révisions" }).click();
  await voir("Révisions thématiques", "menu « Plus » : toutes les rubriques accessibles sur téléphone");
  await page.setViewportSize({ width: 1280, height: 900 });

  // 7. Accès : code expiré puis code valide
  await page.goto(URL + "#/compte");
  await page.getByLabel("Code d’activation").fill("DEMO-EXPIRE");
  await page.getByRole("button", { name: "Activer le code" }).click();
  await voir("Votre accès a expiré :", "accès expiré : bandeau d’avertissement");
  await page.goto(URL + "#/activite/a1-ls-articles");
  await repondreQcm();
  await voir("le résultat n’est pas enregistré", "accès expiré : le résultat n’est pas enregistré");
  await page.goto(URL + "#/compte");
  await page.getByLabel("Code d’activation").fill("demo-30");
  await page.getByRole("button", { name: "Activer le code" }).click();
  await voir("Code accepté", "code d’activation accepté (minuscules acceptées)");
  await deconnexion();

  // 8. Professeur : invitation, alertes, correction, devoirs, examen blanc, message
  await connexion("professeur", "Edwin Martín", "prof@exemple.com");
  await page.goto(URL + "#/liens");
  await voir("souhaite se lier à votre compte", "le professeur voit l’invitation de l’élève");
  await page.getByRole("button", { name: "Accepter" }).click();
  await page.getByText("lié", { exact: true }).waitFor();
  await page.goto(URL + "#/");
  await voir("2 productions à corriger", "alerte : productions écrite et orale à corriger");
  ok(await page.getByText(/DELF B1 · J-30|DELF B1/).first().isVisible(), "le professeur voit l’objectif et la date d’examen de l’élève");
  await shot("07-accueil-prof");
  const [dlSuivi] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Exporter le suivi (CSV)" }).click()]);
  const suivi = require("fs").readFileSync(await dlSuivi.path(), "utf8").split("\r\n");
  ok(suivi[0].startsWith("﻿Élève;Adresse;") && suivi[1].startsWith("Lucía Gómez;lucia@exemple.com;") && suivi[1].includes(";2;"), "export CSV du suivi de la classe (une ligne par élève)");
  await page.getByRole("link", { name: "Lucía Gómez" }).first().click();
  await page.getByRole("heading", { name: "Progrès de Lucía Gómez" }).waitFor();
  const vocProf = (await page.locator(".bilan-cartes").textContent()).replace(/[\u00a0\u202f]/g, " ");
  ok(vocProf === vocEleve, "le professeur voit le vocabulaire des cartes de l’élève, comme l’élève");
  await page.locator(".bilan-cartes").screenshot({ path: `${OUT}/21-vocabulaire-prof.png` });
  await page.getByRole("button", { name: "À corriger (2)" }).click();
  ok((await page.locator(".historique > li").count()) === 2, "filtre « à corriger » : seulement les productions en attente");
  const ligneOrale = page.locator(".ligne-hist").filter({ hasText: "Expression d’un point de vue" });
  ok((await ligneOrale.textContent()).includes("🎧"), "historique : la prise de parole signale son enregistrement");
  await ligneOrale.click();
  ok(await lecteurPret(page.getByLabel("Enregistrement de la prise de parole")), "le professeur écoute l’enregistrement de la prise de parole");
  const grilleOrale = page.locator(".grille-eval");
  ok((await grilleOrale.locator(".choix-grille select").inputValue()) === "delf-b1-po" && (await grilleOrale.locator(".choix-grille select option:checked").textContent()) === "DELF B1 — production orale, expression d’un point de vue",
    "prise de parole : grille officielle de l’examen visé par l’élève (DELF B1, partie 3)");
  ok((await grilleOrale.locator(".critere-eval").count()) === 4 && (await grilleOrale.getByRole("group", { name: "Réalisation de la tâche : expression d’un point de vue (5 à 7 minutes)" }).count()) === 1
    && (await grilleOrale.getByRole("group", { name: "Maîtrise du système phonologique" }).count()) === 1,
    "prise de parole B1 : réalisation de la tâche de la partie 3 et trois critères linguistiques, dont la phonologie");
  await grilleOrale.getByRole("group", { name: "Réalisation de la tâche : expression d’un point de vue (5 à 7 minutes)" }).getByLabel("B1+ (4 points)", { exact: true }).check();
  await grilleOrale.getByRole("group", { name: "Lexique" }).getByLabel("B1 (3 points)", { exact: true }).check();
  await grilleOrale.getByRole("group", { name: "Morphosyntaxe" }).getByLabel("B1 (2,5 points)", { exact: true }).check();
  await grilleOrale.getByRole("group", { name: "Maîtrise du système phonologique" }).getByLabel("B1 (2,5 points)", { exact: true }).check();
  ok((await grilleOrale.locator(".note-proposee").textContent()).replace(/[\u00a0\u202f]/g, " ") === "Note de la grille : 12/17", "grille orale remplie : note sur 17, les points de la partie 3");
  await grilleOrale.getByRole("button", { name: "Effacer la grille" }).click();
  await shot("20-ecoute-prof");
  await page.locator(".ligne-hist").filter({ hasText: "Forum" }).click();
  const grilleEval = page.locator(".grille-eval");
  const niveauxGrille = {
    "Réalisation de la tâche": "B1+ (5 points)",
    "Cohérence et cohésion": "B1 (3 points)",
    "Adéquation sociolinguistique": "B1 (3 points)",
    "Lexique": "En dessous du niveau ciblé (1 point)",
    "Morphosyntaxe": "B1 (3 points)",
  };
  ok((await grilleEval.locator(".titre-grille").textContent()) === "DELF B1 — production écrite", "production écrite : grille officielle du DELF B1, l’examen visé par l’élève");
  ok((await grilleEval.locator(".critere-eval").count()) === 5 && (await grilleEval.locator(".case-anomalie").count()) === 5, "grille du DELF B1 : 5 critères et les anomalies (hors-sujet, copie blanche, manque de matière)");
  ok((await grilleEval.locator(".anomalies-grille input:checked").count()) === 0, "production assez longue : aucune anomalie de longueur cochée d’office");
  for (const [critere, niveau] of Object.entries(niveauxGrille)) await grilleEval.getByRole("group", { name: critere, exact: true }).getByLabel(niveau, { exact: true }).check();
  ok((await grilleEval.locator(".note-proposee").textContent()).replace(/[\u00a0\u202f]/g, " ") === "Note de la grille : 15/25", "grille remplie : note sur 25 (5 + 3 + 3 + 1 + 3)");
  ok((await page.getByLabel("Note /20 (facultatif)").count()) === 0, "grille à points : la note de la grille remplace la note sur 20");
  await grilleEval.locator(".case-anomalie").filter({ hasText: "Hors-sujet thématique" }).locator("input").check();
  ok(await grilleEval.getByRole("group", { name: "Lexique", exact: true }).getByLabel("B1+ (5 points)", { exact: true }).isDisabled(), "hors-sujet thématique coché : « B1+ » impossible en lexique");
  await grilleEval.locator(".case-anomalie").filter({ hasText: "Hors-sujet thématique" }).locator("input").uncheck();
  await shot("17-grille-correction");
  await page.setViewportSize({ width: 390, height: 844 });
  await grilleEval.screenshot({ path: `${OUT}/17b-grille-mobile.png` });
  ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 390, "grille d’évaluation sur téléphone : pas de défilement horizontal");
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByLabel("Commentaire du professeur").fill("Bon plan. Varie les connecteurs et relis les accords.");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await voir("Correction enregistrée", "grille, commentaire et note du professeur enregistrés");
  ok((await page.locator(".ligne-hist").filter({ hasText: "Forum" }).textContent()).replace(/[\u00a0\u202f]/g, " ").includes("prof : 15/25"), "historique : note du professeur sur la grille officielle (15/25)");
  const [dlCsv] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Exporter (CSV)" }).click()]);
  const contenuCsv = require("fs").readFileSync(await dlCsv.path(), "utf8");
  ok(contenuCsv.startsWith("\ufeffDate;Activité;") && contenuCsv.includes("Varie les connecteurs"), "export CSV des résultats de l’élève, lisible par Excel");
  ok(contenuCsv.includes(";15;25;") && contenuCsv.includes("DELF B1 — production écrite ; Réalisation de la tâche : B1+ (5/5)") && contenuCsv.includes("Lexique : En dessous du niveau ciblé (1/5)") && contenuCsv.includes("note : 15/25"), "export CSV : note et grille officielle du professeur");
  await page.getByRole("button", { name: "Assigner une activité" }).click();
  await page.locator(".modale select").selectOption("b2-ls-subjonctif");
  await page.locator(".modale").getByLabel(/Consigne personnelle/).fill("Révise la fiche sur le subjonctif avant.");
  await page.locator(".modale").getByRole("button", { name: "Envoyer" }).click();
  await page.getByText("à faire").first().waitFor();
  await page.getByRole("button", { name: "Assigner une activité" }).click();
  await page.locator(".modale select").selectOption("b1-ls-relatifs");
  await page.locator(".modale").getByRole("button", { name: "Envoyer" }).click();
  await page.locator(".liste li").filter({ hasText: "Qui, que, où ou dont" }).getByRole("button", { name: "Retirer" }).click();
  await page.locator(".liste li").filter({ hasText: "Qui, que, où ou dont" }).waitFor({ state: "detached" });
  ok(true, "devoir assigné, puis devoir retiré par le professeur");
  await page.getByLabel("Votre message").fill("Bravo pour ton travail cette semaine !");
  await page.locator(".fil-messages").getByRole("button", { name: "Envoyer" }).click();
  await voir("Bravo pour ton travail", "message envoyé à l’élève");
  await page.goto(URL + "#/fiche/b1-conditionnel");
  await voir("Piste d’exploitation en classe", "fiche : piste d’exploitation visible par le professeur");
  await page.goto(URL + "#/examens-blancs/delf-b2-1");
  await page.getByRole("button", { name: "Assigner l’examen à mes élèves" }).click();
  await page.locator(".modale").getByLabel("Lucía Gómez").check();
  await shot("12-assigner");
  await page.locator(".modale").getByRole("button", { name: "Envoyer" }).click();
  await voir("6 devoirs envoyés.", "examen blanc complet assigné (6 épreuves)");
  // Activité créée par le professeur
  await page.goto(URL + "#/activites");
  await page.getByRole("link", { name: "Créer une activité" }).click();
  await page.getByLabel("Titre", { exact: true }).fill("Le passé composé au marché");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await voir("Question 1 : écrivez l’énoncé et au moins deux réponses différentes.", "création d’activité : le formulaire signale ce qui manque");
  await page.getByLabel("Énoncé").fill("Hier, Paul ___ au marché avec sa sœur.");
  await page.getByLabel(/Réponses \(une par ligne/).fill("est allé\na allé\nest allée");
  await page.getByLabel("Explication montrée après la réponse").fill("Aller se conjugue avec être ; le participe s’accorde avec le sujet : Paul est allé.");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await voir("Activité enregistrée", "le professeur crée sa propre activité (QCM)");
  await shot("13-creer-activite");
  await page.getByRole("button", { name: "Assigner à mes élèves" }).click();
  await page.locator(".modale").getByLabel("Lucía Gómez").check();
  await page.locator(".modale").getByRole("button", { name: "Envoyer" }).click();
  await voir("Devoir envoyé.", "l’activité créée s’assigne comme celles de la banque");
  await page.goto(URL + "#/activites");
  await page.getByLabel("Origine").selectOption("perso");
  ok((await page.locator(".mini-carte").count()) === 1 && (await page.locator(".mini-carte").first().textContent()).includes("Mon activité"), "filtre « Mes activités » dans la banque");
  await page.locator(".mini-carte").first().getByRole("link", { name: "Modifier" }).click();
  await page.getByLabel("Durée (min)").fill("5");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await voir("Activité enregistrée", "le professeur modifie son activité");
  await page.goto(URL + "#/activite/b1-ls-relatifs");
  await page.getByRole("link", { name: "Adapter" }).click();
  await voir("adaptez-la librement, l’original de la banque ne change pas", "adapter une activité de la banque : copie modifiable");
  ok((await page.getByLabel("Titre", { exact: true }).inputValue()).length > 0 && (await page.locator(".bloc-item").count()) > 1, "la copie reprend le titre et les questions de l’original");
  await deconnexion();

  // 9. Élève : retour du professeur, message non lu, devoir, examens blancs
  await connexion("eleve", "Lucía Gómez", "lucia@exemple.com");
  ok((await page.locator(".nav-haut .pastille").first().textContent()) === "1", "pastille : 1 message non lu");
  await voir("Un devoir de votre professeur vous attend", "accueil : le devoir devient la prochaine étape");
  await page.getByRole("link", { name: "Faire le devoir" }).click();
  await page.getByText("Devoir de votre professeur.").waitFor();
  await repondreQcm();
  await voir("devoir rendu à votre professeur", "devoir rendu");
  await page.goto(URL + "#/progres");
  await page.locator(".ligne-hist").filter({ hasText: "Forum" }).click();
  await voir("Varie les connecteurs", "l’élève lit le commentaire du professeur");
  const ligneGrille = page.locator(".grille-vue dl > div").filter({ hasText: "Lexique" });
  ok((await page.locator(".grille-vue dl > div").count()) === 5 && (await ligneGrille.textContent()).replace(/[\u00a0\u202f]/g, " ").includes("En dessous du niveau ciblé · 1/5"), "l’élève lit la grille officielle remplie par son professeur");
  ok((await page.locator(".commentaire-prof b").first().textContent()).replace(/[\u00a0\u202f]/g, " ") === "Correction du professeur : 15/25", "l’élève voit la note de son professeur");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".commentaire-prof").screenshot({ path: `${OUT}/18-grille-eleve-mobile.png` });
  ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 390, "grille lue par l’élève sur téléphone : pas de défilement horizontal");
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.locator(".ligne-hist").filter({ hasText: "Expression d’un point de vue" }).click();
  ok(await lecteurPret(page.getByLabel("Enregistrement de la prise de parole")), "l’élève réécoute son enregistrement dans ses progrès");
  await page.goto(URL + "#/messages");
  await voir("Bravo pour ton travail cette semaine !", "l’élève lit le message");
  await page.waitForTimeout(300);
  ok((await page.locator(".nav-haut .pastille").count()) === 0, "message lu : la pastille disparaît");
  await page.goto(URL + "#/examens-blancs");
  ok((await page.locator(".carte-lien").count()) === 4, "4 examens blancs : DELF A2, B1, B2 et DALF C1");
  await page.goto(URL + "#/examens-blancs/delf-b1-1");
  await page.getByRole("link", { name: /CO, document 1/ }).click();
  await page.getByText("Retour à l’examen blanc").waitFor();
  await repondreQcm();
  await page.getByText("Retour à l’examen blanc").click();
  await voir("1/2 parties faites", "examen blanc : avancement par épreuve");
  await page.goto(URL + "#/tuteur");
  await page.getByLabel("Votre question").fill("Quand faut-il employer le subjonctif ?");
  await page.getByRole("button", { name: "Envoyer" }).click();
  await voir("Fiche B2 : Le subjonctif", "tuteur sans IA : il renvoie vers la bonne fiche");
  await page.goto(URL + "#/");
  await page.getByRole("link", { name: "Le passé composé au marché" }).click();
  await voir("Activité d’Edwin Martín", "l’élève ouvre l’activité créée par son professeur");
  await page.getByRole("radio", { name: "a allé", exact: true }).check();
  await page.getByRole("button", { name: "Valider mes réponses" }).click();
  await page.getByRole("heading", { name: /Résultat.*0 \/ 1/ }).waitFor();
  await voir("le participe s’accorde avec le sujet", "réponse fausse : l’explication du professeur s’affiche");
  await voir("devoir rendu à votre professeur", "devoir de l’activité créée rendu");
  await page.goto(URL + "#/progres");
  const blocErreur = page.locator(".bloc-erreurs").filter({ hasText: "Le passé composé au marché" });
  await blocErreur.waitFor();
  ok((await blocErreur.textContent()).includes("Bonne réponse") && (await blocErreur.textContent()).includes("est allé"), "carnet d’erreurs : la question ratée, avec la bonne réponse");
  await shot("14-carnet-erreurs");
  await blocErreur.getByRole("link", { name: "Refaire l’activité" }).click();
  await page.getByRole("radio", { name: "est allé", exact: true }).check();
  await page.getByRole("button", { name: "Valider mes réponses" }).click();
  await page.getByRole("heading", { name: /Résultat.*1 \/ 1/ }).waitFor();
  await page.goto(URL + "#/progres");
  await page.locator(".carnet-erreurs").waitFor();
  ok((await blocErreur.count()) === 0 && (await page.locator(".carnet-erreurs").textContent()).includes("corrigée"), "erreur réussie en refaisant l’activité : elle sort du carnet");
  ok((await page.locator(".carnet-erreurs").textContent()).includes("à revoir demain"), "carnet d’erreurs : date de la prochaine révision");
  // Révision espacée : deux jours plus tard (horloge avancée dans un autre onglet, mêmes données)
  {
    const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 900 }, storageState: await ctx.storageState() });
    const p2 = await ctx2.newPage();
    p2.on("pageerror", (e) => erreurs.push(e.message));
    await p2.clock.setFixedTime(new Date(Date.now() + 2 * 86400000));
    await p2.goto(URL + "#/");
    const bloc = p2.locator(".a-revoir");
    await bloc.waitFor();
    const texte = (await bloc.textContent()).replace(/[\u00a0\u202f]/g, " ");
    ok(texte.includes("Raconter au passé") && texte.includes("1 erreur à corriger"), "révision espacée : l’activité ratée revient deux jours plus tard");
    ok(texte.includes("Cartes : Le travail") && texte.includes("2 mots à revoir"), "révision espacée : le mot su et le mot à revoir reviennent à leur tour");
    await p2.screenshot({ path: `${OUT}/19-a-revoir.png`, fullPage: true });
    await bloc.getByRole("link", { name: /Cartes\s:\sLe travail/ }).click();
    await p2.getByText("À revoir · quel est le mot ?").waitFor();
    ok((await p2.locator(".cartes").textContent()).startsWith("8 cartes pour aujourd’hui (2 à revoir, 6 nouvelles)"), "le lien ouvre les cartes du thème, les mots à revoir en premier");
    await p2.goto(URL + "#/revisions");
    ok((await p2.locator(".mini-carte").filter({ hasText: "Le travail" }).textContent()).includes("2 mots à revoir"), "révisions : le thème signale les mots à revoir");
    await ctx2.close();
  }
  await deconnexion();

  // 9 bis. Professeur : résultats de la classe, question par question
  await connexion("professeur", "Edwin Martín", "prof@exemple.com");
  const ligneDevoir = page.locator(".liste li").filter({ hasText: "Le passé composé au marché" });
  await ligneDevoir.waitFor();
  ok((await ligneDevoir.textContent()).includes("1/1 rendu") && (await ligneDevoir.textContent()).includes("réussite 0 %"), "accueil du professeur : devoirs de la classe, rendus et réussite à la 1re tentative");
  await ligneDevoir.getByRole("link", { name: "Résultats →" }).click();
  await voir("Question par question", "page des résultats de la classe pour une activité");
  const texteItem = (await page.locator(".analyse-items li").first().textContent()).replace(/[\u00a0\u202f]/g, " ");
  ok(texteItem.includes("0/1 réussite") && texteItem.includes("« a allé » (1 élève)") && texteItem.includes("À reprendre en classe"),
    "analyse : réussite, erreur fréquente et question à reprendre en classe");
  await shot("15-analyse-classe");
  await page.goto(URL + "#/analyse/b1-pe-forum");
  await voir("Critère par critère", "résultats d’une production : synthèse des grilles de la classe");
  const critereFaible = (await page.locator(".analyse-items li").filter({ hasText: /^Lexique/ }).textContent()).replace(/[\u00a0\u202f]/g, " ");
  ok(critereFaible.includes("0/1 : niveau visé atteint") && critereFaible.includes("À reprendre en classe") && critereFaible.includes("En dessous du niveau ciblé : 1"),
    "synthèse : un critère peu maîtrisé est à reprendre en classe");
  ok(!(await page.locator(".analyse-items li").filter({ hasText: "Cohérence et cohésion" }).textContent()).includes("À reprendre"), "synthèse : un critère au niveau visé n’est pas signalé");
  // Groupes d’élèves
  await page.goto(URL + "#/");
  await page.getByRole("link", { name: "Créer des groupes" }).click();
  const nouveau = page.getByRole("form", { name: "Nouveau groupe" });
  await nouveau.getByLabel("Nom du groupe").fill("B1 mardi soir");
  await nouveau.getByLabel("Lucía Gómez").check();
  await nouveau.getByRole("button", { name: "Créer le groupe" }).click();
  await voir("Groupe « B1 mardi soir » créé.", "le professeur crée un groupe d’élèves");
  await page.getByRole("form", { name: "Groupe B1 mardi soir" }).waitFor();
  await page.goto(URL + "#/");
  await page.getByRole("button", { name: "B1 mardi soir (1)" }).click();
  await page.getByRole("heading", { name: "Groupe « B1 mardi soir »", exact: true }).waitFor();
  ok((await page.locator(".tableau tbody tr").count()) === 1 && (await page.locator(".tableau tbody tr").first().textContent()).includes("B1 mardi soir"), "accueil : suivi filtré par groupe, colonne « Groupe »");
  const [dlGroupe] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Exporter le suivi (CSV)" }).click()]);
  const suiviGroupe = require("fs").readFileSync(await dlGroupe.path(), "utf8");
  ok(/tremplin-suivi-B1-mardi-soir-/.test(dlGroupe.suggestedFilename()) && suiviGroupe.includes("lucia@exemple.com;B1 mardi soir;"), "export CSV du groupe");
  await shot("16-groupes");
  await page.goto(URL + "#/activite/b1-ls-relatifs");
  await page.getByRole("button", { name: "Assigner à mes élèves" }).click();
  await page.locator(".modale").getByRole("button", { name: "B1 mardi soir (1)" }).click();
  ok(await page.locator(".modale").getByLabel("Lucía Gómez").isChecked(), "assigner : cocher tout un groupe d’un clic");
  await page.locator(".modale").getByRole("button", { name: "Annuler" }).click();
  await deconnexion();
  await connexion("eleve", "Lucía Gómez", "lucia@exemple.com");

  // 10. Données personnelles : export puis suppression du compte
  await page.goto(URL + "#/compte");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Télécharger mes données" }).click()]);
  ok(/tremplin-mes-donnees-.*\.json/.test(dl.suggestedFilename()), "export des données personnelles (JSON)");
  await page.getByLabel("Confirmation de suppression").fill("SUPPRIMER");
  await page.getByRole("button", { name: "Supprimer définitivement" }).click();
  await page.waitForSelector(".connexion");
  ok(true, "suppression du compte : retour à la page de connexion");
  ok((await nbAudios()) === 0, "suppression du compte : ses enregistrements audio sont effacés");
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem("tremplin-demo-v1")).cartes.length === 0), "suppression du compte : sa progression des cartes est effacée");

  // 10 bis. Espace éditeur : créer des codes, les vendre, suivre leur usage
  await connexion("professeur", "Edwin (éditeur)", "editeur@exemple.com");
  await page.getByRole("link", { name: "Éditeur" }).first().click();
  await page.getByRole("heading", { name: "Espace éditeur" }).waitFor();
  await page.getByLabel("Nombre de codes").fill("3");
  await page.getByLabel("Nom du lot").fill("pilote-test");
  await page.getByRole("button", { name: "Créer les codes" }).click();
  await voir("3 codes créés", "l’éditeur crée un lot de 3 codes réservés aux élèves");
  const codesCrees = (await page.getByLabel("Codes créés").inputValue()).split("\n");
  ok(codesCrees.length === 3 && codesCrees.every((c) => /^TR-[A-Z2-9]{5}-[A-Z2-9]{5}$/.test(c)), "format des codes : TR-XXXXX-XXXXX");
  await shot("11-editeur");
  await deconnexion();
  await connexion("eleve", "Nora", "nora@exemple.com");
  await page.goto(URL + "#/compte");
  await page.getByLabel("Code d’activation").fill(codesCrees[0].toLowerCase().replace(/-/g, " "));
  await page.getByRole("button", { name: "Activer le code" }).click();
  await voir("Code accepté", "une élève active un code vendu (saisie en minuscules, sans tirets)");
  await page.getByLabel("Code d’activation").fill(codesCrees[0]);
  await page.getByRole("button", { name: "Activer le code" }).click();
  await voir("Code invalide ou déjà utilisé", "un code ne sert qu’une fois");
  await deconnexion();
  await connexion("professeur", "Edwin (éditeur)", "editeur@exemple.com");
  await page.goto(URL + "#/editeur");
  await voir("par nora@exemple.com", "l’éditeur voit quel compte a utilisé le code");
  ok((await page.locator(".chiffre").nth(5).textContent()) === "1", "statistiques : 1 code utilisé");
  await deconnexion();

  // 11. Pages de contenu, téléphone et thème sombre
  await connexion("professeur", "Edwin Martín", "prof@exemple.com");
  ok((await page.getByText("Aucun élève lié pour l’instant").count()) === 1, "après suppression de l’élève, ses données ne sont plus visibles");
  await page.goto(URL + "#/examens/delf"); await shot("08-examen-delf");
  await page.goto(URL + "#/fiche/b2-subjonctif"); await shot("09-fiche");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => (document.documentElement.dataset.theme = "sombre"));
  await page.goto(URL + "#/revisions/a2-logement"); await shot("10-mobile-sombre");
  ok(await page.locator(".nav-bas").isVisible(), "navigation mobile visible");
  const largeur = await page.evaluate(() => document.documentElement.scrollWidth);
  ok(largeur <= 390, `pas de défilement horizontal sur téléphone (${largeur}px)`);

  ok(erreurs.length === 0, "aucune erreur JavaScript" + (erreurs.length ? " : " + erreurs.join(" | ") : ""));
  console.log(`${n} vérifications réussies.`);
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
