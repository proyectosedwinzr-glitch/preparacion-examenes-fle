import { NIVEAUX_CECRL, niveau as trouverNiveau, toutesFiches, type FichePedagogique } from "../data/levels";
import { PISTES_PROF } from "../data/fiches2";
import { ACTIVITES, activite } from "../data/activities";
import { THEMES } from "../data/themes";
import { EXAMENS_BLANCS } from "../data/examensBlancs";
import { COMPETENCES } from "../lib/types";
import { useProfil } from "../lib/hooks";
import { Badge, BadgeComp, T } from "../components/ui";
import Entrainement from "../components/Entrainement";
import FichesNiveau from "../components/FichesNiveau";
import { DOMAINES } from "../data/fiches3";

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
          <FichesNiveau n={n} />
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
        <div className="badges"><Badge>{f.niveau}</Badge> <BadgeComp c={f.competence} />{f.domaine && <Badge ton="info">{DOMAINES[f.domaine]}</Badge>}</div>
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
      <Entrainement activites={f.activites.map((id) => activite(id)).filter((a) => a !== undefined)} niveau={f.niveau} />
      <SuiteFiches f={f} />
    </article>
  );
}


/** Fiche précédente et fiche suivante dans l’ordre de progression du niveau. */
function SuiteFiches({ f }: { f: FichePedagogique }) {
  const fiches = trouverNiveau(f.niveau)?.fiches ?? [];
  const i = fiches.findIndex((x) => x.id === f.id);
  const avant = i > 0 ? fiches[i - 1] : undefined;
  const apres = i >= 0 && i < fiches.length - 1 ? fiches[i + 1] : undefined;
  if (!avant && !apres) return null;
  return (
    <nav className="actions" aria-label="Fiches du niveau">
      {avant && <a className="lien-fleche" href={`#/fiche/${avant.id}`}>← <T>{avant.titre}</T></a>}
      <span className="petit">Fiche {i + 1} sur {fiches.length}</span>
      {apres && <a className="lien-fleche" href={`#/fiche/${apres.id}`}><T>{apres.titre}</T> →</a>}
    </nav>
  );
}
