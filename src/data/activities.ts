import type { Competence, ExamId, Niveau } from "../lib/types";
import { ACTIVITES_EB } from "./examensBlancs.ts";
import { ACTIVITES_SUP } from "./activites2.ts";
import { ACTIVITES_A1_PLUS, ACTIVITES_A2_PLUS, ACTIVITES_B1_PLUS, ACTIVITES_B2_PLUS, ACTIVITES_C1_PLUS, ACTIVITES_C2_PLUS } from "./activites3.ts";
import { LANGUE_A1, LANGUE_A2, LANGUE_B1, LANGUE_B2, LANGUE_C1, LANGUE_C2, ACTIVITES_THEMES_PLUS, ACTIVITES_TEF, ACTIVITES_DFP, ACTIVITES_DFP_B2, ACTIVITES_DFP_A2_C1, ACTIVITES_TCF } from "./activites4.ts";
import { activitesLexique } from "./themes.ts";
import { ACTIVITES_PROGRAMME } from "./activites5.ts";

export interface ItemQCM {
  q: string;
  options: string[];
  /** Index de la bonne réponse dans `options` (les options sont mélangées à l’affichage). */
  bonne: number;
  explication: string;
}

export interface PhraseATrou {
  /** Le trou est noté ___ (une seule fois par phrase). */
  texte: string;
  reponses: string[];
  explication: string;
}

interface Base {
  id: string;
  titre: string;
  niveau: Niveau;
  competence: Competence;
  examens: ExamId[];
  theme: string;
  duree: number; // minutes
  consigne: string;
  /** Nom du professeur, pour les activités qu’il a créées lui-même. */
  auteur?: string;
}

export type Activite =
  | (Base & {
      type: "qcm";
      support?: { nature: "texte" | "audio"; titre: string; contenu: string; ecoutesMax?: number; fichierAudio?: string };
      items: ItemQCM[];
    })
  | (Base & { type: "trous"; phrases: PhraseATrou[] })
  | (Base & {
      type: "production";
      motsMin: number;
      motsMax?: number;
      documents?: { titre: string; texte: string }[];
      grille: string[];
      /** DELF A1, exercice 1 : rubriques du formulaire à compléter, une par critère du barème. */
      rubriques?: string[];
    })
  | (Base & {
      type: "oral";
      preparation: number;
      parole: number;
      points: string[];
      aide: string[];
      documents?: { titre: string; texte: string }[];
      support?: { nature: "audio"; titre: string; contenu: string; ecoutesMax?: number; fichierAudio?: string };
    });

