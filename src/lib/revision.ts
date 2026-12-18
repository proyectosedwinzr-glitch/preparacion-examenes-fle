// Révision espacée : ce qui revient, et quand. Revoir une notion juste avant de l’oublier la fixe
// durablement : une réussite éloigne la révision suivante (1, 3, 7, 14 puis 30 jours, comme les
// boîtes de Leitner), une erreur la ramène dès le lendemain. Une carte ratée revient le jour même,
// et une carte ratée puis réussie le même jour revient encore le lendemain : la réussite immédiate,
// juste après avoir vu la réponse, ne prouve pas que le mot est retenu.
import type { Activite } from "../data/activities.ts";
import { EXAMENS_BLANCS } from "../data/examensBlancs.ts";
import type { FicheThematique } from "../data/themes.ts";
import type { EtatCarte, EtatCartes, ProgressionCartes, Tentative } from "./types.ts";
import { jourLocal } from "./util.ts";

/** Jours d’attente avant la révision suivante, boîte par boîte (boîtes 1 à 5). */
export const INTERVALLES = [1, 3, 7, 14, 30] as const;
export const BOITE_MAX = INTERVALLES.length;

/** Ajoute n jours à une date AAAA-MM-JJ. */
export function ajouterJours(jour: string, n: number): string {
  const d = new Date(jour + "T12:00:00");
  d.setDate(d.getDate() + n);
  return jourLocal(d);
}

