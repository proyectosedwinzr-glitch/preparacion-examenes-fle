import { grilleOfficielle } from "../data/grillesOfficielles";
import { GRILLE_ACTIVITE, niveauCoche, NIVEAU_MAX, noteOfficielle, points, type Choix, type GrilleAppliquee, type Resultat } from "../lib/grille";
import type { EvaluationGrille } from "../lib/types";
import { nombre, pluriel, typo } from "../lib/util";

/** Couleur d’un niveau, du rouge (le plus bas) au vert (le plus haut), quel que soit le nombre de niveaux. */
const ton = (rang: number, nb: number) => (nb <= 1 ? 3 : Math.round((rang * 3) / (nb - 1)));

/** Petite jauge de maîtrise : trois segments, autant de pleins que le niveau. */
const Segments = ({ niveau }: { niveau: number }) => (
  <span className={`segments-maitrise m${niveau}`} aria-hidden="true">
    {Array.from({ length: NIVEAU_MAX }, (_, i) => <i key={i} className={i < niveau ? "plein" : ""} />)}
  </span>
);

const estMaitrise = (e: EvaluationGrille) => e.grille === GRILLE_ACTIVITE || e.grille === "maitrise";

/** Note d’une grille à points, avec le coefficient du DALF C2. */
export function texteNote(e: EvaluationGrille): string | undefined {
  const n = noteOfficielle(e);
  if (!n) return undefined;
  const k = grilleOfficielle(e.grille)?.coefficient;
  return `${nombre(n.total)}/${nombre(n.sur)}${k ? ` (× ${k} : ${nombre(n.total * k)}/${nombre(n.sur * k)} dans l’épreuve)` : ""}`;
}

/** Grille remplie par le professeur, telle que l’élève la lit (et le professeur après correction). */
export function GrilleVue({ e }: { e: EvaluationGrille }) {
  const off = grilleOfficielle(e.grille);
  const maitrise = estMaitrise(e);
  const note = texteNote(e);
  return (
    <div className="grille-vue">
      <p className="petit">{typo(e.titre)}</p>
      <dl>
        {e.criteres.map((c) => {
          const equivalence = off?.equivalences?.[c.niveau];
          return (
            <div key={c.critere}>
              <dt>{typo(c.critere)}</dt>
              <dd>
                {maitrise && <Segments niveau={c.niveau} />}
                {typo(niveauCoche(e, c))}
                {c.points !== undefined && <span className="points-critere">{` · ${nombre(c.points)}/${nombre(c.max!)}`}</span>}
                {equivalence && off?.libelleEquivalence && <span className="petit equivalence">{typo(`Repère : ${equivalence} (${off.libelleEquivalence})`)}</span>}
              </dd>
            </div>
          );
        })}
      </dl>
      {e.anomalies?.length ? <p className="petit">{typo(`${e.anomalies.length > 1 ? "Anomalies" : "Anomalie"} : ${e.anomalies.join(" ; ")}`)}</p> : null}
      {note && <p className="note-grille">{typo("Note de la grille : ")}<b>{typo(note)}</b></p>}
    </div>
  );
}

/** Source, consignes et règles d’une grille, au-dessus de la saisie. */
export function EnTeteGrille({ g }: { g: GrilleAppliquee }) {
  return (
    <>
      {g.officielle && <p className="petit source-grille">{typo(`Source : ${g.officielle.source}.`)}</p>}
      {g.remarques.length > 0 && <ul className="petit remarques-grille">{g.remarques.map((r) => <li key={r}>{typo(r)}</li>)}</ul>}
    </>
  );
}

