import { useState, type FormEvent } from "react";
import { backend } from "../lib/instance";
import { useDonnee } from "../lib/hooks";
import type { Groupe } from "../lib/types";
import { pluriel } from "../lib/util";
import { Vide } from "../components/ui";

interface Eleve { id: string; nom: string }

/** Groupes d’élèves du professeur : une classe, un horaire, un examen visé. Privés : les élèves ne les voient pas. */
export default function Groupes() {
  const { data, erreur } = useDonnee(async () => {
    const [liens, groupes] = await Promise.all([backend.liens(), backend.groupes()]);
    const eleves = liens
      .filter((l) => l.statut === "actif" && l.eleveId)
      .map((l) => ({ id: l.eleveId!, nom: l.eleveNom || l.eleveEmail || "" }))
      .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    return { eleves, groupes };
  }, []);

  return (
    <div className="pile">
      <a href="#/" className="retour">← Mes élèves</a>
      <h1>Mes groupes</h1>
      <p className="sous-titre">
        Rangez vos élèves en groupes (une classe, un horaire, un examen visé) pour leur assigner des devoirs ensemble et suivre leurs résultats groupe par groupe.
        Un élève peut appartenir à plusieurs groupes. Les élèves ne voient pas vos groupes.
      </p>
      {erreur && <p className="erreur">{erreur}</p>}
      {!data ? (
        <p className="petit">Chargement…</p>
      ) : data.eleves.length === 0 ? (
        <Vide>Aucun élève lié pour l’instant. <a href="#/liens">Invitez vos élèves</a>, puis rangez-les en groupes.</Vide>
      ) : (
        <>
          <FormGroupe eleves={data.eleves} />
          {data.groupes.map((g) => <FormGroupe key={g.id} groupe={g} eleves={data.eleves} />)}
        </>
      )}
    </div>
  );
}

function FormGroupe({ groupe, eleves }: { groupe?: Groupe; eleves: Eleve[] }) {
  const [nom, setNom] = useState(groupe?.nom ?? "");
  // Les élèves qui ne sont plus liés sortent du groupe au prochain enregistrement.
  const [choisis, setChoisis] = useState<string[]>(() => (groupe?.eleves ?? []).filter((id) => eleves.some((e) => e.id === id)));
  const [msg, setMsg] = useState<{ ok: boolean; t: string }>();
  const [envoi, setEnvoi] = useState(false);
  const basculer = (id: string) => setChoisis((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  async function enregistrer(e: FormEvent) {
    e.preventDefault();
    setEnvoi(true);
    try {
      const g = await backend.enregistrerGroupe({ id: groupe?.id, nom, eleves: choisis });
      setMsg({ ok: true, t: groupe ? "Groupe enregistré." : `Groupe « ${g.nom} » créé.` });
      if (!groupe) {
        setNom("");
        setChoisis([]);
      }
    } catch (x) {
      setMsg({ ok: false, t: (x as Error).message });
    } finally {
      setEnvoi(false);
    }
  }

  async function supprimer() {
    if (!groupe || !confirm(`Supprimer le groupe « ${groupe.nom} » ? Les élèves restent liés à votre compte.`)) return;
    try {
      await backend.supprimerGroupe(groupe.id);
    } catch (x) {
      setMsg({ ok: false, t: (x as Error).message });
    }
  }

  return (
    <form className="carte" onSubmit={enregistrer} aria-label={groupe ? `Groupe ${groupe.nom}` : "Nouveau groupe"}>
      <h2>{groupe ? groupe.nom : "Nouveau groupe"}</h2>
      <label className="champ">Nom du groupe
        <input value={nom} maxLength={60} onChange={(e) => { setNom(e.target.value); setMsg(undefined); }} placeholder="Par exemple : B1 mardi soir" />
      </label>
      <fieldset className="choix-eleves">
        <legend>Élèves du groupe ({choisis.length})</legend>
        {eleves.length > 1 && (
          <label className="case">
            <input type="checkbox" checked={choisis.length === eleves.length} onChange={() => setChoisis(choisis.length === eleves.length ? [] : eleves.map((x) => x.id))} />
            <b>Tous mes élèves ({eleves.length})</b>
          </label>
        )}
        {eleves.map((x) => (
          <label key={x.id} className="case">
            <input type="checkbox" checked={choisis.includes(x.id)} onChange={() => { basculer(x.id); setMsg(undefined); }} /> {x.nom}
          </label>
        ))}
      </fieldset>
      {msg && <p className={msg.ok ? "succes" : "erreur"} role="status">{msg.t}</p>}
      <div className="actions">
        <button className="btn" disabled={envoi}>{groupe ? "Enregistrer" : "Créer le groupe"}</button>
        {groupe && <span className="petit">{pluriel(choisis.length, "élève")}</span>}
        {groupe && <button type="button" className="btn-lien texte-alerte" onClick={supprimer}>Supprimer le groupe</button>}
      </div>
    </form>
  );
}
