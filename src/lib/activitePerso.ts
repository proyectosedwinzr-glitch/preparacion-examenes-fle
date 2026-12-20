// Activités créées par les professeurs : identifiants, limites et vérification du contenu.
// Le contenu vient de la base (JSON écrit par un professeur) : on ne l’affiche qu’après l’avoir
// remis en forme ici. Ce qui est incomplet est écarté plutôt que de casser la page de l’élève.
import type { Activite, ItemQCM, PhraseATrou } from "../data/activities.ts";
import { EXAMENS } from "../data/exams.ts";
import { COMPETENCES, NIVEAUX, type Competence, type ExamId, type Niveau } from "./types.ts";

export const PREFIXE_PERSO = "perso-";
export const estPerso = (id: string) => id.startsWith(PREFIXE_PERSO);
export const MAX_ACTIVITES_PERSO = 500;

export const TYPES_ACTIVITE = { qcm: "QCM", trous: "Texte à trous", production: "Production écrite", oral: "Tâche orale" } as const;
export type TypeActivite = keyof typeof TYPES_ACTIVITE;

/** Compétence proposée par défaut pour chaque type d’activité. */
export const COMPETENCE_PAR_TYPE: Record<TypeActivite, Competence> = { qcm: "CE", trous: "LS", production: "PE", oral: "PO" };

/** Grille proposée quand le professeur n’en écrit pas. */
export const GRILLE_PAR_DEFAUT = [
  "Respect de la consigne et du nombre de mots",
  "Cohérence et articulation des idées",
  "Étendue et précision du lexique",
  "Correction grammaticale et orthographe",
];

type Brut = Record<string, unknown>;
const objet = (v: unknown): v is Brut => typeof v === "object" && v !== null && !Array.isArray(v);
const texte = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const entier = (v: unknown, min: number, max: number, defaut: number) => {
  const n = Math.round(Number(v));
  return v === "" || v == null || !Number.isFinite(n) ? defaut : Math.min(max, Math.max(min, n));
};
const liste = (v: unknown, max: number, long: number) =>
  Array.isArray(v) ? [...new Set(v.map((x) => texte(x, long)).filter(Boolean))].slice(0, max) : [];
const documents = (v: unknown) =>
  Array.isArray(v)
    ? v.filter(objet).map((d) => ({ titre: texte(d.titre, 160) || "Document", texte: texte(d.texte, 6000) })).filter((d) => d.texte).slice(0, 3)
    : [];

function itemQCM(v: unknown): ItemQCM | null {
  if (!objet(v) || !Array.isArray(v.options)) return null;
  const q = texte(v.q, 600);
  const juste = texte(v.options[entier(v.bonne, 0, v.options.length - 1, 0)], 300);
  const options = liste(v.options, 6, 300);
  const bonne = options.indexOf(juste);
  if (!q || options.length < 2 || bonne < 0) return null;
  return { q, options, bonne, explication: texte(v.explication, 800) };
}

function phrase(v: unknown): PhraseATrou | null {
  if (!objet(v)) return null;
  const t = texte(v.texte, 400).replace(/_{3,}/g, "___");
  const reponses = liste(v.reponses, 10, 120);
  if (t.split("___").length !== 2 || !reponses.length) return null;
  return { texte: t, reponses, explication: texte(v.explication, 800) };
}

function support(v: unknown, audioSeulement: boolean) {
  if (!objet(v)) return undefined;
  const nature = v.nature === "audio" ? "audio" : v.nature === "texte" && !audioSeulement ? "texte" : null;
  const contenu = texte(v.contenu, 8000);
  if (!nature || !contenu) return undefined;
  // Pas de fichier audio externe : le document est lu par la synthèse vocale du navigateur.
  return { nature, titre: texte(v.titre, 160) || "Document", contenu, ...(nature === "audio" ? { ecoutesMax: entier(v.ecoutesMax, 1, 5, 2) } : {}) };
}

