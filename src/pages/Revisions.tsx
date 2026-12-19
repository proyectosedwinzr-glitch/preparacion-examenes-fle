import { useEffect, useRef, useState } from "react";
import { THEMES, themeFiche, idQuizLexique, type FicheThematique } from "../data/themes";
import { activitesDuTheme } from "../lib/entrainement";
import Entrainement from "../components/Entrainement";
import { NIVEAUX } from "../lib/types";
import { useDonnee, useProfil, useRoute } from "../lib/hooks";
import { backend } from "../lib/instance";
import { chargerCartes, etatDuTheme } from "../lib/cartes";
import { noterCarte, pileDuJour, quand, type EtatCartes } from "../lib/revision";
import { jourLocal, pluriel, typo } from "../lib/util";
import { Badge, T } from "../components/ui";
import { BoutonEcoute } from "../components/Lecteur";
import Assigner from "../components/Assigner";

export default function Revisions({ id }: { id?: string }) {
  const t = id ? themeFiche(id) : undefined;
  if (id && !t) return <p>Révision introuvable. <a href="#/revisions">Retour</a></p>;
  if (t) return <Detail t={t} />;
  return <ListeThemes />;
}

function ListeThemes() {
  const { profil } = useProfil();
  const [niveau, setNiveau] = useState<string>(profil.niveauVise ?? "");
  const auj = jourLocal();
  const eleve = profil.role === "eleve";
  const { data: progression } = useDonnee(() => (eleve ? chargerCartes(profil.id, auj, true) : Promise.resolve([])), [profil.id]);
  const liste = THEMES.filter((x) => !niveau || x.niveau === niveau);
  return (
    <div className="pile">
      <h1>Révisions thématiques</h1>
      <p className="sous-titre">Le lexique des thèmes d’examen, niveau par niveau : mots et expressions, texte modèle à écouter, cartes de mémorisation et quiz.</p>
      <div className="onglets" role="group" aria-label="Filtrer par niveau">
        {["", ...NIVEAUX].map((n) => (
          <button key={n} className={`onglet ${niveau === n ? "actif" : ""}`} aria-pressed={niveau === n} onClick={() => setNiveau(n)}>{n || "Tous"}</button>
        ))}
      </div>
      <div className="grille-cartes">
        {liste.map((x) => (
          <a key={x.id} className="mini-carte" href={`#/revisions/${x.id}`}>
            <div className="badges"><Badge>{x.niveau}</Badge><CartesDues t={x} etat={etatDuTheme(progression ?? [], x.id)} auj={auj} /></div>
            <b>{x.theme}</b>
            <span className="petit">{x.resume}</span>
            <span className="petit">{x.lexique.length} mots · {x.expressions.length} expressions</span>
          </a>
        ))}
      </div>
    </div>
  );
}

/** Pastille « 3 mots à revoir » d’un thème déjà commencé. */
function CartesDues({ t, etat, auj }: { t: FicheThematique; etat: EtatCartes; auj: string }) {
  const n = pileDuJour(t.lexique.map((e) => e.mot), etat, auj).dus.length;
  return n > 0 ? <Badge ton="attention">{pluriel(n, "mot")} à revoir</Badge> : null;
}

