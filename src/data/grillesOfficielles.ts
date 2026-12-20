// Grilles officielles d’évaluation des productions écrites et orales, examen par examen.
// Seuls les intitulés des critères, les niveaux de performance, les points et les règles
// (anomalies, seuils de mots) sont repris. Les descripteurs détaillés de chaque niveau restent
// dans les documents des organismes certificateurs, que le correcteur garde sous les yeux.
import type { ExamId, Niveau } from "../lib/types";

/**
 * - `points` : grille à points (DELF, DALF) ; la note se calcule.
 * - `cecr` : un niveau du CECR par tâche (TCF, TEF) ; pas de note calculée.
 * - `performance` : niveaux de performance sans valeur en points publiée (DFP) ; pas de note calculée.
 */
export type ModeGrille = "points" | "cecr" | "performance";

export interface CritereOfficiel {
  /** Identifiant stable, propre à la grille. */
  id: string;
  intitule: string;
  groupe: string;
  /** Grille à points : points de chaque niveau de performance, du plus bas au plus haut. */
  points?: readonly number[];
  /** Niveaux propres au critère, quand ils diffèrent de ceux de la grille. */
  colonnes?: readonly string[];
  courts?: readonly string[];
  /** Oral : partie de l’épreuve que ce critère évalue. */
  partie?: string;
  /** Critère de longueur : le niveau le plus haut si le nombre de mots est dans la fourchette, sinon le plus bas. */
  longueur?: { min: number; max: number };
}

export interface AnomalieOfficielle {
  id: string;
  intitule: string;
  /** La règle, en une phrase. */
  regle: string;
  /** Critères mis à 0 ("*" : tous les critères). */
  zero?: readonly string[];
  /** Rang le plus haut encore possible, par critère (0 : le niveau le plus bas). */
  plafond?: Readonly<Record<string, number>>;
  /** Cochée d’office quand la production compte au plus ce nombre de mots. */
  motsAuPlus?: number;
  /** Cochée d’office quand la production compte au moins ce nombre de mots. */
  motsAuMoins?: number;
}

export interface GrilleOfficielle {
  id: string;
  examens: readonly ExamId[];
  competence: "PE" | "PO";
  niveau?: Niveau;
  titre: string;
  mode: ModeGrille;
  /** Niveaux de performance, du plus bas au plus haut. */
  colonnes: readonly string[];
  /** Libellés courts des niveaux, pour les boutons. */
  courts: readonly string[];
  criteres: readonly CritereOfficiel[];
  anomalies?: readonly AnomalieOfficielle[];
  /** Note de la grille (somme des points les plus hauts), pour les grilles à points. */
  sur?: number;
  /** DALF C2 : la note sur 25 compte double dans l’épreuve (sur 50). */
  coefficient?: number;
  /** Mode `cecr` : note ou score de l’épreuve qui correspond à chaque niveau, d’après l’organisme. */
  equivalences?: readonly (string | null)[];
  libelleEquivalence?: string;
  /** Organisme et document de référence. */
  source: string;
  remarques?: readonly string[];
}

const FEI_2022 = "France Éducation international — grille d’évaluation officielle (version de 2022)";
const MANUEL_TCF = "France Éducation international — Manuel du candidat TCF, version R (novembre 2026)";
const CORRESPONDANCE_TEF = "Le français des affaires (CCI Paris Île-de-France) — correspondance score TEF – niveau CECR (2024)";
const GUIDE_DFP = "Le français des affaires (CCI Paris Île-de-France) — Guide du candidat du Diplôme de français professionnel Affaires (janvier 2025)";
const BAREME_A1_EX1 = "France Éducation international — grille d’évaluation officielle (version de 2022) pour le total de l’exercice ; barème d’un point par rubrique validé par l’équipe pédagogique de Tremplin (décembre 2026)";
const DOUBLE_EVALUATION = "À l’examen, la double évaluation est obligatoire : deux correcteurs évaluent la production.";

