import { abonnementValide, JOURS_ESSAI, MSG_ACCES_EXPIRE, MSG_GROUPE_DOUBLON, nomGroupe, type Backend } from "./backend";
import type { Activite } from "../data/activities";
import { estPerso, MAX_ACTIVITES_PERSO, normaliserActivite, PREFIXE_PERSO } from "./activitePerso";
import type { CodeActivation, Devoir, EvaluationGrille, EtatCartes, Groupe, Lien, Message, PlanIA, PlanStructure, Profil, ProgressionCartes, Role, StatsEditeur, Tentative } from "./types";
import { evaluationValide, normaliserEvaluation } from "./grille";
import { cheminEnregistrement, eleveDuChemin, problemeEnregistrement } from "./audio";
import { effacerAudios, garderAudio, lireAudio } from "./audioLocal";
import { lireEtatCartes } from "./revision";
import { jourLocal } from "./util";

const CLE = "tremplin-demo-v1";

interface Db {
  session: string | null;
  profils: Profil[];
  liens: Lien[];
  tentatives: Tentative[];
  devoirs: Devoir[];
  messages: Message[];
  plans: PlanIA[];
  codes: (CodeActivation & { utilisePar?: string })[];
  activitesPerso: { id: string; professeurId: string; contenu: unknown; creeLe: string; modifieLe: string }[];
  groupes: (Groupe & { professeurId: string })[];
  cartes: (ProgressionCartes & { eleveId: string })[];
}

const vide = (): Db => ({ session: null, profils: [], liens: [], tentatives: [], devoirs: [], messages: [], plans: [], codes: [], activitesPerso: [], groupes: [], cartes: [] });

function lire(): Db {
  try {
    const brut = localStorage.getItem(CLE);
    return brut ? { ...vide(), ...JSON.parse(brut) } : vide();
  } catch {
    return vide();
  }
}

const uid = () => crypto.randomUUID();
const maintenant = () => new Date().toISOString();
const norm = (e: string) => e.trim().toLowerCase();
const JOUR = 86400000;

/** En démonstration, un compte dont l’adresse commence par « editeur » ouvre l’espace éditeur. */
export const estEditeurDemo = (email: string) => email.startsWith("editeur");

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sans I, O, 0, 1 : pas de confusion à la saisie
function nouveauCode(): string {
  const octets = crypto.getRandomValues(new Uint8Array(10));
  const c = [...octets].map((o) => ALPHABET[o % 32]).join("");
  return `TR-${c.slice(0, 5)}-${c.slice(5)}`;
}
const sansSeparateurs = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** Codes acceptés en démonstration (réutilisables). Nombre de jours ajoutés ; 0 = simule un accès expiré. */
export const CODES_DEMO: Record<string, number> = { "DEMO-30": 30, "DEMO-365": 365, "DEMO-EXPIRE": 0 };

/**
 * Mode démonstration : plusieurs comptes peuvent coexister dans le même navigateur,
 * ce qui permet de jouer successivement l’élève et le professeur pour tester le lien.
 */
export class LocalBackend implements Backend {
  readonly mode = "demo" as const;
  private ecouteurs = new Set<() => void>();

  constructor() {
    window.addEventListener("storage", (e) => e.key === CLE && this.notifier());
  }

  private ecrire(db: Db) {
    localStorage.setItem(CLE, JSON.stringify(db));
    this.notifier();
  }
  private notifier() {
    this.ecouteurs.forEach((cb) => cb());
  }
  onChange(cb: () => void) {
    this.ecouteurs.add(cb);
    return () => {
      this.ecouteurs.delete(cb);
    };
  }

  private moi(db: Db): Profil {
    const p = db.profils.find((x) => x.id === db.session);
    if (!p) throw new Error("Vous n’êtes pas connecté.");
    return p;
  }

  /** Lien accepté ET accès valides des deux côtés (même règle que la base réelle). */
  private lienOperationnel(db: Db, profId: string | undefined, eleveId: string | undefined): boolean {
    if (!profId || !eleveId) return false;
    if (!db.liens.some((l) => l.statut === "actif" && l.professeurId === profId && l.eleveId === eleveId)) return false;
    const prof = db.profils.find((p) => p.id === profId);
    const el = db.profils.find((p) => p.id === eleveId);
    return !!prof && !!el && abonnementValide(prof) && abonnementValide(el);
  }

  async profilCourant() {
    const db = lire();
    return db.profils.find((p) => p.id === db.session) ?? null;
  }

