// Analyse pédagogique des résultats, question par question.
// - Pour l’élève (et son professeur, qui voit la même chose) : les erreurs encore à revoir.
// - Pour le professeur : ce que la classe réussit ou rate dans une activité.
// Fonctions pures : la correction est refaite à partir de l’activité et des réponses enregistrées.
import type { Activite } from "../data/activities.ts";
import { auNiveauVise, niveauCoche } from "./grille.ts";
import type { Niveau, Tentative } from "./types.ts";
import { normaliser, verifier } from "./util.ts";

export interface ResultatItem {
  /** Rang de la question ou de la phrase dans l’activité (à partir de 0). */
  index: number;
  /** Question posée, ou phrase à trou. */
  enonce: string;
  bonne: string;
  explication: string;
  /** Réponse donnée ; absente si l’élève n’a rien répondu. */
  reponse?: string;
  juste: boolean;
}

/**
 * Détail d’une tentative, question par question. Undefined pour les activités notées globalement
 * (productions, oral) et quand l’activité a changé depuis la tentative (nombre de questions différent).
 */
export function detailTentative(a: Activite, t: Tentative): ResultatItem[] | undefined {
  if (!t.reponses) return undefined;
  if (a.type === "qcm" && t.max === a.items.length) {
    return a.items.map((it, i) => {
      const r = t.reponses![`Q${i + 1}`];
      const reponse = r && r !== "(sans réponse)" ? r : undefined;
      return { index: i, enonce: it.q, bonne: it.options[it.bonne], explication: it.explication, reponse, juste: reponse === it.options[it.bonne] };
    });
  }
  if (a.type === "trous" && t.max === a.phrases.length) {
    return a.phrases.map((p, i) => {
      const r = t.reponses![`${i + 1}`];
      const reponse = r && r !== "(vide)" ? r : undefined;
      return { index: i, enonce: p.texte, bonne: p.reponses[0], explication: p.explication, reponse, juste: !!reponse && verifier(reponse, p.reponses) === "juste" };
    });
  }
  return undefined;
}

export interface ErreurARevoir extends ResultatItem {
  /** Nombre de tentatives où la question a été ratée. */
  fois: number;
  derniereFois: string;
}
export interface CarnetErreurs {
  /** Activités où il reste des erreurs, la plus récente d’abord. */
  parActivite: { activite: Activite; erreurs: ErreurARevoir[]; derniereFois: string }[];
  total: number;
  /** Questions ratées une fois, puis réussies en refaisant l’activité. */
  corrigees: number;
}

/** Erreurs encore à revoir : la dernière réponse donnée à la question est fausse. */
export function carnetErreurs(ts: Tentative[], trouver: (id: string) => Activite | undefined): CarnetErreurs {
  const parAct = new Map<string, Tentative[]>();
  for (const t of ts) parAct.set(t.activiteId, [...(parAct.get(t.activiteId) ?? []), t]);
  const parActivite: CarnetErreurs["parActivite"] = [];
  let corrigees = 0;
  for (const [id, liste] of parAct) {
    const a = trouver(id);
    if (!a) continue;
    const etat = new Map<number, { dernier: ResultatItem; fois: number; quand: string }>();
    for (const t of [...liste].sort((x, y) => x.faiteLe.localeCompare(y.faiteLe))) {
      for (const r of detailTentative(a, t) ?? []) {
        const e = etat.get(r.index);
        etat.set(r.index, { dernier: r, fois: (e?.fois ?? 0) + (r.juste ? 0 : 1), quand: r.juste ? (e?.quand ?? "") : t.faiteLe });
      }
    }
    const erreurs: ErreurARevoir[] = [];
    for (const e of etat.values()) {
      if (!e.dernier.juste) erreurs.push({ ...e.dernier, fois: e.fois, derniereFois: e.quand });
      else if (e.fois > 0) corrigees++;
    }
    if (erreurs.length) parActivite.push({ activite: a, erreurs: erreurs.sort((x, y) => x.index - y.index), derniereFois: erreurs.reduce((m, x) => (x.derniereFois > m ? x.derniereFois : m), "") });
  }
  parActivite.sort((x, y) => y.derniereFois.localeCompare(x.derniereFois));
  return { parActivite, total: parActivite.reduce((s, x) => s + x.erreurs.length, 0), corrigees };
}