const colonnesDelf = (n: string) => ["Non répondu ou production insuffisante", "En dessous du niveau ciblé", n, `${n}+`];
const courtsDelf = (n: string) => ["Insuffisant", "En dessous", n, `${n}+`];

const PRAGMATIQUE = "Compétence pragmatique";
const SOCIO = "Compétence sociolinguistique";
const LINGUISTIQUE = "Compétence linguistique";
const PRAG_SOCIO = "Compétences pragmatique et sociolinguistique";

/** Grille écrite commune du DELF A1 (exercice 2) au DALF C2 : cinq critères, mêmes points pour chacun. */
function grillePE(id: string, examen: ExamId, niveau: Niveau, titre: string, pts: number[], motsAuPlus: number, tache = "Réalisation de la tâche"): GrilleOfficielle {
  const n = niveau;
  return {
    id, examens: [examen], competence: "PE", niveau, titre, mode: "points",
    colonnes: colonnesDelf(n), courts: courtsDelf(n),
    criteres: [
      { id: "realisation", intitule: tache, groupe: PRAGMATIQUE, points: pts },
      { id: "coherence", intitule: "Cohérence et cohésion", groupe: PRAGMATIQUE, points: pts },
      { id: "adequation", intitule: "Adéquation sociolinguistique", groupe: SOCIO, points: pts },
      { id: "lexique", intitule: "Lexique", groupe: LINGUISTIQUE, points: pts },
      { id: "morphosyntaxe", intitule: "Morphosyntaxe", groupe: LINGUISTIQUE, points: pts },
    ],
    anomalies: [
      { id: "hors-sujet-thematique", intitule: "Hors-sujet thématique", regle: `Pas de « ${n}+ » pour la réalisation de la tâche et le lexique.`, plafond: { realisation: 2, lexique: 2 } },
      { id: "hors-sujet-discursif", intitule: "Hors-sujet discursif", regle: `Ni « ${n} » ni « ${n}+ » pour la réalisation de la tâche et la cohérence et cohésion.`, plafond: { realisation: 1, coherence: 1 } },
      {
        id: "hors-sujet-complet", intitule: "Hors-sujet complet (thématique et discursif)",
        regle: `0 pour la réalisation de la tâche, la cohérence et cohésion et l’adéquation sociolinguistique ; ni « ${n} » ni « ${n}+ » pour le lexique et la morphosyntaxe.`,
        zero: ["realisation", "coherence", "adequation"], plafond: { lexique: 1, morphosyntaxe: 1 },
      },
      { id: "copie-blanche", intitule: "Copie blanche", regle: "0 à tous les critères.", zero: ["*"] },
      { id: "manque-matiere", intitule: "Manque de matière évaluable", regle: `Moins de la moitié des mots attendus (${motsAuPlus} mots ou moins) : 0 à tous les critères.`, zero: ["*"], motsAuPlus },
    ],
    sur: pts[pts.length - 1] * 5,
    source: FEI_2022,
    remarques: [DOUBLE_EVALUATION],
  };
}

/** Grille orale : une réalisation de la tâche par partie, puis trois critères linguistiques pour toute l’épreuve. */
function grillePO(id: string, examen: ExamId, niveau: Niveau, titre: string,
  taches: { partie: string; intitule: string; points: number[] }[], lin: [number[], number[], number[]], toutes: string): GrilleOfficielle {
  const groupeLin = `${LINGUISTIQUE} (pour ${toutes} de l’épreuve)`;
  const criteres: CritereOfficiel[] = [
    ...taches.map((t) => ({ id: `tache-${t.partie}`, intitule: `Réalisation de la tâche : ${t.intitule}`, groupe: PRAG_SOCIO, points: t.points, partie: t.partie })),
    { id: "lexique", intitule: "Lexique", groupe: groupeLin, points: lin[0] },
    { id: "morphosyntaxe", intitule: "Morphosyntaxe", groupe: groupeLin, points: lin[1] },
    { id: "phonologie", intitule: "Maîtrise du système phonologique", groupe: groupeLin, points: lin[2] },
  ];
  return {
    id, examens: [examen], competence: "PO", niveau, titre, mode: "points",
    colonnes: colonnesDelf(niveau), courts: courtsDelf(niveau), criteres,
    sur: criteres.reduce((s, c) => s + c.points![c.points!.length - 1], 0),
    source: FEI_2022,
    remarques: [DOUBLE_EVALUATION],
  };
}