  async connexion(email: string, role: Role, nom: string) {
    const db = lire();
    const e = norm(email);
    let p = db.profils.find((x) => x.email === e);
    if (!p) {
      const fin = new Date(Date.now() + JOURS_ESSAI * JOUR).toISOString();
      p = { id: uid(), email: e, nom: nom.trim() || e.split("@")[0], role, langueIA: "fr", abonnement: "essai", abonnementFin: fin, editeur: estEditeurDemo(e) || undefined };
      db.profils.push(p);
    }
    // Rattache les invitations reçues avant la création du compte.
    for (const l of db.liens) {
      if (l.emailInvite === e && l.initiateurId !== p.id) {
        if (p.role === "professeur" && !l.professeurId) l.professeurId = p.id;
        if (p.role === "eleve" && !l.eleveId) l.eleveId = p.id;
      }
    }
    db.session = p.id;
    this.ecrire(db);
    return { lienEnvoye: false };
  }

  async deconnexion() {
    const db = lire();
    db.session = null;
    this.ecrire(db);
  }

  async majProfil(maj: Partial<Pick<Profil, "nom" | "langueIA" | "niveauVise" | "examenVise" | "dateExamen">>) {
    const db = lire();
    const p = this.moi(db);
    for (const cle of ["nom", "langueIA", "niveauVise", "examenVise", "dateExamen"] as const) {
      if (cle in maj) (p as unknown as Record<string, unknown>)[cle] = maj[cle] || undefined;
    }
    if (!p.nom) p.nom = p.email.split("@")[0];
    if (!p.langueIA) p.langueIA = "fr";
    this.ecrire(db);
    return p;
  }

  async utiliserCode(code: string) {
    const db = lire();
    const p = this.moi(db);
    const c = code.trim().toUpperCase();
    let jours: number;
    if (c in CODES_DEMO) {
      jours = CODES_DEMO[c];
    } else {
      // Codes générés dans l’espace éditeur : usage unique, éventuellement réservés à un rôle.
      const trouve = db.codes.find((x) => sansSeparateurs(x.code) === sansSeparateurs(c));
      if (!trouve || trouve.utiliseLe || (trouve.expireLe && trouve.expireLe < maintenant())) throw new Error("Code invalide ou déjà utilisé.");
      if (trouve.role && trouve.role !== p.role) throw new Error(`Ce code est réservé aux comptes ${trouve.role === "eleve" ? "élève" : "professeur"}.`);
      trouve.utiliseLe = maintenant();
      trouve.utilisePar = p.id;
      jours = trouve.jours;
    }
    if (jours === 0) {
      p.abonnement = "expire";
      p.abonnementFin = maintenant();
    } else {
      const base = abonnementValide(p) ? new Date(p.abonnementFin).getTime() : Date.now();
      p.abonnement = "actif";
      p.abonnementFin = new Date(base + jours * JOUR).toISOString();
    }
    this.ecrire(db);
    return p;
  }

  async supprimerCompte() {
    const db = lire();
    const moi = this.moi(db);
    db.profils = db.profils.filter((p) => p.id !== moi.id);
    db.liens = db.liens.filter((l) => l.professeurId !== moi.id && l.eleveId !== moi.id && l.initiateurId !== moi.id);
    db.tentatives = db.tentatives.filter((t) => t.eleveId !== moi.id);
    db.devoirs = db.devoirs.filter((d) => d.eleveId !== moi.id && d.professeurId !== moi.id);
    db.messages = db.messages.filter((m) => m.deId !== moi.id && m.aId !== moi.id);
    db.plans = db.plans.filter((p) => p.eleveId !== moi.id);
    for (const c of db.codes) if (c.utilisePar === moi.id) c.utilisePar = undefined;
    db.activitesPerso = db.activitesPerso.filter((r) => r.professeurId !== moi.id);
    db.groupes = db.groupes.filter((g) => g.professeurId !== moi.id);
    for (const g of db.groupes) g.eleves = g.eleves.filter((e) => e !== moi.id);
    db.cartes = db.cartes.filter((c) => c.eleveId !== moi.id);
    db.session = null;
    this.ecrire(db);
    await effacerAudios(moi.id).catch(() => undefined);
  }

