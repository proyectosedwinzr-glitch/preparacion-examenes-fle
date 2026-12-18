// Vérifie la cohérence du contenu pédagogique : npm run check:content
import { ACTIVITES, type Activite } from "../src/data/activities.ts";
import { NIVEAUX_CECRL } from "../src/data/levels.ts";
import { EXAMENS } from "../src/data/exams.ts";
import { EXAMENS_BLANCS } from "../src/data/examensBlancs.ts";
import { noterExamen } from "../src/lib/notation.ts";
import { THEMES, idQuizLexique } from "../src/data/themes.ts";
import { PISTES_PROF } from "../src/data/fiches2.ts";
import { TEST_NIVEAU, estimerNiveau } from "../src/data/testNiveau.ts";
import { planLocal, prochaineEtape, resoudreRef, suggestions } from "../src/lib/plan.ts";
import { rechercher } from "../src/lib/recherche.ts";
import { decouper } from "../src/lib/voix.ts";
import { normaliserActivite, problemesActivite } from "../src/lib/activitePerso.ts";
import { csv, deNom, nombre } from "../src/lib/util.ts";
import { analyseClasse, carnetErreurs, detailTentative, syntheseGrilles } from "../src/lib/analyse.ts";
import { criteresPour, MAX_CRITERES, noteDeLaGrille, normaliserGrille, seCorrigeALaGrille, texteGrille } from "../src/lib/grille.ts";
import { ajouterJours, bilanCartes, BOITE_MAX, INTERVALLES, lireEtatCartes, noterCarte, pileDuJour, quand, revisionsActivites } from "../src/lib/revision.ts";
import { cheminEnregistrement, duree, eleveDuChemin, extensionAudio, FORMATS_ENREGISTREMENT, MAX_OCTETS_ENREGISTREMENT, problemeEnregistrement, typeDeBase } from "../src/lib/audio.ts";
import { readFileSync } from "node:fs";
import { REGLES_TYPO, textesDuContenu } from "./textes.ts";
import type { CritereEvalue, NiveauMaitrise, Tentative } from "../src/lib/types.ts";

const erreurs: string[] = [];
const ids = new Set<string>();
for (const a of ACTIVITES) {
  if (ids.has(a.id)) erreurs.push(`Identifiant en double : ${a.id}`);
  ids.add(a.id);
  for (const e of a.examens) if (!EXAMENS.some((x) => x.id === e)) erreurs.push(`${a.id} : examen inconnu ${e}`);
  if (a.type === "qcm") {
    a.items.forEach((it, i) => {
      if (it.bonne < 0 || it.bonne >= it.options.length) erreurs.push(`${a.id} Q${i + 1} : index de bonne réponse hors limites`);
      if (new Set(it.options).size !== it.options.length) erreurs.push(`${a.id} Q${i + 1} : options en double`);
    });
  }
  if (a.type === "trous")
    a.phrases.forEach((p, i) => {
      if (p.texte.split("___").length !== 2) erreurs.push(`${a.id} phrase ${i + 1} : il faut exactement un trou ___`);
      if (!p.reponses.length) erreurs.push(`${a.id} phrase ${i + 1} : aucune réponse`);
    });
  if (a.type === "production" && a.motsMax && a.motsMax < a.motsMin) erreurs.push(`${a.id} : motsMax < motsMin`);
}
for (const n of NIVEAUX_CECRL)
  for (const f of n.fiches) {
    for (const id of f.activites) if (!ids.has(id)) erreurs.push(`Fiche ${f.id} : activité inconnue ${id}`);
    if (f.niveau !== n.niveau) erreurs.push(`Fiche ${f.id} rangée au mauvais niveau`);
  }

for (const eb of EXAMENS_BLANCS) {
  for (const ep of eb.epreuves)
    for (const id of ep.activites) {
      const a = ACTIVITES.find((x) => x.id === id);
      if (!a) erreurs.push(`Examen blanc ${eb.id} : activité inconnue ${id}`);
      else if (a.competence !== ep.competence || a.niveau !== eb.niveau) erreurs.push(`Examen blanc ${eb.id} : ${id} ne correspond pas à l’épreuve ${ep.competence} ${eb.niveau}`);
    }
}