const P4 = [0, 1, 2.5, 4];
const P5 = [0, 1, 3, 5];

const REALISATION_DFP = ["Réalisation de la tâche insuffisante", "Réalisation de la tâche suffisante", "Réalisation de la tâche complète"];
const COURTS_REALISATION_DFP = ["Insuffisante", "Suffisante", "Complète"];
const OUTILS_DFP = ["Ne correspond pas au niveau visé", "Suffisant pour le niveau visé", "Correspond pleinement au niveau visé"];
const COURTS_OUTILS_DFP = ["Pas au niveau", "Suffisant", "Pleinement au niveau"];
const tacheDfp = (id: string, intitule: string): CritereOfficiel => ({ id, intitule, groupe: "Réalisation de la tâche", colonnes: REALISATION_DFP, courts: COURTS_REALISATION_DFP });
const outilDfp = (id: string, intitule: string): CritereOfficiel => ({ id, intitule, groupe: "Maîtrise des outils linguistiques", colonnes: OUTILS_DFP, courts: COURTS_OUTILS_DFP });
const REGLE_DFP = "À l’examen, chaque série d’activités est notée sur 100 : le diplôme demande au moins 50 % à chaque série et une moyenne d’au moins 60 % (mention à partir de 80 %).";

const NIVEAUX_TCF = ["A1 non atteint", "A1", "A2", "B1", "B2", "C1", "C2"];
const NOTES_TCF = [null, "1/20", "2 à 5/20", "6 à 9/20", "10 à 13/20", "14 à 17/20", "18 à 20/20"];
const CALCUL_TCF = "À l’examen, deux correcteurs attribuent chacun un niveau du CECR à chacune des trois tâches ; une règle de calcul transforme ces six niveaux en note sur 20 et en niveau final.";
const NIVEAUX_TEF = ["Inférieur à A1", "A1", "A2", "B1", "B2", "C1", "C2"];
const SCORES_TEF = ["0 à 99/699", "100 à 199/699", "200 à 299/699", "300 à 399/699", "400 à 499/699", "500 à 599/699", "600 à 699/699"];
const TEF_SANS_GRILLE = "La CCI Paris Île-de-France ne publie pas de grille d’évaluation par critères pour l’expression du TEF : le résultat de chaque épreuve est un score sur 699, converti en niveau du CECR. Vous attribuez ici un niveau du CECR à la section ; le score de l’épreuve qui correspond à ce niveau est donné comme repère.";