/** Saisie de la grille par le professeur : un niveau par critère, puis les anomalies éventuelles. */
export function GrilleSaisie({ id, g, r, choix, changer, anomalies, changerAnomalies, mots }: {
  id: string;
  g: GrilleAppliquee;
  r: Resultat;
  choix: Choix;
  changer: (c: Record<string, number | undefined>) => void;
  anomalies: ReadonlySet<string>;
  changerAnomalies: (a: Set<string>) => void;
  /** Nombre de mots de la production écrite, pour les règles de longueur. */
  mots?: number;
}) {
  const groupes: { groupe: string; etats: Resultat["criteres"] }[] = [];
  for (const e of r.criteres) {
    const dernier = groupes[groupes.length - 1];
    if (dernier && dernier.groupe === e.critere.groupe) dernier.etats.push(e);
    else groupes.push({ groupe: e.critere.groupe, etats: [e] });
  }
  const equivalences = g.officielle?.equivalences;
  return (
    <div className="grille-saisie">
      {groupes.map(({ groupe, etats }) => (
        <div key={groupe || "criteres"} className="groupe-criteres">
          {groupe && <h4>{typo(groupe)}</h4>}
          {etats.map(({ critere: c, rang, impose, plafond }) => (
            <fieldset key={c.id} className="critere-eval">
              <legend>{typo(c.intitule)}</legend>
              <div className="echelle-maitrise">
                {c.colonnes.map((col, n) => (
                  <label key={n} className={`niveau-maitrise m${ton(n, c.colonnes.length)}`} title={col}>
                    <input type="radio" name={`${id}-critere-${c.id}`} checked={rang === n} disabled={!!impose || n > plafond}
                      aria-label={`${col}${c.points ? ` (${points(c.points[n])})` : ""}`}
                      onChange={() => changer({ ...choix, [c.id]: n })} />
                    <span>{c.courts[n]}{c.points && <small>{nombre(c.points[n])}</small>}</span>
                  </label>
                ))}
              </div>
              {impose && <p className="petit regle-imposee">{typo(`0 imposé : ${impose.toLowerCase()}.`)}</p>}
              {!impose && plafond < c.colonnes.length - 1 && <p className="petit regle-imposee">{typo(`Au plus « ${c.colonnes[plafond]} » : anomalie cochée.`)}</p>}
              {rang !== undefined && equivalences?.[rang] && g.officielle?.libelleEquivalence && (
                <p className="petit">{typo(`Repère : ${equivalences[rang]} (${g.officielle.libelleEquivalence}).`)}</p>
              )}
            </fieldset>
          ))}
        </div>
      ))}
      {g.anomalies.length > 0 && (
        <fieldset className="anomalies-grille">
          <legend>Anomalies</legend>
          {mots !== undefined && <p className="petit">{typo(`Production : ${pluriel(mots, "mot")} au décompte de l’application. Les anomalies de longueur sont cochées d’office ; vous gardez la main.`)}</p>}
          {g.anomalies.map((x) => (
            <label key={x.id} className="case-anomalie">
              <input type="checkbox" checked={anomalies.has(x.id)} onChange={(e) => {
                const n = new Set(anomalies);
                if (e.target.checked) n.add(x.id); else n.delete(x.id);
                changerAnomalies(n);
              }} />
              <span><b>{x.intitule}</b>{typo(` : ${x.regle}`)}</span>
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );
}

/** Pour l’élève : la grille officielle avec laquelle son professeur corrigera. */
export function ApercuGrille({ g }: { g: GrilleAppliquee }) {
  const longueur = g.anomalies.filter((x) => x.motsAuPlus !== undefined || x.motsAuMoins !== undefined);
  return (
    <div className="apercu-grille">
      <p><b>{typo(g.titre)}</b>{g.officielle ? " : grille officielle de correction" : ""}</p>
      <ul>
        {g.criteres.map((c) => <li key={c.id}>{typo(c.intitule)}{c.points ? typo(` : ${points(c.points[c.points.length - 1])}`) : ""}</li>)}
      </ul>
      {g.sur !== undefined && <p className="petit">{typo(`Note de la grille : sur ${nombre(g.sur)}.`)}</p>}
      {g.mode === "cecr" && <p className="petit">{typo(`Votre professeur attribue un niveau du CECR, de « ${g.criteres[0].colonnes[0]} » à « C2 ».`)}</p>}
      {longueur.map((x) => <p key={x.id} className="petit">{typo(`${x.intitule} : ${x.regle}`)}</p>)}
      {g.officielle && <p className="petit source-grille">{typo(`Source : ${g.officielle.source}.`)}</p>}
    </div>
  );
}
