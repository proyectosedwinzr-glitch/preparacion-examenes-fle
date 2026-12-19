import { useState } from "react";
import { backend } from "../lib/instance";
import { useDonnee } from "../lib/hooks";
import { ACTIVITES, activitesPerso } from "../data/activities";

/**
 * Formulaire du professeur : donner une ou plusieurs activités (un examen blanc entier, par exemple)
 * à un élève précis (`eleveId`) ou à plusieurs élèves liés, cochés dans la liste.
 */
export default function Assigner({ activiteId, activiteIds, eleveId, consigneParDefaut, fermer }: {
  activiteId?: string; activiteIds?: string[]; eleveId?: string; consigneParDefaut?: string; fermer: () => void;
}) {
  const { data: liens } = useDonnee(() => backend.liens(), []);
  const { data: groupes } = useDonnee(() => (eleveId ? Promise.resolve([]) : backend.groupes().catch(() => [])), [eleveId]);
  const eleves = (liens ?? []).filter((l) => l.statut === "actif" && l.eleveId && !l.suspendu);
  const [choisis, setChoisis] = useState<string[]>(eleveId ? [eleveId] : []);
  const [act, setAct] = useState(activiteId ?? "");
  const [consigne, setConsigne] = useState(consigneParDefaut ?? "");
  const [echeance, setEcheance] = useState("");
  const [msg, setMsg] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const perso = activitesPerso();

  const basculer = (id: string) => setChoisis((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  async function valider(e: React.FormEvent) {
    e.preventDefault();
    if (!choisis.length) return setMsg("Cochez au moins un élève.");
    setEnvoi(true);
    try {
      const ids = activiteIds ?? [act];
      for (const el of choisis)
        for (const id of ids) await backend.assigner({ eleveId: el, activiteId: id, consigne: consigne || undefined, echeance: echeance || undefined });
      const n = ids.length * choisis.length;
      setMsg(`${n > 1 ? `${n} devoirs envoyés` : "Devoir envoyé"}${choisis.length > 1 ? ` à ${choisis.length} élèves` : ""}.`);
      setTimeout(fermer, 900);
    } catch (x) {
      setMsg((x as Error).message);
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="modale-fond" onClick={fermer}>
      <form className="carte modale" onClick={(e) => e.stopPropagation()} onSubmit={valider} aria-label="Assigner un devoir">
        <h2>Assigner un devoir</h2>
        {!eleveId && (
          <fieldset className="choix-eleves">
            <legend>Élèves</legend>
            {eleves.length === 0 && <p className="petit">Aucun élève lié avec un accès actif : invitez d’abord un élève.</p>}
            {(groupes ?? []).some((g) => g.eleves.some((id) => eleves.some((l) => l.eleveId === id))) && (
              <div className="groupes-rapides">
                <span className="petit">Cocher un groupe :</span>
                {(groupes ?? []).map((g) => {
                  const membres = eleves.filter((l) => g.eleves.includes(l.eleveId!)).map((l) => l.eleveId!);
                  return membres.length ? (
                    <button key={g.id} type="button" className="btn secondaire petit-btn" onClick={() => setChoisis((c) => [...new Set([...c, ...membres])])}>
                      {g.nom} ({membres.length})
                    </button>
                  ) : null;
                })}
              </div>
            )}
            {eleves.length > 1 && (
              <label className="case">
                <input type="checkbox" checked={choisis.length === eleves.length} onChange={() => setChoisis(choisis.length === eleves.length ? [] : eleves.map((l) => l.eleveId!))} />
                <b>Tous les élèves ({eleves.length})</b>
              </label>
            )}
            {eleves.map((l) => (
              <label key={l.id} className="case">
                <input type="checkbox" checked={choisis.includes(l.eleveId!)} onChange={() => basculer(l.eleveId!)} />
                {l.eleveNom || l.eleveEmail}
              </label>
            ))}
          </fieldset>
        )}
        {activiteIds && <p className="petit">{activiteIds.length} activités seront assignées à chaque élève coché.</p>}
        {!activiteId && !activiteIds && (
          <label className="champ">Activité
            <select required value={act} onChange={(e) => setAct(e.target.value)}>
              <option value="">Choisir…</option>
              {perso.length > 0 && (
                <optgroup label="Mes activités">
                  {perso.map((a) => <option key={a.id} value={a.id}>{a.niveau} · {a.competence} · {a.titre}</option>)}
                </optgroup>
              )}
              <optgroup label="Banque de Tremplin">
                {ACTIVITES.map((a) => <option key={a.id} value={a.id}>{a.niveau} · {a.competence} · {a.titre}</option>)}
              </optgroup>
            </select>
          </label>
        )}
        <label className="champ">Consigne personnelle (facultatif)
          <input value={consigne} onChange={(e) => setConsigne(e.target.value)} placeholder="Concentre-toi sur les connecteurs." />
        </label>
        <label className="champ">À rendre pour le (facultatif)
          <input type="date" value={echeance} onChange={(e) => setEcheance(e.target.value)} />
        </label>
        {msg && <p role="status">{msg}</p>}
        <div className="actions">
          <button type="button" className="btn secondaire" onClick={fermer}>Annuler</button>
          <button className="btn" disabled={envoi}>Envoyer</button>
        </div>
      </form>
    </div>
  );
}