// Notation façon DELF sur un cas connu : 20 + 15 + 12 + 4 = 51/100 mais PO < 5 → non réussi.
{
  const eb = EXAMENS_BLANCS[0];
  const t = (activiteId: string, score: number, max: number) => ({ id: activiteId, eleveId: "e", activiteId, titre: "", niveau: eb.niveau, competence: "CO" as const, examens: [], score, max, faiteLe: "2026-01-01" });
  const [co, ce, pe, po] = eb.epreuves;
  const ts = [
    ...co.activites.map((id) => t(id, 4, 5)), // 0,8 → 20/25
    ...ce.activites.map((id) => t(id, 3, 5)), // 0,6 → 15/25
    ...pe.activites.map((id) => t(id, 9.6, 20)), // 0,48 → 12/25
    ...po.activites.map((id) => t(id, 4, 25)), // 0,16 → 4/25
  ];
  const n = noterExamen(eb, ts);
  const notes = n.epreuves.map((e) => e.note).join(",");
  if (notes !== "20,15,12,4" || n.total !== 51 || n.reussi !== false) erreurs.push(`Notation incorrecte : ${notes} = ${n.total}, réussi = ${n.reussi}`);
  const n2 = noterExamen(eb, ts.slice(0, -1));
  if (n2.total !== null || n2.reussi !== null) erreurs.push("Un examen incomplet ne doit pas avoir de total");
}

// Fiches : piste pour le professeur, au moins une activité
for (const n of NIVEAUX_CECRL)
  for (const f of n.fiches) {
    if (!PISTES_PROF[f.id]) erreurs.push(`Fiche ${f.id} : piste pour le professeur manquante`);
    if (!f.activites.length) erreurs.push(`Fiche ${f.id} : aucune activité associée`);
  }

// Révisions thématiques et quiz générés
const themeIds = new Set<string>();
for (const t of THEMES) {
  if (themeIds.has(t.id)) erreurs.push(`Révision en double : ${t.id}`);
  themeIds.add(t.id);
  if (t.lexique.length < 8) erreurs.push(`Révision ${t.id} : au moins 8 entrées de lexique`);
  if (new Set(t.lexique.map((e) => e.mot)).size !== t.lexique.length) erreurs.push(`Révision ${t.id} : mots en double`);
  for (const e of t.lexique) if (e.indice.toLowerCase().includes(e.mot.toLowerCase())) erreurs.push(`Révision ${t.id} : l’indice de « ${e.mot} » contient le mot`);
  if (t.expressions.length < 4 || t.aLoral.length < 3) erreurs.push(`Révision ${t.id} : expressions ou questions orales insuffisantes`);
  if (!ACTIVITES.some((a) => a.id === idQuizLexique(t.id))) erreurs.push(`Révision ${t.id} : quiz absent de la banque`);
}

// Test de niveau : 4 questions par niveau, estimation cohérente
for (const n of NIVEAUX_CECRL) if (TEST_NIVEAU.filter((it) => it.niveau === n.niveau).length !== 4) erreurs.push(`Test de niveau : il faut 4 questions ${n.niveau}`);
TEST_NIVEAU.forEach((it, i) => {
  if (it.bonne < 0 || it.bonne >= it.options.length || new Set(it.options).size !== it.options.length) erreurs.push(`Test de niveau, question ${i + 1} : options incorrectes`);
});
{
  const bonnes = TEST_NIVEAU.map((it) => it.bonne);
  const jusqua = (k: number) => TEST_NIVEAU.map((it, i) => (i < k * 4 ? it.bonne : undefined));
  const cas: [string, (number | undefined)[], string][] = [
    ["tout juste", bonnes, "C2"],
    ["rien", [], "A1"],
    ["A1 à B1 justes", jusqua(3), "B1"],
    ["B2 échoué puis C1 juste", TEST_NIVEAU.map((it, i) => (i < 12 || (i >= 16 && i < 20) ? it.bonne : undefined)), "B1"],
  ];
  for (const [nom, r, attendu] of cas) {
    const n = estimerNiveau(r).niveau;
    if (n !== attendu) erreurs.push(`Test de niveau (${nom}) : ${n} au lieu de ${attendu}`);
  }
}

