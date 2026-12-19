import { useMemo, useState } from "react";
import type { FicheNiveau } from "../data/levels";
import { DOMAINES, type Domaine } from "../data/fiches3";
import { backend } from "../lib/instance";
import { useDonnee, useProfil } from "../lib/hooks";
import { BadgeComp, Jauge, T } from "./ui";

/**
 * Fiches pédagogiques d’un niveau, dans l’ordre de progression conseillé, avec un filtre par domaine
 * et, pour l’élève, le nombre d’activités déjà faites dans chaque fiche.
 */
export default function FichesNiveau({ n }: { n: FicheNiveau }) {
  const { profil } = useProfil();
  const eleve = profil.role === "eleve";
  const { data: ts } = useDonnee(() => (eleve ? backend.tentatives(profil.id) : Promise.resolve([])), [profil.id]);
  const faites = useMemo(() => new Set((ts ?? []).map((t) => t.activiteId)), [ts]);
  const [domaine, setDomaine] = useState<Domaine | "tous">("tous");
  const presents = (Object.keys(DOMAINES) as Domaine[]).filter((d) => n.fiches.some((f) => f.domaine === d));
  const liste = n.fiches.map((f, i) => ({ f, rang: i + 1 })).filter(({ f }) => domaine === "tous" || f.domaine === domaine);
  return (
    <section className="carte">
      <h2>Fiches pédagogiques {n.niveau}</h2>
      <p className="petit">{n.fiches.length} fiches, numérotées dans l’ordre conseillé : vous pouvez les suivre une à une ou choisir un domaine.</p>
      {presents.length > 1 && (
        <div className="filtre-groupes" role="group" aria-label="Domaine">
          <button type="button" aria-pressed={domaine === "tous"} onClick={() => setDomaine("tous")}>Toutes</button>
          {presents.map((d) => (
            <button key={d} type="button" aria-pressed={domaine === d} onClick={() => setDomaine(d)}>{DOMAINES[d]}</button>
          ))}
        </div>
      )}
      <div className="grille-cartes">
        {liste.map(({ f, rang }) => {
          const fait = f.activites.filter((id) => faites.has(id)).length;
          return (
            <a key={f.id} className="mini-carte" href={`#/fiche/${f.id}`}>
              <div className="petit"><b>{rang}.</b> <BadgeComp c={f.competence} /> {f.domaine && <span>{DOMAINES[f.domaine]}</span>}</div>
              <b><T>{f.titre}</T></b>
              <span className="petit"><T>{f.objectif}</T></span>
              {eleve && (
                <>
                  <span className="petit">{fait} / {f.activites.length} activités faites</span>
                  <Jauge valeur={f.activites.length ? fait / f.activites.length : 0} label={`Avancement : ${f.titre}`} />
                </>
              )}
            </a>
          );
        })}
      </div>
    </section>
  );
}
