import type { ExamenBlanc, EpreuveBlanche } from "../data/examensBlancs";
import { activite } from "../data/activities.ts";
import { grilleOfficiellePour } from "./grille.ts";
import type { Tentative } from "./types";
import { noteDuProf, taux } from "./util.ts";

export interface NoteEpreuve {
  epreuve: EpreuveBlanche;
  /** Note sur 25, ou null si l’épreuve n’est pas terminée. */
  note: number | null;
  faites: number;
  /** Une note du professeur a remplacé l’auto-évaluation ou la note de l’IA. */
  corrigeeParProf: boolean;
}

export interface NoteExamen {
  epreuves: NoteEpreuve[];
  total: number | null;
  reussi: boolean | null;
}

/**
 * Points de chaque activité dans la note de l’épreuve, sur 25 : ceux de sa partie dans la grille
 * officielle de l’examen (DELF A2, production écrite : 12,5 + 12,5 ; production orale : 4 + 4 + 17),
 * sinon parts égales (épreuves de compréhension).
 */
export function poidsEpreuve(eb: ExamenBlanc, ep: EpreuveBlanche): number[] {
  const sur = ep.activites.map((id) => {
    const a = activite(id);
    return a ? grilleOfficiellePour(a, eb.examen)?.sur : undefined;
  });
  if (sur.every((s): s is number => s !== undefined) && sur.reduce((x, y) => x + y, 0) === 25) return sur;
  return ep.activites.map(() => 25 / ep.activites.length);
}

/**
 * Notation façon DELF : chaque épreuve sur 25 (dernière tentative de chaque activité, pondérée par
 * ses points dans la grille officielle), total sur 100, réussite avec 50/100 et au moins 5/25 par épreuve.
 * Une production corrigée avec la grille officielle donne exactement la note de l’examen.
 */
export function noterExamen(eb: ExamenBlanc, tentatives: Tentative[]): NoteExamen {
  const derniere = new Map<string, Tentative>();
  for (const t of [...tentatives].sort((a, b) => a.faiteLe.localeCompare(b.faiteLe))) derniere.set(t.activiteId, t);

  const epreuves = eb.epreuves.map((ep) => {
    const poids = poidsEpreuve(eb, ep);
    const ts = ep.activites.map((id) => derniere.get(id));
    const faites = ts.filter((t): t is Tentative => !!t);
    const complete = faites.length === ep.activites.length;
    const note = ts.reduce((s, t, i) => s + (t ? taux(t) * poids[i] : 0), 0);
    return {
      epreuve: ep,
      note: complete ? Math.round(note * 2) / 2 : null,
      faites: faites.length,
      corrigeeParProf: faites.some((t) => noteDuProf(t) !== undefined),
    };
  });
  const toutes = epreuves.every((e) => e.note !== null);
  const total = toutes ? epreuves.reduce((s, e) => s + (e.note ?? 0), 0) : null;
  return { epreuves, total, reussi: total === null ? null : total >= 50 && epreuves.every((e) => (e.note ?? 0) >= 5) };
}