const ACTIVITES_BASE: Activite[] = [
  // ─────────────────────────── A1 ───────────────────────────
  {
    id: "a1-ls-etre-avoir",
    type: "trous",
    titre: "Être ou avoir ?",
    niveau: "A1",
    competence: "LS",
    examens: ["delf", "tcf", "evalang"],
    theme: "Identité et présentation",
    duree: 5,
    consigne: "Complétez avec être, avoir ou s’appeler au présent.",
    phrases: [
      { texte: "Bonjour, je ___ Ana.", reponses: ["m’appelle", "suis"], explication: "« Je m’appelle Ana » ou « Je suis Ana » : les deux sont corrects pour dire son nom." },
      { texte: "J’___ 32 ans.", reponses: ["ai"], explication: "L’âge se dit avec avoir : j’ai 32 ans." },
      { texte: "Nous ___ mexicains.", reponses: ["sommes"], explication: "Nationalité : être. Nous sommes." },
      { texte: "Elles ___ deux enfants.", reponses: ["ont"], explication: "Avoir à la 3e personne du pluriel : elles ont." },
      { texte: "Vous ___ professeur ?", reponses: ["êtes"], explication: "Profession : être, sans article. Vous êtes." },
    ],
  },
  {
    id: "a1-ls-articles",
    type: "qcm",
    titre: "Choisir le bon article",
    niveau: "A1",
    competence: "LS",
    examens: ["delf", "tcf", "evalang"],
    theme: "Courses et achats",
    duree: 5,
    consigne: "Choisissez l’article correct.",
    items: [
      { q: "J’aime beaucoup ___ chocolat.", options: ["le", "un", "du"], bonne: 0, explication: "Après aimer (goût général), on emploie l’article défini." },
      { q: "Il y a ___ pharmacie près de la gare.", options: ["une", "la", "de"], bonne: 0, explication: "On présente une chose nouvelle : article indéfini." },
      { q: "Je n’ai pas ___ voiture.", options: ["de", "une", "la"], bonne: 0, explication: "Après la négation, un/une/des devient de." },
      { q: "___ hôtel est fermé le lundi.", options: ["L’", "Le", "La"], bonne: 0, explication: "Le devient l’ devant un h muet : l’hôtel." },
      { q: "Elle achète ___ pommes au marché.", options: ["des", "les", "de la"], bonne: 0, explication: "Quantité non précisée au pluriel : des." },
    ],
  },
  {
    id: "a1-ce-message",
    type: "qcm",
    titre: "Un message de Julie",
    niveau: "A1",
    competence: "CE",
    examens: ["delf", "evalang"],
    theme: "Loisirs",
    duree: 6,
    consigne: "Lisez le message et répondez aux questions.",
    support: {
      nature: "texte",
      titre: "Message",
      contenu:
        "Salut Marco !\nSamedi, c’est mon anniversaire. Je fais une fête chez moi, 12 rue des Lilas, à 19 heures. Apporte un dessert, s’il te plaît : moi, je prépare les pizzas. Réponds-moi avant jeudi !\nBises,\nJulie",
    },
    items: [
      { q: "Pourquoi Julie écrit-elle à Marco ?", options: ["Pour l’inviter à une fête", "Pour lui demander une pizza", "Pour annuler un rendez-vous"], bonne: 0, explication: "« Je fais une fête chez moi » : c’est une invitation." },
      { q: "Quand a lieu la fête ?", options: ["Samedi à 19 heures", "Jeudi à 19 heures", "Samedi à 12 heures"], bonne: 0, explication: "« Samedi… à 19 heures » ; 12 est le numéro de la rue." },
      { q: "Qu’est-ce que Marco doit apporter ?", options: ["Un dessert", "Des pizzas", "Des boissons"], bonne: 0, explication: "« Apporte un dessert » ; Julie prépare les pizzas." },
      { q: "Marco doit répondre…", options: ["avant jeudi", "samedi", "après la fête"], bonne: 0, explication: "« Réponds-moi avant jeudi »." },
    ],
  },
  {
    id: "a1-co-gare",
    type: "qcm",
    titre: "Annonce à la gare",
    niveau: "A1",
    competence: "CO",
    examens: ["delf", "tcf", "evalang"],
    theme: "Ville et transports",
    duree: 5,
    consigne: "Écoutez l’annonce (deux écoutes) et répondez.",
    support: {
      nature: "audio",
      titre: "Annonce",
      ecoutesMax: 2,
      contenu:
        "Mesdames et messieurs, le train numéro 6 4 2 1 à destination de Lyon partira avec un retard de vingt minutes. Départ prévu à dix heures quarante-cinq, voie 3. Merci de votre compréhension.",
    },
    items: [
      { q: "Le train va à…", options: ["Lyon", "Lille", "Nice"], bonne: 0, explication: "« à destination de Lyon »." },
      { q: "Le train a un retard de…", options: ["20 minutes", "10 minutes", "45 minutes"], bonne: 0, explication: "« un retard de vingt minutes »." },
      { q: "Le train part de quelle voie ?", options: ["Voie 3", "Voie 6", "Voie 4"], bonne: 0, explication: "« voie 3 »." },
    ],
  },
  {
    id: "a1-pe-carte",
    type: "production",
    titre: "Carte postale de vacances",
    niveau: "A1",
    competence: "PE",
    examens: ["delf"],
    theme: "Voyages",
    duree: 20,
    consigne: "Vous êtes en vacances. Vous écrivez une carte postale à un ami : vous dites où vous êtes, avec qui, le temps qu’il fait et ce que vous faites (40 à 50 mots).",
    motsMin: 40,
    motsMax: 60,
    grille: ["Formule d’ouverture et de fin (Cher…, Bises…)", "Lieu, compagnons, météo, activités", "Phrases simples correctes au présent"],
  },
  {
    id: "a1-po-presentation",
    type: "oral",
    titre: "Entretien dirigé : se présenter",
    niveau: "A1",
    competence: "PO",
    examens: ["delf"],
    theme: "Identité et présentation",
    duree: 5,
    consigne: "L’examinateur vous pose des questions sur vous. Parlez pendant environ 1 minute 30, à voix haute.",
    preparation: 0,
    parole: 2,
    points: ["J’ai dit mon nom et mon âge", "J’ai dit ma nationalité et ma ville", "J’ai parlé de ma profession ou de mes études", "J’ai parlé de ma famille", "J’ai parlé de mes loisirs (j’aime…)"],
    aide: ["Je m’appelle… J’ai… ans.", "Je suis… (nationalité). J’habite à…", "Je suis étudiant(e) / Je travaille comme…", "J’ai un frère et une sœur.", "J’aime le football et la musique."],
  },

  // ─────────────────────────── A2 ───────────────────────────
  {
    id: "a2-ls-passe-compose",
    type: "trous",
    titre: "Passé composé : avoir ou être",
    niveau: "A2",
    competence: "LS",
    examens: ["delf", "tcf", "tef", "evalang"],
    theme: "Voyages et vacances",
    duree: 7,
    consigne: "Conjuguez le verbe entre parenthèses au passé composé.",
    phrases: [
      { texte: "Hier, nous (aller) ___ au marché.", reponses: ["sommes allés", "sommes allées"], explication: "Aller → être ; accord avec nous." },
      { texte: "Marie (prendre) ___ le bus à 8 heures.", reponses: ["a pris"], explication: "Prendre → avoir ; participe passé pris." },
      { texte: "Mes cousines (arriver) ___ dimanche.", reponses: ["sont arrivées"], explication: "Arriver → être ; accord féminin pluriel." },
      { texte: "Tu (voir) ___ le nouveau film au cinéma du quartier ?", reponses: ["as vu"], explication: "Voir → avoir ; participe passé vu." },
      { texte: "Elle (se lever) ___ très tôt.", reponses: ["s’est levée"], explication: "Verbe pronominal → être ; accord avec elle." },
      { texte: "Ils (ne pas faire) ___ leurs devoirs.", reponses: ["n’ont pas fait"], explication: "Faire → avoir. Au passé composé, la négation entoure l’auxiliaire : ils n’ont pas fait." },
    ],
  },
  {
    id: "a2-ls-comparatif",
    type: "qcm",
    titre: "Comparer deux villes",
    niveau: "A2",
    competence: "LS",
    examens: ["delf", "tcf", "evalang"],
    theme: "Ville et campagne",
    duree: 5,
    consigne: "Choisissez la forme correcte.",
    items: [
      { q: "À la campagne, l’air est ___ pur qu’en ville.", options: ["plus", "plus de", "autant"], bonne: 0, explication: "Devant un adjectif (pur) : plus… que." },
      { q: "Il y a ___ voitures à Paris qu’à Rennes.", options: ["plus de", "plus", "aussi"], bonne: 0, explication: "Devant un nom : plus de." },
      { q: "Ce café est ___ que celui de la gare.", options: ["meilleur", "plus bon", "mieux"], bonne: 0, explication: "Bon → meilleur." },
      { q: "Elle parle français ___ que son frère.", options: ["mieux", "meilleur", "plus bien"], bonne: 0, explication: "Bien (adverbe) → mieux." },
      { q: "J’ai ___ de travail que l’année dernière.", options: ["autant", "aussi", "aussi de"], bonne: 0, explication: "Égalité devant un nom : autant de." },
    ],
  },
  {
    id: "a2-ce-logement",
    type: "qcm",
    titre: "Petites annonces de logement",
    niveau: "A2",
    competence: "CE",
    examens: ["delf", "tcfq", "tef", "evalang"],
    theme: "Logement",
    duree: 8,
    consigne: "Lisez l’annonce et répondez.",
    support: {
      nature: "texte",
      titre: "À louer",
      contenu:
        "Appartement 2 pièces, 45 m², 3e étage avec ascenseur, quartier calme près du parc. Cuisine équipée, balcon. Loyer : 780 € par mois, charges comprises. Libre le 1er septembre. Animaux non acceptés. Visites le samedi matin. Contact : M. Durand, 06 12 34 56 78.",
    },
    items: [
      { q: "Combien de pièces a l’appartement ?", options: ["Deux", "Trois", "Quatre"], bonne: 0, explication: "« 2 pièces »." },
      { q: "Le loyer de 780 €…", options: ["comprend les charges", "ne comprend pas les charges", "est à payer chaque semaine"], bonne: 0, explication: "« charges comprises »." },
      { q: "Vous avez un chat. Cet appartement…", options: ["ne vous convient pas", "vous convient", "accepte les chats seulement"], bonne: 0, explication: "« Animaux non acceptés »." },
      { q: "On peut visiter l’appartement…", options: ["le samedi matin", "le 1er septembre", "tous les jours"], bonne: 0, explication: "« Visites le samedi matin »." },
    ],
  },
  {
    id: "a2-co-repondeur",
    type: "qcm",
    titre: "Message sur le répondeur",
    niveau: "A2",
    competence: "CO",
    examens: ["delf", "tcf", "tef", "evalang"],
    theme: "Santé",
    duree: 5,
    consigne: "Écoutez le message (deux écoutes) et répondez.",
    support: {
      nature: "audio",
      titre: "Message du cabinet médical",
      ecoutesMax: 2,
      contenu:
        "Bonjour, ici le cabinet du docteur Martin. Votre rendez-vous de mardi à quinze heures est annulé, car le docteur est malade. Nous vous proposons jeudi à dix heures. Si cet horaire ne vous convient pas, rappelez-nous au 01 45 67 89 00. Merci et bonne journée.",
    },
    items: [
      { q: "Pourquoi le rendez-vous est-il annulé ?", options: ["Le docteur est malade", "Le cabinet est fermé pour travaux", "Le patient a oublié"], bonne: 0, explication: "« car le docteur est malade »." },
      { q: "Quel nouveau rendez-vous propose-t-on ?", options: ["Jeudi à 10 h", "Mardi à 15 h", "Jeudi à 15 h"], bonne: 0, explication: "« jeudi à dix heures »." },
      { q: "Que faut-il faire si l’horaire ne convient pas ?", options: ["Rappeler le cabinet", "Envoyer un courriel", "Venir mardi"], bonne: 0, explication: "« rappelez-nous »." },
    ],
  },
  {
    id: "a2-pe-message-vacances",
    type: "production",
    titre: "Raconter un week-end",
    niveau: "A2",
    competence: "PE",
    examens: ["delf"],
    theme: "Loisirs",
    duree: 25,
    consigne: "Vous avez passé un week-end dans une ville que vous ne connaissiez pas. Vous écrivez un courriel à un ami pour raconter ce que vous avez fait et donner vos impressions (60 à 80 mots).",
    motsMin: 60,
    motsMax: 90,
    grille: ["Courriel : formule d’appel et de fin", "Récit au passé composé (avoir / être)", "Impressions (c’était…, j’ai adoré…)", "Connecteurs simples : d’abord, ensuite, enfin"],
  },
  {
    id: "a2-po-reservation",
    type: "oral",
    titre: "Exercice en interaction : réserver une table",
    niveau: "A2",
    competence: "PO",
    examens: ["delf"],
    theme: "Restaurant",
    duree: 6,
    consigne: "Vous téléphonez à un restaurant pour réserver une table pour un anniversaire. Jouez la scène à voix haute (l’examinateur est le serveur).",
    preparation: 2,
    parole: 3,
    points: ["J’ai salué et me suis présenté(e)", "J’ai donné la date, l’heure et le nombre de personnes", "J’ai posé au moins deux questions (menu, prix, gâteau…)", "J’ai confirmé et remercié"],
    aide: ["Bonjour, je voudrais réserver une table pour…", "Est-ce que vous avez un menu végétarien ?", "C’est combien par personne ?", "Parfait, je confirme. Merci beaucoup !"],
  },

  // ─────────────────────────── B1 ───────────────────────────
  {
    id: "b1-ls-imparfait-pc",
    type: "trous",
    titre: "Raconter au passé",
    niveau: "B1",
    competence: "LS",
    examens: ["delf", "tcf", "tef", "evalang"],
    theme: "Souvenirs",
    duree: 8,
    consigne: "Mettez le verbe à l’imparfait ou au passé composé.",
    phrases: [
      { texte: "Quand j’(être) ___ enfant, j’habitais à la campagne.", reponses: ["étais"], explication: "État dans le passé : imparfait." },
      { texte: "Ce jour-là, il (pleuvoir) ___ depuis le matin.", reponses: ["pleuvait"], explication: "Décor, circonstance : imparfait." },
      { texte: "Je lisais tranquillement quand le téléphone (sonner) ___.", reponses: ["a sonné"], explication: "Action ponctuelle qui interrompt : passé composé." },
      { texte: "Tous les dimanches, nous (déjeuner) ___ chez mes grands-parents.", reponses: ["déjeunions"], explication: "Habitude : imparfait." },
      { texte: "Soudain, elle (comprendre) ___ la vérité.", reponses: ["a compris"], explication: "« Soudain » introduit un événement : passé composé." },
    ],
  },
  {
    id: "b1-ce-teletravail",
    type: "qcm",
    titre: "Le télétravail, une liberté sous conditions",
    niveau: "B1",
    competence: "CE",
    examens: ["delf", "tcf", "tcfq", "tef", "evalang"],
    theme: "Travail",
    duree: 12,
    consigne: "Lisez l’article et répondez aux questions.",
    support: {
      nature: "texte",
      titre: "Le télétravail, une liberté sous conditions",
      contenu:
        "Depuis quelques années, de nombreux salariés travaillent de chez eux un ou plusieurs jours par semaine. Pour Clara, comptable dans une entreprise de Nantes, c’est « une petite révolution » : elle gagne une heure et demie de transport chaque jour et dit mieux se concentrer.\n\nPourtant, tout n’est pas parfait. Karim, développeur, avoue se sentir parfois isolé : « Les pauses café avec les collègues me manquent. On échange moins d’idées. » Les psychologues du travail confirment ce risque et recommandent de garder au moins deux jours par semaine au bureau.\n\nAutre difficulté : séparer vie professionnelle et vie privée. Sans horaires fixes, certains répondent à leurs courriels tard le soir. Plusieurs entreprises ont donc adopté une charte qui garantit un « droit à la déconnexion » après 19 heures.",
    },
    items: [
      { q: "Pour Clara, le principal avantage du télétravail est…", options: ["le temps gagné sur les transports", "un salaire plus élevé", "des horaires plus courts"], bonne: 0, explication: "Elle « gagne une heure et demie de transport chaque jour »." },
      { q: "Karim regrette surtout…", options: ["les échanges informels avec ses collègues", "son ordinateur de bureau", "le calme du bureau"], bonne: 0, explication: "« Les pauses café avec les collègues me manquent »." },
      { q: "Que recommandent les psychologues du travail ?", options: ["Garder au moins deux jours au bureau", "Arrêter complètement le télétravail", "Travailler uniquement le soir"], bonne: 0, explication: "« garder au moins deux jours par semaine au bureau »." },
      { q: "Le « droit à la déconnexion » permet…", options: ["de ne pas répondre aux courriels après 19 heures", "de travailler sans ordinateur", "de choisir son lieu de travail"], bonne: 0, explication: "La charte le garantit « après 19 heures »." },
      { q: "Quel est le ton général de l’article ?", options: ["Nuancé : il présente avantages et limites", "Très critique envers le télétravail", "Publicitaire"], bonne: 0, explication: "Le connecteur « Pourtant » introduit les limites après les avantages." },
    ],
  },
  {
    id: "b1-co-radio",
    type: "qcm",
    titre: "Chronique radio : le bénévolat",
    niveau: "B1",
    competence: "CO",
    examens: ["delf", "tcf", "tef", "evalang"],
    theme: "Engagement",
    duree: 8,
    consigne: "Écoutez la chronique (deux écoutes) et répondez.",
    support: {
      nature: "audio",
      titre: "Chronique",
      ecoutesMax: 2,
      contenu:
        "Bonjour à tous. Aujourd’hui, parlons du bénévolat. En France, environ un adulte sur quatre donne de son temps à une association. Les jeunes sont de plus en plus nombreux : ils cherchent une expérience utile, mais aussi des compétences à valoriser sur leur CV. Prenez Léa, vingt-deux ans : chaque mercredi, elle aide des enfants à faire leurs devoirs. Elle explique que cette activité lui a donné confiance en elle et l’a aidée à choisir son futur métier : institutrice. Les associations, elles, manquent surtout de bénévoles réguliers, présents toute l’année et pas seulement pendant les fêtes.",
    },
    items: [
      { q: "Selon la chronique, en France, environ…", options: ["un adulte sur quatre fait du bénévolat", "un jeune sur deux fait du bénévolat", "un adulte sur dix fait du bénévolat"], bonne: 0, explication: "« environ un adulte sur quatre »." },
      { q: "Les jeunes bénévoles cherchent notamment…", options: ["des compétences utiles pour leur CV", "un salaire", "des voyages gratuits"], bonne: 0, explication: "« des compétences à valoriser sur leur CV »." },
      { q: "Qu’est-ce que le bénévolat a apporté à Léa ?", options: ["De la confiance et une idée de métier", "Un emploi dans l’association", "Des amis à l’étranger"], bonne: 0, explication: "Confiance en elle et choix du métier d’institutrice." },
      { q: "De quoi les associations manquent-elles surtout ?", options: ["De bénévoles réguliers", "D’argent pour les fêtes", "De locaux"], bonne: 0, explication: "« des bénévoles réguliers, présents toute l’année »." },
    ],
  },
  {
    id: "b1-pe-forum",
    type: "production",
    titre: "Forum : une ville sans voitures le week-end ?",
    niveau: "B1",
    competence: "PE",
    examens: ["delf"],
    theme: "Ville et environnement",
    duree: 45,
    consigne: "Sur le forum de votre ville, on débat d’un projet : interdire les voitures dans le centre le week-end. Vous donnez votre avis en présentant les avantages et les inconvénients du projet, avec des exemples (160 mots minimum).",
    motsMin: 160,
    motsMax: 220,
    grille: ["Respect de la consigne et du genre (message de forum)", "Opinion claire et justifiée", "Arguments illustrés d’exemples", "Connecteurs et paragraphes", "Lexique et grammaire de niveau B1"],
  },
  {
    id: "b1-pe-souvenir",
    type: "production",
    titre: "Raconter un souvenir marquant",
    niveau: "B1",
    competence: "PE",
    examens: ["delf"],
    theme: "Souvenirs",
    duree: 40,
    consigne: "Un magazine publie des témoignages : « Le jour où j’ai pris une grande décision ». Racontez ce moment, ce que vous avez ressenti et ce que cette décision a changé dans votre vie (160 mots minimum).",
    motsMin: 160,
    motsMax: 220,
    grille: ["Récit cohérent au passé (imparfait / passé composé)", "Expression des sentiments", "Conséquences sur le présent", "Organisation chronologique claire"],
  },
  {
    id: "b1-po-point-de-vue",
    type: "oral",
    titre: "Expression d’un point de vue : les réseaux sociaux",
    niveau: "B1",
    competence: "PO",
    examens: ["delf"],
    theme: "Médias et réseaux sociaux",
    duree: 15,
    consigne: "Document déclencheur : « Les adolescents passent en moyenne plus de trois heures par jour sur les réseaux sociaux. » Dégagez le thème, puis présentez votre opinion de façon structurée pendant 3 minutes environ.",
    preparation: 10,
    parole: 4,
    points: ["J’ai présenté le thème du document", "J’ai annoncé mon opinion clairement", "J’ai donné au moins deux arguments", "J’ai illustré par un exemple personnel ou concret", "J’ai conclu"],
    aide: ["Ce document traite de…", "À mon avis, …", "D’une part… d’autre part…", "Par exemple, dans mon pays…", "Pour conclure, …"],
  },
  {
    id: "tcf-pe-tache3",
    type: "production",
    titre: "TCF — tâche 3 : deux points de vue",
    niveau: "B1",
    competence: "PE",
    examens: ["tcf", "tcfq"],
    theme: "Éducation",
    duree: 30,
    consigne: "Lisez les deux opinions, résumez-les brièvement, puis donnez votre point de vue en justifiant (120 à 180 mots).",
    motsMin: 120,
    motsMax: 180,
    documents: [
      { titre: "Opinion 1 — Sophie, enseignante", texte: "Le téléphone portable n’a pas sa place en classe : il distrait les élèves et favorise la triche. L’interdire, c’est protéger leur concentration." },
      { titre: "Opinion 2 — Malik, parent d’élève", texte: "Bien utilisé, le téléphone est un outil pédagogique : dictionnaire, recherches, applications. Mieux vaut apprendre aux jeunes à s’en servir que l’interdire." },
    ],
    grille: ["Reformulation neutre des deux opinions", "Prise de position argumentée", "Respect de la fourchette 120-180 mots", "Connecteurs d’opposition et de conséquence"],
  },
  {
    id: "tef-po-convaincre",
    type: "oral",
    titre: "TEF — section B : convaincre un ami",
    niveau: "B1",
    competence: "PO",
    examens: ["tef"],
    theme: "Loisirs",
    duree: 12,
    consigne: "Vous avez vu une annonce pour un stage de cuisine d’une semaine. Convainquez un ami de s’inscrire avec vous. Imaginez ses objections (prix, temps, intérêt) et répondez-y à voix haute pendant 10 minutes, comme dans la section B de l’épreuve.",
    preparation: 0,
    parole: 10,
    points: ["J’ai présenté l’offre clairement", "J’ai donné au moins trois arguments adaptés à l’ami", "J’ai répondu à chaque objection", "Je n’ai pas abandonné face aux objections", "Ton naturel et amical (tutoiement)"],
    aide: ["Écoute, j’ai vu une annonce géniale…", "Je sais que tu adores…", "Je comprends, mais justement…", "Et si on partageait les frais ?"],
  },

  // ─────────────────────────── B2 ───────────────────────────
  {
    id: "b2-ls-subjonctif",
    type: "qcm",
    titre: "Subjonctif ou indicatif ?",
    niveau: "B2",
    competence: "LS",
    examens: ["delf", "tcf", "tef", "evalang"],
    theme: "Société",
    duree: 8,
    consigne: "Choisissez la forme correcte.",
    items: [
      { q: "Il est indispensable que chaque citoyen ___ informé.", options: ["soit", "est", "sera"], bonne: 0, explication: "Jugement de nécessité → subjonctif." },
      { q: "Je pense que cette réforme ___ utile.", options: ["sera", "soit", "fût"], bonne: 0, explication: "Penser à la forme affirmative → indicatif." },
      { q: "Bien qu’il ___ tard, nous continuons la réunion.", options: ["soit", "est", "était"], bonne: 0, explication: "Bien que → subjonctif." },
      { q: "Il est probable que les prix ___ encore l’an prochain.", options: ["augmenteront", "aient augmenté", "augmentassent"], bonne: 0, explication: "Il est probable que → indicatif (ici le futur). À l’inverse, « il est possible que » appelle le subjonctif." },
      { q: "Je ne crois pas qu’elle ___ raison.", options: ["ait", "a", "aura"], bonne: 0, explication: "Croire à la forme négative → subjonctif." },
      { q: "Après que les invités ___ partis, nous rangerons la salle.", options: ["seront", "soient", "sont"], bonne: 0, explication: "Après que → indicatif dans la langue soignée ; l’action antérieure à un futur se met au futur antérieur." },
    ],
  },
  {
    id: "b2-ce-ia-emploi",
    type: "qcm",
    titre: "L’IA va-t-elle remplacer les travailleurs ?",
    niveau: "B2",
    competence: "CE",
    examens: ["delf", "tcf", "tef", "evalang"],
    theme: "Intelligence artificielle et emploi",
    duree: 15,
    consigne: "Lisez le texte et répondez aux questions.",
    support: {
      nature: "texte",
      titre: "L’intelligence artificielle, menace ou alliée ?",
      contenu:
        "À chaque révolution technologique, la même inquiétude ressurgit : les machines vont-elles nous voler notre travail ? L’intelligence artificielle ne fait pas exception. Certes, des tâches répétitives de bureau, comme la saisie de données ou la rédaction de courriers types, sont déjà largement automatisées. Mais réduire le débat à une opposition entre l’humain et la machine serait une erreur.\n\nLes économistes rappellent que l’automatisation transforme les métiers plus souvent qu’elle ne les supprime. Le comptable d’aujourd’hui passe moins de temps sur les calculs et davantage sur le conseil. Encore faut-il que les salariés soient formés : sans politique ambitieuse de formation continue, la transition risque de creuser les inégalités entre ceux qui maîtrisent ces outils et les autres.\n\nLa question n’est donc pas tant de savoir si l’IA va remplacer les travailleurs que de décider collectivement comment elle sera utilisée, et au profit de qui.",
    },
    items: [
      { q: "Selon l’auteur, l’inquiétude face à l’IA…", options: ["n’est pas nouvelle", "est apparue avec Internet", "est sans fondement"], bonne: 0, explication: "« À chaque révolution technologique, la même inquiétude ressurgit »." },
      { q: "Le mot « Certes » (1er paragraphe) introduit…", options: ["une concession", "une conclusion", "un exemple contraire à la thèse"], bonne: 0, explication: "L’auteur admet un fait (l’automatisation de tâches) avant de nuancer (« Mais… »)." },
      { q: "D’après les économistes cités, l’automatisation…", options: ["transforme surtout les métiers", "supprime la majorité des métiers", "n’a aucun effet sur l’emploi"], bonne: 0, explication: "« transforme les métiers plus souvent qu’elle ne les supprime »." },
      { q: "Quelle condition l’auteur pose-t-il pour une transition juste ?", options: ["La formation continue des salariés", "L’interdiction de l’IA dans les bureaux", "La baisse des salaires"], bonne: 0, explication: "« Encore faut-il que les salariés soient formés »." },
      { q: "La conclusion de l’auteur est que…", options: ["l’usage de l’IA est un choix collectif", "l’IA remplacera inévitablement les travailleurs", "il faut arrêter la recherche"], bonne: 0, explication: "« décider collectivement comment elle sera utilisée »." },
    ],
  },
  {
    id: "b2-co-debat",
    type: "qcm",
    titre: "Débat : le tourisme de masse",
    niveau: "B2",
    competence: "CO",
    examens: ["delf", "tcf", "tef", "evalang"],
    theme: "Tourisme",
    duree: 10,
    consigne: "Écoutez l’extrait (deux écoutes) et répondez.",
    support: {
      nature: "audio",
      titre: "Extrait de débat",
      ecoutesMax: 2,
      contenu:
        "Journaliste : Faut-il limiter le nombre de touristes dans les villes les plus visitées ? Madame Roux, vous êtes adjointe au maire d’une ville côtière.\nMadame Roux : Je ne suis pas favorable à des interdictions, mais nous devons réguler. L’été, notre population est multipliée par cinq ; les loyers explosent et les habitants partent. Nous avons donc limité les locations de courte durée.\nJournaliste : Monsieur Petit, vous représentez les professionnels du tourisme.\nMonsieur Petit : Je comprends ces difficultés, mais n’oublions pas que le tourisme fait vivre des milliers de familles. Plutôt que de limiter les visiteurs, il faut mieux les répartir dans l’année et sur le territoire.",
    },
    items: [
      { q: "Quelle est la position de Mme Roux ?", options: ["Réguler sans interdire", "Interdire les touristes l’été", "Ne rien changer"], bonne: 0, explication: "« Je ne suis pas favorable à des interdictions, mais nous devons réguler »." },
      { q: "Quel problème Mme Roux évoque-t-elle ?", options: ["La hausse des loyers qui fait partir les habitants", "Le manque d’hôtels", "La baisse du nombre de touristes"], bonne: 0, explication: "« les loyers explosent et les habitants partent »." },
      { q: "Quelle mesure sa ville a-t-elle prise ?", options: ["Limiter les locations de courte durée", "Créer une taxe sur les restaurants", "Fermer les plages"], bonne: 0, explication: "« Nous avons donc limité les locations de courte durée »." },
      { q: "Que propose M. Petit ?", options: ["Mieux répartir les touristes dans le temps et l’espace", "Augmenter le nombre de touristes l’été", "Interdire les locations"], bonne: 0, explication: "« mieux les répartir dans l’année et sur le territoire »." },
    ],
  },
  {
    id: "b2-pe-lettre-maire",
    type: "production",
    titre: "Lettre formelle au maire",
    niveau: "B2",
    competence: "PE",
    examens: ["delf"],
    theme: "Ville et environnement",
    duree: 60,
    consigne: "Votre mairie prévoit de remplacer un parc par un parking de 300 places. Vous écrivez au maire pour vous opposer au projet : vous exposez vos arguments, vous reconnaissez les besoins de stationnement et vous proposez une solution alternative (250 mots minimum).",
    motsMin: 250,
    motsMax: 320,
    grille: ["Codes de la lettre formelle (objet, formule d’appel, formule de politesse)", "Argumentation structurée et nuancée (concession)", "Proposition alternative concrète", "Registre soutenu", "Lexique et syntaxe de niveau B2"],
  },
  {
    id: "b2-po-expose",
    type: "oral",
    titre: "Exposé et débat : la semaine de quatre jours",
    niveau: "B2",
    competence: "PO",
    examens: ["delf"],
    theme: "Travail",
    duree: 30,
    consigne: "Document : « Plusieurs entreprises testent la semaine de quatre jours sans baisse de salaire. » Dégagez la problématique, présentez un exposé structuré (5 à 7 minutes), puis imaginez les objections de l’examinateur et répondez-y.",
    preparation: 30,
    parole: 10,
    points: ["J’ai présenté le document et formulé une problématique", "J’ai annoncé mon plan", "J’ai développé des arguments nuancés avec exemples", "J’ai conclu en répondant à la problématique", "J’ai défendu ma position face aux objections"],
    aide: ["Ce document soulève la question de savoir si…", "Dans un premier temps…, dans un second temps…", "Certes…, toutefois…", "En définitive, …"],
  },

  // ─────────────────────────── C1 ───────────────────────────
  {
    id: "c1-ls-nominalisation",
    type: "trous",
    titre: "Nominaliser",
    niveau: "C1",
    competence: "LS",
    examens: ["dalf", "tcf", "evalang"],
    theme: "Économie",
    duree: 8,
    consigne: "Écrivez le nom qui correspond au verbe ou à l’adjectif, précédé de son article.",
    phrases: [
      { texte: "Les loyers augmentent. → ___ des loyers", reponses: ["l’augmentation"], explication: "augmenter → l’augmentation (nom féminin)." },
      { texte: "L’usine ferme. → ___ de l’usine", reponses: ["la fermeture"], explication: "fermer → la fermeture (suffixe -ure)." },
      { texte: "Le projet est complexe. → ___ du projet", reponses: ["la complexité"], explication: "complexe → la complexité (suffixe -ité)." },
      { texte: "Le ministre refuse. → ___ du ministre", reponses: ["le refus"], explication: "refuser → le refus (nom sans suffixe)." },
      { texte: "On résout le conflit. → ___ du conflit", reponses: ["la résolution"], explication: "résoudre → la résolution." },
    ],
  },
  {
    id: "c1-ce-attention",
    type: "qcm",
    titre: "L’économie de l’attention",
    niveau: "C1",
    competence: "CE",
    examens: ["dalf", "tcf", "tef", "evalang"],
    theme: "Médias et numérique",
    duree: 20,
    consigne: "Lisez le texte et répondez aux questions.",
    support: {
      nature: "texte",
      titre: "Notre attention, nouvelle matière première",
      contenu:
        "Il fut un temps où l’on accusait la télévision de rendre les esprits passifs. Le reproche paraît aujourd’hui presque naïf : les écrans contemporains ne se contentent plus de capter notre regard, ils l’orientent, le fragmentent et le monétisent. Dans ce que certains chercheurs nomment l’« économie de l’attention », le temps de cerveau disponible devient une ressource rare que se disputent applications, plateformes et annonceurs.\n\nFaut-il pour autant céder au catastrophisme ? Rien n’est moins sûr. L’histoire des techniques montre que chaque support nouveau — l’imprimerie, le roman-feuilleton, la radio — a suscité des craintes comparables, avant d’être apprivoisé. Mais l’analogie a ses limites : jamais un média n’avait disposé d’outils aussi fins pour mesurer, en temps réel, ce qui retient chacun d’entre nous.\n\nL’enjeu n’est donc pas de diaboliser l’outil, mais de redonner à l’utilisateur une maîtrise que la conception même des interfaces tend à lui retirer. Cela suppose une éducation critique au numérique, mais aussi une régulation qui ne laisse pas aux seules entreprises le soin de fixer les règles du jeu.",
    },
    items: [
      { q: "Pourquoi le reproche fait autrefois à la télévision paraît-il « naïf » ?", options: ["Parce que les écrans actuels agissent bien plus activement sur l’attention", "Parce que la télévision n’a jamais eu d’influence", "Parce que l’auteur défend la télévision"], bonne: 0, explication: "Les écrans contemporains « orientent, fragmentent et monétisent » le regard." },
      { q: "Quelle est la fonction du deuxième paragraphe ?", options: ["Nuancer le catastrophisme avant d’en montrer les limites", "Raconter l’histoire de la radio", "Conclure l’argumentation"], bonne: 0, explication: "« Rien n’est moins sûr » nuance, puis « Mais l’analogie a ses limites »." },
      { q: "Selon l’auteur, ce qui distingue les médias actuels des anciens, c’est…", options: ["leur capacité à mesurer finement l’attention de chacun", "leur prix", "leur contenu culturel"], bonne: 0, explication: "« des outils aussi fins pour mesurer, en temps réel… »." },
      { q: "Quelle solution l’auteur défend-il ?", options: ["Éducation critique et régulation", "Interdiction des écrans", "Autorégulation par les entreprises seules"], bonne: 0, explication: "Il refuse de laisser « aux seules entreprises le soin de fixer les règles »." },
      { q: "L’expression « Rien n’est moins sûr » signifie…", options: ["C’est très douteux", "C’est absolument certain", "C’est dangereux"], bonne: 0, explication: "Litote courante pour exprimer un doute fort." },
    ],
  },
  {
    id: "c1-pe-synthese",
    type: "production",
    titre: "DALF C1 — synthèse : le télétravail",
    niveau: "C1",
    competence: "PE",
    examens: ["dalf"],
    theme: "Travail",
    duree: 60,
    consigne: "Rédigez une synthèse des deux documents (environ 220 mots), avec un titre. Vous ne donnez pas votre opinion.",
    motsMin: 190,
    motsMax: 250,
    documents: [
      {
        titre: "Document 1 — « Le bureau à la maison, un gain de qualité de vie »",
        texte: "Selon plusieurs enquêtes, les salariés en télétravail déclarent moins de stress lié aux transports et une meilleure conciliation entre vie familiale et vie professionnelle. Les entreprises y voient aussi un intérêt : réduction des surfaces de bureaux et attractivité accrue auprès des jeunes diplômés.",
      },
      {
        titre: "Document 2 — « Le revers de la médaille »",
        texte: "Les médecins du travail constatent une hausse des troubles musculo-squelettiques chez les télétravailleurs mal équipés, ainsi qu’un sentiment d’isolement. Les managers, eux, peinent à maintenir la cohésion des équipes et la transmission informelle des savoirs, essentielle pour les nouveaux arrivants.",
      },
    ],
    grille: ["Titre pertinent", "Problématique commune dégagée", "Plan thématique (pas de résumé document par document)", "Reformulation, aucune opinion personnelle", "Longueur respectée"],
  },
  {
    id: "c1-po-expose",
    type: "oral",
    titre: "DALF C1 — exposé : science et éthique",
    niveau: "C1",
    competence: "PO",
    examens: ["dalf"],
    theme: "Sciences et éthique",
    duree: 60,
    consigne: "Thème : « Faut-il fixer des limites à la recherche scientifique ? » Préparez un exposé problématisé de 10 minutes, puis imaginez l’entretien avec le jury.",
    preparation: 60,
    parole: 20,
    points: ["Introduction avec accroche et problématique", "Plan annoncé en deux ou trois parties", "Exemples précis (génétique, IA, environnement…)", "Transitions claires entre les parties", "Conclusion avec ouverture", "Réponses nuancées aux questions"],
    aide: ["Il convient de s’interroger sur…", "Nous verrons dans un premier temps… avant d’examiner…", "Force est de constater que…", "Reste à savoir si…"],
  },

  // ─────────────────────────── C2 ───────────────────────────
  {
    id: "c2-ls-voltaire",
    type: "qcm",
    titre: "Orthographe grammaticale (type Voltaire)",
    niveau: "C2",
    competence: "LS",
    examens: ["voltaire", "dalf"],
    theme: "Orthographe",
    duree: 8,
    consigne: "Choisissez la phrase correcte.",
    items: [
      { q: "Quelle phrase est correcte ?", options: ["Elles se sont rendu compte de leur erreur.", "Elles se sont rendues compte de leur erreur.", "Elles se sont rendus compte de leur erreur."], bonne: 0, explication: "Se rendre compte : « compte » est le COD, le participe reste invariable." },
      { q: "Quelle phrase est correcte ?", options: ["Les lettres qu’ils se sont écrites étaient touchantes.", "Les lettres qu’ils se sont écrit étaient touchantes.", "Les lettres qu’ils se sont écrits étaient touchantes."], bonne: 0, explication: "COD « que » (les lettres, féminin pluriel) placé avant : accord." },
      { q: "Quelle phrase est correcte ?", options: ["Les ministres se sont succédé à la tribune.", "Les ministres se sont succédés à la tribune.", "Les ministres se sont succédées à la tribune."], bonne: 0, explication: "Succéder à quelqu’un : « se » est COI, pas d’accord." },
      { q: "Quelle phrase est correcte ?", options: ["Quelque efforts qu’il fasse, il échoue.", "Quelques efforts qu’il fasse, il échoue.", "Quels que efforts qu’il fasse, il échoue."], bonne: 1, explication: "Quelque + nom + que : déterminant variable → quelques efforts." },
      { q: "Quelle phrase est correcte ?", options: ["Ils se sont souri en silence.", "Ils se sont souris en silence.", "Ils se sont sourit en silence."], bonne: 0, explication: "Sourire à quelqu’un : COI, participe invariable (souri)." },
    ],
  },
  {
    id: "c2-ce-editorial",
    type: "qcm",
    titre: "Éditorial : l’éloge de la lenteur",
    niveau: "C2",
    competence: "CE",
    examens: ["dalf", "tcf"],
    theme: "Philosophie et société",
    duree: 20,
    consigne: "Lisez l’éditorial et répondez aux questions.",
    support: {
      nature: "texte",
      titre: "Éloge de la lenteur",
      contenu:
        "On nous promettait que les machines nous délivreraient du labeur et nous offriraient du temps. Elles nous en ont, paradoxalement, dépossédés : jamais nous n’avons eu autant d’outils pour gagner du temps, jamais nous n’avons eu à ce point le sentiment d’en manquer. L’accélération, dont le sociologue allemand Hartmut Rosa a fait la clé de lecture de la modernité, n’est pas qu’une affaire de vitesse ; elle tient à la multiplication des sollicitations qui saturent chaque instant.\n\nDe là à ériger la lenteur en vertu, il n’y a qu’un pas, que franchissent allègrement les marchands de retraites « déconnectées » à prix d’or. Gardons-nous pourtant d’y voir une simple mode : la lenteur n’est pas l’inaction, elle est la condition de l’attention, donc de la pensée. Encore faudrait-il qu’elle ne demeure pas le privilège de ceux qui peuvent se l’offrir.",
    },
    items: [
      { q: "Quel paradoxe l’auteur souligne-t-il ?", options: ["Les outils censés libérer du temps donnent le sentiment d’en manquer", "Les machines ont supprimé le travail", "La lenteur est devenue impossible à vendre"], bonne: 0, explication: "« jamais nous n’avons eu autant d’outils pour gagner du temps, jamais… le sentiment d’en manquer »." },
      { q: "Quel est le ton de l’allusion aux « marchands de retraites déconnectées » ?", options: ["Ironique", "Admiratif", "Neutre et informatif"], bonne: 0, explication: "« allègrement », « à prix d’or » : distance ironique." },
      { q: "Pour l’auteur, la lenteur est avant tout…", options: ["la condition de l’attention et de la pensée", "une forme de paresse", "une mode passagère"], bonne: 0, explication: "« elle est la condition de l’attention, donc de la pensée »." },
      { q: "La dernière phrase introduit…", options: ["une réserve d’ordre social", "une conclusion optimiste", "un exemple historique"], bonne: 0, explication: "« Encore faudrait-il… » : la lenteur ne doit pas être réservée aux privilégiés." },
    ],
  },
  {
    id: "c2-pe-editorial",
    type: "production",
    titre: "DALF C2 — rédiger un éditorial",
    niveau: "C2",
    competence: "PE",
    examens: ["dalf"],
    theme: "Philosophie et société",
    duree: 90,
    consigne: "Le journal de votre ville vous demande un éditorial sur le thème : « La gratuité des transports publics : utopie ou nécessité ? » Vous prenez position de manière argumentée et nuancée (environ 700 mots ; ici, 450 mots minimum pour l’entraînement).",
    motsMin: 450,
    motsMax: 800,
    grille: ["Genre de l’éditorial : titre, accroche, engagement du rédacteur", "Argumentation dense, concessions et réfutations", "Modalisation et précision lexicale", "Registre soutenu maîtrisé, style personnel"],
  },
  {
    id: "c2-co-chronique",
    type: "qcm",
    titre: "Chronique : la langue et ses puristes",
    niveau: "C2",
    competence: "CO",
    examens: ["dalf", "tcf"],
    theme: "Langue et culture",
    duree: 10,
    consigne: "Écoutez la chronique (une seule écoute, comme au TCF) et répondez.",
    support: {
      nature: "audio",
      titre: "Chronique",
      ecoutesMax: 1,
      contenu:
        "On entend souvent que le français se dégrade, que les jeunes ne savent plus écrire et que les anglicismes envahissent tout. Ce discours n’a rien de neuf : au dix-septième siècle déjà, on déplorait la corruption de la langue. Les linguistes, eux, préfèrent parler d’évolution. Une langue qui ne change plus est une langue morte. Cela ne veut pas dire que tout se vaut : maîtriser la norme reste un atout social, et il serait hypocrite de le nier. Mais confondre la norme avec la langue elle-même, c’est oublier que celle-ci appartient d’abord à ceux qui la parlent.",
    },
    items: [
      { q: "Selon la chroniqueuse, le discours sur la « dégradation » du français…", options: ["est ancien", "est apparu avec Internet", "est confirmé par les linguistes"], bonne: 0, explication: "« au dix-septième siècle déjà, on déplorait… »." },
      { q: "Les linguistes préfèrent parler…", options: ["d’évolution", "de décadence", "de stabilité"], bonne: 0, explication: "« Les linguistes, eux, préfèrent parler d’évolution »." },
      { q: "Quelle concession fait-elle ?", options: ["Maîtriser la norme reste un atout social", "Les anglicismes sont dangereux", "La langue ne doit pas évoluer"], bonne: 0, explication: "« Cela ne veut pas dire que tout se vaut : maîtriser la norme reste un atout social »." },
    ],
  },
  {
    id: "c1-co-conference",
    type: "qcm",
    titre: "Conférence : la ville du quart d’heure",
    niveau: "C1",
    competence: "CO",
    examens: ["dalf", "tcf", "tef", "evalang"],
    theme: "Urbanisme et société",
    duree: 12,
    consigne: "Écoutez l’extrait de conférence (deux écoutes) et répondez. Prenez des notes structurées pendant l’écoute.",
    support: {
      nature: "audio",
      titre: "Extrait de conférence",
      ecoutesMax: 2,
      contenu:
        "Le concept de ville du quart d’heure repose sur une idée simple en apparence : chaque habitant devrait pouvoir accéder, en un quart d’heure à pied ou à vélo, aux fonctions essentielles de la vie quotidienne, à savoir se loger, travailler, s’approvisionner, se soigner, apprendre et se divertir. Ce n’est pas une utopie récente ; on en trouve des prémices dans l’urbanisme du début du vingtième siècle. Ce qui est nouveau, en revanche, c’est l’urgence climatique, qui transforme une aspiration de confort en nécessité. Encore faut-il se garder de deux écueils. Le premier serait de réserver ce modèle aux centres-villes déjà bien dotés, au risque d’accroître les inégalités avec les périphéries. Le second serait de croire qu’il suffit de réorganiser l’espace : sans emplois de proximité, la promesse reste lettre morte, et l’on continue de traverser l’agglomération chaque matin.",
    },
    items: [
      { q: "Selon la conférencière, le concept de ville du quart d’heure…", options: ["a des précédents historiques", "a été inventé récemment", "n’a jamais été appliqué"], bonne: 0, explication: "« Ce n’est pas une utopie récente ; on en trouve des prémices… »." },
      { q: "Qu’est-ce qui rend ce modèle plus urgent aujourd’hui ?", options: ["La crise climatique", "La croissance démographique", "Le prix de l’immobilier"], bonne: 0, explication: "« l’urgence climatique, qui transforme une aspiration de confort en nécessité »." },
      { q: "Le premier écueil évoqué concerne…", options: ["le risque d’aggraver les inégalités territoriales", "le coût des pistes cyclables", "le manque d’écoles"], bonne: 0, explication: "« au risque d’accroître les inégalités avec les périphéries »." },
      { q: "L’expression « la promesse reste lettre morte » signifie que…", options: ["la promesse n’est pas suivie d’effet", "la promesse est écrite dans la loi", "la promesse est abandonnée par les élus"], bonne: 0, explication: "« Rester lettre morte » : ne produire aucun effet." },
      { q: "Pour la conférencière, la condition indispensable est…", options: ["l’existence d’emplois de proximité", "la suppression des voitures", "la construction de logements neufs"], bonne: 0, explication: "« sans emplois de proximité, la promesse reste lettre morte »." },
    ],
  },
  {
    id: "c2-po-debat",
    type: "oral",
    titre: "DALF C2 — exposé et débat : la gratuité de la culture",
    niveau: "C2",
    competence: "PO",
    examens: ["dalf"],
    theme: "Culture et société",
    duree: 90,
    consigne:
      "Préparation : 60 minutes. Thème : « Les musées nationaux devraient-ils être gratuits pour tous ? » Présentez le problème, puis défendez une position argumentée et nuancée (environ 10 minutes), avant un débat d’une vingtaine de minutes avec le jury.",
    preparation: 60,
    parole: 30,
    points: [
      "Problématique claire et non simpliste",
      "Plan annoncé et suivi, transitions explicites",
      "Arguments précis (exemples, données, comparaisons internationales)",
      "Réfutation anticipée des objections",
      "Registre soutenu et modalisation maîtrisés",
      "Réactivité et nuance pendant le débat",
    ],
    aide: ["La question mérite d’être posée en des termes plus précis : …", "À supposer même que…, il n’en demeure pas moins que…", "On objectera sans doute que… ; or…", "Loin de…, cette mesure…"],
  },
];

