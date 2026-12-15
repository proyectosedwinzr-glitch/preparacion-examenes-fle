import { ECHELLE_MAITRISE, NIVEAU_MAX } from "../lib/grille";
import type { CritereEvalue, NiveauMaitrise } from "../lib/types";
import { typo } from "../lib/util";

/** Petite jauge de maîtrise : trois segments, autant de pleins que le niveau. */
const Segments = ({ niveau }: { niveau: NiveauMaitrise }) => (
  <span className={`segments-maitrise m${niveau}`} aria-hidden="true">
    {Array.from({ length: NIVEAU_MAX }, (_, i) => <i key={i} className={i < niveau ? "plein" : ""} />)}
  </span>
);

/** Grille remplie par le professeur, telle que l’élève la lit. */
export function GrilleVue({ g }: { g: CritereEvalue[] }) {
  return (
    <div className="grille-vue">
      <p className="petit">Grille d’évaluation</p>
      <dl>
        {g.map((c) => (
          <div key={c.critere}>
            <dt>{typo(c.critere)}</dt>
            <dd><Segments niveau={c.niveau} /> {ECHELLE_MAITRISE[c.niveau].long}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Saisie de la grille par le professeur : un niveau de maîtrise par critère, facultatif. */
export function GrilleSaisie({ id, criteres, niveaux, changer }: {
  id: string;
  criteres: string[];
  niveaux: Record<string, NiveauMaitrise | undefined>;
  changer: (n: Record<string, NiveauMaitrise | undefined>) => void;
}) {
  return (
    <div className="grille-saisie">
      {criteres.map((c, i) => (
        <fieldset key={c} className="critere-eval">
          <legend>{typo(c)}</legend>
          <div className="echelle-maitrise">
            {ECHELLE_MAITRISE.map((e, n) => (
              <label key={n} className={`niveau-maitrise m${n}`}>
                <input type="radio" name={`${id}-critere-${i}`} checked={niveaux[c] === n}
                  onChange={() => changer({ ...niveaux, [c]: n as NiveauMaitrise })} />
                <span>{e.court}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