// Plan d’amélioration et parcours : toutes les références renvoient à un contenu existant
{
  const t = (activiteId: string, score: number, max: number, competence: "CO" | "CE" | "PE" | "PO" | "LS") => ({ id: activiteId, eleveId: "e", activiteId, titre: activiteId, niveau: "B1" as const, competence, examens: [], score, max, faiteLe: "2026-11-01T10:00:00Z" });
  const ts = [t("b1-ce-teletravail", 2, 5, "CE"), t("b1-ls-relatifs", 6, 7, "LS"), t("b1-co-radio", 1, 4, "CO")];
  for (const [nom, essai] of [["vide", []], ["résultats B1", ts]] as const) {
    const { plan, texte } = planLocal([...essai], { niveauVise: "B1", examenVise: "delf" });
    if (!texte || plan.etapes.length < 2) erreurs.push(`Plan (${nom}) : incomplet`);
    for (const e of plan.etapes) for (const tache of e.taches) if (tache.ref && !resoudreRef(tache.ref)) erreurs.push(`Plan (${nom}) : référence inconnue ${tache.ref}`);
  }
  const prio = planLocal(ts, { niveauVise: "B1" }).plan.priorites.map((p) => p.competence);
  if (prio[0] !== "PE" && prio[0] !== "PO") erreurs.push(`Plan : une compétence jamais travaillée devrait passer en premier (obtenu ${prio.join(", ")})`);
  if (suggestions({ niveauVise: "B1" }, ts, 4).some((a) => ts.some((x) => x.activiteId === a.id))) erreurs.push("Suggestions : une activité déjà faite est proposée");
  if (prochaineEtape({}, [], [], null).href !== "#/test-niveau") erreurs.push("Prochaine étape : le test de niveau doit être proposé à un nouvel élève");
}

// Recherche du tuteur (sans IA) et découpage des dialogues
if (!rechercher("Quand employer le subjonctif ?").some((r) => r.href.includes("subjonctif"))) erreurs.push("Recherche : la fiche sur le subjonctif devrait être trouvée");
if (decouper("Journaliste : Bonjour.\nInvitée : Merci.").map((r) => r.locuteur).join(",") !== "Journaliste,Invitée") erreurs.push("Dialogues : locuteurs mal découpés");
for (const a of ACTIVITES)
  if ((a.type === "qcm" || a.type === "oral") && a.support?.nature === "audio" && decouper(a.support.contenu).some((r) => r.locuteur && r.locuteur.split(" ").length > 3))
    erreurs.push(`${a.id} : un locuteur de dialogue semble mal détecté`);

