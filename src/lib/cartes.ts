// Cartes de mémorisation : l’état de chaque mot est gardé sur l’appareil, par compte.
import { THEMES } from "../data/themes";
import { lireEtatCartes, pileDuJour, type EtatCartes } from "./revision";

const cle = (compte: string, theme: string) => `tremplin-cartes-${compte}-${theme}`;

export function chargerCartes(compte: string, theme: string, auj: string): EtatCartes {
  try {
    // Avant la révision espacée, l’état était gardé par appareil, sans compte : on le reprend.
    const brut = localStorage.getItem(cle(compte, theme)) ?? localStorage.getItem(`tremplin-cartes-${theme}`);
    return lireEtatCartes(brut ? JSON.parse(brut) : {}, auj);
  } catch {
    return {};
  }
}

export function sauverCartes(compte: string, theme: string, etat: EtatCartes) {
  try {
    localStorage.setItem(cle(compte, theme), JSON.stringify(etat));
  } catch {
    /* stockage indisponible : la séance continue sans être gardée */
  }
}

/** Thèmes commencés dont des mots reviennent aujourd’hui, le plus chargé d’abord. */
export function cartesDuJour(compte: string, auj: string) {
  return THEMES.map((t) => {
    const etat = chargerCartes(compte, t.id, auj);
    return { theme: t, dus: pileDuJour(t.lexique.map((e) => e.mot), etat, auj).dus.length, commence: Object.keys(etat).length > 0 };
  })
    .filter((x) => x.commence && x.dus > 0)
    .sort((a, b) => b.dus - a.dus);
}
