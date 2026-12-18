// Modèle de données commun au mode démo (localStorage) et à Supabase.

export type Role = "eleve" | "professeur";
export type Niveau = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export const NIVEAUX: Niveau[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

/** Compétences évaluées. CO/CE/PE/PO = les quatre compétences ; LS = lexique et structures. */
export type Competence = "CO" | "CE" | "PE" | "PO" | "LS";
export const COMPETENCES: Record<Competence, string> = {
  CO: "Compréhension de l’oral",
  CE: "Compréhension des écrits",
  PE: "Production écrite",
  PO: "Production orale",
  LS: "Lexique et structures",
};

export type ExamId = "delf" | "dalf" | "tcf" | "tcfq" | "tef" | "evalang" | "ccip" | "voltaire";
export type LangueIA = "fr" | "es" | "en" | "pt";

export type Abonnement = "essai" | "actif" | "expire";

export interface Profil {
  id: string;
  email: string;
  nom: string;
  role: Role;
  langueIA: LangueIA;
  niveauVise?: Niveau;
  examenVise?: ExamId;
  /** Date prévue de l’examen (AAAA-MM-JJ). */
  dateExamen?: string;
  abonnement: Abonnement;
  /** Date ISO de fin de l’essai ou de la période payée. */
  abonnementFin: string;
  /** Compte de l’éditeur de Tremplin : accès à l’espace éditeur (codes, statistiques). */
  editeur?: boolean;
}

/** Code d’activation, vu depuis l’espace éditeur. */
export interface CodeActivation {
  code: string;
  jours: number;
  role?: Role;
  lot?: string;
  creeLe: string;
  expireLe?: string;
  utiliseLe?: string;
  utiliseParEmail?: string;
}

export interface StatsEditeur {
  eleves: number;
  professeurs: number;
  accesActifs: number;
  essaisEnCours: number;
  liensActifs: number;
  codesLibres: number;
  codesUtilises: number;
  activites30j: number;
  appelsIaMois: number;
}

export type StatutLien = "en_attente" | "actif" | "refuse";

export interface Lien {
  id: string;
  professeurId?: string;
  eleveId?: string;
  /** Adresse de la personne invitée (avant qu’elle ait un compte). */
  emailInvite: string;
  initiateurId: string;
  statut: StatutLien;
  creeLe: string;
  /** Renseignés pour l’affichage. */
  professeurNom?: string;
  eleveNom?: string;
  professeurEmail?: string;
  eleveEmail?: string;
  /** Lien accepté mais inopérant : l’accès de l’une des deux personnes a expiré. */
  suspendu?: boolean;
  /** Invitation reçue par une personne dont le compte a le même rôle que l’expéditeur : elle ne peut pas être acceptée. */
  incompatible?: boolean;
  /** Objectif de l’élève, visible par son professeur. */
  eleveObjectif?: { examen?: ExamId; niveau?: Niveau; dateExamen?: string };
}

export interface CorrectionIA {
  niveauEstime: string;
  note: number; // sur 20
  criteres: { nom: string; points: number; max: number; commentaire: string }[];
  erreurs: { extrait: string; correction: string; explication: string }[];
  pointsForts: string[];
  conseils: string[];
}

/** Un mot des cartes de mémorisation déjà vu : sa boîte (1 à 5), le jour où il revient, et combien de fois il a été « à revoir ». */
export interface EtatCarte {
  boite: number;
  revoir: string;
  echecs?: number;
}
export type EtatCartes = Record<string, EtatCarte>;
/** Progression des cartes d’un élève pour un thème, enregistrée sur son compte. */
export interface ProgressionCartes {
  theme: string;
  etat: EtatCartes;
  majLe: string;
}

/** Niveau de maîtrise d’un critère : 0 insuffisante, 1 fragile, 2 satisfaisante, 3 très bonne. */
export type NiveauMaitrise = 0 | 1 | 2 | 3;
export interface CritereEvalue {
  critere: string;
  niveau: NiveauMaitrise;
}

export interface Tentative {
  id: string;
  eleveId: string;
  activiteId: string;
  titre: string;
  niveau: Niveau;
  competence: Competence;
  examens: ExamId[];
  score: number;
  max: number;
  /** Réponses de l’élève, pour que le professeur voie le détail. */
  reponses?: Record<string, string>;
  /** Texte produit : production écrite, ou transcription d’une prise de parole. */
  production?: string;
  /** Chemin de l’enregistrement audio joint par l’élève (prise de parole). */
  enregistrement?: string;
  correction?: CorrectionIA;
  commentaireProf?: string;
  noteProf?: number;
  /** Grille remplie par le professeur : un niveau de maîtrise par critère. */
  grilleProf?: CritereEvalue[];
  devoirId?: string;
  faiteLe: string;
}

export interface Devoir {
  id: string;
  professeurId: string;
  eleveId: string;
  activiteId: string;
  consigne?: string;
  echeance?: string;
  statut: "a_faire" | "fait";
  creeLe: string;
}

/** Groupe d’élèves (classe) : privé, visible du seul professeur. */
export interface Groupe {
  id: string;
  nom: string;
  eleves: string[];
  creeLe: string;
}

export interface Message {
  id: string;
  deId: string;
  aId: string;
  texte: string;
  envoyeLe: string;
  lu: boolean;
}

/** Tâche d’un plan ; `ref` renvoie à un contenu de l’application : « fiche:id », « theme:id », « activite:id » ou « examen-blanc:id ». */
export interface TachePlan {
  texte: string;
  ref?: string;
}

export interface PlanStructure {
  diagnostic: string;
  priorites: { competence: Competence; constat: string; objectif: string }[];
  etapes: { titre: string; taches: TachePlan[] }[];
  indicateurs: string[];
  /** « local » : calculé par l’application ; « ia » : rédigé par l’IA. */
  source: "local" | "ia";
}

export interface PlanIA {
  eleveId: string;
  /** Version texte (toujours présente, pour l’affichage de secours). */
  texte: string;
  contenu?: PlanStructure;
  creeLe: string;
}
