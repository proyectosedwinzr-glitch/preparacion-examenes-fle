// Vérifie la cohérence du contenu pédagogique : npm run check:content
import { ACTIVITES, activite, type Activite } from "../src/data/activities.ts";
import { activitesDuTheme } from "../src/lib/entrainement.ts";
import { EXERCICES_DALF_C1, GRILLES_OFFICIELLES, grilleOfficielle, PARTIES_ORALES } from "../src/data/grillesOfficielles.ts";
import { NIVEAUX_CECRL } from "../src/data/levels.ts";
import { EXAMENS } from "../src/data/exams.ts";
import { EXAMENS_BLANCS, surEpreuve } from "../src/data/examensBlancs.ts";
import { noterExamen, poidsEpreuve } from "../src/lib/notation.ts";
import { THEMES, idQuizLexique } from "../src/data/themes.ts";
import { PISTES_PROF } from "../src/data/fiches2.ts";
import { ORDRE_PROGRAMME } from "../src/data/fiches3.ts";
import { TEST_NIVEAU, estimerNiveau } from "../src/data/testNiveau.ts";
import { planLocal, prochaineEtape, resoudreRef, suggestions } from "../src/lib/plan.ts";
import { rechercher } from "../src/lib/recherche.ts";
import { decouper } from "../src/lib/voix.ts";
import { normaliserActivite, problemesActivite } from "../src/lib/activitePerso.ts";
import { csv, deNom, nombre } from "../src/lib/util.ts";
import { analyseClasse, carnetErreurs, detailTentative, syntheseGrilles } from "../src/lib/analyse.ts";
import { appliquer, auNiveauVise, evaluationDe, evaluationValide, GRILLE_ACTIVITE, grilleOfficiellePour, grilleParDefaut, grillesPossibles, MAX_CRITERES, noteDeLaGrille, normaliserEvaluation, saisieAutomatique, seCorrigeALaGrille, texteGrille } from "../src/lib/grille.ts";
import { ajouterJours, bilanCartes, BOITE_MAX, INTERVALLES, lireEtatCartes, noterCarte, pileDuJour, quand, revisionsActivites } from "../src/lib/revision.ts";
import { cheminEnregistrement, duree, eleveDuChemin, extensionAudio, FORMATS_ENREGISTREMENT, MAX_OCTETS_ENREGISTREMENT, problemeEnregistrement, typeDeBase } from "../src/lib/audio.ts";
import { readFileSync } from "node:fs";
import { REGLES_TYPO, textesDuContenu } from "./textes.ts";
import type { CritereEvalue, EvaluationGrille, ExamId, Tentative } from "../src/lib/types.ts";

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

// Fiches : piste pour le professeur, au moins dix activités d’entraînement, sans doublon
for (const n of NIVEAUX_CECRL)
  for (const f of n.fiches) {
    if (!PISTES_PROF[f.id]) erreurs.push(`Fiche ${f.id} : piste pour le professeur manquante`);
    if (f.activites.length < 10) erreurs.push(`Fiche ${f.id} : ${f.activites.length} activité(s), au moins 10 attendues`);
    if (new Set(f.activites).size !== f.activites.length) erreurs.push(`Fiche ${f.id} : activité en double`);
  }

// Programme par niveau : l’ordre de progression nomme chaque fiche du niveau une seule fois, et chaque fiche a un domaine.
for (const n of NIVEAUX_CECRL) {
  const ordre = ORDRE_PROGRAMME[n.niveau];
  if (!ordre) continue;
  const ids = n.fiches.map((f) => f.id);
  for (const id of ordre) if (!ids.includes(id)) erreurs.push(`Ordre du programme ${n.niveau} : fiche inconnue ${id}`);
  for (const id of ids) if (!ordre.includes(id)) erreurs.push(`Ordre du programme ${n.niveau} : fiche ${id} absente`);
  if (new Set(ordre).size !== ordre.length) erreurs.push(`Ordre du programme ${n.niveau} : fiche en double`);
  for (const f of n.fiches) if (!f.domaine) erreurs.push(`Fiche ${f.id} : domaine manquant`);
}

// Couverture DELF et DALF : au moins 10 activités d’entraînement par niveau et par compétence
for (const [examen, niveaux] of [["delf", ["A1", "A2", "B1", "B2"]], ["dalf", ["C1", "C2"]]] as const)
  for (const n of niveaux)
    for (const c of ["CO", "CE", "PE", "PO"] as const) {
      const nb = ACTIVITES.filter((a) => a.examens.includes(examen) && a.niveau === n && a.competence === c && !a.id.startsWith("eb-")).length;
      if (nb < 10) erreurs.push(`${examen.toUpperCase()} ${n} ${c} : ${nb} activité(s), au moins 10 attendues`);
    }