/** Remet en forme une activité venue de la base ; renvoie null si elle n’est pas utilisable. */
export function normaliserActivite(brut: unknown, id: string): Activite | null {
  if (!objet(brut)) return null;
  const titre = texte(brut.titre, 120);
  const niveau = NIVEAUX.find((n) => n === brut.niveau) as Niveau | undefined;
  const competence = (Object.keys(COMPETENCES) as Competence[]).find((c) => c === brut.competence);
  if (!titre || !niveau || !competence) return null;
  const base = {
    id,
    titre,
    niveau,
    competence,
    examens: liste(brut.examens, 8, 20).filter((e): e is ExamId => EXAMENS.some((x) => x.id === e)),
    theme: texte(brut.theme, 80) || "Activité du professeur",
    duree: entier(brut.duree, 1, 180, 10),
    consigne: texte(brut.consigne, 1200),
    ...(texte(brut.auteur, 80) ? { auteur: texte(brut.auteur, 80) } : {}),
  };
  switch (brut.type) {
    case "qcm": {
      const items = (Array.isArray(brut.items) ? brut.items : []).slice(0, 40).map(itemQCM).filter((x): x is ItemQCM => !!x);
      if (!items.length) return null;
      const s = support(brut.support, false);
      return { ...base, type: "qcm", items, ...(s ? { support: s as Extract<Activite, { type: "qcm" }>["support"] } : {}) };
    }
    case "trous": {
      const phrases = (Array.isArray(brut.phrases) ? brut.phrases : []).slice(0, 40).map(phrase).filter((x): x is PhraseATrou => !!x);
      return phrases.length ? { ...base, type: "trous", phrases } : null;
    }
    case "production": {
      const motsMin = entier(brut.motsMin, 10, 2000, 120);
      const motsMax = brut.motsMax === undefined || brut.motsMax === "" ? undefined : entier(brut.motsMax, motsMin, 3000, motsMin);
      const docs = documents(brut.documents);
      const grille = liste(brut.grille, 12, 300);
      if (!base.consigne) return null;
      return { ...base, type: "production", motsMin, ...(motsMax ? { motsMax } : {}), ...(docs.length ? { documents: docs } : {}), grille: grille.length ? grille : GRILLE_PAR_DEFAUT };
    }
    case "oral": {
      const points = liste(brut.points, 12, 300);
      const docs = documents(brut.documents);
      const s = support(brut.support, true);
      if (!points.length) return null;
      return {
        ...base,
        type: "oral",
        preparation: entier(brut.preparation, 0, 60, 10),
        parole: entier(brut.parole, 1, 30, 5),
        points,
        aide: liste(brut.aide, 12, 300),
        ...(docs.length ? { documents: docs } : {}),
        ...(s ? { support: s as Extract<Activite, { type: "oral" }>["support"] } : {}),
      };
    }
    default:
      return null;
  }
}

/** Ce qui manque pour enregistrer : un message par problème, en français, pour le formulaire. */
export function problemesActivite(a: Brut): string[] {
  const p: string[] = [];
  if (!texte(a.titre, 120)) p.push("Donnez un titre à l’activité.");
  if (a.type === "qcm") {
    const items = Array.isArray(a.items) ? a.items : [];
    if (!items.length) p.push("Ajoutez au moins une question.");
    items.forEach((it, i) => {
      if (!itemQCM(it)) p.push(`Question ${i + 1} : écrivez l’énoncé et au moins deux réponses différentes.`);
    });
  }
  if (a.type === "trous") {
    const ps = Array.isArray(a.phrases) ? a.phrases : [];
    if (!ps.length) p.push("Ajoutez au moins une phrase.");
    ps.forEach((x, i) => {
      if (!phrase(x)) p.push(`Phrase ${i + 1} : marquez un seul trou avec ___ et donnez au moins une réponse acceptée.`);
    });
  }
  if (a.type === "production" && !texte(a.consigne, 1200)) p.push("Écrivez le sujet de la production dans la consigne.");
  if (a.type === "oral" && !liste(a.points, 12, 300).length) p.push("Indiquez au moins un point à traiter à l’oral.");
  return p;
}