/** « aujourd’hui », « demain » ou « le 18 déc. » */
export function quand(jour: string, auj: string): string {
  if (jour <= auj) return "aujourd’hui";
  if (jour === ajouterJours(auj, 1)) return "demain";
  return "le " + new Date(jour + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

// ─────────────────────────── Cartes de mémorisation ───────────────────────────

export type { EtatCarte, EtatCartes } from "./types.ts";
/** Nombre maximal d’échecs retenus pour un mot (même limite que la base). */
const ECHECS_MAX = 9999;

const JOUR = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Lit l’état enregistré sur l’appareil. Ancien format (liste des mots « acquis ») : ces mots
 * passent en boîte 2 et reviennent dans 3 jours, pour vérifier qu’ils sont restés.
 */
export function lireEtatCartes(brut: unknown, auj: string): EtatCartes {
  if (Array.isArray(brut))
    return Object.fromEntries(brut.filter((m): m is string => typeof m === "string").map((m) => [m, { boite: 2, revoir: ajouterJours(auj, INTERVALLES[1]) }]));
  if (!brut || typeof brut !== "object") return {};
  const etat: EtatCartes = {};
  for (const [mot, e] of Object.entries(brut as Record<string, Partial<EtatCarte> | null>)) {
    const boite = e?.boite;
    if (typeof boite === "number" && Number.isInteger(boite) && boite >= 1 && boite <= BOITE_MAX && typeof e?.revoir === "string" && JOUR.test(e.revoir)) {
      const { echecs, rateLe } = e;
      etat[mot] = {
        boite,
        revoir: e.revoir,
        ...(typeof echecs === "number" && Number.isInteger(echecs) && echecs > 0 && echecs <= ECHECS_MAX ? { echecs } : {}),
        ...(typeof rateLe === "string" && JOUR.test(rateLe) ? { rateLe } : {}),
      };
    }
  }
  return etat;
}

/**
 * « Je savais » : le mot monte d’une boîte et revient plus tard ; s’il a été raté le jour même, il
 * reste en boîte 1 et revient le lendemain. « À revoir » : boîte 1, il revient aujourd’hui même, et
 * l’échec est compté (le professeur voit les mots qui résistent).
 */
export function noterCarte(etat: EtatCartes, mot: string, su: boolean, auj: string): EtatCartes {
  const avant = etat[mot];
  const rateAujourdhui = avant?.rateLe === auj;
  const boite = !su || rateAujourdhui ? 1 : Math.min((avant?.boite ?? 0) + 1, BOITE_MAX);
  const echecs = Math.min((avant?.echecs ?? 0) + (su ? 0 : 1), ECHECS_MAX);
  return {
    ...etat,
    [mot]: { boite, revoir: su ? ajouterJours(auj, INTERVALLES[boite - 1]) : auj, ...(echecs ? { echecs } : {}), ...(su ? {} : { rateLe: auj }) },
  };
}

/** Bilan d’un thème commencé, tel que l’élève et son professeur le voient. */
export interface BilanCartes {
  theme: FicheThematique;
  total: number;
  /** Mots déjà vus. */
  vus: number;
  /** Mots vus qui ne reviennent pas aujourd’hui (même compte que sur les cartes de l’élève). */
  acquis: number;
  aRevoir: number;
  /** Mots en dernière boîte : réussis à chaque révision, jusqu’à 30 jours d’écart. */
  memorises: number;
  /** Mots ratés au moins une fois et pas encore réussis deux fois de suite depuis. */
  difficiles: { mot: string; echecs: number }[];
  majLe: string;
}

/** Bilan des cartes, thème par thème, le plus récemment révisé d’abord. Les mots qui ne sont plus au lexique sont ignorés. */
export function bilanCartes(progression: ProgressionCartes[], themes: FicheThematique[], auj: string): BilanCartes[] {
  return progression
    .flatMap((p) => {
      const theme = themes.find((t) => t.id === p.theme);
      if (!theme) return [];
      const mots = theme.lexique.map((e) => e.mot);
      const etat = lireEtatCartes(p.etat, auj);
      const vus = mots.filter((m) => etat[m]);
      if (!vus.length) return [];
      const aRevoir = vus.filter((m) => etat[m].revoir <= auj).length;
      return [{
        theme,
        total: mots.length,
        vus: vus.length,
        acquis: vus.length - aRevoir,
        aRevoir,
        memorises: vus.filter((m) => etat[m].boite === BOITE_MAX).length,
        difficiles: vus
          .filter((m) => (etat[m].echecs ?? 0) > 0 && etat[m].boite < 3)
          .map((m) => ({ mot: m, echecs: etat[m].echecs ?? 0 }))
          .sort((a, b) => b.echecs - a.echecs),
        majLe: p.majLe,
      }];
    })
    .sort((a, b) => b.majLe.localeCompare(a.majLe));
}

/** Cartes du jour : les mots qui reviennent (les plus en retard d’abord), puis les nouveaux. */
export function pileDuJour(mots: string[], etat: EtatCartes, auj: string) {
  const vus = mots.filter((m) => etat[m]);
  const dus = vus.filter((m) => etat[m].revoir <= auj).sort((a, b) => etat[a].revoir.localeCompare(etat[b].revoir) || etat[a].boite - etat[b].boite);
  return {
    dus,
    nouveaux: mots.filter((m) => !etat[m]),
    /** Mots réussis à chaque révision jusqu’à la dernière boîte. */
    memorises: vus.filter((m) => etat[m].boite === BOITE_MAX).length,
    /** Prochain jour où un mot revient, s’il n’y a plus rien aujourd’hui. */
    prochaine: vus.map((m) => etat[m].revoir).filter((j) => j > auj).sort()[0] as string | undefined,
  };
}

// ─────────────────────────── Activités ───────────────────────────

export interface RevisionActivite {
  activite: Activite;
  /** « erreurs » : il reste des erreurs ; « consolidation » : vérifier qu’une notion corrigée est acquise. */
  motif: "erreurs" | "consolidation";
  /** Erreurs de la dernière tentative (0 pour une consolidation). */
  erreurs: number;
  /** Jour prévu (AAAA-MM-JJ). */
  jour: string;
}

/** Les épreuves des examens blancs se passent comme un examen : elles ne reviennent pas en révision. */
const PARTIES_EXAMENS = new Set(EXAMENS_BLANCS.flatMap((eb) => eb.epreuves.flatMap((e) => e.activites)));

/**
 * Activités corrigées automatiquement (QCM, textes à trous) à refaire, et quand :
 * - s’il reste des erreurs à la dernière tentative : le lendemain de cette tentative ;
 * - grammaire et lexique corrigés : encore 1, 3 puis 7 jours après chaque réussite (un jour différent
 *   de l’erreur : refaire tout de suite ne prouve pas qu’on a retenu), puis la notion est acquise.
 */
export function revisionsActivites(ts: Tentative[], trouver: (id: string) => Activite | undefined): RevisionActivite[] {
  const parActivite = new Map<string, Tentative[]>();
  for (const t of ts) parActivite.set(t.activiteId, [...(parActivite.get(t.activiteId) ?? []), t]);
  const jour = (t: Tentative) => jourLocal(new Date(t.faiteLe));
  const res: RevisionActivite[] = [];
  for (const [id, liste] of parActivite) {
    const a = trouver(id);
    if (!a || (a.type !== "qcm" && a.type !== "trous") || PARTIES_EXAMENS.has(id)) continue;
    const tri = [...liste].sort((x, y) => x.faiteLe.localeCompare(y.faiteLe));
    const derniere = tri[tri.length - 1];
    if (derniere.score < derniere.max) {
      res.push({ activite: a, motif: "erreurs", erreurs: Math.round(derniere.max - derniere.score), jour: ajouterJours(jour(derniere), INTERVALLES[0]) });
      continue;
    }
    const ratees = tri.filter((t) => t.score < t.max);
    if (a.competence !== "LS" || !ratees.length) continue;
    const jourErreur = jour(ratees[ratees.length - 1]);
    const reussites = [...new Set(tri.map(jour).filter((j) => j > jourErreur))];
    if (reussites.length >= 3) continue;
    const depart = reussites.length ? reussites[reussites.length - 1] : jourErreur;
    res.push({ activite: a, motif: "consolidation", erreurs: 0, jour: ajouterJours(depart, INTERVALLES[reussites.length]) });
  }
  return res.sort((x, y) => x.jour.localeCompare(y.jour) || x.activite.titre.localeCompare(y.activite.titre));
}
