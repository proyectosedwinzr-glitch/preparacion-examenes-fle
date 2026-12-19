import { useMemo } from "react";
import type { Activite } from "../data/activities";
import { backend } from "../lib/instance";
import { useDonnee, useProfil } from "../lib/hooks";
import { taux } from "../lib/util";
import { Badge, BadgeComp, Jauge } from "./ui";

/**
 * Liste d’entraînement d’une fiche ou d’une révision : exercices de langue d’abord, puis mises en
 * situation d’examen. L’élève voit ce qu’il a déjà fait (meilleur score), où il en est, et un
 * bouton le mène à la prochaine activité à faire.
 */
export default function Entrainement({ activites, niveau, titre = "S’entraîner" }: { activites: Activite[]; niveau: string; titre?: string }) {
  const { profil } = useProfil();
  const eleve = profil.role === "eleve";
  const { data: ts } = useDonnee(() => (eleve ? backend.tentatives(profil.id) : Promise.resolve([])), [profil.id]);
  const meilleurs = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of ts ?? []) m.set(t.activiteId, Math.max(m.get(t.activiteId) ?? 0, taux(t)));
    return m;
  }, [ts]);
  const groupes = [
    { titre: "Exercices de langue", liste: activites.filter((a) => a.competence === "LS") },
    { titre: "Mises en situation d’examen", liste: activites.filter((a) => a.competence !== "LS") },
  ].filter((g) => g.liste.length);
  const faites = activites.filter((a) => meilleurs.has(a.id)).length;
  // L’activité suivante suit l’ordre affiché : les exercices de langue d’abord.
  const suivante = groupes.flatMap((g) => g.liste).find((a) => !meilleurs.has(a.id));
  return (
    <section className="carte">
      <div className="titre-ligne">
        <h2>{titre}</h2>
        {eleve && suivante && <a className="btn petit-btn" href={`#/activite/${suivante.id}`}>{faites ? "Continuer" : "Commencer"}</a>}
      </div>
      {eleve && (
        <>
          <p className="petit">{faites} activité{faites > 1 ? "s" : ""} faite{faites > 1 ? "s" : ""} sur {activites.length}{faites === activites.length ? " : bravo, vous pouvez refaire celles où votre score est inférieur à 75 %." : "."}</p>
          <Jauge valeur={activites.length ? faites / activites.length : 0} label="Activités faites" />
        </>
      )}
      {groupes.map((g) => (
        <div key={g.titre}>
          <h3>{g.titre}</h3>
          <ul className="liste">
            {g.liste.map((a) => {
              const m = meilleurs.get(a.id);
              return (
                <li key={a.id}>
                  <a href={`#/activite/${a.id}`}>{a.titre}</a> <BadgeComp c={a.competence} /> <span className="petit">{a.niveau !== niveau ? `${a.niveau} · ` : ""}{a.duree} min</span>
                  {m !== undefined && <> <Badge ton={m >= 0.75 ? "ok" : "attention"}>Fait · {Math.round(m * 100)} %</Badge></>}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
