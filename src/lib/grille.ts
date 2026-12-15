// Grille d’évaluation du professeur : un niveau de maîtrise par critère de la grille de l’activité.
// Les intitulés sont enregistrés avec les niveaux : si la grille de l’activité change plus tard,
// la correction déjà rendue reste lisible telle quelle.
import type { Activite } from "../data/activities.ts";
import { GRILLE_PAR_DEFAUT } from "./activitePerso.ts";
import type { Competence, CritereEvalue, NiveauMaitrise } from "./types.ts";

/** Échelle de maîtrise du livret scolaire français, de 0 à 3. */
export const ECHELLE_MAITRISE: readonly { court: string; long: string }[] = [
  { court: "Insuffisante", long: "Maîtrise insuffisante" },
  { court: "Fragile", long: "Maîtrise fragile" },
  { court: "Satisfaisante", long: "Maîtrise satisfaisante" },
  { court: "Très bonne", long: "Très bonne maîtrise" },
];
export const NIVEAU_MAX = 3;
export const MAX_CRITERES = 12;

/** Grille proposée pour une prise de parole (les tâches orales n’ont pas de grille propre). */
export const GRILLE_ORALE = [
  "Réalisation de la tâche : consigne et points à aborder",
  "Cohérence et enchaînement des idées",
  "Étendue et précision du lexique",
  "Correction grammaticale",
  "Prononciation et fluidité",
];

/** Critères à évaluer pour une production : la grille de l’activité, sinon une grille générale. */
export function criteresPour(a: Activite | undefined, competence: Competence): string[] {
  if (a?.type === "production" && a.grille.length) return a.grille.slice(0, MAX_CRITERES);
  if (a?.type === "oral" || competence === "PO") return GRILLE_ORALE;
  return GRILLE_PAR_DEFAUT;
}

/** Une production se corrige à la grille ; un QCM ou un texte à trous se corrige tout seul. */
export const seCorrigeALaGrille = (a: Activite | undefined, competence: Competence) =>
  a ? a.type === "production" || a.type === "oral" : competence === "PE" || competence === "PO";

/**
 * Note sur 20 proposée d’après la grille : points obtenus sur points possibles, arrondie au
 * demi-point. Seuls les critères évalués comptent. `undefined` si aucun ne l’est.
 */
export function noteDeLaGrille(g: CritereEvalue[] | undefined): number | undefined {
  if (!g?.length) return undefined;
  const total = g.reduce((s, c) => s + c.niveau, 0);
  return Math.round((total / (g.length * NIVEAU_MAX)) * 40) / 2;
}

/**
 * Remet en forme une grille venue de la base, avec les règles de la base : 12 critères au plus,
 * un intitulé de 1 à 300 caractères, un niveau entier de 0 à 3. Le reste est écarté.
 */
export function normaliserGrille(brut: unknown): CritereEvalue[] | undefined {
  if (!Array.isArray(brut)) return undefined;
  const g = brut
    .filter((c): c is { critere: string; niveau: number } =>
      typeof c === "object" && c !== null && typeof c.critere === "string" && c.critere.trim().length >= 1 && c.critere.trim().length <= 300
      && Number.isInteger(c.niveau) && c.niveau >= 0 && c.niveau <= NIVEAU_MAX)
    .slice(0, MAX_CRITERES)
    .map((c) => ({ critere: c.critere.trim(), niveau: c.niveau as NiveauMaitrise }));
  return g.length ? g : undefined;
}

/** Résumé d’une ligne, pour l’export CSV et le plan d’amélioration. */
export const texteGrille = (g: CritereEvalue[] | undefined) =>
  (g ?? []).map((c) => `${c.critere} : ${ECHELLE_MAITRISE[c.niveau].long.toLowerCase()}`).join(" ; ");