export interface AnalyseItem {
  index: number;
  enonce: string;
  bonne: string;
  explication: string;
  repondu: number;
  justes: number;
  /** Réponses fausses les plus fréquentes (sans « pas de réponse »). */
  erreursFrequentes: { reponse: string; nb: number }[];
  sansReponse: number;
}

/** Première tentative de chaque élève : ce que la classe savait avant de voir le corrigé. */
export function premieresTentatives(ts: Tentative[]): Tentative[] {
  const m = new Map<string, Tentative>();
  for (const t of ts) {
    const p = m.get(t.eleveId);
    if (!p || t.faiteLe < p.faiteLe) m.set(t.eleveId, t);
  }
  return [...m.values()];
}

/** Réussite de la classe, question par question, sur la première tentative de chaque élève. */
export function analyseClasse(a: Activite, ts: Tentative[]): AnalyseItem[] | undefined {
  const details = premieresTentatives(ts.filter((t) => t.activiteId === a.id))
    .map((t) => detailTentative(a, t))
    .filter((d): d is ResultatItem[] => !!d);
  if (!details.length) return undefined;
  const n = a.type === "qcm" ? a.items.length : a.type === "trous" ? a.phrases.length : 0;
  return Array.from({ length: n }, (_, i) => {
    const rs = details.map((d) => d[i]);
    const fausses = new Map<string, { reponse: string; nb: number }>();
    for (const r of rs) {
      if (r.juste || !r.reponse) continue;
      const cle = normaliser(r.reponse);
      fausses.set(cle, { reponse: fausses.get(cle)?.reponse ?? r.reponse, nb: (fausses.get(cle)?.nb ?? 0) + 1 });
    }
    return {
      index: i,
      enonce: rs[0].enonce,
      bonne: rs[0].bonne,
      explication: rs[0].explication,
      repondu: rs.length,
      justes: rs.filter((r) => r.juste).length,
      erreursFrequentes: [...fausses.values()].sort((x, y) => y.nb - x.nb || x.reponse.localeCompare(y.reponse)).slice(0, 3),
      sansReponse: rs.filter((r) => !r.reponse).length,
    };
  });
}

export interface SyntheseCritere {
  critere: string;
  /** Nombre d’élèves évalués sur ce critère. */
  evalues: number;
  /** Répartition des élèves par niveau coché, du plus bas au plus haut. */
  parNiveau: { niveau: string; rang: number; eleves: number }[];
  /** Élèves au niveau visé : niveau ciblé du DELF, réalisation suffisante du DFP, maîtrise satisfaisante… */
  acquis: number;
}

export interface SyntheseGrille {
  grille: string;
  titre: string;
  eleves: number;
  criteres: SyntheseCritere[];
}

/**
 * Grilles du professeur pour une production : pour chaque grille utilisée (DELF, TCF…), la
 * répartition des niveaux de la classe, critère par critère, d’après la dernière grille remplie
 * pour chaque élève. Les critères suivent l’ordre de la grille.
 */
export function syntheseGrilles(ts: Tentative[], niveauActivite?: Niveau): { eleves: number; grilles: SyntheseGrille[] } {
  const derniere = new Map<string, Tentative>();
  for (const t of ts) {
    if (!t.grilleProf?.criteres.length) continue;
    const d = derniere.get(t.eleveId);
    if (!d || t.faiteLe > d.faiteLe) derniere.set(t.eleveId, t);
  }
  const grilles = new Map<string, SyntheseGrille>();
  for (const t of derniere.values()) {
    const e = t.grilleProf!;
    const cle = `${e.grille}|${e.titre}`;
    const g = grilles.get(cle) ?? { grille: e.grille, titre: e.titre, eleves: 0, criteres: [] };
    g.eleves++;
    for (const c of e.criteres) {
      let s = g.criteres.find((x) => x.critere === c.critere);
      if (!s) g.criteres.push(s = { critere: c.critere, evalues: 0, parNiveau: [], acquis: 0 });
      s.evalues++;
      const niveau = niveauCoche(e, c);
      let p = s.parNiveau.find((x) => x.niveau === niveau);
      if (!p) s.parNiveau.push(p = { niveau, rang: c.niveau, eleves: 0 });
      p.eleves++;
      if (auNiveauVise(e, c, niveauActivite)) s.acquis++;
    }
    grilles.set(cle, g);
  }
  for (const g of grilles.values()) for (const c of g.criteres) c.parNiveau.sort((x, y) => x.rang - y.rang);
  return { eleves: derniere.size, grilles: [...grilles.values()].sort((x, y) => y.eleves - x.eleves) };
}
