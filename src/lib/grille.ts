// Grille d’évaluation du professeur.
// Pour une activité de la banque, c’est la grille officielle de l’examen préparé (DELF, DALF,
// TCF, TEF, DFP) ; pour une activité créée par le professeur, c’est aussi sa propre grille.
// La grille remplie est enregistrée avec ses intitulés : si une grille change plus tard,
// la correction déjà rendue reste lisible telle quelle.
import type { Activite } from "../data/activities.ts";
import { EXERCICES_DALF_C1, grilleOfficielle, PARTIES_ORALES, type AnomalieOfficielle, type GrilleOfficielle, type ModeGrille } from "../data/grillesOfficielles.ts";
import { GRILLE_PAR_DEFAUT } from "./activitePerso.ts";
import { nombre } from "./util.ts";
import type { Competence, CritereEvalue, EvaluationGrille, ExamId, Niveau } from "./types.ts";

/** Échelle de maîtrise du livret scolaire français, de 0 à 3 (grille propre à une activité). */
export const ECHELLE_MAITRISE: readonly { court: string; long: string }[] = [
  { court: "Insuffisante", long: "Maîtrise insuffisante" },
  { court: "Fragile", long: "Maîtrise fragile" },
  { court: "Satisfaisante", long: "Maîtrise satisfaisante" },
  { court: "Très bonne", long: "Très bonne maîtrise" },
];
export const NIVEAU_MAX = 3;
export const MAX_CRITERES = 12;
export const MAX_ANOMALIES = 8;

/** Grille proposée pour une prise de parole créée par un professeur sans grille propre. */
export const GRILLE_ORALE = [
  "Réalisation de la tâche : consigne et points à aborder",
  "Cohérence et enchaînement des idées",
  "Étendue et précision du lexique",
  "Correction grammaticale",
  "Prononciation et fluidité",
];

/** Identifiant de la grille propre à l’activité ; « maitrise » désigne les grilles enregistrées avant les grilles officielles. */
export const GRILLE_ACTIVITE = "activite";
const ANCIENNE_GRILLE = "maitrise";

export interface CritereApplique {
  id: string;
  intitule: string;
  groupe: string;
  colonnes: readonly string[];
  courts: readonly string[];
  points?: readonly number[];
  longueur?: { min: number; max: number };
}

/** Grille prête à remplir pour une activité : les seuls critères qui la concernent. */
export interface GrilleAppliquee {
  id: string;
  titre: string;
  mode: ModeGrille | "maitrise";
  officielle?: GrilleOfficielle;
  criteres: CritereApplique[];
  anomalies: readonly AnomalieOfficielle[];
  /** Grille à points : somme des points les plus hauts des critères retenus. */
  sur?: number;
  remarques: string[];
}

const plusHaut = (pts: readonly number[]) => pts[pts.length - 1];
const somme = (l: number[]) => l.reduce((s, x) => s + x, 0);

/** « 0 point », « 1,5 point », « 2 points » : pluriel à partir de 2. */
export const points = (n: number) => `${nombre(n)} point${n >= 2 ? "s" : ""}`;

function appliquerOfficielle(g: GrilleOfficielle, garder?: { partie: string; linguistique: "partie" | "epreuve" | "non" }): GrilleAppliquee {
  const remarques = [...(g.remarques ?? [])];
  let criteres = g.criteres;
  let titre = g.titre;
  if (garder) {
    const tache = g.criteres.find((c) => c.partie === garder.partie)!;
    titre = `${g.titre}, ${tache.intitule.replace(/^Réalisation de la tâche : /, "").replace(/ \(.*\)$/, "")}`;
    criteres = g.criteres.filter((c) => c.partie === garder.partie || (!c.partie && garder.linguistique !== "non"));
    if (garder.linguistique === "partie") remarques.unshift("À l’examen, les critères linguistiques portent sur toutes les parties de l’épreuve ; ici, ils portent sur cette partie.");
    if (garder.linguistique === "epreuve") remarques.unshift("Examen blanc : écoutez les trois parties avant d’évaluer les critères linguistiques, qui valent pour toute l’épreuve.");
    if (garder.linguistique === "non") remarques.unshift("Examen blanc : cette partie est évaluée sur la seule réalisation de la tâche ; les critères linguistiques s’évaluent avec la dernière partie, pour toute l’épreuve.");
  }
  const appliques = criteres.map((c) => ({
    id: c.id, intitule: c.intitule,
    groupe: garder?.linguistique === "partie" && !c.partie ? `${c.groupe.replace(/ \(.*\)$/, "")} (sur cette partie)` : c.groupe,
    colonnes: c.colonnes ?? g.colonnes, courts: c.courts ?? g.courts,
    ...(c.points ? { points: c.points } : {}), ...(c.longueur ? { longueur: c.longueur } : {}),
  }));
  return {
    id: g.id, titre, mode: g.mode, officielle: g, criteres: appliques, anomalies: g.anomalies ?? [], remarques,
    ...(g.mode === "points" ? { sur: somme(appliques.map((c) => plusHaut(c.points!))) } : {}),
  };
}

