import { useState } from "react";
import { activite } from "../data/activities";
import { carnetErreurs } from "../lib/analyse";
import { quand, revisionsActivites } from "../lib/revision";
import type { Tentative } from "../lib/types";
import { jourLocal, pluriel, typo } from "../lib/util";
import { Badge, BadgeComp } from "./ui";

/**
 * Carnet d’erreurs : les questions ratées à la dernière tentative, avec la bonne réponse et l’explication.
 * Même vue pour l’élève et pour son professeur.
 */
export default function CarnetErreurs({ ts, estEleve }: { ts: Tentative[]; estEleve: boolean }) {
  const [tout, setTout] = useState(false);
  const c = carnetErreurs(ts, activite);
  const auj = jourLocal();
  const prevues = new Map(revisionsActivites(ts, activite).map((r) => [r.activite.id, r.jour]));
  const corrigeables = ts.some((t) => ["qcm", "trous"].includes(activite(t.activiteId)?.type ?? ""));
  if (!corrigeables) return null;
  const blocs = tout ? c.parActivite : c.parActivite.slice(0, 3);
  const corrigees = c.corrigees ? ` · ${pluriel(c.corrigees, "erreur")} déjà ${c.corrigees > 1 ? "corrigées" : "corrigée"} en refaisant les activités` : "";
  return (
    <section className="carte carnet-erreurs">
      <h2>Erreurs à revoir</h2>
      {c.total === 0 ? (
        <p className="petit">Aucune erreur en attente{corrigees}. {estEleve ? "Bravo !" : ""}</p>
      ) : (
        <>
          <p className="petit">
            {pluriel(c.total, "erreur")} dans {pluriel(c.parActivite.length, "activité")}{corrigees}.{" "}
            {estEleve
              ? "Relisez la bonne réponse et l’explication, puis refaites l’activité : une erreur réussie sort de la liste."
              : "Questions ratées à la dernière tentative ; elles sortent de la liste quand l’élève les réussit."}
          </p>
          {blocs.map(({ activite: a, erreurs }) => (
            <div key={a.id} className="bloc-erreurs">
              <div className="titre-ligne">
                <h3><a href={`#/activite/${a.id}`}>{typo(a.titre)}</a> <Badge>{a.niveau}</Badge> <BadgeComp c={a.competence} /></h3>
                <span className="actions-ligne">
                  {prevues.has(a.id) && (prevues.get(a.id)! <= auj ? <Badge ton="attention">à revoir aujourd’hui</Badge> : <span className="petit">à revoir {quand(prevues.get(a.id)!, auj)}</span>)}
                  {estEleve && <a className="btn secondaire petit-btn" href={`#/activite/${a.id}`}>Refaire l’activité</a>}
                </span>
              </div>
              <ul className="liste-erreurs">
                {erreurs.map((e) => (
                  <li key={e.index}>
                    <p className="q">{e.index + 1}. {typo(e.enonce)}</p>
                    <p>
                      {estEleve ? "Votre réponse" : "Réponse de l’élève"}{typo(" : ")}<span className="reponse-fausse">{e.reponse ?? "pas de réponse"}</span>
                      {" · "}Bonne réponse{typo(" : ")}<b>{e.bonne}</b>
                      {e.fois > 1 && <> <Badge ton="attention">ratée {e.fois} fois</Badge></>}
                    </p>
                    {e.explication && <p className="petit">{typo(e.explication)}</p>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {c.parActivite.length > 3 && (
            <button className="btn-lien" onClick={() => setTout(!tout)}>{tout ? "Afficher moins" : `Voir toutes les activités (${c.parActivite.length})`}</button>
          )}
        </>
      )}
    </section>
  );
}
