import { useState } from "react";
import { activite } from "../data/activities";
import { backend } from "../lib/instance";
import { useDonnee } from "../lib/hooks";
import { analyseClasse, premieresTentatives, syntheseGrilles } from "../lib/analyse";
import { TYPES_ACTIVITE } from "../lib/activitePerso";
import { dateFr, jourLocal, nombre, noteDuProf, pct, pluriel, taux, typo } from "../lib/util";
import { Badge, BadgeComp, Jauge, Vide } from "../components/ui";

/** Résultats de la classe pour une activité : qui l’a faite, et ce qui est réussi ou raté, question par question. */
export default function Analyse({ id }: { id: string }) {
  const a = activite(id);
  const { data, erreur } = useDonnee(async () => {
    const [liens, groupes] = await Promise.all([backend.liens(), backend.groupes().catch(() => [])]);
    const details = await Promise.all(
      liens
        .filter((l) => l.statut === "actif" && l.eleveId && !l.suspendu)
        .map(async (l) => {
          const [ts, ds] = await Promise.all([backend.tentatives(l.eleveId!), backend.devoirs(l.eleveId!)]);
          return { l, ts: ts.filter((t) => t.activiteId === id), ds: ds.filter((d) => d.activiteId === id) };
        }),
    );
    return { details, groupes };
  }, [id]);
  const [groupeId, setGroupeId] = useState("");

  if (!a) return <p>Activité introuvable. <a href="#/activites">Retour aux activités</a></p>;
  const auj = jourLocal();
  const groupes = data?.groupes ?? [];
  const groupe = groupes.find((g) => g.id === groupeId);
  const eleves = (data?.details ?? []).filter((x) => (x.ts.length || x.ds.length) && (!groupe || groupe.eleves.includes(x.l.eleveId!)));
  const toutes = eleves.flatMap((x) => x.ts);
  const premieres = premieresTentatives(toutes);
  const moyenne = premieres.length ? premieres.reduce((s, t) => s + taux(t), 0) / premieres.length : undefined;
  const enRetard = eleves.filter((x) => x.ds.some((d) => d.statut === "a_faire" && d.echeance && d.echeance < auj)).length;
  const items = analyseClasse(a, toutes);
  const production = a.type === "production" || a.type === "oral";
  const synthese = production ? syntheseGrilles(toutes, a.niveau) : undefined;

  return (
    <div className="pile">
      <a href="#/" className="retour">← Accueil</a>
      <div className="titre-ligne">
        <div>
          <div className="badges"><Badge>{a.niveau}</Badge> <BadgeComp c={a.competence} /> <span className="petit">{TYPES_ACTIVITE[a.type]}</span></div>
          <h1>Résultats de la classe : {typo(a.titre)}</h1>
        </div>
        <a className="btn secondaire" href={`#/activite/${a.id}`}>Aperçu de l’activité</a>
      </div>
      {erreur && <p className="erreur">{erreur}</p>}
      {groupes.length > 0 && (
        <label className="champ court">Groupe
          <select value={groupeId} onChange={(e) => setGroupeId(e.target.value)}>
            <option value="">Tous mes élèves</option>
            {groupes.map((g) => <option key={g.id} value={g.id}>{g.nom}</option>)}
          </select>
        </label>
      )}
      {!data ? (
        <p className="petit">Chargement…</p>
      ) : eleves.length === 0 ? (
        <Vide>{groupe ? `Aucun élève du groupe « ${groupe.nom} » n’a encore reçu ni fait cette activité.` : "Aucun élève n’a encore reçu ni fait cette activité. Assignez-la depuis son aperçu."}</Vide>
      ) : (
        <>
          <section className="carte">
          <div className="chiffres chiffres-4">
            <div><span className="chiffre">{eleves.length}</span><span className="petit">{eleves.length > 1 ? "élèves concernés" : "élève concerné"}</span></div>
            <div><span className="chiffre">{premieres.length}</span><span className="petit">{premieres.length > 1 ? "l’ont faite" : "l’a faite"}</span></div>
            <div><span className="chiffre">{moyenne === undefined || production ? "—" : pct(moyenne)}</span><span className="petit">réussite à la 1re tentative</span></div>
            <div><span className="chiffre">{enRetard}</span><span className="petit">{enRetard > 1 ? "devoirs en retard" : "devoir en retard"}</span></div>
          </div>
          </section>

          <section className="carte">
            <h2>Élèves</h2>
            <div className="tableau-defile">
              <table className="tableau">
                <thead>
                  <tr><th>Élève</th><th>Devoir</th><th>Tentatives</th><th>{production ? "Correction" : "1re tentative"}</th>{!production && <th>Dernière</th>}<th>Faite le</th></tr>
                </thead>
                <tbody>
                  {eleves.map(({ l, ts, ds }) => {
                    const premiere = premieresTentatives(ts)[0];
                    const derniere = ts[0];
                    const devoir = ds[0];
                    const retard = devoir?.statut === "a_faire" && devoir.echeance && devoir.echeance < auj;
                    return (
                      <tr key={l.id}>
                        <td><a href={`#/eleve/${l.eleveId}`}><b>{l.eleveNom || l.eleveEmail}</b></a></td>
                        <td>{!devoir ? "—" : devoir.statut === "fait" ? <Badge ton="ok">rendu</Badge> : <Badge ton="attention">{retard ? "en retard" : "à faire"}</Badge>}
                          {devoir?.echeance && devoir.statut === "a_faire" && <span className="petit"> pour le {dateFr(devoir.echeance)}</span>}</td>
                        <td>{ts.length || "—"}</td>
                        <td>{!premiere ? "—" : production
                          ? (derniere.noteProf != null || derniere.commentaireProf != null || derniere.grilleProf != null ? <Badge ton="ok">corrigée{noteDuProf(derniere) ? ` · ${nombre(noteDuProf(derniere)!.valeur)}/${nombre(noteDuProf(derniere)!.sur)}` : ""}</Badge> : <a href={`#/eleve/${l.eleveId}`}><Badge ton="info">à corriger</Badge></a>)
                          : <span className="cellule-jauge"><Jauge valeur={taux(premiere)} /> {nombre(premiere.score)}/{premiere.max}</span>}</td>
                        {!production && <td>{ts.length > 1 ? `${nombre(derniere.score)}/${derniere.max}` : "—"}</td>}
                        <td>{derniere ? dateFr(derniere.faiteLe) : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {synthese && premieres.length > 0 && (
            <section className="carte">
              <h2>Critère par critère</h2>
              {synthese.eleves === 0 ? (
                <p className="petit">La synthèse de la classe apparaîtra ici dès que vous aurez rempli la grille d’évaluation d’une production (depuis les progrès de l’élève).</p>
              ) : (
                <>
                  <p className="petit">D’après la dernière grille remplie pour chaque élève ({pluriel(synthese.eleves, "élève")}). Les critères sur lesquels moins de la moitié des élèves atteignent le niveau visé sont à reprendre en classe.</p>
                  {synthese.grilles.map((g) => (
                    <div key={`${g.grille}|${g.titre}`} className="synthese-grille">
                      <h3>{typo(g.titre)}{synthese.grilles.length > 1 ? ` (${pluriel(g.eleves, "élève")})` : ""}</h3>
                      <ol className="analyse-items">
                        {g.criteres.map((c) => {
                          const r = c.acquis / c.evalues;
                          const maitrise = g.grille === "activite" || g.grille === "maitrise";
                          return (
                            <li key={c.critere}>
                              <div className="titre-ligne">
                                <p className="q">{typo(c.critere)}</p>
                                {r < 0.5 && <Badge ton="attention">À reprendre en classe</Badge>}
                              </div>
                              <p className="cellule-jauge"><Jauge valeur={r} label={c.critere} /> {typo(`${c.acquis}/${c.evalues} : ${maitrise ? "maîtrise satisfaisante ou très bonne" : "niveau visé atteint"}`)}</p>
                              <p className="petit">{typo(c.parNiveau.map((p) => `${p.niveau} : ${p.eleves}`).join(" · "))}</p>
                            </li>
                          );
                        })}
                      </ol>
                    </div>
                  ))}
                </>
              )}
            </section>
          )}

          {items && (
            <section className="carte">
              <h2>Question par question</h2>
              <p className="petit">Calculé sur la première tentative de chaque élève, avant qu’il ait vu le corrigé. Les questions réussies par moins de la moitié de la classe sont à reprendre en classe.</p>
              <ol className="analyse-items">
                {items.map((it) => {
                  const r = it.repondu ? it.justes / it.repondu : 0;
                  return (
                    <li key={it.index}>
                      <div className="titre-ligne">
                        <p className="q">{typo(it.enonce)}</p>
                        {r < 0.5 && <Badge ton="attention">À reprendre en classe</Badge>}
                      </div>
                      <p className="cellule-jauge"><Jauge valeur={r} label={`Question ${it.index + 1}`} /> {it.justes}/{it.repondu} {it.justes > 1 ? "réussites" : "réussite"}</p>
                      <p className="petit">
                        Bonne réponse{typo(" : ")}<b>{it.bonne}</b>
                        {it.erreursFrequentes.length > 0 && <>{" · "}Erreurs{typo(" : ")}{it.erreursFrequentes.map((e) => typo(`« ${e.reponse} » (${pluriel(e.nb, "élève")})`)).join(", ")}</>}
                        {it.sansReponse > 0 && <>{" · "}{it.sansReponse} sans réponse</>}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
        </>
      )}
    </div>
  );
}