export const GRILLES_OFFICIELLES: readonly GrilleOfficielle[] = [
  // ─── DELF et DALF : production écrite ───
  {
    ...grillePE("delf-a1-pe", "delf", "A1", "DELF A1 — production écrite, exercice 2", [0, 0.5, 2, 3], 19),
    remarques: [DOUBLE_EVALUATION, "Épreuve sur 25 : exercice 1 sur 10, exercice 2 sur 15. Cette grille est celle de l’exercice 2."],
  },
  {
    // La grille officielle de 2022 (fournie par Edwin le 19 décembre 2026) ne donne que le total de
    // l’exercice 1, sur 10 ; Edwin a confirmé le même jour le barème d’un point par rubrique.
    id: "delf-a1-pe-ex1", examens: ["delf"], competence: "PE", niveau: "A1",
    titre: "DELF A1 — production écrite, exercice 1", mode: "points",
    colonnes: ["Absente, incompréhensible ou sans rapport avec la rubrique", "Adaptée et compréhensible"], courts: ["Non", "Oui"],
    criteres: Array.from({ length: 10 }, (_, i) => ({ id: `rubrique-${i + 1}`, intitule: `Rubrique ${i + 1} du formulaire`, groupe: "Formulaire", points: [0, 1] })),
    sur: 10,
    source: BAREME_A1_EX1,
    remarques: [
      "Épreuve sur 25 : exercice 1 sur 10, exercice 2 sur 15. Ce barème est celui de l’exercice 1 (compléter un formulaire).",
      "La grille officielle de la production écrite du DELF A1 ne détaille pas l’exercice 1 : elle n’en donne que le total, sur 10.",
      "Barème : 1 point par rubrique adaptée et compréhensible.",
    ],
  },
  {
    ...grillePE("delf-a2-pe", "delf", "A2", "DELF A2 — production écrite (un exercice)", [0, 0.5, 1.5, 2.5], 29),
    remarques: [DOUBLE_EVALUATION, "Les deux exercices de l’épreuve se corrigent chacun avec cette grille : 12,5 points chacun, 25 au total."],
  },
  grillePE("delf-b1-pe", "delf", "B1", "DELF B1 — production écrite", [0, 1, 3, 5], 79),
  grillePE("delf-b2-pe", "delf", "B2", "DELF B2 — production écrite", [0, 1, 3, 5], 124),
  {
    id: "dalf-c1-synthese", examens: ["dalf"], competence: "PE", niveau: "C1", titre: "DALF C1 — production écrite, synthèse", mode: "points",
    colonnes: colonnesDelf("C1"), courts: courtsDelf("C1"),
    criteres: [
      { id: "longueur", intitule: "Respect de la consigne de longueur", groupe: PRAGMATIQUE, points: [0, 0.5], colonnes: ["Non respectée", "Respectée"], courts: ["Non respectée", "Respectée"], longueur: { min: 200, max: 240 } },
      { id: "objectivite", intitule: "Respect de la règle d’objectivité", groupe: PRAGMATIQUE, points: [0, 0.5, 1, 1.5] },
      { id: "realisation", intitule: "Réalisation de la tâche : synthèse", groupe: PRAGMATIQUE, points: [0, 1, 1.5, 2.5] },
      { id: "coherence", intitule: "Cohérence et cohésion", groupe: PRAGMATIQUE, points: [0, 1, 1.5, 2.5] },
      { id: "lexique", intitule: "Lexique", groupe: LINGUISTIQUE, points: [0, 1, 2, 3] },
      { id: "morphosyntaxe", intitule: "Morphosyntaxe", groupe: LINGUISTIQUE, points: [0, 1, 1.5, 2.5] },
    ],
    anomalies: [
      { id: "hors-sujet-thematique", intitule: "Hors-sujet thématique", regle: "Pas de « C1+ » pour la réalisation de la tâche et le lexique.", plafond: { realisation: 2, lexique: 2 } },
      { id: "hors-sujet-discursif", intitule: "Hors-sujet discursif", regle: "Ni « C1 » ni « C1+ » pour la réalisation de la tâche et la cohérence et cohésion.", plafond: { realisation: 1, coherence: 1 } },
      {
        id: "hors-sujet-complet", intitule: "Hors-sujet complet (thématique et discursif)",
        regle: "0 pour le respect de la règle d’objectivité, la réalisation de la tâche et la cohérence et cohésion ; ni « C1 » ni « C1+ » pour le lexique et la morphosyntaxe.",
        zero: ["objectivite", "realisation", "coherence"], plafond: { lexique: 1, morphosyntaxe: 1 },
      },
      { id: "copie-blanche", intitule: "Copie blanche", regle: "0 à tous les critères.", zero: ["*"] },
      { id: "manque-matiere", intitule: "Manque de matière évaluable", regle: "Moins de la moitié des mots attendus (99 mots ou moins) : 0 à tous les critères.", zero: ["*"], motsAuPlus: 99 },
      { id: "recopiage", intitule: "Recopiage", regle: "Des passages entiers des documents repris sans remaniement (plus des trois quarts du texte) : 0 en lexique et en morphosyntaxe.", zero: ["lexique", "morphosyntaxe"] },
      { id: "longueur-excessive", intitule: "Longueur excessive", regle: "300 mots ou plus : ni « C1 » ni « C1+ » pour la réalisation de la tâche.", plafond: { realisation: 1 }, motsAuMoins: 300 },
    ],
    sur: 12.5,
    source: FEI_2022,
    remarques: [DOUBLE_EVALUATION, "Épreuve sur 25 : synthèse sur 12,5, essai argumenté sur 12,5. Longueur respectée : de 200 à 240 mots."],
  },
  {
    ...grillePE("dalf-c1-essai", "dalf", "C1", "DALF C1 — production écrite, essai argumenté", [0, 0.5, 1.5, 2.5], 124, "Réalisation de la tâche : essai"),
    remarques: [DOUBLE_EVALUATION, "Épreuve sur 25 : synthèse sur 12,5, essai argumenté sur 12,5."],
  },
  {
    // La grille officielle du DALF C2 nomme, pour le hors-sujet complet, « le respect de la règle
    // d’objectivité » (critère de la synthèse du C1), absent de cette grille, et pas l’adéquation
    // sociolinguistique. Décision d’Edwin (19 décembre 2026) : comme aux autres niveaux, le 0 porte
    // sur la réalisation de la tâche, la cohérence et cohésion et l’adéquation sociolinguistique.
    ...grillePE("dalf-c2-pe", "dalf", "C2", "DALF C2 — production écrite", [0, 1, 3, 5], 349, "Réalisation de la tâche : essai"),
    coefficient: 2,
    remarques: [
      DOUBLE_EVALUATION,
      "La note sur 25 est multipliée par 2 : la production écrite compte sur 50 dans l’épreuve de compréhension et production écrites.",
      "Hors-sujet complet : la grille officielle cite aussi « le respect de la règle d’objectivité », critère qui n’existe pas dans cette grille ; comme aux autres niveaux, le 0 porte ici sur l’adéquation sociolinguistique.",
    ],
  },

  // ─── DELF et DALF : production orale ───
  grillePO("delf-a1-po", "delf", "A1", "DELF A1 — production orale", [
    { partie: "entretien", intitule: "entretien dirigé (1 minute environ)", points: P4 },
    { partie: "echange", intitule: "échange d’informations (2 minutes environ)", points: P4 },
    { partie: "dialogue", intitule: "dialogue simulé (2 minutes environ)", points: P4 },
  ], [P5, P4, P4], "les trois parties"),
  grillePO("delf-a2-po", "delf", "A2", "DELF A2 — production orale", [
    { partie: "entretien", intitule: "entretien dirigé (1 minute 30 environ)", points: P4 },
    { partie: "monologue", intitule: "monologue suivi (2 minutes environ)", points: P4 },
    { partie: "interaction", intitule: "exercice en interaction (3 à 4 minutes)", points: P4 },
  ], [P5, P4, P4], "les trois parties"),
  grillePO("delf-b1-po", "delf", "B1", "DELF B1 — production orale", [
    { partie: "entretien", intitule: "entretien dirigé (2 à 3 minutes)", points: P4 },
    { partie: "interaction", intitule: "exercice en interaction (3 à 4 minutes)", points: P4 },
    { partie: "point-de-vue", intitule: "expression d’un point de vue (5 à 7 minutes)", points: P4 },
  ], [P5, P4, P4], "les trois parties"),
  grillePO("delf-b2-po", "delf", "B2", "DELF B2 — production orale", [
    { partie: "monologue", intitule: "monologue suivi (5 à 7 minutes)", points: P5 },
    { partie: "interaction", intitule: "exercice en interaction (10 à 13 minutes)", points: P5 },
  ], [P5, P5, P5], "les deux parties"),
  grillePO("dalf-c1-po", "dalf", "C1", "DALF C1 — production orale", [
    { partie: "expose", intitule: "exposé (8 à 10 minutes)", points: P5 },
    { partie: "entretien", intitule: "entretien (15 à 20 minutes)", points: P5 },
  ], [P5, P5, P5], "les deux parties"),
  {
    ...grillePO("dalf-c2-po", "dalf", "C2", "DALF C2 — production orale", [
      { partie: "presentation", intitule: "présentation du document (5 à 10 minutes)", points: P4 },
      { partie: "point-de-vue", intitule: "point de vue argumenté (10 minutes environ)", points: P4 },
      { partie: "debat", intitule: "débat avec le jury (10 minutes environ)", points: P4 },
    ], [P5, P4, P4], "les trois parties"),
    coefficient: 2,
    remarques: [DOUBLE_EVALUATION, "La note sur 25 est multipliée par 2 : la production orale compte sur 50 dans l’épreuve de compréhension et production orales."],
  },

  // ─── TCF (tout public, Canada, Québec) : un niveau du CECR par tâche ───
  {
    id: "tcf-ee", examens: ["tcf", "tcfq"], competence: "PE", titre: "TCF — expression écrite", mode: "cecr",
    colonnes: NIVEAUX_TCF, courts: NIVEAUX_TCF, equivalences: NOTES_TCF, libelleEquivalence: "note de l’épreuve qui correspond à ce niveau",
    criteres: [{ id: "tache", intitule: "Niveau attribué à la tâche", groupe: "Évaluation de la tâche" }],
    source: MANUEL_TCF,
    remarques: [
      CALCUL_TCF,
      "Critères d’ordre linguistique (étendue du lexique, correction grammaticale, orthographe, degré d’élaboration des phrases), pragmatique (cohérence et cohésion, développement thématique) et sociolinguistique (adéquation à la situation de communication).",
      "La copie peut être évaluée « A1 non atteint » si une tâche n’a pas le nombre de mots exigé, est hors sujet ou n’est pas réalisée, si des phrases du sujet ou des documents sont recopiées, ou si le texte a été appris par cœur.",
    ],
  },
  {
    id: "tcf-eo", examens: ["tcf", "tcfq"], competence: "PO", titre: "TCF — expression orale", mode: "cecr",
    colonnes: NIVEAUX_TCF, courts: NIVEAUX_TCF, equivalences: NOTES_TCF, libelleEquivalence: "note de l’épreuve qui correspond à ce niveau",
    criteres: [{ id: "tache", intitule: "Niveau attribué à la tâche", groupe: "Évaluation de la tâche" }],
    source: MANUEL_TCF,
    remarques: [
      CALCUL_TCF,
      "Critères d’ordre linguistique (étendue et maîtrise du lexique, correction grammaticale, aisance, prononciation, fluidité globale du discours), pragmatique (interaction, structuration du discours, cohérence et cohésion, développement thématique) et sociolinguistique (adéquation à la situation de communication).",
      "L’épreuve peut être évaluée « A1 non atteint » si le candidat récite un texte appris par cœur.",
    ],
  },

  // ─── TEF : pas de grille d’évaluation par critères publiée ───
  {
    id: "tef-ee", examens: ["tef"], competence: "PE", titre: "TEF — expression écrite", mode: "cecr",
    colonnes: NIVEAUX_TEF, courts: ["< A1", "A1", "A2", "B1", "B2", "C1", "C2"], equivalences: SCORES_TEF, libelleEquivalence: "score de l’épreuve qui correspond à ce niveau",
    criteres: [{ id: "section", intitule: "Niveau attribué à la section", groupe: "Évaluation de la section" }],
    source: CORRESPONDANCE_TEF,
    remarques: [TEF_SANS_GRILLE],
  },
  {
    id: "tef-eo", examens: ["tef"], competence: "PO", titre: "TEF — expression orale", mode: "cecr",
    colonnes: NIVEAUX_TEF, courts: ["< A1", "A1", "A2", "B1", "B2", "C1", "C2"], equivalences: SCORES_TEF, libelleEquivalence: "score de l’épreuve qui correspond à ce niveau",
    criteres: [{ id: "section", intitule: "Niveau attribué à la section", groupe: "Évaluation de la section" }],
    source: CORRESPONDANCE_TEF,
    remarques: [TEF_SANS_GRILLE],
  },

  // ─── Diplômes de français professionnel (CCI Paris Île-de-France) ───
  {
    id: "dfp-pe", examens: ["ccip"], competence: "PE", titre: "DFP Affaires — production écrite", mode: "performance",
    colonnes: REALISATION_DFP, courts: COURTS_REALISATION_DFP,
    criteres: [
      tacheDfp("format", "Adéquation du texte au format demandé"),
      tacheDfp("pertinence", "Pertinence et exhaustivité des informations transmises"),
      outilDfp("syntaxe", "Syntaxe (correction)"),
      outilDfp("lexique", "Lexique (adéquation et précision)"),
    ],
    source: GUIDE_DFP,
    remarques: ["Les quatre critères ont le même coefficient. Le guide ne publie pas la valeur en points des niveaux de performance : l’application ne calcule donc pas de note.", REGLE_DFP],
  },
  {
    id: "dfp-po", examens: ["ccip"], competence: "PO", titre: "DFP Affaires — interagir à l’oral", mode: "performance",
    colonnes: REALISATION_DFP, courts: COURTS_REALISATION_DFP,
    criteres: [
      tacheDfp("posture", "Posture professionnelle"),
      tacheDfp("organisation", "Organisation du discours professionnel"),
      tacheDfp("pertinence", "Pertinence et exhaustivité des informations transmises"),
      outilDfp("lexique-syntaxe", "Lexique et syntaxe (étendue, correction)"),
      outilDfp("elocution", "Élocution (fluidité, prononciation)"),
    ],
    source: GUIDE_DFP,
    remarques: ["Les cinq critères ont le même coefficient. Le guide ne publie pas la valeur en points des niveaux de performance : l’application ne calcule donc pas de note.", REGLE_DFP],
  },
];

