import { useMemo } from "react";
import { ACTIVITES, activite } from "../data/activities";
import { EXAMENS } from "../data/exams";
import { toutesFiches } from "../data/levels";
import { THEMES } from "../data/themes";
import { activitesDuTheme } from "../lib/entrainement";
import type { ExamId, Niveau, Tentative } from "../lib/types";
import { Badge, BadgeComp, Jauge } from "./ui";

const COMPS = ["CO", "CE", "PE", "PO", "LS"] as const;

/**
 * Ce qui a déjà été travaillé : fiches pédagogiques, révisions thématiques et activités de l’examen visé,
 * aux niveaux où l’élève a travaillé. Vue partagée : l’élève et son professeur voient la même chose.
 */
export default function Couverture({ ts, examenVise }: { ts: Tentative[]; examenVise?: ExamId }) {
  const faites = useMemo(() => new Set(ts.map((t) => t.activiteId)), [ts]);
  const niveaux = useMemo(() => [...new Set(ts.map((t) => t.niveau))].sort() as Niveau[], [ts]);
  if (!niveaux.length) return null;
  const compte = (ids: string[]) => ids.filter((id) => faites.has(id)).length;
  const fiches = toutesFiches().filter((f) => niveaux.includes(f.niveau)).map((f) => {
    const ids = f.activites.filter((id) => activite(id));
    return { id: f.id, titre: f.titre, niveau: f.niveau, faites: compte(ids), total: ids.length, lien: `#/fiche/${f.id}` };
  });
  const themes = THEMES.filter((t) => niveaux.includes(t.niveau)).map((t) => {
    const ids = activitesDuTheme(t.id).map((a) => a.id);
    return { id: t.id, titre: t.theme, niveau: t.niveau, faites: compte(ids), total: ids.length, lien: `#/revisions/${t.id}` };
  });
  const examen = examenVise ? EXAMENS.find((e) => e.id === examenVise) : undefined;
  const parCompetence = examen
    ? COMPS.map((c) => {
        const ids = ACTIVITES.filter((a) => a.examens.includes(examen.id) && a.competence === c && niveaux.includes(a.niveau)).map((a) => a.id);
        return { c, faites: compte(ids), total: ids.length };
      }).filter((x) => x.total)
    : [];
  const Liste = ({ lignes }: { lignes: typeof fiches }) => (
    <ul className="liste-stats">
      {lignes.map((l) => (
        <li key={l.id}>
          <span className="stat-nom"><Badge>{l.niveau}</Badge> <a href={l.lien}>{l.titre}</a></span>
          <Jauge valeur={l.total ? l.faites / l.total : 0} label={l.titre} />
          <span className="petit">{l.faites}/{l.total}</span>
        </li>
      ))}
    </ul>
  );
  return (
    <>
      {examen && parCompetence.length > 0 && (
        <section className="carte">
          <h2>Examen visé, {examen.nom} : activités faites ({niveaux.join(", ")})</h2>
          <ul className="liste-stats">
            {parCompetence.map((x) => (
              <li key={x.c}><span className="stat-nom"><BadgeComp c={x.c} /></span><Jauge valeur={x.faites / x.total} label={x.c} /><span className="petit">{x.faites}/{x.total} activités</span></li>
            ))}
          </ul>
        </section>
      )}
      <div className="grille-2">
        <section className="carte"><h2>Fiches pédagogiques</h2><Liste lignes={fiches} /></section>
        <section className="carte"><h2>Révisions thématiques</h2><Liste lignes={themes} /></section>
      </div>
    </>
  );
}
