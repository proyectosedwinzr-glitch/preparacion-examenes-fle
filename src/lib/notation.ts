import { seuilEpreuve, surEpreuve, type ExamenBlanc, type EpreuveBlanche } from "../data/examensBlancs.ts";
import { activite } from "../data/activities.ts";
import { grilleOfficiellePour } from "./grille.ts";
import type { Tentative } from "./types";
import { noteDuProf, taux } from "./util.ts";

export interface NoteEpreuve {
  epreuve: EpreuveBlanche;
  /** Note sur `sur` (25, ou 50 au DALF C2), ou null si l’épreuve n’est pas terminée. */
  note: number | null;
  sur: number;
  /** Note éliminatoire : en dessous, l’examen n’est pas réussi. */
  seuil: number;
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
 * Points de chaque activité dans la note de l’épreuve : ceux de sa partie dans la grille officielle
 * de l’examen, coefficient compris (DELF A2, production écrite : 12,5 + 12,5 ; production orale :
 * 4 + 4 + 17 ; DALF C2 : 25 × 2 = 50), sinon parts égales (épreuves de compréhension).
 */
export function poidsEpreuve(eb: ExamenBlanc, ep: EpreuveBlanche): number[] {
  const total = surEpreuve(ep);
  const sur = ep.activites.map((id) => {
    const a = activite(id);
    const g = a ? grilleOfficiellePour(a, eb.examen) : undefined;
    return g?.sur === undefined ? undefined : g.sur * (g.officielle?.coefficient ?? 1);
  });
  if (sur.every((s): s is number => s !== undefined) && sur.reduce((x, y) => x + y, 0) === total) return sur;
  return ep.activites.map(() => total / ep.activites.length);
}

/**
 * Notation façon DELF et DALF : chaque épreuve sur 25, ou sur 50 au DALF C2 (dernière tentative de
 * chaque activité, pondérée par ses points dans la grille officielle), total sur 100, réussite avec
 * 50/100 et au moins un cinquième des points de chaque épreuve (5/25, 10/50).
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
      sur: surEpreuve(ep),
      seuil: seuilEpreuve(ep),
      faites: faites.length,
      corrigeeParProf: faites.some((t) => noteDuProf(t) !== undefined),
    };
  });
  const toutes = epreuves.every((e) => e.note !== null);
  const total = toutes ? epreuves.reduce((s, e) => s + (e.note ?? 0), 0) : null;
  return { epreuves, total, reussi: total === null ? null : total >= 50 && epreuves.every((e) => (e.note ?? 0) >= e.seuil) };
}