function Detail({ t }: { t: FicheThematique }) {
  const { profil } = useProfil();
  const { params } = useRoute();
  const [mode, setMode] = useState<"liste" | "cartes">(params.has("cartes") ? "cartes" : "liste");
  const [assigner, setAssigner] = useState(false);
  return (
    <article className="pile">
      <a href="#/revisions" className="retour">← Révisions</a>
      <header>
        <div className="badges"><Badge>{t.niveau}</Badge></div>
        <h1>{t.theme}</h1>
        <p className="sous-titre"><T>{t.resume}</T></p>
      </header>
      <div className="actions">
        <button className={`btn ${mode === "liste" ? "" : "secondaire"}`} aria-pressed={mode === "liste"} onClick={() => setMode("liste")}>Lexique</button>
        <button className={`btn ${mode === "cartes" ? "" : "secondaire"}`} aria-pressed={mode === "cartes"} onClick={() => setMode("cartes")}>Cartes de mémorisation</button>
        <a className="btn secondaire" href={`#/activite/${idQuizLexique(t.id)}`}>Faire le quiz</a>
        {profil.role === "professeur" && <button className="btn secondaire" onClick={() => setAssigner(true)}>Assigner le quiz</button>}
      </div>
      {mode === "cartes" ? (
        <Cartes t={t} />
      ) : (
        <>
          <section className="carte">
            <h2>Lexique</h2>
            <div className="tableau-defile">
              <table className="tableau">
                <thead><tr><th>Mot ou expression</th><th>Sens</th><th>Exemple</th></tr></thead>
                <tbody>
                  {t.lexique.map((e) => (
                    <tr key={e.mot}>
                      <td className="mot"><b>{e.mot}</b> <BoutonEcoute texte={`${e.mot}. ${e.exemple}`} /></td>
                      <td><T>{e.indice}</T></td>
                      <td><T>{e.exemple}</T></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <div className="grille-2">
            <section className="carte"><h2>Expressions utiles</h2><ul>{t.expressions.map((x) => <li key={x}><T>{x}</T></li>)}</ul></section>
            <section className="carte"><h2>À l’oral</h2><ul>{t.aLoral.map((x) => <li key={x}><T>{x}</T></li>)}</ul></section>
          </div>
          <section className="carte document">
            <div className="titre-ligne"><h2>Texte modèle</h2><BoutonEcoute texte={t.modele} label="Écouter le texte" /></div>
            <p><T>{t.modele}</T></p>
          </section>
          <Entrainement activites={activitesDuTheme(t.id)} niveau={t.niveau} titre="S’entraîner sur ce thème" />
        </>
      )}
      {assigner && <Assigner activiteId={idQuizLexique(t.id)} fermer={() => setAssigner(false)} />}
    </article>
  );
}

/**
 * Cartes de mémorisation en révision espacée : définition au recto, mot et exemple au verso.
 * Un mot réussi revient de plus en plus tard (1, 3, 7, 14 puis 30 jours) ; un mot à revoir revient
 * aujourd’hui même, puis encore le lendemain une fois réussi. La progression est enregistrée sur le compte de l’élève, que son professeur voit.
 */
function Cartes({ t }: { t: FicheThematique }) {
  const { profil } = useProfil();
  const eleve = profil.role === "eleve";
  const auj = jourLocal();
  const [etat, setEtat] = useState<EtatCartes>();
  // Sans progression chargée, rien n’est enregistré : on n’écrase pas celle du compte.
  const [sauver, setSauver] = useState(eleve);
  const [alerte, setAlerte] = useState("");
  const [i, setI] = useState(0);
  const [retournee, setRetournee] = useState(false);
  // Les enregistrements partent l’un après l’autre : le dernier état arrive toujours en dernier.
  const file = useRef<Promise<void>>(Promise.resolve());
  useEffect(() => {
    let vivant = true;
    if (!eleve) {
      setEtat({});
      return;
    }
    chargerCartes(profil.id, auj, true)
      .then((p) => vivant && setEtat(etatDuTheme(p, t.id)))
      .catch((x: Error) => {
        if (!vivant) return;
        setEtat({});
        setSauver(false);
        setAlerte(`Progression indisponible (${x.message}) : cette séance ne sera pas enregistrée.`);
      });
    return () => {
      vivant = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profil.id, t.id]);
  if (!etat) return <section className="carte cartes"><p className="petit">Chargement de vos cartes…</p></section>;
  const mots = t.lexique.map((e) => e.mot);
  const { dus, nouveaux, memorises, prochaine } = pileDuJour(mots, etat, auj);
  const pile = [...dus, ...nouveaux];
  const e = pile.length ? t.lexique.find((x) => x.mot === pile[i % pile.length]) : undefined;
  const acquis = mots.length - pile.length;
  const enregistrer = (n: EtatCartes) => {
    setEtat(n);
    if (!sauver) return;
    file.current = file.current
      .then(() => backend.enregistrerCartes(t.id, n))
      .then(() => setAlerte(""), (x: Error) => setAlerte(`Progression non enregistrée : ${x.message}`));
  };
  const messages = (
    <>
      {!eleve && <p className="petit">Aperçu professeur : la progression des cartes n’est pas enregistrée.</p>}
      {alerte && <p className="petit texte-alerte" role="alert">{alerte}</p>}
    </>
  );
  const noter = (su: boolean) => {
    if (!e) return;
    setRetournee(false);
    enregistrer(noterCarte(etat, e.mot, su, auj));
    if (!su) setI((x) => x + 1);
  };

  if (!e)
    return (
      <section className="carte cartes-fin">
        <h2>Bravo !</h2>
        <p>{typo(`Plus rien à revoir aujourd’hui dans ce thème${prochaine ? ` : les prochains mots reviennent ${quand(prochaine, auj)}` : ""}.`)}</p>
        {memorises > 0 && <p className="petit">{pluriel(memorises, "mot")} en mémoire longue (réussis à chaque révision, jusqu’à 30 jours d’écart).</p>}
        <div className="actions">
          <a className="btn" href={`#/activite/${idQuizLexique(t.id)}`}>Vérifier avec le quiz</a>
          <button className="btn secondaire" onClick={() => enregistrer({})}>Recommencer les cartes</button>
        </div>
        {messages}
      </section>
    );
  return (
    <section className="carte cartes">
      <p className="petit" aria-live="polite">
        {pluriel(pile.length, "carte")} pour aujourd’hui{dus.length > 0 && nouveaux.length > 0 ? ` (${dus.length} à revoir, ${pluriel(nouveaux.length, "nouvelle")})` : ""} · {acquis} / {mots.length} mots acquis
      </p>
      <button className={`carte-memoire ${retournee ? "retournee" : ""}`} onClick={() => setRetournee(!retournee)} aria-label={retournee ? "Revoir la définition" : "Retourner la carte pour voir la réponse"}>
        {!retournee ? (
          <span className="carte-recto"><span className="petit">{etat[e.mot] ? "À revoir · quel est le mot ?" : "Quel est le mot ?"}</span><span><T>{e.indice}</T></span></span>
        ) : (
          <span className="carte-verso"><b>{e.mot}</b><span><T>{e.exemple}</T></span></span>
        )}
      </button>
      {retournee ? (
        <div className="actions">
          <button className="btn" onClick={() => noter(true)}>Je savais</button>
          <button className="btn secondaire" onClick={() => noter(false)}>À revoir</button>
        </div>
      ) : (
        <p className="petit">Cherchez le mot, puis touchez la carte pour vérifier.</p>
      )}
      <p className="petit">{typo("Un mot réussi revient dans 1 jour, puis 3, 7, 14 et 30 jours ; un mot à revoir revient aujourd’hui même, puis encore demain.")}</p>
      {messages}
    </section>
  );
}