const PE_DELF: Partial<Record<Niveau, string>> = { A1: "delf-a1-pe", A2: "delf-a2-pe", B1: "delf-b1-pe", B2: "delf-b2-pe" };

/** Grille officielle de l’examen pour cette activité, réduite aux critères qui la concernent. */
export function grilleOfficiellePour(a: Activite, examen: ExamId): GrilleAppliquee | undefined {
  if (!a.examens.includes(examen) || (a.type !== "production" && a.type !== "oral")) return undefined;
  const ecrit = a.type === "production";
  let id: string | undefined;
  let garder: (typeof PARTIES_ORALES)[string] | undefined;
  switch (examen) {
    case "delf":
      if (ecrit) id = a.type === "production" && a.rubriques && a.niveau === "A1" ? "delf-a1-pe-ex1" : PE_DELF[a.niveau];
      else if (a.niveau === "B2") id = "delf-b2-po";
      else if (PARTIES_ORALES[a.id]) { id = `delf-${a.niveau.toLowerCase()}-po`; garder = PARTIES_ORALES[a.id]; }
      break;
    case "dalf":
      if (ecrit) id = a.niveau === "C1" ? EXERCICES_DALF_C1[a.id] : a.niveau === "C2" ? "dalf-c2-pe" : undefined;
      else id = a.niveau === "C1" ? "dalf-c1-po" : a.niveau === "C2" ? "dalf-c2-po" : undefined;
      break;
    case "tcf": case "tcfq": id = ecrit ? "tcf-ee" : "tcf-eo"; break;
    case "tef": id = ecrit ? "tef-ee" : "tef-eo"; break;
    case "ccip": id = ecrit ? "dfp-pe" : "dfp-po"; break;
  }
  let g = id ? grilleOfficielle(id) : undefined;
  if (!g || (g.niveau && g.niveau !== a.niveau)) return undefined;
  if (g.id === "delf-a1-pe-ex1") {
    // Une rubrique du formulaire de l’activité par critère du barème.
    const rubriques = a.type === "production" ? a.rubriques : undefined;
    if (!rubriques || rubriques.length !== g.criteres.length) return undefined;
    g = { ...g, criteres: g.criteres.map((c, i) => ({ ...c, intitule: `Rubrique « ${rubriques[i]} »` })) };
  }
  if (garder && !g.criteres.some((c) => c.partie === garder.partie)) return undefined;
  return appliquerOfficielle(g, garder);
}

/** Critères de la grille propre à l’activité (échelle de maîtrise). */
export function criteresPour(a: Activite | undefined, competence: Competence): string[] {
  if (a?.type === "production" && a.grille.length) return a.grille.slice(0, MAX_CRITERES);
  if (a?.type === "oral" || competence === "PO") return GRILLE_ORALE;
  return GRILLE_PAR_DEFAUT;
}

function grilleActivite(a: Activite | undefined, competence: Competence): GrilleAppliquee {
  return {
    id: GRILLE_ACTIVITE, titre: a?.auteur ? "Grille de l’activité" : "Grille d’évaluation", mode: "maitrise", anomalies: [],
    criteres: criteresPour(a, competence).map((c) => ({ id: c, intitule: c, groupe: "", colonnes: ECHELLE_MAITRISE.map((e) => e.long), courts: ECHELLE_MAITRISE.map((e) => e.court) })),
    remarques: ["Niveau de maîtrise de chaque critère. Laissez vide un critère que vous n’évaluez pas : seuls les critères évalués comptent dans la note proposée."],
  };
}

