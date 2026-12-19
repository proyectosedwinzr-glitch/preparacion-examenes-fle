import { NIVEAUX_CECRL, niveau as trouverNiveau, toutesFiches, type FichePedagogique } from "../data/levels";
import { PISTES_PROF } from "../data/fiches2";
import { ACTIVITES, activite } from "../data/activities";
import { THEMES } from "../data/themes";
import { EXAMENS_BLANCS } from "../data/examensBlancs";
import { COMPETENCES } from "../lib/types";
import { useMemo } from "react";
import { useDonnee, useProfil } from "../lib/hooks";
import { backend } from "../lib/instance";
import { taux } from "../lib/util";
import { Badge, BadgeComp, Jauge, T } from "../components/ui";

export default function Niveaux({ niveau, fiche }: { niveau?: string; fiche?: string }) {
  if (fiche) {
    const f = toutesFiches().find((x) => x.id === fiche);
    return f ? <Fiche f={f} /> : <p>Fiche introuvable. <a href="#/niveaux">Retour</a></p>;
  }
  const n = trouverNiveau(niveau ?? "") ?? null;
  return (
    <div className="pile">
      <h1>Les niveaux du CECRL</h1>
      <nav className="onglets" aria-label="Niveaux">
        {NIVEAUX_CECRL.map((x) => (
          <a key={x.niveau} href={`#/niveaux/${x.niveau}`} aria-current={n?.niveau === x.niveau ? "page" : undefined}>
            <b>{x.niveau}</b> <span>{x.nom}</span>
          </a>
        ))}
      </nav>
      {!n ? (
        <>
          <p className="sous-titre">Choisissez un niveau pour voir ce qu’il faut savoir faire, les fiches pédagogiques, les révisions et les activités. Vous ne connaissez pas votre niveau ? <a href="#/test-niveau">Passez le test</a>.</p>
          <div className="grille-cartes">
            {NIVEAUX_CECRL.map((x) => (
              <a key={x.niveau} className="carte carte-lien" href={`#/niveaux/${x.niveau}`}>
                <h2>{x.niveau} · {x.nom}</h2>
                <p className="petit"><T>{x.resume}</T></p>
                <p className="petit">{x.fiches.length} fiches · {ACTIVITES.filter((a) => a.niveau === x.niveau).length} activités</p>
              </a>
            ))}
          </div>
        </>
      ) : (
        <>
          <section className="carte">
            <h2>{n.niveau} · {n.nom}</h2>
            <p><T>{n.resume}</T></p>
            <p className="petit">Volume d’apprentissage guidé souvent cité : {n.heures} (cumulés depuis le début, ordre de grandeur).</p>
            <div className="badges">{n.examens.map((e) => <a key={e.label} href={`#/examens/${e.id}`}><Badge ton="info">{e.label}</Badge></a>)}</div>
          </section>
          <section className="carte">
            <h2>Ce que vous devez savoir faire</h2>
            <div className="grille-4">
              {(Object.keys(n.savoirFaire) as (keyof typeof n.savoirFaire)[]).map((c) => (
                <div key={c}>
                  <h3><BadgeComp c={c} /> {COMPETENCES[c]}</h3>
                  <ul className="petit">{n.savoirFaire[c].map((s) => <li key={s}><T>{s}</T></li>)}</ul>
                </div>
              ))}
            </div>
          </section>
          <div className="grille-3">
            <section className="carte"><h2>Thèmes</h2><ul>{n.themes.map((t) => <li key={t}>{t}</li>)}</ul></section>
            <section className="carte"><h2>Grammaire</h2><ul>{n.grammaire.map((t) => <li key={t}><T>{t}</T></li>)}</ul></section>
            <section className="carte"><h2>Lexique</h2><ul>{n.lexique.map((t) => <li key={t}>{t}</li>)}</ul></section>
          </div>
          <section className="carte">
            <h2>Fiches pédagogiques {n.niveau}</h2>
            <div className="grille-cartes">
              {n.fiches.map((f) => (
                <a key={f.id} className="mini-carte" href={`#/fiche/${f.id}`}>
                  <div><BadgeComp c={f.competence} /></div>
                  <b><T>{f.titre}</T></b>
                  <span className="petit"><T>{f.objectif}</T></span>
                </a>
              ))}
            </div>
          </section>
          <section className="carte">
            <h2>Révisions thématiques {n.niveau}</h2>
            <div className="grille-cartes">
              {THEMES.filter((t) => t.niveau === n.niveau).map((t) => (
                <a key={t.id} className="mini-carte" href={`#/revisions/${t.id}`}>
                  <b>{t.theme}</b>
                  <span className="petit">{t.resume}</span>
                </a>
              ))}
            </div>
            <div className="actions">
              <a className="lien-fleche" href="#/activites">Activités {n.niveau} →</a>
              {EXAMENS_BLANCS.filter((e) => e.niveau === n.niveau).map((e) => <a key={e.id} className="lien-fleche" href={`#/examens-blancs/${e.id}`}>{e.titre} →</a>)}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function Fiche({ f }: { f: FichePedagogique }) {
  const { profil } = useProfil();
  const piste = PISTES_PROF[f.id];
  return (
    <article className="pile fiche">
      <a href={`#/niveaux/${f.niveau}`} className="retour">← Niveau {f.niveau}</a>
      <header>
        <div className="badges"><Badge>{f.niveau}</Badge> <BadgeComp c={f.competence} /></div>
        <h1><T>{f.titre}</T></h1>
        <p className="objectif-fiche"><b>Objectif : </b><T>{f.objectif}</T></p>
      </header>
      {profil.role === "professeur" && piste && (
        <section className="carte encadre-prof"><h2>Piste d’exploitation en classe</h2><p><T>{piste}</T></p></section>
      )}
      <section className="carte">
        <h2>Explication</h2>
        {f.explication.map((p) => <p key={p}><T>{p}</T></p>)}
        {f.tableau && (
          <div className="tableau-defile">
            <table className="tableau">
              <thead><tr>{f.tableau[0].map((c, i) => <th key={i}><T>{c}</T></th>)}</tr></thead>
              <tbody>{f.tableau.slice(1).map((l, i) => <tr key={i}>{l.map((c, j) => <td key={j}><T>{c}</T></td>)}</tr>)}</tbody>
            </table>
          </div>
        )}
      </section>
      <section className="carte">
        <h2>Exemples</h2>
        {f.exemples.map((e) => <blockquote key={e} className="exemple"><T>{e}</T></blockquote>)}
      </section>
      <div className="grille-2">
        <section className="carte encadre-retenir"><h2>À retenir</h2><ul>{f.aRetenir.map((x) => <li key={x}><T>{x}</T></li>)}</ul></section>
        <section className="carte encadre-piege"><h2>Piège fréquent</h2><p><T>{f.piege}</T></p></section>
      </div>
      <Entrainement f={f} />
    </article>
  );
}

/**
 * Activités d’entraînement de la fiche : d’abord les exercices de langue, puis les mises en
 * situation d’examen. L’élève voit ce qu’il a déjà fait (meilleur score) et l’activité suivante à faire.
 */
function Entrainement({ f }: { f: FichePedagogique }) {
  const { profil } = useProfil();
  const eleve = profil.role === "eleve";
  const { data: ts } = useDonnee(() => (eleve ? backend.tentatives(profil.id) : Promise.resolve([])), [profil.id]);
  const meilleurs = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of ts ?? []) m.set(t.activiteId, Math.max(m.get(t.activiteId) ?? 0, taux(t)));
    return m;
  }, [ts]);
  const activites = f.activites.map((id) => activite(id)).filter((a) => a !== undefined);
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
        <h2>S’entraîner</h2>
        {eleve && suivante && <a className="btn petit-btn" href={`#/activite/${suivante.id}`}>{faites ? "Continuer" : "Commencer"}</a>}
      </div>
      {eleve && (
        <>
          <p className="petit">{faites} activité{faites > 1 ? "s" : ""} faite{faites > 1 ? "s" : ""} sur {activites.length}{faites === activites.length ? " : bravo, vous pouvez refaire celles où votre score est inférieur à 75 %." : "."}</p>
          <Jauge valeur={activites.length ? faites / activites.length : 0} label="Activités faites dans cette fiche" />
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
                  <a href={`#/activite/${a.id}`}>{a.titre}</a> <BadgeComp c={a.competence} /> <span className="petit">{a.niveau !== f.niveau ? `${a.niveau} · ` : ""}{a.duree} min</span>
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
