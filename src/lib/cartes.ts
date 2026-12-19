// Cartes de mémorisation : la progression de chaque mot est enregistrée sur le compte de l’élève.
// Elle le suit d’un appareil à l’autre, et son professeur lié la voit dans ses progrès.
import { THEMES } from "../data/themes";
import { backend } from "./instance";
import { lireEtatCartes, pileDuJour, type EtatCartes } from "./revision";
import type { ProgressionCartes } from "./types";

/**
 * Progression d’un élève, thème par thème. Pour l’élève lui-même, la progression gardée sur
 * l’appareil par les versions précédentes est d’abord reprise sur son compte.
 */
export async function chargerCartes(eleveId: string, auj: string, reprendreAppareil = false): Promise<ProgressionCartes[]> {
  const progression = (await backend.cartes(eleveId)).map((p) => ({ ...p, etat: lireEtatCartes(p.etat, auj) }));
  if (reprendreAppareil) await reprendreProgressionLocale(eleveId, progression, auj);
  return progression;
}

export const etatDuTheme = (progression: ProgressionCartes[], theme: string): EtatCartes =>
  progression.find((p) => p.theme === theme)?.etat ?? {};

/** Thèmes commencés dont des mots reviennent aujourd’hui, le plus chargé d’abord. */
export function cartesDuJour(progression: ProgressionCartes[], auj: string) {
  return THEMES.map((t) => ({ theme: t, dus: pileDuJour(t.lexique.map((e) => e.mot), etatDuTheme(progression, t.id), auj).dus.length }))
    .filter((x) => x.dus > 0)
    .sort((a, b) => b.dus - a.dus);
}

/**
 * Reprise unique de l’ancienne progression gardée sur l’appareil (par compte, ou sans compte avant
 * la révision espacée). Un thème déjà enregistré sur le compte n’est pas remplacé ; en cas d’échec
 * (connexion, accès expiré), la progression locale est gardée pour une prochaine fois.
 */
async function reprendreProgressionLocale(compte: string, progression: ProgressionCartes[], auj: string) {
  for (const t of THEMES) {
    const cles = [`tremplin-cartes-${compte}-${t.id}`, `tremplin-cartes-${t.id}`];
    let brut: string | null | undefined;
    try {
      brut = cles.map((k) => localStorage.getItem(k)).find((v) => v != null);
    } catch {
      return; // stockage de l’appareil inaccessible
    }
    if (brut == null) continue;
    let local: EtatCartes = {};
    try {
      local = lireEtatCartes(JSON.parse(brut), auj);
    } catch {
      /* progression illisible : abandonnée */
    }
    const enLigne = progression.find((p) => p.theme === t.id);
    if (Object.keys(local).length && !Object.keys(enLigne?.etat ?? {}).length) {
      try {
        await backend.enregistrerCartes(t.id, local);
      } catch {
        continue;
      }
      if (enLigne) enLigne.etat = local;
      else progression.push({ theme: t.id, etat: local, majLe: new Date().toISOString() });
    }
    cles.forEach((k) => localStorage.removeItem(k));
  }
}