/**
 * Grilles possibles pour corriger une production : celles des examens de l’activité, dans l’ordre
 * de ses examens, puis, pour une activité créée par un professeur (ou sans grille officielle), sa grille propre.
 */
export function grillesPossibles(a: Activite | undefined, competence: Competence): GrilleAppliquee[] {
  const officielles: GrilleAppliquee[] = [];
  for (const ex of a?.examens ?? []) {
    const g = a && grilleOfficiellePour(a, ex);
    if (g && !officielles.some((o) => o.id === g.id)) officielles.push(g);
  }
  return officielles.length && !a?.auteur ? officielles : [...officielles, grilleActivite(a, competence)];
}

/** La grille remplie a-t-elle été faite avec cette grille ? */
export const memeGrille = (g: GrilleAppliquee, e: EvaluationGrille) =>
  e.grille === g.id ? e.titre === g.titre || g.mode !== "points" : g.id === GRILLE_ACTIVITE && e.grille === ANCIENNE_GRILLE;

/** Grille proposée d’office : celle déjà remplie, sinon celle de l’examen visé par l’élève, sinon la première. */
export function grilleParDefaut(possibles: GrilleAppliquee[], examenVise?: ExamId, dejaRemplie?: EvaluationGrille): GrilleAppliquee | undefined {
  return (dejaRemplie && possibles.find((g) => memeGrille(g, dejaRemplie)))
    ?? (examenVise && possibles.find((g) => g.officielle?.examens.includes(examenVise)))
    ?? possibles[0];
}

/** Une production se corrige à la grille ; un QCM ou un texte à trous se corrige tout seul. */
export const seCorrigeALaGrille = (a: Activite | undefined, competence: Competence) =>
  a ? a.type === "production" || a.type === "oral" : competence === "PE" || competence === "PO";

export type Choix = Readonly<Record<string, number | undefined>>;

export interface EtatCritere {
  critere: CritereApplique;
  /** Rang retenu, anomalies comprises ; `undefined` si le critère n’est pas évalué. */
  rang?: number;
  /** Anomalie qui impose le 0. */
  impose?: string;
  /** Rang le plus haut que permettent les anomalies cochées. */
  plafond: number;
}

export interface Resultat {
  criteres: EtatCritere[];
  evalues: number;
  complet: boolean;
  /** Grille à points complète : note obtenue et note maximale. */
  total?: number;
  sur?: number;
}

/** Applique les choix du correcteur et les anomalies cochées (0 imposé, niveaux plafonnés). */
export function appliquer(g: GrilleAppliquee, choix: Choix, anomalies: ReadonlySet<string>): Resultat {
  const cochees = g.anomalies.filter((x) => anomalies.has(x.id));
  const criteres = g.criteres.map((c): EtatCritere => {
    const zero = cochees.find((x) => x.zero?.includes("*") || x.zero?.includes(c.id));
    if (zero) return { critere: c, rang: 0, impose: zero.intitule, plafond: 0 };
    const plafond = Math.min(c.colonnes.length - 1, ...cochees.map((x) => x.plafond?.[c.id] ?? Infinity));
    const v = choix[c.id];
    return { critere: c, rang: v === undefined || v < 0 || v >= c.colonnes.length ? undefined : Math.min(v, plafond), plafond };
  });
  const evalues = criteres.filter((e) => e.rang !== undefined).length;
  const complet = evalues === criteres.length;
  const aPoints = g.mode === "points";
  return {
    criteres, evalues, complet,
    ...(aPoints && complet ? { total: somme(criteres.map((e) => e.critere.points![e.rang!])) } : {}),
    ...(aPoints ? { sur: g.sur } : {}),
  };
}