  private enrichir(db: Db, l: Lien, moi: Profil): Lien {
    const prof = db.profils.find((p) => p.id === l.professeurId);
    const el = db.profils.find((p) => p.id === l.eleveId);
    return {
      ...l,
      professeurNom: prof?.nom,
      professeurEmail: prof?.email ?? (l.professeurId ? undefined : l.emailInvite),
      eleveNom: el?.nom,
      eleveEmail: el?.email ?? (l.eleveId ? undefined : l.emailInvite),
      suspendu: l.statut === "actif" && !this.lienOperationnel(db, l.professeurId, l.eleveId),
      incompatible: l.statut === "en_attente" && l.initiateurId !== moi.id && l.professeurId !== moi.id && l.eleveId !== moi.id,
      eleveObjectif: el ? { examen: el.examenVise, niveau: el.niveauVise, dateExamen: el.dateExamen } : undefined,
    };
  }

  async inviter(email: string) {
    const db = lire();
    const moi = this.moi(db);
    const e = norm(email);
    if (!abonnementValide(moi)) throw new Error("Votre accès doit être actif pour inviter quelqu’un.");
    if (e === moi.email) throw new Error("Vous ne pouvez pas vous inviter vous-même.");
    const cible = db.profils.find((p) => p.email === e);
    if (cible && cible.role === moi.role)
      throw new Error(moi.role === "eleve" ? "Cette adresse correspond à un compte élève, pas à un professeur." : "Cette adresse correspond à un compte professeur, pas à un élève.");
    const existe = db.liens.find(
      (l) => l.statut !== "refuse" && (l.professeurId === moi.id || l.eleveId === moi.id) &&
        (l.emailInvite === e || (cible && (l.professeurId === cible.id || l.eleveId === cible.id))),
    );
    if (existe) throw new Error("Une invitation existe déjà pour cette adresse.");
    const l: Lien = {
      id: uid(),
      emailInvite: e,
      initiateurId: moi.id,
      statut: "en_attente",
      creeLe: maintenant(),
      professeurId: moi.role === "professeur" ? moi.id : cible?.id,
      eleveId: moi.role === "eleve" ? moi.id : cible?.id,
    };
    db.liens.push(l);
    this.ecrire(db);
    return this.enrichir(db, l, moi);
  }

  async liens() {
    const db = lire();
    const moi = this.moi(db);
    return db.liens
      .filter((l) => l.professeurId === moi.id || l.eleveId === moi.id || l.emailInvite === moi.email)
      .sort((a, b) => b.creeLe.localeCompare(a.creeLe))
      .map((l) => this.enrichir(db, l, moi));
  }

  async repondreLien(id: string, accepter: boolean) {
    const db = lire();
    const moi = this.moi(db);
    const l = db.liens.find((x) => x.id === id);
    if (!l) throw new Error("Invitation introuvable.");
    if (l.initiateurId === moi.id) throw new Error("C’est la personne invitée qui doit répondre.");
    if (l.professeurId !== moi.id && l.eleveId !== moi.id) throw new Error("Cette invitation ne correspond pas au rôle de votre compte.");
    if (accepter) {
      const autre = db.profils.find((p) => p.id === l.initiateurId);
      if (!abonnementValide(moi)) throw new Error("Votre accès doit être actif pour accepter le lien.");
      if (!autre || !abonnementValide(autre)) throw new Error("L’accès de la personne qui vous invite n’est pas actif.");
    }
    l.statut = accepter ? "actif" : "refuse";
    this.ecrire(db);
  }

  async supprimerLien(id: string) {
    const db = lire();
    const moi = this.moi(db);
    db.liens = db.liens.filter((l) => !(l.id === id && (l.professeurId === moi.id || l.eleveId === moi.id)));
    this.ecrire(db);
  }

  /** Le professeur ne lit que les données de ses élèves liés (même règle que la base réelle). */
  private peutLire(db: Db, eleveId: string) {
    const moi = this.moi(db);
    return moi.id === eleveId || this.lienOperationnel(db, moi.id, eleveId);
  }

  async enregistrerTentative(t: Omit<Tentative, "id" | "eleveId" | "faiteLe">) {
    const db = lire();
    const moi = this.moi(db);
    if (!abonnementValide(moi)) throw new Error(MSG_ACCES_EXPIRE);
    const n: Tentative = { ...t, id: uid(), eleveId: moi.id, faiteLe: maintenant() };
    db.tentatives.push(n);
    if (t.devoirId) {
      const d = db.devoirs.find((x) => x.id === t.devoirId && x.eleveId === moi.id);
      if (d) d.statut = "fait";
    }
    this.ecrire(db);
    return n;
  }

