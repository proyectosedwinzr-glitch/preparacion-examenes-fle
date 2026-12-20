import { createClient, type RealtimeChannel, type SupabaseClient } from "@supabase/supabase-js";
import { abonnementValide, MSG_ACCES_EXPIRE, MSG_GROUPE_DOUBLON, nomGroupe, type Backend } from "./backend";
import type { Activite } from "../data/activities";
import { estPerso, normaliserActivite, PREFIXE_PERSO } from "./activitePerso";
import type { CodeActivation, Devoir, EvaluationGrille, EtatCartes, Groupe, Lien, Message, PlanIA, PlanStructure, Profil, ProgressionCartes, Role, StatsEditeur, Tentative } from "./types";
import { normaliserEvaluation } from "./grille";
import { cheminEnregistrement, ESPACE_ORAL, problemeEnregistrement, typeDeBase } from "./audio";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Ligne = Record<string, any>;

const profil = (r: Ligne): Profil => ({
  id: r.id,
  email: r.email,
  nom: r.nom,
  role: r.role,
  langueIA: r.langue_ia,
  niveauVise: r.niveau_vise ?? undefined,
  examenVise: r.examen_vise ?? undefined,
  dateExamen: r.date_examen ?? undefined,
  abonnement: r.abonnement,
  abonnementFin: r.abonnement_fin,
});

const tentative = (r: Ligne): Tentative => ({
  id: r.id,
  eleveId: r.eleve_id,
  activiteId: r.activite_id,
  titre: r.titre,
  niveau: r.niveau,
  competence: r.competence,
  examens: r.examens ?? [],
  score: Number(r.score),
  max: Number(r.max),
  reponses: r.reponses ?? undefined,
  production: r.production ?? undefined,
  enregistrement: r.enregistrement ?? undefined,
  correction: r.correction ?? undefined,
  commentaireProf: r.commentaire_prof ?? undefined,
  noteProf: r.note_prof == null ? undefined : Number(r.note_prof),
  grilleProf: normaliserEvaluation(r.grille_prof),
  devoirId: r.devoir_id ?? undefined,
  faiteLe: r.faite_le,
});

const devoir = (r: Ligne): Devoir => ({
  id: r.id,
  professeurId: r.professeur_id,
  eleveId: r.eleve_id,
  activiteId: r.activite_id,
  consigne: r.consigne ?? undefined,
  echeance: r.echeance ?? undefined,
  statut: r.statut,
  creeLe: r.cree_le,
});

const groupe = (r: Ligne): Groupe => ({ id: r.id, nom: r.nom, eleves: r.eleves ?? [], creeLe: r.cree_le });
const message = (r: Ligne): Message => ({ id: r.id, deId: r.de_id, aId: r.a_id, texte: r.texte, envoyeLe: r.envoye_le, lu: r.lu });

const plan = (r: Ligne): PlanIA => ({ eleveId: r.eleve_id, texte: r.texte, contenu: r.contenu ?? undefined, creeLe: r.cree_le });