/** Activités créées par les professeurs (chargées depuis la base ; voir Coquille dans App.tsx). */
const PERSO = new Map<string, Activite>();
export function definirActivitesPerso(liste: Activite[]) {
  PERSO.clear();
  for (const a of liste) PERSO.set(a.id, a);
}
export const activitesPerso = (): Activite[] => [...PERSO.values()];

/** Banque complète : activités thématiques + épreuves des examens blancs. */
export const ACTIVITES: Activite[] = [...ACTIVITES_BASE, ...ACTIVITES_SUP, ...ACTIVITES_A1_PLUS, ...ACTIVITES_A2_PLUS, ...ACTIVITES_B1_PLUS, ...ACTIVITES_B2_PLUS, ...ACTIVITES_C1_PLUS, ...ACTIVITES_C2_PLUS, ...LANGUE_A1, ...LANGUE_A2, ...LANGUE_B1, ...LANGUE_B2, ...LANGUE_C1, ...LANGUE_C2, ...ACTIVITES_THEMES_PLUS, ...ACTIVITES_TEF, ...ACTIVITES_DFP, ...ACTIVITES_DFP_B2, ...ACTIVITES_DFP_A2_C1, ...ACTIVITES_TCF, ...ACTIVITES_PROGRAMME, ...activitesLexique(), ...ACTIVITES_EB];

export const activiteBanque = (id: string) => ACTIVITES.find((a) => a.id === id);
export const activite = (id: string): Activite | undefined => PERSO.get(id) ?? activiteBanque(id);
