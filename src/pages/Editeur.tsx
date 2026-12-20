import { useState } from "react";
import { backend } from "../lib/instance";
import { useDonnee, useProfil } from "../lib/hooks";
import type { Role } from "../lib/types";
import { copier, csv, dateFr, jourLocal, telechargerTexte } from "../lib/util";
import { Badge, Vide } from "../components/ui";

const DUREES = [
  { jours: 30, label: "1 mois (30 jours)" },
  { jours: 90, label: "3 mois (90 jours)" },
  { jours: 180, label: "6 mois (180 jours)" },
  { jours: 365, label: "1 an (365 jours)" },
];
const ROLES: Record<Role, string> = { eleve: "élèves", professeur: "professeurs" };

/** Espace de l’éditeur de Tremplin : vendre l’accès par codes, suivre l’usage. */
export default function Editeur() {
  const { profil } = useProfil();
  const { data: stats, recharger: rechargerStats } = useDonnee(() => (profil.editeur ? backend.statistiquesEditeur() : Promise.resolve(undefined)), [profil.editeur]);
  const { data: codes, recharger } = useDonnee(() => (profil.editeur ? backend.codes() : Promise.resolve([])), [profil.editeur]);
  const [nombre, setNombre] = useState(10);
  const [jours, setJours] = useState(30);
  const [role, setRole] = useState<Role | "">("eleve");
  const [nomLot, setNomLot] = useState(`lot-${jourLocal()}`);
  const [valable, setValable] = useState("");
  const [nouveaux, setNouveaux] = useState<string[]>();
  const [msg, setMsg] = useState<{ ok: boolean; t: string }>();
  const [lot, setLot] = useState("");
  const [statut, setStatut] = useState<"tous" | "libres" | "utilises">("tous");

  if (!profil.editeur) return <p>Page réservée à l’éditeur de Tremplin.</p>;

  async function generer(e: React.FormEvent) {
    e.preventDefault();
    setMsg(undefined);
    try {
      const c = await backend.genererCodes({ nombre, jours, lot: nomLot.trim() || undefined, role: role || undefined, valableJours: valable ? Number(valable) : undefined });
      setNouveaux(c);
      setMsg({ ok: true, t: `${c.length} codes créés dans le lot « ${nomLot.trim() || "sans nom"} ».` });
      recharger();
      rechargerStats();
    } catch (x) {
      setMsg({ ok: false, t: (x as Error).message });
    }
  }

  const lots = [...new Set((codes ?? []).map((c) => c.lot).filter((l): l is string => !!l))];
  const liste = (codes ?? []).filter((c) => (!lot || c.lot === lot) && (statut === "tous" || (statut === "libres" ? !c.utiliseLe : !!c.utiliseLe)));
  const exporter = () =>
    telechargerTexte(
      `tremplin-codes${lot ? "-" + lot : ""}-${jourLocal()}.csv`,
      csv([
        ["Code", "Durée (jours)", "Réservé aux", "Lot", "Créé le", "Valable jusqu’au", "Utilisé le", "Utilisé par"],
        ...liste.map((c) => [c.code, c.jours, c.role ? ROLES[c.role] : "tous", c.lot, dateFr(c.creeLe), c.expireLe ? dateFr(c.expireLe) : "", c.utiliseLe ? dateFr(c.utiliseLe) : "", c.utiliseParEmail]),
      ]),
      "text/csv",
    );

  return (
    <div className="pile">
      <h1>Espace éditeur</h1>
      <p className="sous-titre">Vendez l’accès à Tremplin par codes d’activation et suivez l’usage de la plateforme.</p>

      <section className="carte">
        <h2>En chiffres</h2>
        {!stats ? <p className="petit">Chargement…</p> : (
          <div className="chiffres chiffres-4">
            <div><span className="chiffre">{stats.eleves}</span><span className="petit">élèves</span></div>
            <div><span className="chiffre">{stats.professeurs}</span><span className="petit">professeurs</span></div>
            <div><span className="chiffre">{stats.accesActifs}</span><span className="petit">accès actifs, dont {stats.essaisEnCours} essais</span></div>
            <div><span className="chiffre">{stats.liensActifs}</span><span className="petit">liens élève–professeur</span></div>
            <div><span className="chiffre">{stats.codesLibres}</span><span className="petit">codes disponibles</span></div>
            <div><span className="chiffre">{stats.codesUtilises}</span><span className="petit">codes utilisés</span></div>
            <div><span className="chiffre">{stats.activites30j}</span><span className="petit">activités faites (30 jours)</span></div>
            <div><span className="chiffre">{stats.appelsIaMois}</span><span className="petit">demandes à l’IA ce mois-ci</span></div>
          </div>
        )}
      </section>

      <section className="carte">
        <h2>Créer des codes</h2>
        <p className="petit">Chaque code s’utilise une seule fois, dans « Mon compte → Activer le code ». La durée s’ajoute à l’accès en cours. Vendez-les par le moyen de votre choix (virement, portefeuille mobile, plateforme de vente…).</p>
        <form className="formulaire-codes" onSubmit={generer}>
          <label className="champ-ligne">Nombre de codes
            <input type="number" min={1} max={500} value={nombre} onChange={(e) => setNombre(Number(e.target.value))} required />
          </label>
          <label className="champ-ligne">Durée d’accès
            <select value={jours} onChange={(e) => setJours(Number(e.target.value))}>
              {DUREES.map((d) => <option key={d.jours} value={d.jours}>{d.label}</option>)}
            </select>
          </label>
          <label className="champ-ligne">Réservés aux
            <select value={role} onChange={(e) => setRole(e.target.value as Role | "")}>
              <option value="eleve">élèves</option>
              <option value="professeur">professeurs</option>
              <option value="">élèves et professeurs</option>
            </select>
          </label>
          <label className="champ-ligne">Nom du lot
            <input value={nomLot} onChange={(e) => setNomLot(e.target.value)} placeholder="pilote-décembre" />
          </label>
          <label className="champ-ligne">À utiliser avant (jours, facultatif)
            <input type="number" min={1} value={valable} onChange={(e) => setValable(e.target.value)} placeholder="sans limite" />
          </label>
          <button className="btn">Créer les codes</button>
        </form>
        {msg && <p className={msg.ok ? "succes" : "erreur"} role="status">{msg.t}</p>}
        {nouveaux && nouveaux.length > 0 && (
          <div className="partage">
            <textarea readOnly rows={Math.min(10, nouveaux.length)} value={nouveaux.join("\n")} aria-label="Codes créés" onFocus={(e) => e.currentTarget.select()} />
            <div className="actions">
              <button className="btn petit-btn" onClick={async () => setMsg({ ok: true, t: (await copier(nouveaux.join("\n"))) ? "Codes copiés." : "Copie impossible : sélectionnez la liste." })}>Copier les codes</button>
            </div>
          </div>
        )}
      </section>

      <section className="carte">
        <div className="titre-ligne">
          <h2>Codes</h2>
          <button className="btn secondaire petit-btn" onClick={exporter} disabled={liste.length === 0}>Exporter (CSV)</button>
        </div>
        <div className="filtres">
          <select aria-label="Lot" value={lot} onChange={(e) => setLot(e.target.value)}>
            <option value="">Tous les lots</option>
            {lots.map((l) => <option key={l}>{l}</option>)}
          </select>
          <div className="filtres-boutons" role="group" aria-label="Statut des codes">
            {(["tous", "libres", "utilises"] as const).map((s) => (
              <button key={s} className={`btn petit-btn ${statut === s ? "" : "secondaire"}`} aria-pressed={statut === s} onClick={() => setStatut(s)}>
                {s === "tous" ? "Tous" : s === "libres" ? "Disponibles" : "Utilisés"}
              </button>
            ))}
          </div>
        </div>
        {liste.length === 0 ? <Vide>Aucun code pour ces filtres.</Vide> : (
          <div className="tableau-defile">
            <table className="tableau">
              <thead><tr><th>Code</th><th>Durée</th><th>Réservé aux</th><th>Lot</th><th>Créé le</th><th>Statut</th></tr></thead>
              <tbody>
                {liste.map((c) => (
                  <tr key={c.code}>
                    <td className="code-activation">{c.code}</td>
                    <td>{c.jours} j</td>
                    <td>{c.role ? ROLES[c.role] : "tous"}</td>
                    <td>{c.lot ?? "—"}</td>
                    <td>{dateFr(c.creeLe)}</td>
                    <td>
                      {c.utiliseLe ? <><Badge ton="ok">utilisé le {dateFr(c.utiliseLe)}</Badge>{c.utiliseParEmail && <span className="petit"> par {c.utiliseParEmail}</span>}</>
                        : c.expireLe && c.expireLe < new Date().toISOString() ? <Badge ton="attention">périmé</Badge>
                        : <Badge ton="info">disponible{c.expireLe ? ` jusqu’au ${dateFr(c.expireLe)}` : ""}</Badge>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
