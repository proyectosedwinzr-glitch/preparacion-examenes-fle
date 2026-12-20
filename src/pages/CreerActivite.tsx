import { useState, type FormEvent } from "react";
import { activite, activitesPerso, definirActivitesPerso, type Activite } from "../data/activities";
import { EXAMENS } from "../data/exams";
import { COMPETENCES, NIVEAUX, type Competence, type ExamId, type Niveau } from "../lib/types";
import { backend } from "../lib/instance";
import { aller, useProfil, useRoute } from "../lib/hooks";
import { COMPETENCE_PAR_TYPE, estPerso, GRILLE_PAR_DEFAUT, problemesActivite, TYPES_ACTIVITE, type TypeActivite } from "../lib/activitePerso";
import Assigner from "../components/Assigner";

interface Question { q: string; options: string; explication: string }
interface Phrase { texte: string; reponses: string; explication: string }
interface Doc { titre: string; texte: string }
interface Brouillon {
  type: TypeActivite;
  titre: string;
  niveau: Niveau;
  competence: Competence;
  examens: ExamId[];
  theme: string;
  duree: number | "";
  consigne: string;
  support: { nature: "" | "texte" | "audio"; titre: string; contenu: string; ecoutesMax: number | "" };
  items: Question[];
  phrases: Phrase[];
  documents: Doc[];
  motsMin: number | "";
  motsMax: number | "";
  grille: string;
  preparation: number | "";
  parole: number | "";
  points: string;
  aide: string;
}

const lignes = (t: string) => t.split("\n").map((x) => x.trim()).filter(Boolean);
const nombre = (v: string): number | "" => (v === "" ? "" : Number(v));

function vierge(niveau: Niveau): Brouillon {
  return {
    type: "qcm", titre: "", niveau, competence: "CE", examens: [], theme: "", duree: 10, consigne: "",
    support: { nature: "", titre: "", contenu: "", ecoutesMax: 2 },
    items: [{ q: "", options: "", explication: "" }],
    phrases: [{ texte: "", reponses: "", explication: "" }],
    documents: [], motsMin: 120, motsMax: "", grille: GRILLE_PAR_DEFAUT.join("\n"),
    preparation: 10, parole: 5, points: "", aide: "",
  };
}

/** Remplit le formulaire à partir d’une activité : la sienne (modifier) ou celle de la banque (adapter). */
function depuisActivite(a: Activite): Brouillon {
  const b: Brouillon = { ...vierge(a.niveau), type: a.type, titre: a.titre, competence: a.competence, examens: [...a.examens], theme: a.theme, duree: a.duree, consigne: a.consigne };
  if (a.type === "qcm") {
    b.items = a.items.map((it) => ({ q: it.q, options: [it.options[it.bonne], ...it.options.filter((_, i) => i !== it.bonne)].join("\n"), explication: it.explication }));
    if (a.support) b.support = { nature: a.support.nature, titre: a.support.titre, contenu: a.support.contenu, ecoutesMax: a.support.ecoutesMax ?? 2 };
  }
  if (a.type === "trous") b.phrases = a.phrases.map((p) => ({ texte: p.texte, reponses: p.reponses.join(" / "), explication: p.explication }));
  if (a.type === "production") Object.assign(b, { motsMin: a.motsMin, motsMax: a.motsMax ?? "", grille: a.grille.join("\n"), documents: a.documents ?? [] });
  if (a.type === "oral") {
    Object.assign(b, { preparation: a.preparation, parole: a.parole, points: a.points.join("\n"), aide: a.aide.join("\n"), documents: a.documents ?? [] });
    if (a.support) b.support = { nature: "audio", titre: a.support.titre, contenu: a.support.contenu, ecoutesMax: a.support.ecoutesMax ?? 2 };
  }
  return b;
}

/** Forme « activité » du brouillon, vérifiée ensuite par problemesActivite et normaliserActivite. */
function versActivite(b: Brouillon, id: string): Record<string, unknown> {
  const base = { id, type: b.type, titre: b.titre, niveau: b.niveau, competence: b.competence, examens: b.examens, theme: b.theme, duree: b.duree, consigne: b.consigne };
  const support = b.support.nature ? { nature: b.support.nature, titre: b.support.titre, contenu: b.support.contenu, ecoutesMax: b.support.ecoutesMax } : undefined;
  switch (b.type) {
    case "qcm":
      return { ...base, support, items: b.items.map((q) => ({ q: q.q, options: lignes(q.options), bonne: 0, explication: q.explication })) };
    case "trous":
      return { ...base, phrases: b.phrases.map((p) => ({ texte: p.texte, reponses: p.reponses.split("/").map((x) => x.trim()).filter(Boolean), explication: p.explication })) };
    case "production":
      return { ...base, motsMin: b.motsMin, motsMax: b.motsMax === "" ? undefined : b.motsMax, documents: b.documents, grille: lignes(b.grille) };
    case "oral":
      return { ...base, preparation: b.preparation, parole: b.parole, points: lignes(b.points), aide: lignes(b.aide), documents: b.documents, support: support?.nature === "audio" ? support : undefined };
  }
}