// TEF : au moins 10 sujets par section des épreuves d’expression (format du Français des affaires)
for (const c of ["PE", "PO"] as const)
  for (const section of ["A", "B"]) {
    const nb = ACTIVITES.filter((a) => a.examens.includes("tef") && a.competence === c && a.titre.startsWith(`TEF — section ${section}`)).length;
    if (nb < 10) erreurs.push(`TEF ${c} section ${section} : ${nb} sujet(s), au moins 10 attendus`);
  }
// TEF : une activité d’expression étiquetée TEF suit le format de l’épreuve (titre « TEF — section… »)
for (const a of ACTIVITES)
  if (a.examens.includes("tef") && (a.competence === "PE" || a.competence === "PO") && !a.titre.startsWith("TEF — section") && !a.id.startsWith("eb-"))
    erreurs.push(`${a.id} : étiquetée TEF sans suivre le format d’une section du TEF`);

// DFP : une activité d’expression étiquetée DFP suit le format d’une activité du diplôme (titre « DFP B1 — … »)
for (const a of ACTIVITES)
  if (a.examens.includes("ccip") && (a.competence === "PE" || a.competence === "PO") && !/^DFP (A2|B1|B2|C1) — /.test(a.titre))
    erreurs.push(`${a.id} : étiquetée DFP sans suivre le format d’une activité du diplôme`);
for (const c of ["PE", "PO"] as const) {
  for (const n of ["A2", "B1", "B2", "C1"]) {
    const nb = ACTIVITES.filter((a) => a.examens.includes("ccip") && a.niveau === n && a.competence === c).length;
    if (nb < 10) erreurs.push(`DFP ${n} ${c} : ${nb} sujet(s), au moins 10 attendus`);
  }
}

// TCF : au moins 10 sujets par tâche d’expression ; une tâche d’expression étiquetée TCF en suit le format
for (const c of ["PE", "PO"] as const)
  for (const t of [1, 2, 3]) {
    const nb = ACTIVITES.filter((a) => (a.examens.includes("tcf") || a.examens.includes("tcfq")) && a.competence === c && new RegExp(`^TCF( Québec)? — tâche ${t}`).test(a.titre)).length;
    if (nb < 10) erreurs.push(`TCF ${c} tâche ${t} : ${nb} sujet(s), au moins 10 attendus`);
  }
for (const a of ACTIVITES)
  if ((a.examens.includes("tcf") || a.examens.includes("tcfq")) && (a.competence === "PE" || a.competence === "PO") && !/^TCF( Québec)? — tâche [123]/.test(a.titre) && !a.id.startsWith("eb-"))
    erreurs.push(`${a.id} : étiquetée TCF sans suivre le format d’une tâche du TCF`);

// Ev@lang : compréhension orale, compréhension écrite et grammaire-lexique seulement (confirmé par Edwin),
// au moins 10 activités par niveau de A1 à C1
for (const n of ["A1", "A2", "B1", "B2", "C1"])
  for (const c of ["CO", "CE", "LS"] as const) {
    const nb = ACTIVITES.filter((a) => a.examens.includes("evalang") && a.niveau === n && a.competence === c).length;
    if (nb < 10) erreurs.push(`Ev@lang ${n} ${c} : ${nb} activité(s), au moins 10 attendues`);
  }
for (const a of ACTIVITES)
  if (a.examens.includes("evalang") && (a.competence === "PE" || a.competence === "PO")) erreurs.push(`${a.id} : Ev@lang n’évalue pas l’expression`);

// Titres : deux activités d’un même niveau ne portent pas le même titre (l’élève les confondrait)
const titres = new Set<string>();
for (const a of ACTIVITES) {
  const k = `${a.niveau} ${a.titre}`;
  if (titres.has(k)) erreurs.push(`Titre en double au niveau ${a.niveau} : « ${a.titre} »`);
  titres.add(k);
}

// Textes à trous : un seul blanc par phrase (un seul champ de saisie s’affiche)
for (const a of ACTIVITES)
  if (a.type === "trous")
    a.phrases.forEach((p, i) => {
      const blancs = p.texte.split("___").length - 1;
      if (blancs !== 1) erreurs.push(`${a.id} : la phrase ${i + 1} contient ${blancs} blancs (un seul attendu)`);
    });