// Typographie : apostrophe droite dans le texte affiché (hors réponses acceptées), doubles espaces.
const texte = JSON.stringify({ ACTIVITES, NIVEAUX_CECRL, EXAMENS });
const droites = texte.match(/[A-Za-zÀ-ÿ]'[A-Za-zÀ-ÿ]/g);
if (droites) erreurs.push(`Apostrophes droites à remplacer par ’ : ${[...new Set(droites)].slice(0, 10).join(" ")}`);
if (/[^\n ]  +[^ ]/.test(texte.replace(/\\n/g, "\n"))) erreurs.push("Doubles espaces détectées");

const parNiveau = Object.fromEntries(NIVEAUX_CECRL.map((n) => [n.niveau, ACTIVITES.filter((a) => a.niveau === n.niveau).length]));
// Activités créées par les professeurs : le contenu venu de la base est remis en forme ou écarté.
{
  const q = normaliserActivite({ type: "qcm", titre: " QCM ", niveau: "A2", competence: "CE", examens: ["delf", "inconnu"], items: [{ q: "Q ?", options: ["b", "a", "b", ""], bonne: 2, explication: "" }],
    support: { nature: "audio", titre: "", contenu: "Bonjour.", fichierAudio: "https://exemple.com/x.mp3" } }, "perso-1");
  if (!q || q.type !== "qcm" || q.titre !== "QCM" || q.examens.join() !== "delf" || q.items[0].options.join() !== "b,a" || q.items[0].bonne !== 0 || !q.support || "fichierAudio" in q.support)
    erreurs.push("normaliserActivite : QCM mal remis en forme (doublons, bonne réponse, examen inconnu, fichier audio externe)");
  const t = normaliserActivite({ type: "trous", titre: "T", niveau: "B1", competence: "LS", phrases: [{ texte: "Il ____ là.", reponses: ["est"] }, { texte: "Deux ___ trous ___.", reponses: ["x"] }] }, "perso-2");
  if (!t || t.type !== "trous" || t.phrases.length !== 1 || t.phrases[0].texte !== "Il ___ là.") erreurs.push("normaliserActivite : texte à trous mal remis en forme");
  for (const [brut, quoi] of [["x", "texte brut"], [{ type: "script", titre: "T", niveau: "A1", competence: "CE" }, "type inconnu"], [{ type: "qcm", titre: "", niveau: "A1", competence: "CE", items: [{ q: "Q", options: ["a", "b"], bonne: 0 }] }, "sans titre"],
    [{ type: "qcm", titre: "T", niveau: "Z9", competence: "CE", items: [{ q: "Q", options: ["a", "b"], bonne: 0 }] }, "niveau inconnu"], [{ type: "oral", titre: "T", niveau: "B2", competence: "PO", points: [] }, "tâche orale sans point à traiter"]] as const)
    if (normaliserActivite(brut, "perso-3")) erreurs.push(`normaliserActivite : une activité invalide (${quoi}) est acceptée`);
  if (problemesActivite({ type: "trous", titre: "", phrases: [{ texte: "sans trou", reponses: ["x"] }] }).length !== 2) erreurs.push("problemesActivite : problèmes mal signalés");
  // Toute activité de la banque peut être adaptée par un professeur sans perte.
  for (const a of ACTIVITES) {
    const n = normaliserActivite(a, a.id);
    const long = (x: Activite | null) => JSON.stringify(x && "documents" in x ? x.documents : null).length + (x && "support" in x && x.support ? x.support.contenu.length : 0);
    if (!n) erreurs.push(`${a.id} : refusée par normaliserActivite (adaptation impossible)`);
    else if (long(n) !== long(a)) erreurs.push(`${a.id} : documents tronqués par normaliserActivite`);
  }
  if (deNom("Edwin") !== "d’Edwin" || deNom("Marc") !== "de Marc" || deNom("Hélène") !== "d’Hélène") erreurs.push("deNom : élision incorrecte");
}

// Typographie française de tout le contenu (les espaces insécables sont ajoutées à l’affichage).
for (const { chemin, texte } of textesDuContenu())
  for (const [regle, re] of REGLES_TYPO) {
    const i = texte.search(re);
    if (i >= 0) erreurs.push(`Typographie (${regle}) — ${chemin} : « …${texte.slice(Math.max(0, i - 25), i + 25)}… »`);
  }

// Analyse pédagogique : carnet d’erreurs et réussite de la classe, question par question.
{
  const trouver = (id: string) => ACTIVITES.find((x) => x.id === id);
  const q = ACTIVITES.find((x): x is Extract<Activite, { type: "qcm" }> => x.type === "qcm" && x.items.length >= 3)!;
  const tent = (eleveId: string, faiteLe: string, reponses: Record<string, string>, a: Activite = q, max = q.items.length): Tentative =>
    ({ id: eleveId + faiteLe, eleveId, activiteId: a.id, titre: a.titre, niveau: a.niveau, competence: a.competence, examens: a.examens, score: 0, max, reponses, faiteLe });
  const juste = Object.fromEntries(q.items.map((it, i) => [`Q${i + 1}`, it.options[it.bonne]]));
  const faux = { ...juste, Q1: q.items[0].options[(q.items[0].bonne + 1) % q.items[0].options.length], Q2: "(sans réponse)" };
  const ts = [tent("e1", "2026-01-01T10:00:00Z", faux), tent("e1", "2026-01-02T10:00:00Z", juste), tent("e2", "2026-01-01T11:00:00Z", faux)];
  const c1 = carnetErreurs(ts.filter((t) => t.eleveId === "e1"), trouver);
  if (c1.total !== 0 || c1.corrigees !== 2) erreurs.push("carnetErreurs : une erreur réussie en refaisant l’activité doit sortir de la liste");
  const c2 = carnetErreurs(ts.filter((t) => t.eleveId === "e2"), trouver);
  if (c2.total !== 2 || c2.parActivite[0].erreurs[1].reponse !== undefined) erreurs.push("carnetErreurs : erreurs (dont « sans réponse ») mal relevées");
  const an = analyseClasse(q, ts);
  if (!an || an[0].justes !== 0 || an[0].repondu !== 2 || an[0].erreursFrequentes[0]?.nb !== 2 || an[1].sansReponse !== 2 || an[2].justes !== 2)
    erreurs.push("analyseClasse : statistiques par question incorrectes (première tentative de chaque élève)");
  if (detailTentative(q, tent("e3", "2026-01-03T10:00:00Z", juste, q, q.items.length + 1))) erreurs.push("detailTentative : une tentative faite sur une version différente de l’activité doit être ignorée");
  const tr = ACTIVITES.find((x): x is Extract<Activite, { type: "trous" }> => x.type === "trous" && x.phrases.length >= 2)!;
  const d = detailTentative(tr, tent("e4", "2026-01-04T10:00:00Z", { "1": ` ${tr.phrases[0].reponses[0].toUpperCase()} `, "2": "(vide)" }, tr, tr.phrases.length));
  if (!d || !d[0].juste || d[1].juste || d[1].reponse !== undefined) erreurs.push("detailTentative : texte à trous mal corrigé (casse, espaces, trou vide)");
}

// Grille d’évaluation du professeur : mêmes limites que la base (migration 006), note proposée, synthèse de la classe.
{
  for (const a of ACTIVITES) {
    if (!seCorrigeALaGrille(a, a.competence)) continue;
    const g = criteresPour(a, a.competence);
    if (a.type === "production" && (a.grille.length < 1 || a.grille.length > MAX_CRITERES)) erreurs.push(`${a.id} : la grille doit compter de 1 à ${MAX_CRITERES} critères`);
    if (!g.length || g.some((c) => !c.trim() || c.length > 300)) erreurs.push(`${a.id} : critère de grille vide ou trop long (300 caractères au plus)`);
    if (new Set(g).size !== g.length) erreurs.push(`${a.id} : critère de grille en double`);
  }
  const grille = (...niveaux: number[]): CritereEvalue[] => niveaux.map((n, i) => ({ critere: `Critère ${i + 1}`, niveau: n as NiveauMaitrise }));
  const notes = [noteDeLaGrille(grille(3, 2, 1, 2, 2)), noteDeLaGrille(grille(3, 3)), noteDeLaGrille(grille(0, 0)), noteDeLaGrille(grille(1)), noteDeLaGrille([])];
  if (notes.join() !== "13.5,20,0,6.5,") erreurs.push(`noteDeLaGrille : notes proposées incorrectes (${notes.join(" ; ")})`);
  const n = normaliserGrille([{ critere: "A", niveau: 4 }, { critere: " ", niveau: 1 }, { critere: "B", niveau: 1.5 }, { critere: "C", niveau: "2" }, { critere: " D ", niveau: 2 }, { critere: "x".repeat(301), niveau: 1 }, 3, null]);
  if (JSON.stringify(n) !== JSON.stringify([{ critere: "D", niveau: 2 }])) erreurs.push(`normaliserGrille : entrées invalides mal écartées (${JSON.stringify(n)})`);
  if (normaliserGrille({ critere: "A", niveau: 1 }) !== undefined || normaliserGrille([]) !== undefined || normaliserGrille(grille(...Array(13).fill(2)))?.length !== MAX_CRITERES)
    erreurs.push("normaliserGrille : grille qui n’est pas une liste, vide ou trop longue mal traitée");
  if (texteGrille([{ critere: "Lexique", niveau: 1 }]) !== "Lexique : maîtrise fragile") erreurs.push("texteGrille : résumé incorrect");
  const prod = ACTIVITES.find((x): x is Extract<Activite, { type: "production" }> => x.type === "production")!;
  const t = (eleveId: string, faiteLe: string, g?: CritereEvalue[]): Tentative =>
    ({ id: eleveId + faiteLe, eleveId, activiteId: prod.id, titre: prod.titre, niveau: prod.niveau, competence: prod.competence, examens: prod.examens, score: 10, max: 20, faiteLe, grilleProf: g });
  const [c1, c2] = prod.grille;
  const s = syntheseGrilles([
    t("e1", "2026-01-01T10:00:00Z", [{ critere: c2, niveau: 0 }]),
    t("e1", "2026-01-02T10:00:00Z", [{ critere: c2, niveau: 3 }, { critere: c1, niveau: 2 }]),
    t("e2", "2026-01-03T10:00:00Z", [{ critere: c2, niveau: 1 }]),
    t("e3", "2026-01-03T10:00:00Z"),
  ], prod.grille);
  if (s.eleves !== 2 || s.criteres[0]?.critere !== c1 || s.criteres[1]?.evalues !== 2 || s.criteres[1]?.acquis !== 1 || s.criteres[1]?.parNiveau.join() !== "0,1,0,1")
    erreurs.push("syntheseGrilles : la dernière grille de chaque élève, dans l’ordre de la grille de l’activité");
  const ligne = csv([["=HYPERLINK(\"x\")", 13.5, -2, "a;b", "@SOMME"]]);
  if (ligne !== '\ufeff"\'=HYPERLINK(""x"")";13,5;-2;"a;b";\'@SOMME') erreurs.push(`csv : formule non neutralisée ou décimale sans virgule (${ligne})`);
  if (nombre(13.5) !== "13,5" || nombre(14) !== "14") erreurs.push("nombre : virgule décimale attendue");
}

// Révision espacée : cartes (boîtes de Leitner) et activités à refaire.
{
  if (ajouterJours("2026-12-31", 1) !== "2027-01-01" || ajouterJours("2026-03-28", 1) !== "2026-03-29" || ajouterJours("2026-01-31", 30) !== "2026-03-02")
    erreurs.push("ajouterJours : calcul de date incorrect");
  if (quand("2026-12-14", "2026-12-15") !== "aujourd’hui" || quand("2026-12-16", "2026-12-15") !== "demain" || quand("2026-12-20", "2026-12-15") !== "le 20 déc.")
    erreurs.push(`quand : formulation incorrecte (${quand("2026-12-20", "2026-12-15")})`);
  const auj = "2026-12-15";
  const ancien = lireEtatCartes(["maison", 3], auj);
  if (JSON.stringify(ancien) !== JSON.stringify({ maison: { boite: 2, revoir: "2026-12-18" } })) erreurs.push("lireEtatCartes : ancien format mal repris");
  const lu = lireEtatCartes({ a: { boite: 3, revoir: "2026-12-20" }, b: { boite: 6, revoir: "2026-12-20" }, c: { boite: 1, revoir: "demain" }, d: null }, auj);
  if (Object.keys(lu).join() !== "a") erreurs.push("lireEtatCartes : états invalides mal écartés");
  let e = noterCarte({}, "a", true, auj);
  if (e.a.boite !== 1 || e.a.revoir !== "2026-12-16") erreurs.push("noterCarte : un nouveau mot su revient le lendemain");
  e = noterCarte(noterCarte(e, "a", true, "2026-12-16"), "a", true, "2026-12-19");
  if (e.a.boite !== 3 || e.a.revoir !== "2026-12-26") erreurs.push("noterCarte : boîte 3 attendue, retour 7 jours plus tard");
  e = noterCarte({ a: { boite: BOITE_MAX, revoir: auj } }, "a", true, auj);
  if (e.a.boite !== BOITE_MAX || e.a.revoir !== "2027-01-14") erreurs.push("noterCarte : la dernière boîte revient tous les 30 jours");
  e = noterCarte(e, "a", false, auj);
  if (e.a.boite !== 1 || e.a.revoir !== auj) erreurs.push("noterCarte : un mot à revoir revient en boîte 1, le jour même");
  // Échecs comptés pour le professeur (« mots qui résistent ») ; une réussite ne les efface pas.
  e = noterCarte(noterCarte(noterCarte({}, "x", false, auj), "x", false, auj), "x", true, auj);
  if (e.x.echecs !== 2 || e.x.boite !== 2 || e.x.revoir !== "2026-12-18") erreurs.push("noterCarte : deux échecs comptés, gardés après une réussite (boîte 2, dans 3 jours)");
  if ("echecs" in noterCarte({}, "y", true, auj).y) erreurs.push("noterCarte : pas de compteur d’échecs sans échec");
  const lus = lireEtatCartes({ a: { boite: 1, revoir: auj, echecs: 3 }, b: { boite: 1, revoir: auj, echecs: -1 }, c: { boite: 1, revoir: auj, echecs: 1.5 } }, auj);
  if (lus.a.echecs !== 3 || "echecs" in lus.b || "echecs" in lus.c) erreurs.push("lireEtatCartes : nombre d’échecs mal repris");
  const travail = THEMES.find((x) => x.id === "b1-travail")!;
  const [m1, m2, m3, m4] = travail.lexique.map((x) => x.mot);
  const bilan = bilanCartes([
    { theme: "b1-travail", majLe: "2026-12-15T10:00:00Z", etat: { [m1]: { boite: 1, revoir: "2026-12-16" }, [m2]: { boite: 1, revoir: auj, echecs: 2 }, [m3]: { boite: 3, revoir: "2026-12-20", echecs: 1 }, [m4]: { boite: BOITE_MAX, revoir: "2027-01-10" }, "mot disparu": { boite: 2, revoir: auj } } },
    { theme: "a1-famille", majLe: "2026-12-16T10:00:00Z", etat: { [THEMES[0].lexique[0].mot]: { boite: 2, revoir: "2026-12-17", echecs: 1 } } },
    { theme: "a1-courses", majLe: "2026-12-17T10:00:00Z", etat: {} },
    { theme: "theme-inconnu", majLe: "2026-12-17T10:00:00Z", etat: { a: { boite: 1, revoir: auj } } },
  ], THEMES, auj);
  const bt = bilan.find((b) => b.theme.id === "b1-travail");
  if (bilan.map((b) => b.theme.id).join() !== "a1-famille,b1-travail") erreurs.push("bilanCartes : thèmes commencés seulement, le plus récent d’abord");
  if (!bt || bt.total !== travail.lexique.length || bt.vus !== 4 || bt.aRevoir !== 1 || bt.acquis !== 3 || bt.memorises !== 1)
    erreurs.push("bilanCartes : mots vus, acquis, à revoir ou en mémoire longue mal comptés");
  if (bt?.difficiles.map((d) => `${d.mot}:${d.echecs}`).join() !== `${m2}:2`) erreurs.push("bilanCartes : mots qui résistent (ratés, pas encore réussis deux fois depuis)");
  if (bilan.find((b) => b.theme.id === "a1-famille")?.difficiles.length !== 1) erreurs.push("bilanCartes : un mot raté puis réussi une fois résiste encore");
  // Mêmes limites que la base (migration 008) : boîtes 1 à 5, retour dans 35 jours au plus, 9999 échecs.
  const migration8 = readFileSync(new URL("../supabase/migrations/008_cartes_memorisation.sql", import.meta.url), "utf8");
  if (!migration8.includes(`'^[1-${BOITE_MAX}]$'`) || Math.max(...INTERVALLES) > 35 || !migration8.includes("current_date + 35") || !migration8.includes("'^\\d{1,4}$'"))
    erreurs.push("cartes : limites différentes entre l’application et la migration 008");
  const p = pileDuJour(["a", "b", "c", "d"], { a: { boite: 2, revoir: "2026-12-15" }, b: { boite: 1, revoir: "2026-12-10" }, c: { boite: BOITE_MAX, revoir: "2027-01-02" } }, auj);
  if (p.dus.join() !== "b,a" || p.nouveaux.join() !== "d" || p.memorises !== 1 || p.prochaine !== "2027-01-02") erreurs.push("pileDuJour : cartes du jour mal établies");

  const trous = ACTIVITES.find((x) => x.id === "b1-ls-imparfait-pc")!;
  const ce = ACTIVITES.find((x) => x.type === "qcm" && x.competence === "CE" && !EXAMENS_BLANCS.some((eb) => eb.epreuves.some((ep) => ep.activites.includes(x.id))))!;
  const partieExamen = ACTIVITES.find((x) => x.id === EXAMENS_BLANCS[0].epreuves.find((ep) => ep.competence === "CO")!.activites[0])!;
  const t = (a: Activite, faiteLe: string, score: number, max = 5): Tentative =>
    ({ id: a.id + faiteLe, eleveId: "e", activiteId: a.id, titre: a.titre, niveau: a.niveau, competence: a.competence, examens: a.examens, score, max, faiteLe });
  const revoir = (ts: Tentative[]) => revisionsActivites(ts, (id) => ACTIVITES.find((x) => x.id === id)).map((r) => `${r.activite.id}:${r.motif}:${r.erreurs}:${r.jour}`).join(" ");
  const h = [t(trous, "2026-12-01T09:00:00Z", 3)];
  if (revoir(h) !== `${trous.id}:erreurs:2:2026-12-02`) erreurs.push(`revisionsActivites : erreurs à revoir le lendemain (${revoir(h)})`);
  h.push(t(trous, "2026-12-01T09:10:00Z", 5));
  if (revoir(h) !== `${trous.id}:consolidation:0:2026-12-02`) erreurs.push("revisionsActivites : corrigée le jour même, la notion revient le lendemain");
  h.push(t(trous, "2026-12-02T12:00:00Z", 5));
  if (revoir(h) !== `${trous.id}:consolidation:0:2026-12-05`) erreurs.push("revisionsActivites : après une réussite, 3 jours");
  h.push(t(trous, "2026-12-05T12:00:00Z", 5));
  if (revoir(h) !== `${trous.id}:consolidation:0:2026-12-12`) erreurs.push("revisionsActivites : après deux réussites, 7 jours");
  h.push(t(trous, "2026-12-12T12:00:00Z", 5));
  if (revoir(h) !== "") erreurs.push("revisionsActivites : après trois réussites espacées, la notion est acquise");
  h.push(t(trous, "2026-12-20T12:00:00Z", 4));
  if (revoir(h) !== `${trous.id}:erreurs:1:2026-12-21`) erreurs.push("revisionsActivites : une nouvelle erreur relance les révisions");
  if (revoir([t(ce, "2026-12-01T12:00:00Z", 2), t(ce, "2026-12-01T12:30:00Z", 5)]) !== "") erreurs.push("revisionsActivites : une compréhension réussie n’a pas de consolidation");
  if (revoir([t(partieExamen, "2026-12-01T12:00:00Z", 1)]) !== "") erreurs.push("revisionsActivites : les épreuves des examens blancs ne reviennent pas en révision");
  if (revoir([t(trous, "2026-12-01T12:00:00Z", 5)]) !== "") erreurs.push("revisionsActivites : une activité réussie du premier coup ne revient pas");
}

// Enregistrements des prises de parole : mêmes formats, chemins et limites que l’espace de stockage (migration 007).
{
  const migration = readFileSync(new URL("../supabase/migrations/007_enregistrements_oraux.sql", import.meta.url), "utf8");
  const typesBase = [...(migration.match(/array\[([^\]]+)\]/)?.[1].matchAll(/'([^']+)'/g) ?? [])].map((m) => m[1]);
  const extensionsBase = migration.match(/\\\.\(([a-z0-9|]+)\)\$/)?.[1].split("|") ?? [];
  const tailleBase = Number(migration.match(/false, (\d+), array/)?.[1]);
  if (!typesBase.length || !extensionsBase.length || tailleBase !== MAX_OCTETS_ENREGISTREMENT) erreurs.push("audio : limites de la migration 007 introuvables ou différentes");
  for (const f of FORMATS_ENREGISTREMENT) {
    const ext = extensionAudio(f);
    if (!ext || !extensionsBase.includes(ext) || !typesBase.includes(typeDeBase(f))) erreurs.push(`audio : le format ${f} serait refusé par la base`);
  }
  for (const t of typesBase) if (!extensionsBase.includes(extensionAudio(t) ?? "")) erreurs.push(`audio : pas d’extension acceptée pour ${t}`);
  if (typeDeBase(" Audio/WebM ; codecs=opus") !== "audio/webm" || extensionAudio("audio/mp4;codecs=mp4a.40.2") !== "m4a" || extensionAudio("video/webm") !== undefined)
    erreurs.push("audio : type ou extension mal déduits");
  const id = "0b7c43b6-3f0e-4f43-9f5e-2c1a8c3e9d11";
  const chemin = cheminEnregistrement("e1f2", id, "audio/ogg;codecs=opus");
  if (chemin !== `e1f2/${id}.ogg` || eleveDuChemin(chemin) !== "e1f2" || cheminEnregistrement("e1f2", id, "") !== `e1f2/${id}.webm`) erreurs.push("audio : chemin d’enregistrement incorrect");
  if (duree(0) !== "0:00" || duree(75) !== "1:15" || duree(720.9) !== "12:00") erreurs.push("audio : durée mal affichée");
  const blob = (taille: number, type: string) => ({ size: taille, type }) as Blob;
  if (problemeEnregistrement(blob(1000, "audio/webm;codecs=opus")) || problemeEnregistrement(blob(1000, "")))
    erreurs.push("audio : un enregistrement valide est refusé");
  if (!problemeEnregistrement(blob(0, "audio/webm")) || !problemeEnregistrement(blob(MAX_OCTETS_ENREGISTREMENT + 1, "audio/webm")) || !problemeEnregistrement(blob(1000, "audio/wav")))
    erreurs.push("audio : un enregistrement vide, trop lourd ou d’un autre format est accepté");
}

console.log(`${ACTIVITES.length} activités`, parNiveau, `· ${NIVEAUX_CECRL.reduce((s, n) => s + n.fiches.length, 0)} fiches · ${THEMES.length} révisions · ${EXAMENS_BLANCS.length} examens blancs · ${TEST_NIVEAU.length} questions de test · ${EXAMENS.length} examens`);
if (erreurs.length) {
  console.error(erreurs.map((e) => "✗ " + e).join("\n"));
  process.exit(1);
}
console.log("✓ Contenu cohérent");