export default function CreerActivite({ id }: { id?: string }) {
  const { params } = useRoute();
  const depuis = params.get("depuis") ?? undefined;
  return <Formulaire key={`${id ?? ""}|${depuis ?? ""}`} id={id} depuis={depuis} />;
}

function Formulaire({ id, depuis }: { id?: string; depuis?: string }) {
  const { profil } = useProfil();
  const existante = id && estPerso(id) ? activite(id) : undefined;
  const modele = depuis ? activite(depuis) : undefined;
  const [idCourant, setIdCourant] = useState(existante?.id ?? "");
  const [b, setB] = useState<Brouillon>(() => (existante ? depuisActivite(existante) : modele ? depuisActivite(modele) : vierge(profil.niveauVise ?? "B1")));
  const [problemes, setProblemes] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; t: string }>();
  const [envoi, setEnvoi] = useState(false);
  const [assigner, setAssigner] = useState(false);

  if (id && !existante) return <p>Activité introuvable. <a href="#/activites">Retour aux activités</a></p>;

  const maj = (p: Partial<Brouillon>) => {
    setB((x) => ({ ...x, ...p }));
    setMsg(undefined);
  };
  const majListe = <K extends "items" | "phrases" | "documents">(cle: K, i: number, p: Partial<Brouillon[K][number]>) =>
    maj({ [cle]: b[cle].map((x, k) => (k === i ? { ...x, ...p } : x)) } as Partial<Brouillon>);
  const retirer = (cle: "items" | "phrases" | "documents", i: number) => maj({ [cle]: b[cle].filter((_, k) => k !== i) } as Partial<Brouillon>);
  const changerType = (type: TypeActivite) => maj({ type, competence: COMPETENCE_PAR_TYPE[type], support: { ...b.support, nature: type === "oral" && b.support.nature === "texte" ? "" : b.support.nature } });

  async function enregistrer(e: FormEvent) {
    e.preventDefault();
    const brut = versActivite(b, idCourant);
    const p = problemesActivite(brut);
    setProblemes(p);
    if (p.length) return;
    setEnvoi(true);
    try {
      const a = await backend.enregistrerActivitePerso(brut as unknown as Activite);
      definirActivitesPerso([a, ...activitesPerso().filter((x) => x.id !== a.id)]);
      if (a.id !== idCourant) {
        setIdCourant(a.id);
        window.history.replaceState(null, "", `#/creer/${a.id}`);
      }
      setMsg({ ok: true, t: "Activité enregistrée. Faites-la en aperçu, puis assignez-la à vos élèves." });
    } catch (x) {
      setMsg({ ok: false, t: (x as Error).message });
    } finally {
      setEnvoi(false);
    }
  }

  async function supprimer() {
    if (!confirm("Supprimer cette activité ? Les devoirs déjà envoyés avec elle ne pourront plus être faits.")) return;
    try {
      await backend.supprimerActivitePerso(idCourant);
      definirActivitesPerso(activitesPerso().filter((x) => x.id !== idCourant));
      aller("activites");
    } catch (x) {
      setMsg({ ok: false, t: (x as Error).message });
    }
  }

  const docSupport = b.type === "qcm" || b.type === "oral";
  return (
    <>
    <form className="pile formulaire-activite" onSubmit={enregistrer} noValidate>
      <a href="#/activites" className="retour">← Activités</a>
      <h1>{idCourant ? "Modifier mon activité" : "Créer une activité"}</h1>
      {modele && !idCourant && <p className="note">Copie de « {modele.titre} » : adaptez-la librement, l’original de la banque ne change pas.</p>}

      <section className="carte">
        <h2>L’activité</h2>
        <fieldset className="choix-type">
          <legend>Type d’activité</legend>
          {(Object.keys(TYPES_ACTIVITE) as TypeActivite[]).map((t) => (
            <label key={t} className={b.type === t ? "actif" : ""}>
              <input type="radio" name="type" checked={b.type === t} onChange={() => changerType(t)} /> {TYPES_ACTIVITE[t]}
            </label>
          ))}
        </fieldset>
        <label className="champ">Titre<input value={b.titre} maxLength={120} onChange={(e) => maj({ titre: e.target.value })} placeholder="Par exemple : Le passé composé au marché" /></label>
        <div className="champs-ligne">
          <label className="champ">Niveau<select value={b.niveau} onChange={(e) => maj({ niveau: e.target.value as Niveau })}>{NIVEAUX.map((n) => <option key={n}>{n}</option>)}</select></label>
          <label className="champ">Compétence<select value={b.competence} onChange={(e) => maj({ competence: e.target.value as Competence })}>
            {(Object.keys(COMPETENCES) as Competence[]).map((c) => <option key={c} value={c}>{COMPETENCES[c]}</option>)}
          </select></label>
          <label className="champ court">Durée (min)<input type="number" min={1} max={180} value={b.duree} onChange={(e) => maj({ duree: nombre(e.target.value) })} /></label>
        </div>
        <label className="champ">Thème<input value={b.theme} maxLength={80} onChange={(e) => maj({ theme: e.target.value })} placeholder="Par exemple : Consommation et alimentation" /></label>
        <fieldset className="choix-examens">
          <legend>Examens concernés (facultatif)</legend>
          {EXAMENS.map((x) => (
            <label key={x.id}>
              <input type="checkbox" checked={b.examens.includes(x.id)} onChange={(e) => maj({ examens: e.target.checked ? [...b.examens, x.id] : b.examens.filter((y) => y !== x.id) })} /> {x.nom}
            </label>
          ))}
        </fieldset>
        <label className="champ">{b.type === "production" ? "Sujet et consigne" : "Consigne"}
          <textarea rows={3} value={b.consigne} maxLength={1200} onChange={(e) => maj({ consigne: e.target.value })}
            placeholder={b.type === "production" ? "Par exemple : Vous écrivez au maire de votre ville pour proposer… (lettre formelle)" : "Par exemple : Lisez le document, puis choisissez la bonne réponse."} />
        </label>
      </section>

      {docSupport && (
        <section className="carte">
          <h2>{b.type === "oral" ? "Document sonore (facultatif)" : "Document support (facultatif)"}</h2>
          <label className="champ">Nature<select value={b.support.nature} onChange={(e) => maj({ support: { ...b.support, nature: e.target.value as Brouillon["support"]["nature"] } })}>
            <option value="">Aucun document</option>
            {b.type === "qcm" && <option value="texte">Texte à lire</option>}
            <option value="audio">Enregistrement (lu par la synthèse vocale)</option>
          </select></label>
          {b.support.nature && (
            <>
              <label className="champ">Titre du document<input value={b.support.titre} maxLength={160} onChange={(e) => maj({ support: { ...b.support, titre: e.target.value } })} /></label>
              <label className="champ">{b.support.nature === "audio" ? "Texte de l’enregistrement" : "Texte"}
                <textarea rows={7} value={b.support.contenu} maxLength={8000} onChange={(e) => maj({ support: { ...b.support, contenu: e.target.value } })} />
              </label>
              {b.support.nature === "audio" && (
                <>
                  <p className="petit">Pour un dialogue, écrivez une réplique par ligne sous la forme « Nom : réplique » : chaque personne aura sa propre voix.</p>
                  <label className="champ court">Écoutes permises<input type="number" min={1} max={5} value={b.support.ecoutesMax} onChange={(e) => maj({ support: { ...b.support, ecoutesMax: nombre(e.target.value) } })} /></label>
                </>
              )}
            </>
          )}
        </section>
      )}

      {b.type === "qcm" && (
        <section className="carte">
          <h2>Questions</h2>
          <p className="petit">Écrivez une réponse par ligne, <b>la bonne en premier</b> : l’ordre est mélangé pour l’élève.</p>
          {b.items.map((q, i) => (
            <fieldset key={i} className="bloc-item">
              <legend>Question {i + 1}</legend>
              <label className="champ">Énoncé<textarea rows={2} value={q.q} maxLength={600} onChange={(e) => majListe("items", i, { q: e.target.value })} /></label>
              <label className="champ">Réponses (une par ligne, la bonne en premier)<textarea rows={4} value={q.options} onChange={(e) => majListe("items", i, { options: e.target.value })} /></label>
              <label className="champ">Explication montrée après la réponse<input value={q.explication} maxLength={800} onChange={(e) => majListe("items", i, { explication: e.target.value })} /></label>
              {b.items.length > 1 && <button type="button" className="btn-lien" onClick={() => retirer("items", i)}>Retirer la question {i + 1}</button>}
            </fieldset>
          ))}
          {b.items.length < 40 && <button type="button" className="btn secondaire" onClick={() => maj({ items: [...b.items, { q: "", options: "", explication: "" }] })}>Ajouter une question</button>}
        </section>
      )}

      {b.type === "trous" && (
        <section className="carte">
          <h2>Phrases à compléter</h2>
          <p className="petit">Marquez le trou par trois tirets bas : ___ (un seul trou par phrase). Séparez les réponses acceptées par une barre oblique : « ai / avais ».</p>
          {b.phrases.map((p, i) => (
            <fieldset key={i} className="bloc-item">
              <legend>Phrase {i + 1}</legend>
              <label className="champ">Phrase<input value={p.texte} maxLength={400} onChange={(e) => majListe("phrases", i, { texte: e.target.value })} placeholder="Hier, nous ___ allés au marché." /></label>
              <label className="champ">Réponses acceptées<input value={p.reponses} onChange={(e) => majListe("phrases", i, { reponses: e.target.value })} placeholder="sommes" /></label>
              <label className="champ">Explication<input value={p.explication} maxLength={800} onChange={(e) => majListe("phrases", i, { explication: e.target.value })} /></label>
              {b.phrases.length > 1 && <button type="button" className="btn-lien" onClick={() => retirer("phrases", i)}>Retirer la phrase {i + 1}</button>}
            </fieldset>
          ))}
          {b.phrases.length < 40 && <button type="button" className="btn secondaire" onClick={() => maj({ phrases: [...b.phrases, { texte: "", reponses: "", explication: "" }] })}>Ajouter une phrase</button>}
        </section>
      )}

      {b.type === "production" && (
        <section className="carte">
          <h2>Production écrite</h2>
          <div className="champs-ligne">
            <label className="champ court">Mots minimum<input type="number" min={10} max={2000} value={b.motsMin} onChange={(e) => maj({ motsMin: nombre(e.target.value) })} /></label>
            <label className="champ court">Mots maximum<input type="number" min={10} max={3000} value={b.motsMax} onChange={(e) => maj({ motsMax: nombre(e.target.value) })} placeholder="facultatif" /></label>
          </div>
          <label className="champ">Grille d’évaluation (un critère par ligne)<textarea rows={4} value={b.grille} onChange={(e) => maj({ grille: e.target.value })} /></label>
        </section>
      )}

      {b.type === "oral" && (
        <section className="carte">
          <h2>Tâche orale</h2>
          <div className="champs-ligne">
            <label className="champ court">Préparation (min)<input type="number" min={0} max={60} value={b.preparation} onChange={(e) => maj({ preparation: nombre(e.target.value) })} /></label>
            <label className="champ court">Prise de parole (min)<input type="number" min={1} max={30} value={b.parole} onChange={(e) => maj({ parole: nombre(e.target.value) })} /></label>
          </div>
          <label className="champ">Points à traiter (un par ligne)<textarea rows={4} value={b.points} onChange={(e) => maj({ points: e.target.value })} /></label>
          <label className="champ">Expressions utiles (une par ligne, facultatif)<textarea rows={3} value={b.aide} onChange={(e) => maj({ aide: e.target.value })} /></label>
        </section>
      )}

      {(b.type === "production" || b.type === "oral") && (
        <section className="carte">
          <h2>Documents à lire (facultatif)</h2>
          {b.documents.map((d, i) => (
            <fieldset key={i} className="bloc-item">
              <legend>Document {i + 1}</legend>
              <label className="champ">Titre<input value={d.titre} maxLength={160} onChange={(e) => majListe("documents", i, { titre: e.target.value })} /></label>
              <label className="champ">Texte<textarea rows={6} value={d.texte} maxLength={6000} onChange={(e) => majListe("documents", i, { texte: e.target.value })} /></label>
              <button type="button" className="btn-lien" onClick={() => retirer("documents", i)}>Retirer le document {i + 1}</button>
            </fieldset>
          ))}
          {b.documents.length < 3 && <button type="button" className="btn secondaire" onClick={() => maj({ documents: [...b.documents, { titre: "", texte: "" }] })}>Ajouter un document</button>}
        </section>
      )}

      {problemes.length > 0 && (
        <div className="erreur" role="alert">
          <b>Avant d’enregistrer :</b>
          <ul>{problemes.map((p) => <li key={p}>{p}</li>)}</ul>
        </div>
      )}
      {msg && <p className={msg.ok ? "succes" : "erreur"} role="status">{msg.t}</p>}
      <div className="actions">
        <button className="btn" disabled={envoi}>{envoi ? "Enregistrement…" : "Enregistrer"}</button>
        {idCourant && (
          <>
            <a className="btn secondaire" href={`#/activite/${idCourant}`}>Aperçu</a>
            <button type="button" className="btn secondaire" onClick={() => setAssigner(true)}>Assigner à mes élèves</button>
            <button type="button" className="btn-lien texte-alerte" onClick={supprimer}>Supprimer l’activité</button>
          </>
        )}
      </div>
    </form>
    {assigner && idCourant && <Assigner activiteId={idCourant} fermer={() => setAssigner(false)} />}
    </>
  );
}
