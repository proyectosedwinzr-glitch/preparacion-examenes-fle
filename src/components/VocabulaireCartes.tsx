import { Fragment } from "react";
import { THEMES } from "../data/themes";
import { bilanCartes } from "../lib/revision";
import type { ProgressionCartes } from "../lib/types";
import { dateFr, jourLocal, pluriel } from "../lib/util";
import { Badge, Jauge } from "./ui";

/**
 * Progression des cartes de mémorisation, thème par thème : la même pour l’élève et pour son
 * professeur. Les mots qui résistent (ratés au moins une fois, pas encore réussis deux fois de
 * suite depuis) sont ceux à reprendre en classe.
 */
export default function VocabulaireCartes({ progression, estEleve }: { progression: ProgressionCartes[]; estEleve: boolean }) {
  const bilans = bilanCartes(progression, THEMES, jourLocal());
  const vus = bilans.reduce((s, b) => s + b.vus, 0);
  const memorises = bilans.reduce((s, b) => s + b.memorises, 0);
  return (
    <section className="carte">
      <h2>Vocabulaire : cartes de mémorisation</h2>
      {!bilans.length ? (
        <p className="petit">
          {estEleve ? "Vous n’avez pas encore révisé avec les cartes de mémorisation. " : "L’élève n’a pas encore révisé avec les cartes de mémorisation. "}
          <a href="#/revisions">Voir les révisions thématiques</a>
        </p>
      ) : (
        <>
          <p className="petit">
            {bilans.length > 1 ? `${bilans.length} thèmes commencés` : "1 thème commencé"} · {vus > 1 ? `${vus} mots vus` : "1 mot vu"}
            {memorises > 0 && ` · ${memorises} en mémoire longue (réussis à chaque révision, jusqu’à 30 jours d’écart)`}
          </p>
          <ul className="liste bilan-cartes">
            {bilans.map((b) => (
              <li key={b.theme.id}>
                <div className="titre-ligne">
                  <span><a href={`#/revisions/${b.theme.id}`}>{b.theme.theme}</a> <Badge>{b.theme.niveau}</Badge></span>
                  <span className="petit">révisé le {dateFr(b.majLe)}</span>
                </div>
                <Jauge valeur={b.acquis / b.total} label={`${b.theme.theme} : ${b.acquis} mots acquis sur ${b.total}`} />
                <p className="petit">
                  {b.acquis} / {b.total} mots acquis
                  {b.aRevoir > 0 && ` · ${pluriel(b.aRevoir, "mot")} à revoir aujourd’hui`}
                  {b.memorises > 0 && ` · ${b.memorises} en mémoire longue`}
                </p>
                {b.difficiles.length > 0 && (
                  <p className="petit mots-difficiles">
                    Mots qui résistent :{" "}
                    {b.difficiles.map((d, i) => (
                      <Fragment key={d.mot}>
                        {i > 0 && ", "}
                        <b>{d.mot}</b>
                        {d.echecs > 1 && ` (${d.echecs} fois à revoir)`}
                      </Fragment>
                    ))}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