export const grilleOfficielle = (id: string) => GRILLES_OFFICIELLES.find((g) => g.id === id);

/**
 * Oral du DELF A1 à B1 : partie de l’épreuve que travaille chaque activité de la banque.
 * `linguistique` : « partie » (entraînement : les critères linguistiques portent sur cette partie),
 * « epreuve » (examen blanc : dernière partie, les critères linguistiques portent sur les trois parties)
 * ou « non » (examen blanc : partie évaluée sur sa seule réalisation de la tâche).
 * En B2, C1 et C2, chaque activité orale couvre l’épreuve entière.
 */
export const PARTIES_ORALES: Readonly<Record<string, { partie: string; linguistique: "partie" | "epreuve" | "non" }>> = {
  "a1-po-presentation": { partie: "entretien", linguistique: "partie" },
  "a1-po-echange": { partie: "echange", linguistique: "partie" },
  "a1-po-ma-journee": { partie: "entretien", linguistique: "partie" },
  "a1-po-mes-gouts": { partie: "entretien", linguistique: "partie" },
  "a1-po-echange-vacances": { partie: "echange", linguistique: "partie" },
  "a1-po-echange-quartier": { partie: "echange", linguistique: "partie" },
  "a1-po-echange-travail": { partie: "echange", linguistique: "partie" },
  "a1-po-billet-train": { partie: "dialogue", linguistique: "partie" },
  "a1-po-location-velo": { partie: "dialogue", linguistique: "partie" },
  "a1-po-restaurant": { partie: "dialogue", linguistique: "partie" },
  "a1-po-demander-chemin": { partie: "dialogue", linguistique: "partie" },
  "a2-po-monologue": { partie: "monologue", linguistique: "partie" },
  "a2-po-reservation": { partie: "interaction", linguistique: "partie" },
  "a2-po-entretien-parcours": { partie: "entretien", linguistique: "partie" },
  "a2-po-monologue-fete": { partie: "monologue", linguistique: "partie" },
  "a2-po-monologue-sport": { partie: "monologue", linguistique: "partie" },
  "a2-po-monologue-repas": { partie: "monologue", linguistique: "partie" },
  "a2-po-interaction-echange-produit": { partie: "interaction", linguistique: "partie" },
  "a2-po-interaction-sortie": { partie: "interaction", linguistique: "partie" },
  "a2-po-interaction-medecin": { partie: "interaction", linguistique: "partie" },
  "a2-po-interaction-voisin-bruit": { partie: "interaction", linguistique: "partie" },
  "a2-po-interaction-telephone": { partie: "interaction", linguistique: "partie" },
  "a2-po-monologue-ville-campagne": { partie: "monologue", linguistique: "partie" },
  "b1-po-point-de-vue": { partie: "point-de-vue", linguistique: "partie" },
  "b1-po-entretien-projets": { partie: "entretien", linguistique: "partie" },
  "b1-po-interaction-colocataire": { partie: "interaction", linguistique: "partie" },
  "b1-po-interaction-agence": { partie: "interaction", linguistique: "partie" },
  "b1-po-interaction-vacances": { partie: "interaction", linguistique: "partie" },
  "b1-po-interaction-ami-projet": { partie: "interaction", linguistique: "partie" },
  "b1-po-point-de-vue-teletravail": { partie: "point-de-vue", linguistique: "partie" },
  "b1-po-point-de-vue-benevolat": { partie: "point-de-vue", linguistique: "partie" },
  "b1-po-entretien-loisirs": { partie: "entretien", linguistique: "partie" },
  "b1-po-interaction-chauffage": { partie: "interaction", linguistique: "partie" },
  "b1-po-point-de-vue-uniforme": { partie: "point-de-vue", linguistique: "partie" },
  "eb-a2-1-po1": { partie: "entretien", linguistique: "non" },
  "eb-a2-1-po2": { partie: "monologue", linguistique: "non" },
  "eb-a2-1-po3": { partie: "interaction", linguistique: "epreuve" },
  "eb-a1-1-po1": { partie: "entretien", linguistique: "non" },
  "eb-a1-1-po2": { partie: "echange", linguistique: "non" },
  "eb-a1-1-po3": { partie: "dialogue", linguistique: "epreuve" },
  "eb-b1-1-po1": { partie: "entretien", linguistique: "non" },
  "eb-b1-1-po2": { partie: "interaction", linguistique: "non" },
  "eb-b1-1-po3": { partie: "point-de-vue", linguistique: "epreuve" },
};

/** DALF C1 : la production écrite compte deux exercices notés chacun avec sa grille. */
export const EXERCICES_DALF_C1: Readonly<Record<string, "dalf-c1-synthese" | "dalf-c1-essai">> = {
  "c1-pe-synthese": "dalf-c1-synthese",
  "eb-c1-1-pe1": "dalf-c1-synthese",
  "c1-pe-essai": "dalf-c1-essai",
  "eb-c1-1-pe2": "dalf-c1-essai",
  "c1-pe-synthese-sobriete": "dalf-c1-synthese",
  "c1-pe-synthese-traduction": "dalf-c1-synthese",
  "c1-pe-synthese-campagne": "dalf-c1-synthese",
  "c1-pe-synthese-donnees": "dalf-c1-synthese",
  "c1-pe-essai-merite": "dalf-c1-essai",
  "c1-pe-essai-temps-libre": "dalf-c1-essai",
  "c1-pe-essai-langues": "dalf-c1-essai",
  "c1-pe-essai-patrimoine": "dalf-c1-essai",
};