/** Grille remplie à enregistrer ; `undefined` si aucun critère n’est évalué. */
export function evaluationDe(g: GrilleAppliquee, r: Resultat, anomalies: ReadonlySet<string>): EvaluationGrille | undefined {
  const evalues = r.criteres.filter((e) => e.rang !== undefined);
  if (!evalues.length) return undefined;
  const aPoints = g.mode === "points";
  const criteres: CritereEvalue[] = evalues.map(({ critere: c, rang }) => ({
    critere: c.intitule, colonne: c.colonnes[rang!], niveau: rang!,
    ...(aPoints ? { points: c.points![rang!], max: plusHaut(c.points!) } : {}),
  }));
  const cochees = g.anomalies.filter((x) => anomalies.has(x.id)).map((x) => x.intitule);
  return {
    grille: g.id, titre: g.titre, criteres,
    ...(cochees.length ? { anomalies: cochees } : {}),
    ...(aPoints ? { total: somme(criteres.map((c) => c.points!)), sur: somme(criteres.map((c) => c.max!)) } : {}),
  };
}

export interface Saisie { choix: Record<string, number>; anomalies: Set<string> }

/** Reprend une grille déjà remplie avec cette grille. */
export function saisieDepuis(g: GrilleAppliquee, e: EvaluationGrille | undefined): Saisie {
  const choix: Record<string, number> = {};
  if (!e || !memeGrille(g, e)) return { choix, anomalies: new Set() };
  for (const c of g.criteres) {
    const s = e.criteres.find((x) => x.critere === c.intitule);
    if (s && s.niveau < c.colonnes.length) choix[c.id] = s.niveau;
  }
  return { choix, anomalies: new Set(g.anomalies.filter((x) => e.anomalies?.includes(x.intitule)).map((x) => x.id)) };
}

/**
 * Ce que la grille permet de remplir d’office d’après le nombre de mots d’une production écrite :
 * anomalies de longueur (manque de matière, longueur excessive) et critère de longueur.
 * Le correcteur garde la main : il peut décocher ou changer.
 */
export function saisieAutomatique(g: GrilleAppliquee, mots: number | undefined): Saisie {
  const choix: Record<string, number> = {};
  if (mots === undefined) return { choix, anomalies: new Set() };
  for (const c of g.criteres) if (c.longueur) choix[c.id] = mots >= c.longueur.min && mots <= c.longueur.max ? c.colonnes.length - 1 : 0;
  const anomalies = new Set(g.anomalies
    .filter((x) => (x.motsAuPlus !== undefined && mots <= x.motsAuPlus) || (x.motsAuMoins !== undefined && mots >= x.motsAuMoins))
    .map((x) => x.id));
  return { choix, anomalies };
}

/**
 * Note sur 20 proposée d’après une grille de maîtrise : points obtenus sur points possibles,
 * arrondie au demi-point. Seuls les critères évalués comptent. `undefined` si aucun ne l’est.
 */
export function noteDeLaGrille(g: CritereEvalue[] | undefined): number | undefined {
  if (!g?.length) return undefined;
  const total = g.reduce((s, c) => s + c.niveau, 0);
  return Math.round((total / (g.length * NIVEAU_MAX)) * 40) / 2;
}

/** Note d’une grille à points remplie. */
export const noteOfficielle = (e: EvaluationGrille | undefined) => (e?.sur ? { total: e.total ?? 0, sur: e.sur } : undefined);

const estMaitrise = (e: EvaluationGrille) => e.grille === GRILLE_ACTIVITE || e.grille === ANCIENNE_GRILLE;

const texte = (v: unknown, min: number, max: number) => typeof v === "string" && v.trim().length >= min && v.trim().length <= max;
const demiPoints = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && Number.isInteger(v * 2);

/** Mêmes règles que la base (migration 009) pour une grille remplie. */
export function evaluationValide(e: unknown): e is EvaluationGrille {
  if (typeof e !== "object" || e === null || Array.isArray(e)) return false;
  const o = e as Record<string, unknown>;
  if (Object.keys(o).some((k) => !["grille", "titre", "criteres", "anomalies", "total", "sur"].includes(k))) return false;
  if (typeof o.grille !== "string" || o.grille.length > 60 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(o.grille) || !texte(o.titre, 1, 200)) return false;
  if (!Array.isArray(o.criteres) || o.criteres.length < 1 || o.criteres.length > MAX_CRITERES) return false;
  let avecPoints = 0, total = 0, sur = 0;
  for (const c of o.criteres as unknown[]) {
    if (typeof c !== "object" || c === null || Array.isArray(c)) return false;
    const x = c as Record<string, unknown>;
    if (Object.keys(x).some((k) => !["critere", "colonne", "niveau", "points", "max"].includes(k))) return false;
    if (!texte(x.critere, 1, 300) || !texte(x.colonne, 1, 100) || !Number.isInteger(x.niveau) || (x.niveau as number) < 0 || (x.niveau as number) > 6) return false;
    if (("points" in x) !== ("max" in x)) return false;
    if ("points" in x) {
      if (!demiPoints(x.points) || !demiPoints(x.max) || x.max <= 0 || x.max > 50 || x.points < 0 || x.points > x.max) return false;
      avecPoints++; total += x.points; sur += x.max;
    }
  }
  if (avecPoints !== 0 && avecPoints !== o.criteres.length) return false;
  if (avecPoints ? o.total !== total || o.sur !== sur : "total" in o || "sur" in o) return false;
  if ("anomalies" in o && (!Array.isArray(o.anomalies) || o.anomalies.length > MAX_ANOMALIES || o.anomalies.some((x) => !texte(x, 1, 200)))) return false;
  return JSON.stringify(o).length <= 8000;
}