// Révisions thématiques et quiz générés
const themeIds = new Set<string>();
for (const t of THEMES) {
  const n = activitesDuTheme(t.id).length;
  if (n < 10) erreurs.push(`Révision ${t.id} : ${n} activité(s), au moins 10 attendues`);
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

// Grilles officielles d’évaluation : couverture de la banque, cohérence, notes, anomalies,
// mêmes règles que la base (migration 009), examens blancs et synthèse de la classe.
{
  const AVEC_GRILLE: ExamId[] = ["delf", "dalf", "tcf", "tcfq", "tef", "ccip"];
  for (const a of ACTIVITES) {
    if (!seCorrigeALaGrille(a, a.competence)) continue;
    if (a.type === "production" && (a.grille.length < 1 || a.grille.length > MAX_CRITERES)) erreurs.push(`${a.id} : les points à vérifier doivent compter de 1 à ${MAX_CRITERES} lignes`);
    for (const ex of a.examens.filter((e) => AVEC_GRILLE.includes(e))) {
      const g = grilleOfficiellePour(a, ex);
      if (!g) erreurs.push(`${a.id} : pas de grille officielle pour ${ex}`);
      else if (!g.officielle!.examens.includes(ex) || (g.officielle!.niveau && g.officielle!.niveau !== a.niveau) || g.officielle!.competence !== a.competence)
        erreurs.push(`${a.id} : grille ${g.id} qui ne correspond pas à l’examen, au niveau ou à la compétence`);
    }
    if (grillesPossibles(a, a.competence).some((g) => g.id === GRILLE_ACTIVITE)) erreurs.push(`${a.id} : activité de la banque corrigée sans grille officielle`);
  }
  const ids = new Set<string>();
  for (const g of GRILLES_OFFICIELLES) {
    if (ids.has(g.id)) erreurs.push(`Grille en double : ${g.id}`);
    ids.add(g.id);
    if (!g.source.trim() || g.courts.length !== g.colonnes.length) erreurs.push(`${g.id} : source absente ou libellés courts incomplets`);
    const idsCriteres = g.criteres.map((c) => c.id);
    if (new Set(idsCriteres).size !== idsCriteres.length || g.criteres.length > MAX_CRITERES) erreurs.push(`${g.id} : critère en double ou trop de critères`);
    for (const c of g.criteres) {
      const cols = c.colonnes ?? g.colonnes;
      if ((c.courts ?? g.courts).length !== cols.length || cols.length > 7 || !c.intitule.trim() || c.intitule.length > 300) erreurs.push(`${g.id} / ${c.id} : niveaux ou intitulé incorrects`);
      if (g.mode === "points") {
        const p = c.points ?? [];
        if (p.length !== cols.length || p[0] !== 0 || p.some((x, n) => n > 0 && x <= p[n - 1]) || p.some((x) => !Number.isInteger(x * 2)))
          erreurs.push(`${g.id} / ${c.id} : points absents, non croissants ou hors demi-points`);
      } else if (c.points) erreurs.push(`${g.id} / ${c.id} : des points dans une grille sans points`);
    }
    if (g.mode === "points" && g.criteres.reduce((s, c) => s + c.points![c.points!.length - 1], 0) !== g.sur) erreurs.push(`${g.id} : note maximale incohérente`);
    if (g.mode === "cecr" && g.equivalences?.length !== g.colonnes.length) erreurs.push(`${g.id} : une équivalence par niveau`);
    for (const x of g.anomalies ?? []) {
      for (const id of [...(x.zero ?? []), ...Object.keys(x.plafond ?? {})]) if (id !== "*" && !idsCriteres.includes(id)) erreurs.push(`${g.id} / ${x.id} : critère inconnu ${id}`);
      if (x.intitule.length > 200) erreurs.push(`${g.id} / ${x.id} : intitulé d’anomalie trop long pour la base`);
    }
  }
  // Notes et seuils des grilles de France Éducation international (vérifiés sur les documents officiels).
  const notes: Record<string, number> = { "delf-a1-pe": 15, "delf-a2-pe": 12.5, "delf-b1-pe": 25, "delf-b2-pe": 25, "dalf-c1-synthese": 12.5, "dalf-c1-essai": 12.5, "dalf-c2-pe": 25, "delf-a1-po": 25, "delf-a2-po": 25, "delf-b1-po": 25, "delf-b2-po": 25, "dalf-c1-po": 25, "dalf-c2-po": 25 };
  for (const [id, sur] of Object.entries(notes)) if (grilleOfficielle(id)?.sur !== sur) erreurs.push(`${id} : la grille officielle est notée sur ${sur}`);
  const seuils: Record<string, number> = { "delf-a1-pe": 19, "delf-a2-pe": 29, "delf-b1-pe": 79, "delf-b2-pe": 124, "dalf-c1-synthese": 99, "dalf-c1-essai": 124, "dalf-c2-pe": 349 };
  for (const [id, mots] of Object.entries(seuils)) if (grilleOfficielle(id)?.anomalies?.find((x) => x.id === "manque-matiere")?.motsAuPlus !== mots) erreurs.push(`${id} : manque de matière à ${mots} mots ou moins`);
  for (const [id, p] of Object.entries(PARTIES_ORALES)) {
    const a = activite(id);
    if (!a || a.type !== "oral" || !a.examens.includes("delf") || !["A1", "A2", "B1"].includes(a.niveau) || !grilleOfficielle(`delf-${a.niveau.toLowerCase()}-po`)?.criteres.some((c) => c.partie === p.partie))
      erreurs.push(`Parties orales : ${id} n’est pas un oral du DELF A1 à B1, ou sa partie n’existe pas`);
  }
  for (const [id, g] of Object.entries(EXERCICES_DALF_C1)) {
    const a = activite(id);
    if (!a || a.type !== "production" || a.niveau !== "C1" || !a.examens.includes("dalf") || !grilleOfficielle(g)) erreurs.push(`Exercices du DALF C1 : ${id} incorrect`);
  }

  // Parties d’une épreuve orale : la partie seule, ou la partie et les critères linguistiques.
  const ids2 = (id: string, ex: ExamId) => grilleOfficiellePour(activite(id)!, ex)?.criteres.map((c) => c.id).join(",");
  if (ids2("eb-b1-1-po1", "delf") !== "tache-entretien" || grilleOfficiellePour(activite("eb-b1-1-po1")!, "delf")?.sur !== 4) erreurs.push("Examen blanc B1, partie 1 : seule la réalisation de la tâche (4 points)");
  if (ids2("eb-b1-1-po3", "delf") !== "tache-point-de-vue,lexique,morphosyntaxe,phonologie" || grilleOfficiellePour(activite("eb-b1-1-po3")!, "delf")?.sur !== 17) erreurs.push("Examen blanc B1, partie 3 : réalisation et critères linguistiques (17 points)");
  if (!grilleOfficiellePour(activite("b1-po-point-de-vue")!, "delf")?.criteres.find((c) => c.id === "lexique")?.groupe.includes("sur cette partie")) erreurs.push("Entraînement à une partie : les critères linguistiques portent sur cette partie");
  if (ids2("b2-po-expose", "delf") !== "tache-monologue,tache-interaction,lexique,morphosyntaxe,phonologie") erreurs.push("DELF B2 : l’oral couvre les deux parties");
  // Activité fictive préparée pour trois examens (la banque n’en contient plus : chaque tâche suit le format de son examen).
  const multi = { ...activite("b1-pe-reclamation")!, id: "multi-test", examens: ["delf", "tcf", "ccip"] } as Activite;
  if (grillesPossibles(multi, "PE").map((g) => g.id).join(",") !== "delf-b1-pe,tcf-ee,dfp-pe") erreurs.push("Grilles possibles : une par examen de l’activité, dans l’ordre");

  // Grille par défaut : celle déjà remplie, sinon l’examen visé, sinon la première.
  const possibles = grillesPossibles(multi, "PE");
  const gB1 = possibles[0];
  const choix = { realisation: 2, coherence: 3, adequation: 2, lexique: 2, morphosyntaxe: 1 };
  const evB1 = evaluationDe(gB1, appliquer(gB1, choix, new Set()), new Set())!;
  const evDfp = evaluationDe(possibles[2], appliquer(possibles[2], { format: 1, pertinence: 2, syntaxe: 1, lexique: 1 }, new Set()), new Set())!;
  if (grilleParDefaut(possibles, "tcfq")?.id !== "tcf-ee" || grilleParDefaut(possibles)?.id !== "delf-b1-pe" || grilleParDefaut(possibles, "tcf", evDfp)?.id !== "dfp-pe")
    erreurs.push("grilleParDefaut : la grille remplie, puis celle de l’examen visé, puis la première");
  const perso = { ...activite("b1-pe-reclamation")!, id: "perso-test", auteur: "Edwin" } as Activite;
  if (!grillesPossibles(perso, "PE").some((g) => g.id === GRILLE_ACTIVITE)) erreurs.push("Activité d’un professeur : sa propre grille reste proposée");

  // Calcul de la note et anomalies (DELF B1 : 3 + 5 + 3 + 3 + 1 = 15/25).
  const r = (c: Record<string, number>, an: string[] = []) => appliquer(gB1, c, new Set(an));
  if (r(choix).total !== 15 || r(choix).sur !== 25 || !r(choix).complet) erreurs.push("appliquer : note de la grille DELF B1 incorrecte");
  if (r(choix, ["hors-sujet-complet"]).total !== 2) erreurs.push("Hors-sujet complet : 0 en réalisation, cohérence et adéquation ; lexique et morphosyntaxe au plus « en dessous »");
  if (r({ ...choix, lexique: 3, realisation: 3 }, ["hors-sujet-thematique"]).total !== 15) erreurs.push("Hors-sujet thématique : pas de B1+ en réalisation et en lexique");
  if (r({ ...choix, coherence: 3 }, ["hors-sujet-discursif"]).total !== 1 + 1 + 3 + 3 + 1) erreurs.push("Hors-sujet discursif : réalisation et cohérence au plus « en dessous »");
  if (r({}, ["copie-blanche"]).total !== 0 || !r({}, ["copie-blanche"]).complet) erreurs.push("Copie blanche : 0 à tous les critères");
  if (r({ realisation: 3 }).complet || r({ realisation: 3 }).total !== undefined) erreurs.push("Grille incomplète : pas de note");
  if (!saisieAutomatique(gB1, 79).anomalies.has("manque-matiere") || saisieAutomatique(gB1, 80).anomalies.size) erreurs.push("Manque de matière : coché d’office à 79 mots ou moins (DELF B1)");
  const gSynth = grilleOfficiellePour(activite("c1-pe-synthese")!, "dalf")!;
  const longueurs = [199, 200, 240, 241].map((m) => saisieAutomatique(gSynth, m).choix.longueur).join(",");
  if (longueurs !== "0,1,1,0") erreurs.push(`Synthèse du DALF C1 : longueur respectée de 200 à 240 mots (${longueurs})`);
  if (!saisieAutomatique(gSynth, 300).anomalies.has("longueur-excessive") || saisieAutomatique(gSynth, 299).anomalies.has("longueur-excessive")) erreurs.push("Synthèse du DALF C1 : longueur excessive à 300 mots ou plus");
  if (appliquer(gSynth, { longueur: 1, objectivite: 3, realisation: 3, coherence: 3, lexique: 3, morphosyntaxe: 3 }, new Set()).total !== 12.5) erreurs.push("Synthèse du DALF C1 : 12,5 points au plus");

  // Grille remplie : mêmes règles que la base, aller-retour sans perte.
  if (!evaluationValide(evB1) || JSON.stringify(normaliserEvaluation(JSON.parse(JSON.stringify(evB1)))) !== JSON.stringify(evB1) || evB1.total !== 15 || evB1.sur !== 25)
    erreurs.push("evaluationDe : grille remplie invalide ou modifiée par l’aller-retour");
  const modifiee = (f: (e: Record<string, unknown> & { criteres: Record<string, unknown>[] }) => void) => { const e = JSON.parse(JSON.stringify(evB1)); f(e); return evaluationValide(e); };
  const refus: [string, boolean][] = [
    ["total faux", modifiee((e) => { e.total = 16; })],
    ["sur faux", modifiee((e) => { e.sur = 20; })],
    ["points au-delà du maximum", modifiee((e) => { e.criteres[0].points = 6; e.total = 18; })],
    ["demi-points", modifiee((e) => { e.criteres[0].points = 3.25; e.total = 15.25; })],
    ["points sans maximum", modifiee((e) => { delete e.criteres[0].max; })],
    ["critères avec et sans points", modifiee((e) => { delete e.criteres[0].points; delete e.criteres[0].max; e.total = 12; e.sur = 20; })],
    ["niveau 7", modifiee((e) => { e.criteres[0].niveau = 7; })],
    ["donnée en trop", modifiee((e) => { e.note = 20; })],
    ["identifiant mal formé", modifiee((e) => { e.grille = "DELF B1"; })],
    ["9 anomalies", modifiee((e) => { e.anomalies = Array.from({ length: 9 }, (_, i) => `A${i}`); })],
  ];
  for (const [quoi, ok] of refus) if (ok) erreurs.push(`evaluationValide : ${quoi} accepté, la base le refuse`);
  const ancienne = normaliserEvaluation([{ critere: "A", niveau: 4 }, { critere: " D ", niveau: 1 }, 3]);
  if (ancienne?.grille !== "maitrise" || ancienne.criteres.length !== 1 || ancienne.criteres[0].colonne !== "Maîtrise fragile" || normaliserEvaluation([]) !== undefined)
    erreurs.push("normaliserEvaluation : ancienne grille mal remise en forme");
  if (texteGrille(ancienne) !== "D : maîtrise fragile") erreurs.push(`texteGrille : résumé d’une ancienne grille incorrect (${texteGrille(ancienne)})`);
  if (!texteGrille(evB1).startsWith("DELF B1 — production écrite ; Réalisation de la tâche : B1 (3/5)") || !texteGrille(evB1).endsWith("note : 15/25"))
    erreurs.push(`texteGrille : résumé d’une grille officielle incorrect (${texteGrille(evB1)})`);
  const grille = (...niveaux: number[]): CritereEvalue[] => niveaux.map((n, i) => ({ critere: `Critère ${i + 1}`, niveau: n }));
  const propos = [noteDeLaGrille(grille(3, 2, 1, 2, 2)), noteDeLaGrille(grille(3, 3)), noteDeLaGrille(grille(0, 0)), noteDeLaGrille(grille(1)), noteDeLaGrille([])];
  if (propos.join() !== "13.5,20,0,6.5,") erreurs.push(`noteDeLaGrille : notes proposées incorrectes (${propos.join(" ; ")})`);

  // Niveau visé : niveau ciblé (DELF), réalisation suffisante (DFP), niveau de l’activité (TCF).
  const tcf = possibles[1];
  const evTcf = (n: number) => evaluationDe(tcf, appliquer(tcf, { tache: n }, new Set()), new Set())!;
  if (!auNiveauVise(evB1, evB1.criteres[0], "B1") || auNiveauVise(evB1, evB1.criteres[4], "B1") || !auNiveauVise(evTcf(4), evTcf(4).criteres[0], "B1")
    || auNiveauVise(evTcf(2), evTcf(2).criteres[0], "B1") || !auNiveauVise(evDfp, evDfp.criteres[0], "B1"))
    erreurs.push("auNiveauVise : seuils des grilles officielles incorrects");
  if (evTcf(4).criteres[0].colonne !== "B2" || evTcf(4).total !== undefined || !evaluationValide(evTcf(4))) erreurs.push("TCF : un niveau du CECR, sans note calculée");

  // Examens blancs : chaque production pèse ses points de la grille officielle (somme 25).
  for (const eb of EXAMENS_BLANCS) for (const ep of eb.epreuves) {
    const poids = poidsEpreuve(eb, ep);
    if (Math.abs(poids.reduce((x, y) => x + y, 0) - surEpreuve(ep)) > 1e-9) erreurs.push(`${eb.id} / ${ep.nom} : pondération qui ne fait pas ${surEpreuve(ep)}`);
    const pointsGrille = (id: string) => { const g = grilleOfficiellePour(activite(id)!, eb.examen); return g?.sur === undefined ? undefined : g.sur * (g.officielle?.coefficient ?? 1); };
    if ((ep.competence === "PE" || ep.competence === "PO") && ep.activites.some((id, i) => pointsGrille(id) !== poids[i]))
      erreurs.push(`${eb.id} / ${ep.nom} : production sans la pondération de la grille officielle`);
  }
  if (EXAMENS_BLANCS.reduce((s, eb) => s + Number(eb.epreuves.reduce((t, ep) => t + surEpreuve(ep), 0) !== 100), 0)) erreurs.push("Examens blancs : chaque examen est noté sur 100");
  {
    // DALF C2 : deux épreuves sur 50 (grilles sur 25, coefficient 2), note éliminatoire sous 10/50.
    const c2 = EXAMENS_BLANCS.find((e) => e.id === "dalf-c2-1")!;
    if (c2.epreuves.map((ep) => poidsEpreuve(c2, ep).join()).join(" ") !== "50 50") erreurs.push("DALF C2 blanc : 50 à l’oral, 50 à l’écrit");
    const tC2 = (activiteId: string, score: number): Tentative => ({ id: activiteId, eleveId: "e", activiteId, titre: "", niveau: "C2", competence: "PE", examens: ["dalf"], score, max: 20, faiteLe: "2026-01-01" });
    const n1 = noterExamen(c2, [tC2("eb-c2-1-po", 18), tC2("eb-c2-1-pe", 3)]); // 45 + 7,5 = 52,5 mais 7,5 < 10
    const n2 = noterExamen(c2, [tC2("eb-c2-1-po", 12), tC2("eb-c2-1-pe", 8)]); // 30 + 20 = 50
    if (n1.total !== 52.5 || n1.reussi !== false || n1.epreuves[1].seuil !== 10 || n2.total !== 50 || n2.reussi !== true)
      erreurs.push(`DALF C2 blanc : réussite à 50/100 avec au moins 10/50 par épreuve (${n1.total}, ${n1.reussi} ; ${n2.total}, ${n2.reussi})`);
  }
  {
    // DELF A1, exercice 2 : grille officielle de 2022 fournie par Edwin (0 ; 0,5 ; 2 ; 3 par critère, 19 mots ou moins = manque de matière).
    const pe = GRILLES_OFFICIELLES.find((g) => g.id === "delf-a1-pe")!;
    if (pe.sur !== 15 || pe.criteres.some((c) => c.points!.join() !== "0,0.5,2,3") || pe.anomalies!.find((x) => x.id === "manque-matiere")!.motsAuPlus !== 19)
      erreurs.push("DELF A1, exercice 2 : points ou seuil de mots différents de la grille officielle");
    // DELF A1, production orale : grille officielle de 2022 (fournie par Edwin le 19 décembre 2026).
    const po = GRILLES_OFFICIELLES.find((g) => g.id === "delf-a1-po")!;
    const attendu = "tache-entretien:0,1,2.5,4|tache-echange:0,1,2.5,4|tache-dialogue:0,1,2.5,4|lexique:0,1,3,5|morphosyntaxe:0,1,2.5,4|phonologie:0,1,2.5,4";
    if (po.sur !== 25 || po.criteres.map((c) => `${c.id}:${c.points!.join()}`).join("|") !== attendu
      || !po.criteres[0].intitule.includes("(1 minute environ)") || !po.criteres[1].intitule.includes("(2 minutes environ)") || !po.criteres[2].intitule.includes("(2 minutes environ)"))
      erreurs.push("DELF A1, production orale : critères ou points différents de la grille officielle");
    // DALF C2, hors-sujet complet : 0 aussi à l’adéquation sociolinguistique (décision d’Edwin, 19 décembre 2026).
    const c2 = GRILLES_OFFICIELLES.find((g) => g.id === "dalf-c2-pe")!.anomalies!.find((x) => x.id === "hors-sujet-complet")!;
    if (c2.zero!.join() !== "realisation,coherence,adequation") erreurs.push("DALF C2 : hors-sujet complet, 0 à la réalisation, à la cohérence et à l’adéquation");
  }
  const a1 = EXAMENS_BLANCS.find((e) => e.id === "delf-a1-1")!;
  if (poidsEpreuve(a1, a1.epreuves[2]).join() !== "10,15" || poidsEpreuve(a1, a1.epreuves[3]).join() !== "4,4,17") erreurs.push("DELF A1 blanc : 10 + 15 à l’écrit, 4 + 4 + 17 à l’oral");
  {
    const ex1 = grilleOfficiellePour(activite("eb-a1-1-pe1")!, "delf");
    if (ex1?.id !== "delf-a1-pe-ex1" || ex1.criteres.length !== 10 || ex1.criteres[0].intitule !== "Rubrique « Nom »")
      erreurs.push("DELF A1, exercice 1 : un critère par rubrique du formulaire");
    if (grilleOfficiellePour(activite("eb-a1-1-pe2")!, "delf")?.id !== "delf-a1-pe" || grilleOfficiellePour(activite("a1-pe-carte")!, "delf")?.id !== "delf-a1-pe")
      erreurs.push("DELF A1 : sans formulaire, la production se corrige avec la grille de l’exercice 2");
  }
  const a2 = EXAMENS_BLANCS.find((e) => e.id === "delf-a2-1")!;
  if (poidsEpreuve(a2, a2.epreuves[3]).join() !== "4,4,17" || poidsEpreuve(a2, a2.epreuves[2]).join() !== "12.5,12.5") erreurs.push("DELF A2 blanc : 12,5 + 12,5 à l’écrit, 4 + 4 + 17 à l’oral");
  const ev = (id: string, c: Record<string, number>) => { const g = grilleOfficiellePour(activite(id)!, "delf")!; return evaluationDe(g, appliquer(g, c, new Set()), new Set())!; };
  const tA2 = (activiteId: string, score: number, max: number, grilleProf?: EvaluationGrille): Tentative =>
    ({ id: activiteId, eleveId: "e", activiteId, titre: "", niveau: "A2", competence: "PO", examens: ["delf"], score, max, faiteLe: "2026-01-01", grilleProf });
  const notesA2 = noterExamen(a2, [
    ...a2.epreuves[0].activites.map((id) => tA2(id, 5, 5)), ...a2.epreuves[1].activites.map((id) => tA2(id, 5, 5)),
    tA2("eb-a2-1-pe1", 0, 20, ev("eb-a2-1-pe1", { realisation: 2, coherence: 2, adequation: 2, lexique: 1, morphosyntaxe: 1 })), // 1,5 × 3 + 0,5 × 2 = 5,5
    tA2("eb-a2-1-pe2", 0, 20, ev("eb-a2-1-pe2", { realisation: 3, coherence: 2, adequation: 2, lexique: 2, morphosyntaxe: 2 })), // 2,5 + 1,5 × 4 = 8,5
    tA2("eb-a2-1-po1", 0, 20, ev("eb-a2-1-po1", { "tache-entretien": 2 })), // 2,5
    tA2("eb-a2-1-po2", 0, 20, ev("eb-a2-1-po2", { "tache-monologue": 3 })), // 4
    tA2("eb-a2-1-po3", 0, 20, ev("eb-a2-1-po3", { "tache-interaction": 2, lexique: 2, morphosyntaxe: 2, phonologie: 1 })), // 2,5 + 3 + 2,5 + 1 = 9
  ]).epreuves.map((e) => e.note).join(",");
  if (notesA2 !== "25,25,14,15.5") erreurs.push(`noterExamen : les grilles officielles donnent la note exacte de chaque épreuve (${notesA2})`);

  // Synthèse de la classe : une partie par grille utilisée, dernière grille de chaque élève.
  const prod = activite("b1-pe-reclamation")!;
  const t = (eleveId: string, faiteLe: string, g?: EvaluationGrille): Tentative =>
    ({ id: eleveId + faiteLe, eleveId, activiteId: prod.id, titre: prod.titre, niveau: prod.niveau, competence: prod.competence, examens: prod.examens, score: 10, max: 20, faiteLe, grilleProf: g });
  const s = syntheseGrilles([
    t("e1", "2026-01-01T10:00:00Z", evTcf(1)),
    t("e1", "2026-01-02T10:00:00Z", evB1),
    t("e2", "2026-01-03T10:00:00Z", evaluationDe(gB1, appliquer(gB1, { ...choix, morphosyntaxe: 3 }, new Set()), new Set())),
    t("e3", "2026-01-03T10:00:00Z", evTcf(4)),
    t("e4", "2026-01-03T10:00:00Z"),
  ], "B1");
  const b1 = s.grilles[0];
  const morpho = b1?.criteres.find((c) => c.critere === "Morphosyntaxe");
  if (s.eleves !== 3 || s.grilles.length !== 2 || b1.grille !== "delf-b1-pe" || b1.eleves !== 2 || b1.criteres[0].critere !== "Réalisation de la tâche"
    || morpho?.acquis !== 1 || morpho.parNiveau.map((p) => `${p.niveau}:${p.eleves}`).join() !== "En dessous du niveau ciblé:1,B1+:1" || s.grilles[1].criteres[0].acquis !== 1)
    erreurs.push("syntheseGrilles : une partie par grille, dernière grille de chaque élève, niveaux dans l’ordre de la grille");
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
  e = noterCarte(noterCarte({}, "x", false, auj), "x", false, auj);
  if (e.x.rateLe !== auj) erreurs.push("noterCarte : le jour de l’échec est retenu");
  e = noterCarte(e, "x", true, auj);
  if (e.x.echecs !== 2 || e.x.boite !== 1 || e.x.revoir !== "2026-12-16" || "rateLe" in e.x)
    erreurs.push("noterCarte : raté puis réussi le même jour, le mot revient le lendemain (boîte 1, deux échecs gardés)");
  e = noterCarte(e, "x", true, "2026-12-16");
  if (e.x.boite !== 2 || e.x.revoir !== "2026-12-19") erreurs.push("noterCarte : réussi le lendemain, le mot monte en boîte 2 (dans 3 jours)");
  e = noterCarte(noterCarte({}, "z", false, "2026-12-14"), "z", true, auj);
  if (e.z.boite !== 2 || e.z.revoir !== "2026-12-18") erreurs.push("noterCarte : raté la veille puis réussi, le mot monte en boîte 2 (dans 3 jours)");
  e = noterCarte({ w: { boite: 3, revoir: auj } }, "w", false, auj);
  e = noterCarte(e, "w", true, auj);
  if (e.w.boite !== 1 || e.w.revoir !== "2026-12-16") erreurs.push("noterCarte : un mot ancien raté puis réussi le même jour revient le lendemain");
  if ("echecs" in noterCarte({}, "y", true, auj).y) erreurs.push("noterCarte : pas de compteur d’échecs sans échec");
  const lus = lireEtatCartes({ a: { boite: 1, revoir: auj, echecs: 3 }, b: { boite: 1, revoir: auj, echecs: -1 }, c: { boite: 1, revoir: auj, echecs: 1.5 } }, auj);
  if (lus.a.echecs !== 3 || "echecs" in lus.b || "echecs" in lus.c) erreurs.push("lireEtatCartes : nombre d’échecs mal repris");
  const lusRate = lireEtatCartes({ a: { boite: 1, revoir: auj, rateLe: auj }, b: { boite: 1, revoir: auj, rateLe: "hier" } }, auj);
  if (lusRate.a.rateLe !== auj || "rateLe" in lusRate.b) erreurs.push("lireEtatCartes : jour de l’échec mal repris");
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