function ok<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export class SupabaseBackend implements Backend {
  readonly mode = "supabase" as const;
  readonly client: SupabaseClient;
  private cache: Profil | null = null;
  private ecouteurs = new Set<() => void>();
  private canal: RealtimeChannel | null = null;
  private minuterie: ReturnType<typeof setTimeout> | null = null;

  constructor(url: string, cle: string) {
    // PKCE : le lien magique revient avec un paramètre « code » (et non des jetons dans le fragment de l’URL,
    // que le routage par fragment de l’application interpréterait comme une page).
    this.client = createClient(url, cle, { auth: { flowType: "pkce" } });
    // Ne jamais rappeler Supabase directement dans ce rappel (risque de blocage) : on diffère.
    this.client.auth.onAuthStateChange((_evenement, session) => {
      this.cache = null;
      setTimeout(() => this.brancherTempsReel(!!session), 0);
      this.notifier();
    });
  }

  /** Un seul canal temps réel pour toute l’application, recréé à chaque changement de session. */
  private brancherTempsReel(connecte: boolean) {
    if (this.canal) {
      this.client.removeChannel(this.canal);
      this.canal = null;
    }
    if (!connecte) return;
    this.canal = this.client
      .channel("tremplin")
      .on("postgres_changes", { event: "*", schema: "public" }, () => {
        this.cache = null;
        this.notifier();
      })
      .subscribe();
  }

  /** Regroupe les rafales d’événements en un seul rafraîchissement. */
  private notifier() {
    if (this.minuterie) return;
    this.minuterie = setTimeout(() => {
      this.minuterie = null;
      this.ecouteurs.forEach((cb) => cb());
    }, 120);
  }

  onChange(cb: () => void) {
    this.ecouteurs.add(cb);
    return () => {
      this.ecouteurs.delete(cb);
    };
  }

  private async uid() {
    const { data } = await this.client.auth.getSession();
    const id = data.session?.user.id;
    if (!id) throw new Error("Vous n’êtes pas connecté.");
    return id;
  }

  async profilCourant() {
    const { data } = await this.client.auth.getSession();
    const id = data.session?.user.id;
    if (!id) return null;
    if (this.cache?.id === id) return this.cache;
    const r = await this.client.from("profils").select("*").eq("id", id).maybeSingle();
    this.cache = r.data ? profil(r.data) : null;
    if (this.cache) {
      // Migration 003 absente : la fonction n’existe pas et le compte n’est simplement pas éditeur.
      const e = await this.client.rpc("est_editeur");
      this.cache.editeur = e.data === true || undefined;
    }
    return this.cache;
  }

  async connexion(email: string, role: Role, nom: string) {
    ok(
      await this.client.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: { data: { role, nom }, emailRedirectTo: window.location.origin + window.location.pathname },
      }),
    );
    return { lienEnvoye: true };
  }

  async deconnexion() {
    await this.client.auth.signOut();
  }

  async majProfil(p: Partial<Pick<Profil, "nom" | "langueIA" | "niveauVise" | "examenVise" | "dateExamen">>) {
    const id = await this.uid();
    const maj: Ligne = {};
    if ("nom" in p) maj.nom = p.nom ?? "";
    if ("langueIA" in p) maj.langue_ia = p.langueIA ?? "fr";
    if ("niveauVise" in p) maj.niveau_vise = p.niveauVise || null;
    if ("examenVise" in p) maj.examen_vise = p.examenVise || null;
    if ("dateExamen" in p) maj.date_examen = p.dateExamen || null;
    const r = ok(await this.client.from("profils").update(maj).eq("id", id).select("*").single());
    this.cache = { ...profil(r), editeur: this.cache?.editeur };
    return this.cache;
  }

  async utiliserCode(code: string) {
    const r = ok(await this.client.rpc("utiliser_code", { code_saisi: code }));
    this.cache = { ...profil(r as Ligne), editeur: this.cache?.editeur };
    return this.cache;
  }

  async supprimerCompte() {
    // Les fichiers du stockage ne disparaissent pas avec le compte : on efface d’abord les enregistrements.
    await this.effacerMesEnregistrements().catch(() => undefined);
    ok(await this.client.rpc("supprimer_mon_compte"));
    this.cache = null;
    await this.client.auth.signOut();
  }

  async inviter(email: string) {
    ok(await this.client.rpc("inviter", { email_cible: email }));
    const tous = await this.liens();
    const e = email.trim().toLowerCase();
    const l = tous.find((x) => x.emailInvite === e && x.statut === "en_attente");
    if (!l) throw new Error("Invitation enregistrée, mais introuvable : rechargez la page.");
    return l;
  }

  async liens() {
    const moi = await this.profilCourant();
    if (!moi) throw new Error("Vous n’êtes pas connecté.");
    const rows = ok(await this.client.from("liens").select("*").order("cree_le", { ascending: false })) as Ligne[];
    const ids = [...new Set(rows.flatMap((r) => [r.professeur_id, r.eleve_id]).filter(Boolean))];
    const ps = ids.length
      ? (ok(await this.client.from("profils").select("id,nom,email,abonnement,abonnement_fin,examen_vise,niveau_vise,date_examen").in("id", ids)) as Ligne[])
      : [];
    const carte = new Map(ps.map((p) => [p.id, p]));
    const valide = (p?: Ligne) => !!p && abonnementValide({ abonnement: p.abonnement, abonnementFin: p.abonnement_fin });
    return rows.map((r): Lien => {
      const pr = carte.get(r.professeur_id);
      const el = carte.get(r.eleve_id);
      return {
        id: r.id,
        professeurId: r.professeur_id ?? undefined,
        eleveId: r.eleve_id ?? undefined,
        emailInvite: r.email_invite,
        initiateurId: r.initiateur_id,
        statut: r.statut,
        creeLe: r.cree_le,
        professeurNom: pr?.nom,
        professeurEmail: pr?.email ?? (r.professeur_id ? undefined : r.email_invite),
        eleveNom: el?.nom,
        eleveEmail: el?.email ?? (r.eleve_id ? undefined : r.email_invite),
        suspendu: r.statut === "actif" && !(valide(pr) && valide(el)),
        incompatible: r.statut === "en_attente" && r.initiateur_id !== moi.id && r.professeur_id !== moi.id && r.eleve_id !== moi.id,
        eleveObjectif: el ? { examen: el.examen_vise ?? undefined, niveau: el.niveau_vise ?? undefined, dateExamen: el.date_examen ?? undefined } : undefined,
      };
    });
  }

  async repondreLien(id: string, accepter: boolean) {
    ok(await this.client.rpc("repondre_lien", { lien_id: id, accepter }));
  }

  async supprimerLien(id: string) {
    ok(await this.client.from("liens").delete().eq("id", id));
  }

  async enregistrerTentative(t: Omit<Tentative, "id" | "eleveId" | "faiteLe">) {
    const res = await this.client
      .from("tentatives")
      .insert({
        activite_id: t.activiteId,
        titre: t.titre,
        niveau: t.niveau,
        competence: t.competence,
        examens: t.examens,
        score: t.score,
        max: t.max,
        reponses: t.reponses ?? null,
        production: t.production ?? null,
        enregistrement: t.enregistrement ?? null,
        correction: t.correction ?? null,
        devoir_id: t.devoirId ?? null,
      })
      .select("*")
      .single();
    if (res.error) {
      // Refus par la règle « accès valide » : message clair plutôt que l’erreur technique.
      const moi = await this.profilCourant();
      if (moi && !abonnementValide(moi)) throw new Error(MSG_ACCES_EXPIRE);
      throw new Error(res.error.message);
    }
    return tentative(res.data);
  }

  async tentatives(eleveId: string) {
    const rows = ok(
      await this.client.from("tentatives").select("*").eq("eleve_id", eleveId).order("faite_le", { ascending: false }).limit(1000),
    ) as Ligne[];
    return rows.map(tentative);
  }

  private async effacerMesEnregistrements() {
    const uid = await this.uid();
    const espace = this.client.storage.from(ESPACE_ORAL);
    for (let tour = 0; tour < 10; tour++) {
      const { data, error } = await espace.list(uid, { limit: 100 });
      if (error || !data?.length) return;
      const { data: effaces, error: e2 } = await espace.remove(data.map((f) => `${uid}/${f.name}`));
      if (e2 || !effaces?.length) return;
    }
  }

  async deposerEnregistrement(audio: Blob) {
    const probleme = problemeEnregistrement(audio);
    if (probleme) throw new Error(probleme);
    const moi = await this.profilCourant();
    if (moi && !abonnementValide(moi)) throw new Error(MSG_ACCES_EXPIRE);
    const type = typeDeBase(audio.type || "audio/webm");
    const chemin = cheminEnregistrement(await this.uid(), crypto.randomUUID(), type);
    const { error } = await this.client.storage.from(ESPACE_ORAL).upload(chemin, audio, { contentType: type, upsert: false });
    if (error) throw new Error("L’enregistrement n’a pas pu être envoyé : vérifiez la connexion, puis réessayez.");
    return chemin;
  }

  async urlEnregistrement(chemin: string) {
    const { data, error } = await this.client.storage.from(ESPACE_ORAL).createSignedUrl(chemin, 3600);
    if (error || !data?.signedUrl) throw new Error("Enregistrement inaccessible.");
    return data.signedUrl;
  }

  async cartes(eleveId: string): Promise<ProgressionCartes[]> {
    const rows = ok(await this.client.from("cartes_memorisation").select("theme, etat, maj_le").eq("eleve_id", eleveId)) as Ligne[];
    return rows.map((r) => ({ theme: r.theme, etat: r.etat ?? {}, majLe: r.maj_le }));
  }

  async enregistrerCartes(theme: string, etat: EtatCartes) {
    ok(await this.client.rpc("enregistrer_cartes", { theme_id: theme, cartes: etat }));
  }

  async commenterTentative(id: string, commentaire: string, note?: number, grille?: EvaluationGrille | null) {
    // Pour la base : null garde la grille, une liste vide l’efface.
    ok(await this.client.rpc("commenter_tentative", { tentative_id: id, commentaire, note: note ?? null, grille: grille === undefined ? null : grille ?? [] }));
  }

  async assigner(d: Omit<Devoir, "id" | "professeurId" | "statut" | "creeLe">) {
    const professeur_id = await this.uid();
    const res = await this.client
      .from("devoirs")
      .insert({ professeur_id, eleve_id: d.eleveId, activite_id: d.activiteId, consigne: d.consigne ?? null, echeance: d.echeance ?? null })
      .select("*")
      .single();
    if (res.error) throw new Error("Cet élève n’est pas lié à votre compte, ou l’un des deux accès a expiré.");
    return devoir(res.data);
  }

  async devoirs(eleveId?: string) {
    let q = this.client.from("devoirs").select("*").order("cree_le", { ascending: false });
    if (eleveId) q = q.eq("eleve_id", eleveId);
    return (ok(await q) as Ligne[]).map(devoir);
  }

  async supprimerDevoir(id: string) {
    ok(await this.client.from("devoirs").delete().eq("id", id));
  }

  async envoyer(aId: string, texte: string) {
    const res = await this.client.from("messages").insert({ a_id: aId, texte: texte.trim().slice(0, 4000) }).select("*").single();
    if (res.error) throw new Error("Message non envoyé : le lien doit être accepté et les deux accès actifs.");
    return message(res.data);
  }

  async conversation(autreId: string) {
    const moi = await this.uid();
    const rows = ok(
      await this.client
        .from("messages")
        .select("*")
        .or(`and(de_id.eq.${moi},a_id.eq.${autreId}),and(de_id.eq.${autreId},a_id.eq.${moi})`)
        .order("envoye_le"),
    ) as Ligne[];
    return rows.map(message);
  }

  async marquerLus(autreId: string) {
    const moi = await this.uid();
    await this.client.from("messages").update({ lu: true }).eq("de_id", autreId).eq("a_id", moi).eq("lu", false);
  }

  async nonLus() {
    const moi = await this.uid();
    const rows = ok(await this.client.from("messages").select("de_id").eq("a_id", moi).eq("lu", false)) as Ligne[];
    const r: Record<string, number> = {};
    for (const m of rows) r[m.de_id] = (r[m.de_id] ?? 0) + 1;
    return r;
  }

  async enregistrerPlan(texte: string, contenu?: PlanStructure) {
    const eleve_id = await this.uid();
    const r = ok(
      await this.client.from("plans").upsert({ eleve_id, texte, contenu: contenu ?? null, cree_le: new Date().toISOString() }).select("*").single(),
    );
    return plan(r);
  }

  async plan(eleveId: string) {
    const r = ok(await this.client.from("plans").select("*").eq("eleve_id", eleveId).maybeSingle()) as Ligne | null;
    return r ? plan(r) : null;
  }

  async genererCodes(o: { nombre: number; jours: number; lot?: string; role?: Role; valableJours?: number }) {
    const r = ok(
      await this.client.rpc("editeur_generer_codes", {
        nombre: o.nombre, nb_jours: o.jours, nom_lot: o.lot ?? null, pour_role: o.role ?? null, valable_jours: o.valableJours ?? null,
      }),
    ) as string[];
    return r;
  }

  async codes(lot?: string): Promise<CodeActivation[]> {
    const rows = ok(await this.client.rpc("editeur_codes", { nom_lot: lot ?? null })) as Ligne[];
    return rows.map((r) => ({
      code: r.code,
      jours: r.jours,
      role: r.role ?? undefined,
      lot: r.lot ?? undefined,
      creeLe: r.cree_le,
      expireLe: r.expire_le ?? undefined,
      utiliseLe: r.utilise_le ?? undefined,
      utiliseParEmail: r.utilise_par_email ?? undefined,
    }));
  }

  async statistiquesEditeur(): Promise<StatsEditeur> {
    const r = ok(await this.client.rpc("editeur_stats")) as Ligne;
    return {
      eleves: r.eleves, professeurs: r.professeurs, accesActifs: r.acces_actifs, essaisEnCours: r.essais_en_cours,
      liensActifs: r.liens_actifs, codesLibres: r.codes_libres, codesUtilises: r.codes_utilises,
      activites30j: r.activites_30j, appelsIaMois: r.appels_ia_mois,
    };
  }

  async activitesPerso() {
    const lignes = ok(await this.client.from("activites_perso").select("id, contenu").order("modifie_le", { ascending: false })) as Ligne[];
    return lignes.map((r) => normaliserActivite(r.contenu, PREFIXE_PERSO + r.id)).filter((a): a is Activite => !!a);
  }

  async enregistrerActivitePerso(a: Activite) {
    const moi = await this.profilCourant();
    if (!moi || moi.role !== "professeur") throw new Error("Seul un professeur peut créer des activités.");
    const propre = normaliserActivite({ ...a, auteur: moi.nom }, a.id);
    if (!propre) throw new Error("Activité incomplète : vérifiez le titre, le niveau et le contenu.");
    const { id: _id, ...contenu } = propre;
    const res = estPerso(a.id)
      ? await this.client.from("activites_perso").update({ contenu }).eq("id", a.id.slice(PREFIXE_PERSO.length)).select("id").single()
      : await this.client.from("activites_perso").insert({ contenu }).select("id").single();
    if (res.error) throw new Error(abonnementValide(moi) ? "Activité non enregistrée : réessayez dans un instant." : "Votre accès doit être actif pour créer ou modifier une activité.");
    this.notifier(); // sans attendre le temps réel : la liste des activités se recharge tout de suite
    return { ...propre, id: PREFIXE_PERSO + (res.data as Ligne).id };
  }

  async supprimerActivitePerso(id: string) {
    ok(await this.client.from("activites_perso").delete().eq("id", id.slice(PREFIXE_PERSO.length)));
    this.notifier();
  }

  async groupes() {
    const moi = await this.profilCourant();
    if (!moi || moi.role !== "professeur") return [];
    return (ok(await this.client.from("groupes").select("*").order("nom")) as Ligne[]).map(groupe);
  }

  async enregistrerGroupe(g: { id?: string; nom: string; eleves: string[] }) {
    const nom = nomGroupe(g.nom);
    const eleves = [...new Set(g.eleves)].slice(0, 300);
    const res = g.id
      ? await this.client.from("groupes").update({ nom, eleves }).eq("id", g.id).select("*").single()
      : await this.client.from("groupes").insert({ nom, eleves }).select("*").single();
    if (res.error) throw new Error(res.error.code === "23505" ? MSG_GROUPE_DOUBLON : "Groupe non enregistré : 50 groupes au plus par professeur.");
    this.notifier();
    return groupe(res.data as Ligne);
  }

  async supprimerGroupe(id: string) {
    ok(await this.client.from("groupes").delete().eq("id", id));
    this.notifier();
  }
}
