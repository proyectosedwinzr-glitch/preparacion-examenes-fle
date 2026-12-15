// Tous les textes du contenu pédagogique, avec leur emplacement, pour les vérifications automatiques.
import { ACTIVITES } from "../src/data/activities.ts";
import { NIVEAUX_CECRL } from "../src/data/levels.ts";
import { EXAMENS } from "../src/data/exams.ts";
import { EXAMENS_BLANCS } from "../src/data/examensBlancs.ts";
import { THEMES } from "../src/data/themes.ts";
import { TEST_NIVEAU } from "../src/data/testNiveau.ts";
import { PISTES_PROF } from "../src/data/fiches2.ts";
import { GRILLE_PAR_DEFAUT } from "../src/lib/activitePerso.ts";
import { ECHELLE_MAITRISE, GRILLE_ORALE } from "../src/lib/grille.ts";

// Champs techniques (identifiants, codes) : pas du texte à vérifier.
const IGNORES = new Set(["id", "ids", "activites", "fiches", "fichierAudio", "href", "ref", "examen", "examens", "competence", "niveau", "type", "nature"]);

export function textesDuContenu(): { chemin: string; texte: string }[] {
  const textes: { chemin: string; texte: string }[] = [];
  const parcourir = (v: unknown, chemin: string) => {
    if (typeof v === "string") textes.push({ chemin, texte: v });
    else if (Array.isArray(v)) v.forEach((x, i) => parcourir(x, `${chemin}[${i}]`));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) if (!IGNORES.has(k)) parcourir(x, `${chemin}.${k}`);
  };
  parcourir(ACTIVITES, "activités");
  parcourir(NIVEAUX_CECRL, "fiches");
  parcourir(EXAMENS, "examens");
  parcourir(EXAMENS_BLANCS, "examens blancs");
  parcourir(THEMES, "révisions");
  parcourir(TEST_NIVEAU, "test de niveau");
  parcourir(PISTES_PROF, "pistes du professeur");
  parcourir({ GRILLE_PAR_DEFAUT, GRILLE_ORALE, ECHELLE_MAITRISE }, "grilles d’évaluation");
  return textes;
}

/** Règles de typographie française vérifiées sur tout le contenu. */
export const REGLES_TYPO: [string, RegExp][] = [
  ["apostrophe droite (’ attendue)", /[A-Za-zÀ-ÿ]'[A-Za-zÀ-ÿ]/],
  ["espace manquante avant ? ! ; ou :", /[A-Za-zÀ-ÿ0-9»)\]][?!;]|[A-Za-zÀ-ÿ»)\]]:(?!\/\/)/],
  ["espace manquante à l’intérieur des guillemets « »", /«[^\s\u00a0\u202f]|[^\s\u00a0\u202f]»/],
  ["double espace", /\S {2,}\S/],
  ["espace avant une virgule ou un point", /\s[,.](?!\.)/],
  ["trois points (… attendu)", /\.\.\./],
  ["guillemets droits (« » attendus)", /"/],
  ["espace au début ou à la fin", /^\s|\s$/],
];