/**
 * Remet en forme une grille venue de la base : grille remplie (format actuel) ou ancienne liste
 * de critères notés de 0 à 3 (12 critères au plus, intitulé de 1 à 300 caractères). Le reste est écarté.
 */
export function normaliserEvaluation(brut: unknown): EvaluationGrille | undefined {
  if (Array.isArray(brut)) {
    const criteres = brut
      .filter((c): c is { critere: string; niveau: number } =>
        typeof c === "object" && c !== null && typeof c.critere === "string" && c.critere.trim().length >= 1 && c.critere.trim().length <= 300
        && Number.isInteger(c.niveau) && c.niveau >= 0 && c.niveau <= NIVEAU_MAX)
      .slice(0, MAX_CRITERES)
      .map((c) => ({ critere: c.critere.trim(), niveau: c.niveau, colonne: ECHELLE_MAITRISE[c.niveau].long }));
    return criteres.length ? { grille: ANCIENNE_GRILLE, titre: "Grille d’évaluation", criteres } : undefined;
  }
  return evaluationValide(brut) ? brut : undefined;
}

/** Intitulé du niveau coché, tel qu’il s’affiche. */
export const niveauCoche = (e: EvaluationGrille, c: CritereEvalue) =>
  c.colonne ?? (estMaitrise(e) ? ECHELLE_MAITRISE[c.niveau]?.long : undefined) ?? String(c.niveau);

/** Résumé d’une ligne, pour l’export CSV et le plan d’amélioration. */
export function texteGrille(e: EvaluationGrille | undefined): string {
  if (!e) return "";
  const maitrise = estMaitrise(e);
  const criteres = e.criteres.map((c) => {
    const n = niveauCoche(e, c);
    return `${c.critere} : ${maitrise ? n.toLowerCase() : n}${c.points !== undefined ? ` (${nombre(c.points)}/${nombre(c.max!)})` : ""}`;
  });
  const note = noteOfficielle(e);
  return [
    ...(maitrise ? [] : [e.titre]),
    ...criteres,
    ...(e.anomalies?.length ? [`anomalie : ${e.anomalies.join(", ").toLowerCase()}`] : []),
    ...(note ? [`note : ${nombre(note.total)}/${nombre(note.sur)}`] : []),
  ].join(" ; ");
}

/**
 * Le critère est-il au niveau visé ? Grille à points : « au niveau ciblé » ou au-dessus ;
 * DFP : réalisation suffisante ou mieux ; TCF et TEF : le niveau de l’activité ou au-dessus ;
 * grille de maîtrise : maîtrise satisfaisante ou très bonne.
 */
export function auNiveauVise(e: EvaluationGrille, c: CritereEvalue, niveauActivite?: Niveau): boolean {
  const g = grilleOfficielle(e.grille);
  if (!g || estMaitrise(e)) return c.niveau >= 2;
  if (g.mode === "performance") return c.niveau >= 1;
  if (g.mode === "cecr") {
    const vise = niveauActivite ? g.colonnes.indexOf(niveauActivite) : -1;
    return vise >= 0 && c.niveau >= vise;
  }
  const crit = g.criteres.find((x) => x.intitule === c.critere);
  return c.niveau >= ((crit?.colonnes ?? g.colonnes).length === 2 ? 1 : 2);
}