  async deposerEnregistrement(audio: Blob) {
    const db = lire();
    const moi = this.moi(db);
    if (!abonnementValide(moi)) throw new Error(MSG_ACCES_EXPIRE);
    const probleme = problemeEnregistrement(audio);
    if (probleme) throw new Error(probleme);
    const chemin = cheminEnregistrement(moi.id, uid(), audio.type || "audio/webm");
    await garderAudio(chemin, audio);
    return chemin;
  }

  async urlEnregistrement(chemin: string) {
    const db = lire();
    const moi = this.moi(db);
    const eleve = eleveDuChemin(chemin);
    if (eleve !== moi.id && !(moi.role === "professeur" && this.lienOperationnel(db, moi.id, eleve))) throw new Error("Enregistrement inaccessible.");
    const audio = await lireAudio(chemin);
    if (!audio) throw new Error("Enregistrement introuvable dans ce navigateur.");
    return URL.createObjectURL(audio);
  }

  async cartes(eleveId: string) {
    const db = lire();
    if (!this.peutLire(db, eleveId)) return [];
    return db.cartes.filter((c) => c.eleveId === eleveId).map(({ theme, etat, majLe }) => ({ theme, etat, majLe }));
  }

  async enregistrerCartes(theme: string, etat: EtatCartes) {
    const db = lire();
    const moi = this.moi(db);
    if (moi.role !== "eleve") throw new Error("Seuls les élèves enregistrent la progression de leurs cartes.");
    if (!abonnementValide(moi)) throw new Error("Votre accès a expiré : la progression n’est pas enregistrée. Renouvelez-le dans « Mon compte ».");
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(theme) || theme.length > 60) throw new Error("Progression des cartes invalide.");
    const ligne = { eleveId: moi.id, theme, etat: lireEtatCartes(etat, jourLocal()), majLe: maintenant() };
    db.cartes = [...db.cartes.filter((c) => !(c.eleveId === moi.id && c.theme === theme)), ligne];
    this.ecrire(db);
  }

  async tentatives(eleveId: string) {
    const db = lire();
    if (!this.peutLire(db, eleveId)) return [];
    // Les grilles enregistrées avant les grilles officielles (liste de critères notés de 0 à 3) sont remises en forme.
    return db.tentatives.filter((t) => t.eleveId === eleveId).sort((a, b) => b.faiteLe.localeCompare(a.faiteLe))
      .map((t) => (t.grilleProf ? { ...t, grilleProf: normaliserEvaluation(t.grilleProf) } : t));
  }

  async commenterTentative(id: string, commentaire: string, note?: number, grille?: EvaluationGrille | null) {
    const db = lire();
    const moi = this.moi(db);
    const t = db.tentatives.find((x) => x.id === id);
    if (!t || moi.role !== "professeur" || !this.lienOperationnel(db, moi.id, t.eleveId)) throw new Error("Action non autorisée.");
    if (note !== undefined && (Number.isNaN(note) || note < 0 || note > 20)) throw new Error("La note doit être comprise entre 0 et 20.");
    // Mêmes règles que la base : sans grille, la grille reste ; `null` l’efface.
    if (grille && !evaluationValide(grille)) throw new Error("Grille d’évaluation invalide.");
    t.commentaireProf = commentaire.trim() || undefined;
    t.noteProf = note;
    if (grille !== undefined) t.grilleProf = grille ?? undefined;
    this.ecrire(db);
  }

  async assigner(d: Omit<Devoir, "id" | "professeurId" | "statut" | "creeLe">) {
    const db = lire();
    const moi = this.moi(db);
    if (moi.role !== "professeur" || !this.lienOperationnel(db, moi.id, d.eleveId)) throw new Error("Cet élève n’est pas lié à votre compte, ou l’un des deux accès a expiré.");
    const n: Devoir = { ...d, id: uid(), professeurId: moi.id, statut: "a_faire", creeLe: maintenant() };
    db.devoirs.push(n);
    this.ecrire(db);
    return n;
  }

  async devoirs(eleveId?: string) {
    const db = lire();
    const moi = this.moi(db);
    return db.devoirs
      .filter((d) => (moi.role === "eleve" ? d.eleveId === moi.id : d.professeurId === moi.id && (!eleveId || d.eleveId === eleveId)))
      .sort((a, b) => b.creeLe.localeCompare(a.creeLe));
  }

  async supprimerDevoir(id: string) {
    const db = lire();
    const moi = this.moi(db);
    db.devoirs = db.devoirs.filter((d) => !(d.id === id && d.professeurId === moi.id));
    this.ecrire(db);
  }

  async envoyer(aId: string, texte: string) {
    const db = lire();
    const moi = this.moi(db);
    const lie = moi.role === "professeur" ? this.lienOperationnel(db, moi.id, aId) : this.lienOperationnel(db, aId, moi.id);
    if (!lie) throw new Error("Vous ne pouvez écrire qu’à une personne liée à votre compte, avec deux accès actifs.");
    const propre = texte.trim().slice(0, 4000);
    if (!propre) throw new Error("Le message est vide.");
    const m: Message = { id: uid(), deId: moi.id, aId, texte: propre, envoyeLe: maintenant(), lu: false };
    db.messages.push(m);
    this.ecrire(db);
    return m;
  }

  async conversation(autreId: string) {
    const db = lire();
    const moi = this.moi(db);
    return db.messages
      .filter((m) => (m.deId === moi.id && m.aId === autreId) || (m.deId === autreId && m.aId === moi.id))
      .sort((a, b) => a.envoyeLe.localeCompare(b.envoyeLe));
  }

  async marquerLus(autreId: string) {
    const db = lire();
    const moi = this.moi(db);
    let change = false;
    for (const m of db.messages) if (m.deId === autreId && m.aId === moi.id && !m.lu) (m.lu = true), (change = true);
    if (change) this.ecrire(db);
  }

  async nonLus() {
    const db = lire();
    const moi = this.moi(db);
    const r: Record<string, number> = {};
    for (const m of db.messages) if (m.aId === moi.id && !m.lu) r[m.deId] = (r[m.deId] ?? 0) + 1;
    return r;
  }

  async enregistrerPlan(texte: string, contenu?: PlanStructure) {
    const db = lire();
    const moi = this.moi(db);
    const p: PlanIA = { eleveId: moi.id, texte, contenu, creeLe: maintenant() };
    db.plans = db.plans.filter((x) => x.eleveId !== moi.id).concat(p);
    this.ecrire(db);
    return p;
  }

  async plan(eleveId: string) {
    const db = lire();
    if (!this.peutLire(db, eleveId)) return null;
    return db.plans.find((p) => p.eleveId === eleveId) ?? null;
  }

  async activitesPerso() {
    const db = lire();
    const moi = this.moi(db);
    return db.activitesPerso
      .filter((r) => r.professeurId === moi.id || this.lienOperationnel(db, r.professeurId, moi.id))
      .sort((a, b) => b.modifieLe.localeCompare(a.modifieLe))
      .map((r) => normaliserActivite(r.contenu, PREFIXE_PERSO + r.id))
      .filter((a): a is Activite => !!a);
  }

  async enregistrerActivitePerso(a: Activite) {
    const db = lire();
    const moi = this.moi(db);
    if (moi.role !== "professeur") throw new Error("Seul un professeur peut créer des activités.");
    if (!abonnementValide(moi)) throw new Error("Votre accès doit être actif pour créer ou modifier une activité.");
    const propre = normaliserActivite({ ...a, auteur: moi.nom }, a.id);
    if (!propre) throw new Error("Activité incomplète : vérifiez le titre, le niveau et le contenu.");
    const { id: _id, ...contenu } = propre;
    let ligne = estPerso(a.id) ? db.activitesPerso.find((r) => PREFIXE_PERSO + r.id === a.id) : undefined;
    if (ligne && ligne.professeurId !== moi.id) throw new Error("Cette activité appartient à un autre professeur.");
    if (ligne) Object.assign(ligne, { contenu, modifieLe: maintenant() });
    else {
      if (db.activitesPerso.filter((r) => r.professeurId === moi.id).length >= MAX_ACTIVITES_PERSO) throw new Error(`Limite atteinte : ${MAX_ACTIVITES_PERSO} activités par professeur.`);
      ligne = { id: uid(), professeurId: moi.id, contenu, creeLe: maintenant(), modifieLe: maintenant() };
      db.activitesPerso.push(ligne);
    }
    this.ecrire(db);
    return { ...propre, id: PREFIXE_PERSO + ligne.id };
  }

  async supprimerActivitePerso(id: string) {
    const db = lire();
    const moi = this.moi(db);
    db.activitesPerso = db.activitesPerso.filter((r) => !(PREFIXE_PERSO + r.id === id && r.professeurId === moi.id));
    this.ecrire(db);
  }

  async groupes() {
    const db = lire();
    const moi = this.moi(db);
    return db.groupes
      .filter((g) => g.professeurId === moi.id)
      .map(({ professeurId: _p, ...g }) => g)
      .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  }

  async enregistrerGroupe(g: { id?: string; nom: string; eleves: string[] }) {
    const db = lire();
    const moi = this.moi(db);
    if (moi.role !== "professeur") throw new Error("Seul un professeur peut créer des groupes.");
    const nom = nomGroupe(g.nom);
    const miens = db.groupes.filter((x) => x.professeurId === moi.id);
    if (miens.some((x) => x.id !== g.id && x.nom.toLowerCase() === nom.toLowerCase())) throw new Error(MSG_GROUPE_DOUBLON);
    const eleves = [...new Set(g.eleves)].slice(0, 300);
    let ligne = g.id ? miens.find((x) => x.id === g.id) : undefined;
    if (g.id && !ligne) throw new Error("Groupe introuvable.");
    if (ligne) Object.assign(ligne, { nom, eleves });
    else {
      if (miens.length >= 50) throw new Error("Limite atteinte : 50 groupes par professeur.");
      ligne = { id: uid(), professeurId: moi.id, nom, eleves, creeLe: maintenant() };
      db.groupes.push(ligne);
    }
    this.ecrire(db);
    const { professeurId: _p, ...res } = ligne;
    return res;
  }

  async supprimerGroupe(id: string) {
    const db = lire();
    const moi = this.moi(db);
    db.groupes = db.groupes.filter((g) => !(g.id === id && g.professeurId === moi.id));
    this.ecrire(db);
  }

  private editeur(db: Db): Profil {
    const moi = this.moi(db);
    if (!moi.editeur) throw new Error("Réservé à l’éditeur.");
    return moi;
  }

  async genererCodes(o: { nombre: number; jours: number; lot?: string; role?: Role; valableJours?: number }) {
    const db = lire();
    this.editeur(db);
    if (!Number.isInteger(o.nombre) || o.nombre < 1 || o.nombre > 500) throw new Error("Nombre de codes : entre 1 et 500 par lot.");
    if (!Number.isInteger(o.jours) || o.jours < 1 || o.jours > 3660) throw new Error("Durée invalide.");
    const existants = new Set(db.codes.map((c) => c.code));
    const nouveaux: string[] = [];
    while (nouveaux.length < o.nombre) {
      const c = nouveauCode();
      if (existants.has(c)) continue;
      existants.add(c);
      nouveaux.push(c);
      db.codes.push({
        code: c, jours: o.jours, role: o.role, lot: o.lot?.trim() || undefined, creeLe: maintenant(),
        expireLe: o.valableJours ? new Date(Date.now() + o.valableJours * JOUR).toISOString() : undefined,
      });
    }
    this.ecrire(db);
    return nouveaux;
  }

  async codes(lot?: string): Promise<CodeActivation[]> {
    const db = lire();
    this.editeur(db);
    return db.codes
      .filter((c) => !lot || c.lot === lot)
      .sort((a, b) => b.creeLe.localeCompare(a.creeLe) || a.code.localeCompare(b.code))
      .map(({ utilisePar, ...c }) => ({ ...c, utiliseParEmail: db.profils.find((p) => p.id === utilisePar)?.email }));
  }

  async statistiquesEditeur(): Promise<StatsEditeur> {
    const db = lire();
    this.editeur(db);
    const auj = maintenant();
    const il30 = new Date(Date.now() - 30 * JOUR).toISOString();
    return {
      eleves: db.profils.filter((p) => p.role === "eleve").length,
      professeurs: db.profils.filter((p) => p.role === "professeur").length,
      accesActifs: db.profils.filter((p) => abonnementValide(p)).length,
      essaisEnCours: db.profils.filter((p) => p.abonnement === "essai" && abonnementValide(p)).length,
      liensActifs: db.liens.filter((l) => l.statut === "actif").length,
      codesLibres: db.codes.filter((c) => !c.utiliseLe && (!c.expireLe || c.expireLe > auj)).length,
      codesUtilises: db.codes.filter((c) => c.utiliseLe).length,
      activites30j: db.tentatives.filter((t) => t.faiteLe > il30).length,
      appelsIaMois: 0,
    };
  }
}
