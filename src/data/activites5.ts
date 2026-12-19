import type { Activite } from "./activities";
import type { ExamId, Niveau } from "../lib/types";

/**
 * Activités du programme complet par niveau (décembre 2026), rattachées aux fiches de fiches3.ts.
 * Brouillons à relire (voir NOUVEAUTES_PROGRAMME).
 * Rappel : dans un QCM, la bonne réponse est la première option ; l’ordre est mélangé à l’affichage.
 */

type Item = { q: string; options: string[]; bonne: number; explication: string };
type Phrase = { texte: string; reponses: string[]; explication: string };

const EX: ExamId[] = ["delf", "tcf", "evalang"];
/** Question à choix multiple : la bonne réponse d’abord, puis les distracteurs. */
const q = (question: string, bonne: string, faux: string[], explication: string): Item => ({ q: question, options: [bonne, ...faux], bonne: 0, explication });
/** Phrase à trou (un seul ___ par phrase) ; plusieurs réponses acceptées possibles. */
const t = (texte: string, reponses: string | string[], explication: string): Phrase => ({ texte, reponses: Array.isArray(reponses) ? reponses : [reponses], explication });

const lsQ = (niveau: Niveau, id: string, titre: string, theme: string, duree: number, consigne: string, items: Item[]): Activite =>
  ({ type: "qcm", competence: "LS", id, titre, niveau, examens: EX, theme, duree, consigne, items });
const lsT = (niveau: Niveau, id: string, titre: string, theme: string, duree: number, consigne: string, phrases: Phrase[]): Activite =>
  ({ type: "trous", competence: "LS", id, titre, niveau, examens: EX, theme, duree, consigne, phrases });
const co = (niveau: Niveau, id: string, titre: string, theme: string, duree: number, consigne: string, support: { titre: string; contenu: string }, items: Item[]): Activite =>
  ({ type: "qcm", competence: "CO", id, titre, niveau, examens: EX, theme, duree, consigne, support: { nature: "audio", ecoutesMax: 2, ...support }, items });
const ce = (niveau: Niveau, id: string, titre: string, theme: string, duree: number, consigne: string, support: { titre: string; contenu: string }, items: Item[]): Activite =>
  ({ type: "qcm", competence: "CE", id, titre, niveau, examens: EX, theme, duree, consigne, support: { nature: "texte", ...support }, items });

const fiche = (titre: string, rubriques: string[]) => [{ titre, texte: rubriques.map((r) => `${r} : …`).join("\n") }];
const GRILLE_FICHE = ["Toutes les rubriques sont complétées", "Chaque réponse correspond à sa rubrique", "La dernière rubrique est une phrase simple et correcte"];
const formulaireA1 = (id: string, titre: string, theme: string, situation: string, titreFiche: string, rubriques: string[]): Activite => ({
  type: "production", competence: "PE", id, titre, niveau: "A1", examens: ["delf"], theme, duree: 10,
  consigne: `${situation} Complétez la fiche : recopiez chaque rubrique et écrivez votre réponse à la suite.`,
  motsMin: 15, motsMax: 70, documents: fiche(titreFiche, rubriques), rubriques, grille: GRILLE_FICHE,
});

// ─────────────────────────── A1 ───────────────────────────
const A1 = "A1" as const;
export const PROGRAMME_A1: Activite[] = [
  // ── Saluer, tu ou vous ──
  lsQ(A1, "a1-ls-tu-vous", "Tu ou vous ?", "Identité et présentation", 5, "Choisissez la phrase qui convient à la situation.", [
    q("Vous parlez à votre petit frère.", "Tu as faim ?", ["Vous avez faim ?", "Il a faim ?"], "En famille, on se tutoie."),
    q("Vous parlez à une vendeuse dans un magasin.", "Vous avez cette robe en 38 ?", ["Tu as cette robe en 38 ?", "Toi, tu as cette robe en 38 ?"], "Avec un commerçant, on vouvoie."),
    q("Vous parlez à deux amis.", "Vous venez au cinéma ?", ["Tu viens au cinéma ?", "Tu venez au cinéma ?"], "Pour plusieurs personnes, on emploie vous, même entre amis."),
    q("Vous parlez à votre professeur.", "Vous pouvez répéter, s’il vous plaît ?", ["Tu peux répéter, s’il te plaît ?", "Répète, s’il te plaît !"], "On vouvoie un professeur, surtout au début."),
    q("Un enfant de six ans vous demande l’heure.", "Il est 4 heures, mon grand.", ["Il est 4 heures, monsieur.", "Vous avez une montre, monsieur ?"], "On tutoie un enfant et on ne l’appelle pas monsieur."),
    q("Vous rencontrez le père de votre amie pour la première fois.", "Bonjour monsieur, enchanté.", ["Salut, ça va ?", "Coucou !"], "Une personne plus âgée qu’on ne connaît pas : on la vouvoie et on dit bonjour."),
  ]),
  lsQ(A1, "a1-ls-salutations", "Saluer et prendre congé", "Identité et présentation", 5, "Choisissez la formule qui convient.", [
    q("Il est 9 heures. Vous entrez dans une boulangerie.", "Bonjour madame.", ["Bonsoir madame.", "Bonne nuit madame."], "Le matin et l’après-midi, on dit bonjour."),
    q("Il est 20 heures. Vous arrivez chez des voisins.", "Bonsoir !", ["Bonne soirée !", "Bonne journée !"], "On dit bonsoir en arrivant le soir ; « bonne soirée » se dit en partant."),
    q("Vous quittez un collègue le vendredi après-midi.", "Bon week-end !", ["Bonjour !", "Enchanté !"], "En partant, on souhaite quelque chose : bon week-end, bonne journée…"),
    q("On vous présente une nouvelle collègue. Vous êtes une femme.", "Enchantée !", ["Bon appétit !", "À tout à l’heure !"], "Enchanté(e) se dit quand on rencontre quelqu’un pour la première fois."),
    q("Votre ami dit : « Ça va ? »", "Oui, ça va bien, et toi ?", ["Oui, je vais bien, et vous ?", "Je m’appelle Paul."], "On répond et on retourne la question avec le même registre (toi)."),
    q("Vous allez revoir votre amie dans une heure.", "À tout à l’heure !", ["Adieu !", "Bonne année !"], "À tout à l’heure : on se revoit le même jour, bientôt."),
  ]),
  lsT(A1, "a1-ls-politesse-dialogue", "Un premier contact poli", "Identité et présentation", 6, "Complétez le dialogue à l’accueil d’une école de langues avec un seul mot.", [
    t("— ___ madame, je voudrais m’inscrire au cours de français.", ["Bonjour", "Bonsoir"], "On commence par saluer : bonjour."),
    t("— Très bien. Comment vous ___-vous ?", "appelez", "Vous vous appelez : vous de politesse."),
    t("— Je m’appelle Sofía Pérez. — Vous ___ quel âge ?", "avez", "L’âge se dit avec avoir : vous avez quel âge ?"),
    t("— J’ai 24 ans. — Voici votre carte. — Merci ___.", ["beaucoup", "madame"], "Merci beaucoup, ou merci madame : formules de remerciement."),
    t("— Je vous en ___. Le cours commence lundi.", "prie", "« Je vous en prie » répond à merci quand on vouvoie (avec tu : « je t’en prie » ou « de rien »)."),
    t("— Merci, au revoir madame, bonne ___ !", ["journée", "soirée"], "En partant : bonne journée (le jour) ou bonne soirée (le soir)."),
  ]),

  // ── Alphabet et sons ──
  lsQ(A1, "a1-ls-alphabet-epeler", "Épeler en français", "Identité et présentation", 5, "Choisissez la bonne réponse.", [
    q("Comment dit-on la lettre W ?", "double v", ["double u", "vé"], "En français, W se dit « double v »."),
    q("Comment dit-on la lettre Y ?", "i grec", ["ya", "ouaille"], "Y se dit « i grec »."),
    q("Le nom de la lettre G se prononce…", "[ʒe]", ["[ge]", "[dʒi]"], "G se dit [ʒe], comme le début de « gel »."),
    q("Le nom de la lettre J se prononce…", "[ʒi]", ["[ʒe]", "[dʒe]"], "J se dit [ʒi] ; attention à ne pas le confondre avec G [ʒe]."),
    q("On épelle « Anne » : A…", "deux n, e", ["n, n, e, accent", "un n, e"], "Pour une lettre double, on dit « deux n »."),
    q("On épelle « Hélène » : H…", "e accent aigu, l, e accent grave, n, e", ["e accent grave, l, e accent aigu, n, e", "e, l, e, n, e"], "Hélène : é (accent aigu) puis è (accent grave)."),
  ]),
  lsQ(A1, "a1-ls-lettres-muettes", "Les lettres qu’on n’entend pas", "Identité et présentation", 5, "Choisissez la bonne réponse.", [
    q("Dans « ils parlent », on entend…", "[ilpaʁl]", ["[ilpaʁlɑ̃]", "[ilpaʁlɑ̃t]"], "La terminaison -ent des verbes ne se prononce pas."),
    q("Dans « grand », la dernière lettre…", "ne se prononce pas", ["se prononce [d]", "se prononce [t]"], "Le d final est muet : [gʁɑ̃]. On l’entend au féminin : grande."),
    q("Quel mot se termine par une consonne prononcée ?", "le sac", ["le riz", "beaucoup"], "Le c final de sac se prononce ; le z de riz et le p de beaucoup sont muets."),
    q("Dans « deux », le x…", "est muet, sauf en liaison (deux‿amis)", ["se prononce toujours [ks]", "se prononce toujours [z]"], "Deux [dø], mais deux‿amis [døzami]."),
    q("Dans « table », le e final…", "ne se prononce pas", ["se prononce [e]", "se prononce [ɛ]"], "Le e final sans accent est muet : [tabl]."),
    q("Quel mot se prononce comme « vert » ?", "verre", ["vrai", "vire"], "Vert, verre, vers et ver se prononcent [vɛʁ]."),
  ]),
  lsQ(A1, "a1-ls-nasales", "Les voyelles nasales", "Vie quotidienne", 5, "Choisissez la bonne réponse.", [
    q("Dans quel mot entend-on [ɑ̃], comme dans « enfant » ?", "chambre", ["bonbon", "pain"], "Am, an, em, en se prononcent [ɑ̃] : chambre."),
    q("Dans quel mot entend-on [ɔ̃], comme dans « bonjour » ?", "nom", ["nappe", "vin"], "Om, on se prononcent [ɔ̃] : nom."),
    q("Dans quel mot entend-on [ɛ̃], comme dans « vin » ?", "pain", ["pont", "pente"], "Ain, ein, in, im se prononcent [ɛ̃] : pain."),
    q("« Vent » et « vin » se prononcent…", "différemment : [vɑ̃] / [vɛ̃]", ["de la même façon", "tous les deux [vɔ̃]"], "Ce sont deux nasales différentes."),
    q("Dans « bonne », on entend…", "[ɔ] et [n] : [bɔn]", ["une nasale [ɔ̃]", "[bɔ̃]"], "Quand le n est suivi d’une voyelle ou doublé, la voyelle n’est plus nasale : bon [bɔ̃], bonne [bɔn]."),
    q("Quel mot ne contient pas de voyelle nasale ?", "américaine", ["américain", "matin"], "Américain [amerikɛ̃] est nasal ; américaine [amerikɛn] ne l’est pas."),
  ]),
  lsQ(A1, "a1-ls-liaison", "La liaison", "Identité et présentation", 5, "Choisissez la prononciation correcte.", [
    q("« Les amis »", "[lezami]", ["[leami]", "[lesami]"], "Liaison obligatoire entre l’article et le nom, avec le son [z]."),
    q("« Vous avez »", "[vuzave]", ["[vuave]", "[vusave]"], "Liaison obligatoire entre le pronom et le verbe : [z]."),
    q("« Un enfant »", "[œ̃nɑ̃fɑ̃]", ["[œ̃ɑ̃fɑ̃]", "[œ̃tɑ̃fɑ̃]"], "Liaison obligatoire en [n] après un."),
    q("« Ils ont »", "[ilzɔ̃]", ["[ilɔ̃]", "[ilsɔ̃]"], "Ils ont [ilzɔ̃] (avoir) ≠ ils sont [ilsɔ̃] (être) : la liaison distingue les deux verbes."),
    q("« Un homme et une femme »", "pas de liaison après « et »", ["liaison [t] après « et »", "liaison [z] après « et »"], "La liaison est interdite après et."),
    q("« Deux heures »", "[døzœʁ]", ["[døœʁ]", "[døksœʁ]"], "Le x de deux se prononce [z] en liaison."),
  ]),
  lsT(A1, "a1-ls-accents", "Les accents et la cédille", "Vie quotidienne", 6, "Écrivez la lettre qui manque, avec son accent ou sa cédille si nécessaire.", [
    t("J’adore le caf___ au lait.", "é", "Café : accent aigu, on entend [e]."),
    t("Ma m___re est professeure.", "è", "Mère : accent grave, on entend [ɛ]."),
    t("C’est la f___te de Léa samedi.", "ê", "Fête : accent circonflexe."),
    t("Je parle fran___ais.", "ç", "Devant a, on écrit ç pour entendre [s] : français."),
    t("Le gar___on s’appelle Hugo.", "ç", "Garçon : ç devant o."),
    t("Nous sommes en ___té.", "é", "Été : accent aigu."),
  ]),
  co(A1, "a1-co-epeler", "Épeler son nom à l’accueil", "Identité et présentation", 5, "Vous écoutez trois personnes qui épellent leur nom à l’accueil d’un hôtel (deux écoutes). Répondez aux questions.", {
    titre: "Trois clients à l’accueil",
    contenu: "Réceptionniste : Bonjour, votre nom, s’il vous plaît ?\nClient : Bonjour. Je m’appelle Paul Mercier. Mercier : emme, e, erre, cé, i, e, erre.\nRéceptionniste : Merci. Chambre douze. Madame, votre nom ?\nCliente : Isabel Ortega. Ortega : o, erre, té, e, gé, a.\nRéceptionniste : Parfait. Et vous, monsieur ?\nClient : Kim. Kim Jae-won. Kim : ka, i, emme.\nRéceptionniste : Merci, monsieur Kim.",
  }, [
    q("Le premier client s’appelle…", "Paul Mercier", ["Paul Mercié", "Paul Mersier"], "Il épelle : M, E, R, C, I, E, R."),
    q("Quelle est la chambre de M. Mercier ?", "La chambre 12", ["La chambre 2", "La chambre 20"], "« Chambre douze »."),
    q("Comment s’écrit le nom de la cliente ?", "Ortega", ["Hortega", "Ortéga"], "O, R, T, E, G, A : sans h et sans accent."),
    q("Comment s’écrit le nom du troisième client ?", "Kim", ["Kym", "Khim"], "Il épelle : K, I, M."),
  ]),

  // ── Féminin et pluriel ──
  lsT(A1, "a1-ls-nationalites-feminin", "Les nationalités au féminin", "Identité et présentation", 6, "Complétez avec la nationalité au féminin.", [
    t("Diego est mexicain. Sa femme, Lupita, est ___ aussi.", "mexicaine", "-ain → -aine."),
    t("Marco est italien. Sa sœur est ___.", "italienne", "-ien → -ienne : on double le n."),
    t("Yuki est japonais. Sa mère est ___.", "japonaise", "-ais → -aise."),
    t("Lars est suédois. Ingrid est ___.", "suédoise", "-ois → -oise."),
    t("Pierre est belge. Sophie est ___.", "belge", "Les adjectifs en -e ne changent pas au féminin."),
    t("Andrés est colombien. Valentina est ___.", "colombienne", "-ien → -ienne."),
  ]),
  lsQ(A1, "a1-ls-professions-feminin", "Les professions au masculin et au féminin", "Travail", 5, "Choisissez la forme correcte.", [
    q("Il est vendeur. Elle est…", "vendeuse", ["vendeure", "vendrice"], "-eur → -euse pour beaucoup de noms formés sur un verbe (vendre)."),
    q("Il est acteur. Elle est…", "actrice", ["acteuse", "actrise"], "-teur → -trice."),
    q("Il est infirmier. Elle est…", "infirmière", ["infirmeuse", "infirmiste"], "-ier → -ière, avec un accent grave."),
    q("Il est journaliste. Elle est…", "journaliste", ["journalistesse", "journalistine"], "Les noms en -e ne changent pas : un ou une journaliste."),
    q("Il est musicien. Elle est…", "musicienne", ["musiciène", "musiciene"], "-ien → -ienne."),
    q("Il est boulanger. Elle est…", "boulangère", ["boulangeuse", "boulangerie"], "-er → -ère."),
  ]),
  lsT(A1, "a1-ls-adjectifs-accord", "Accorder l’adjectif", "Identité et présentation", 6, "Accordez l’adjectif entre parenthèses.", [
    t("Ma voisine est très ___. (sportif)", "sportive", "-f → -ve au féminin."),
    t("Mes amis sont ___ de partir en vacances. (content)", "contents", "Masculin pluriel : + s."),
    t("Les étudiantes sont ___. (fatigué)", "fatiguées", "Féminin pluriel : + es."),
    t("Ma grand-mère est une femme ___. (heureux)", "heureuse", "-eux → -euse."),
    t("J’ai deux ___ amies au Canada. (bon)", "bonnes", "Bon → bonne (on double le n), puis + s au pluriel."),
    t("Ces gâteaux sont très ___. (beau)", "beaux", "Beau → beaux au masculin pluriel."),
  ]),
  lsT(A1, "a1-ls-pluriel-noms", "Le pluriel des noms", "Vie quotidienne", 5, "Écrivez le nom au pluriel.", [
    t("un livre → des ___", "livres", "Règle générale : + s."),
    t("un gâteau → des ___", "gâteaux", "-eau → -eaux."),
    t("un journal → des ___", "journaux", "-al → -aux pour la plupart des noms."),
    t("un pays → des ___", "pays", "Les noms terminés par -s ne changent pas."),
    t("un cheveu → des ___", "cheveux", "-eu → -eux."),
    t("un prix → des ___", "prix", "Les noms terminés par -x ne changent pas."),
  ]),
  lsQ(A1, "a1-ls-place-adjectif", "Où placer l’adjectif ?", "Ville et quartier", 5, "Choisissez la phrase correcte.", [
    q("Une maison (petit)", "une petite maison", ["une maison petit", "une petit maison"], "Petit, grand, beau, joli, bon, jeune, vieux se placent en général avant le nom."),
    q("Une voiture (rouge)", "une voiture rouge", ["une rouge voiture", "une voiture rouges"], "Les couleurs se placent après le nom."),
    q("Un restaurant (italien)", "un restaurant italien", ["un italien restaurant", "un restaurant italienne"], "Les nationalités se placent après le nom."),
    q("Une ville (grand)", "une grande ville", ["une ville grand", "une grand ville"], "Grand se place avant le nom et s’accorde : une grande ville."),
    q("Un film (intéressant)", "un film intéressant", ["un intéressant film", "un film intéressante"], "La plupart des adjectifs se placent après le nom."),
    q("Des amis (bon)", "de bons amis", ["des amis bons", "des bon amis"], "Bon se place avant le nom ; à l’écrit soigné, des devient de devant un adjectif pluriel : de bons amis."),
  ]),
  ce(A1, "a1-ce-correspondants", "Trouver un correspondant", "Identité et présentation", 6, "Vous cherchez un correspondant sur un site d’échanges linguistiques. Lisez les profils et répondez aux questions.", {
    titre: "Échange de langues — profils",
    contenu: "Camille, 23 ans, française, étudiante en médecine à Lille. Elle parle anglais et apprend l’espagnol. Elle aime le cinéma et la randonnée.\n\nTomás, 30 ans, argentin, ingénieur à Lyon. Il apprend le français depuis un an. Il est très sportif : il fait du vélo tous les week-ends.\n\nAïcha et Mariam, 19 ans, sénégalaises, étudiantes à Dakar. Elles parlent français et wolof et cherchent des correspondantes anglaises.",
  }, [
    q("Camille est…", "étudiante", ["médecin", "professeure"], "Elle est « étudiante en médecine »."),
    q("Quelle langue Camille apprend-elle ?", "L’espagnol", ["L’anglais", "Le français"], "Elle parle anglais et « apprend l’espagnol »."),
    q("Qui est sportif ?", "Tomás", ["Camille", "Aïcha"], "Tomás « est très sportif : il fait du vélo »."),
    q("Aïcha et Mariam sont…", "sénégalaises", ["anglaises", "françaises"], "« Aïcha et Mariam, 19 ans, sénégalaises »."),
    q("Que cherchent Aïcha et Mariam ?", "Des correspondantes anglaises", ["Un correspondant argentin", "Un professeur de wolof"], "Elles « cherchent des correspondantes anglaises »."),
  ]),

  // ── Nombres, date, heure ──
  lsQ(A1, "a1-ls-nombres", "Les nombres de 60 à 99", "Courses et achats", 5, "Choisissez l’écriture correcte du nombre.", [
    q("72", "soixante-douze", ["septante-deux en France", "soixante-deux"], "En France : 70 = soixante-dix, 72 = soixante-douze."),
    q("80", "quatre-vingts", ["quatre-vingt", "huitante en France"], "Quatre-vingts prend un s quand il termine le nombre."),
    q("81", "quatre-vingt-un", ["quatre-vingt et un", "quatre-vingts-un"], "Pas de et dans quatre-vingt-un, et pas de s."),
    q("71", "soixante et onze", ["soixante-onze", "septante et un"], "71 = soixante et onze, avec et."),
    q("96", "quatre-vingt-seize", ["quatre-vingt-six", "quatre-vingts-seize"], "96 = 80 + 16 : quatre-vingt-seize."),
    q("En Belgique, 90 se dit…", "nonante", ["quatre-vingt-dix", "neuvante"], "En Belgique et en Suisse : septante (70) et nonante (90)."),
  ]),
  lsQ(A1, "a1-ls-heure", "Lire l’heure", "Vie quotidienne", 5, "Choisissez l’équivalent dans la langue courante.", [
    q("8 h 15", "huit heures et quart", ["huit heures moins le quart", "huit heures et demie"], "15 minutes après l’heure : et quart."),
    q("12 h 30", "midi et demi", ["minuit et demi", "douze et demie"], "12 h 30 = midi et demi."),
    q("14 h 45", "trois heures moins le quart", ["deux heures moins le quart", "deux heures et quart"], "14 h 45 = 15 h – 15 min : trois heures moins le quart (de l’après-midi)."),
    q("19 h 30", "sept heures et demie du soir", ["neuf heures et demie du soir", "sept heures et demie du matin"], "19 h = sept heures du soir."),
    q("10 h 50", "onze heures moins dix", ["dix heures moins dix", "onze heures et dix"], "Dix minutes avant onze heures."),
    q("Un horaire de train dit « 22 h 05 ». On entend à la gare…", "vingt-deux heures cinq", ["dix heures cinq du matin", "vingt heures cinq"], "Les annonces officielles utilisent l’heure de 0 à 24."),
  ]),
  lsT(A1, "a1-ls-date", "Dire la date", "Vie quotidienne", 5, "Complétez avec un seul mot.", [
    t("— Quelle est la date aujourd’hui ? — Nous ___ le 12 juin.", "sommes", "Nous sommes le… : on emploie être."),
    t("La fête du Travail, c’est le ___ mai.", ["premier", "1er"], "Pour le 1er jour du mois, on dit le premier."),
    t("Noël, c’est le 25 ___.", "décembre", "Les mois s’écrivent sans majuscule."),
    t("Mon anniversaire, c’est ___ 3 avril.", "le", "Le + nombre + mois : le 3 avril."),
    t("Il y a sept jours dans une ___.", "semaine", "Une semaine = sept jours ; un mois = environ trente jours."),
    t("Le jour après vendredi, c’est ___.", "samedi", "Lundi, mardi, mercredi, jeudi, vendredi, samedi, dimanche."),
  ]),
  co(A1, "a1-co-numeros", "Un message avec des numéros", "Vie quotidienne", 5, "Vous écoutez un message sur votre téléphone (deux écoutes). Répondez aux questions.", {
    titre: "Message de l’agence de location",
    contenu: "Bonjour, ici Julien, de l’agence Location Soleil. Votre appartement de vacances est réservé du samedi 14 juillet au samedi 21 juillet. Le prix est de quatre cent quatre-vingt-dix euros pour la semaine. Vous pouvez arriver à partir de seize heures. Pour la clé, appelez Mme Robert au zéro six, soixante-quinze, quatre-vingt-trois, douze, quarante. Je répète : zéro six, soixante-quinze, quatre-vingt-trois, douze, quarante. Bonne journée !",
  }, [
    q("La location commence le…", "samedi 14 juillet", ["samedi 21 juillet", "dimanche 14 juillet"], "« du samedi 14 juillet au samedi 21 juillet »."),
    q("Combien coûte la semaine ?", "490 €", ["480 €", "90 €"], "Quatre cent quatre-vingt-dix = 490."),
    q("À partir de quelle heure peut-on arriver ?", "16 h", ["6 h", "14 h"], "« à partir de seize heures »."),
    q("Quel est le numéro de Mme Robert ?", "06 75 83 12 40", ["06 65 83 12 40", "06 75 23 12 40"], "Soixante-quinze = 75, quatre-vingt-trois = 83."),
  ]),

  // ── Possessifs ──
  lsT(A1, "a1-ls-possessifs", "Mon, ma, mes", "Famille", 6, "Complétez avec un adjectif possessif.", [
    t("Je vous présente ___ mari, Antoine. (je)", "mon", "Mari est masculin : mon mari."),
    t("Tu connais ___ sœur ? (tu)", "ta", "Sœur est féminin : ta sœur."),
    t("Léo habite avec ___ parents. (il)", "ses", "Parents est pluriel : ses parents."),
    t("Nous fêtons l’anniversaire de ___ fille. (nous)", "notre", "Un seul objet, plusieurs possesseurs : notre."),
    t("Vous avez ___ passeport, monsieur ? (vous)", "votre", "Vous de politesse : votre passeport."),
    t("Mes voisins promènent ___ chien tous les soirs. (ils)", "leur", "Un seul chien, plusieurs possesseurs : leur."),
  ]),
  lsQ(A1, "a1-ls-possessifs-voyelle", "Mon amie ou ma amie ?", "Famille", 5, "Choisissez le possessif correct.", [
    q("Je vais au cinéma avec ___ amie Clara.", "mon", ["ma", "mes"], "Devant un nom féminin qui commence par une voyelle : mon amie."),
    q("Où est ___ école ? (tu)", "ton", ["ta", "tes"], "École commence par une voyelle : ton école."),
    q("Il raconte ___ histoire.", "son", ["sa", "ses"], "Histoire commence par un h muet : son histoire."),
    q("C’est ___ meilleure amie. (je)", "ma", ["mon", "mes"], "Meilleure commence par une consonne : ma meilleure amie."),
    q("Elle adore ___ oncle Jacques.", "son", ["sa", "leur"], "Oncle est masculin : son oncle."),
    q("Marie ne trouve pas ___ adresse.", "son", ["sa", "ses"], "Adresse est féminin et commence par une voyelle : son adresse."),
  ]),
  lsQ(A1, "a1-ls-son-sa-leur", "Son, sa, ses ou leur, leurs ?", "Famille", 5, "Choisissez le possessif correct.", [
    q("Paul aime beaucoup ___ mère.", "sa", ["son", "leur"], "Mère est féminin : sa mère, même si le possesseur est un homme."),
    q("Julie téléphone à ___ père.", "son", ["sa", "ses"], "Père est masculin : son père, même si le possesseur est une femme."),
    q("Les enfants rangent ___ chambre.", "leur", ["son", "leurs"], "Plusieurs possesseurs, une chambre (commune) : leur chambre."),
    q("M. et Mme Dupont invitent ___ amis.", "leurs", ["leur", "ses"], "Plusieurs possesseurs, plusieurs amis : leurs amis."),
    q("Le chat dort dans ___ panier.", "son", ["sa", "leur"], "Un possesseur (le chat), panier masculin : son panier."),
    q("Mes grands-parents vendent ___ maison.", "leur", ["leurs", "sa"], "Plusieurs possesseurs, une maison : leur maison."),
  ]),
  lsQ(A1, "a1-ls-ton-votre", "Ton ou votre ?", "Identité et présentation", 4, "Choisissez le possessif adapté à la personne à qui vous parlez.", [
    q("À un ami : « Tu me donnes ___ numéro ? »", "ton", ["votre", "son"], "On tutoie un ami : ton numéro."),
    q("À une cliente : « Vous pouvez me donner ___ numéro ? »", "votre", ["ton", "vos"], "On vouvoie une cliente : votre numéro."),
    q("À votre mère : « Où sont ___ lunettes ? »", "tes", ["vos", "ses"], "On tutoie sa mère (en général) : tes lunettes."),
    q("À un client de l’hôtel : « Voici ___ clés, monsieur. »", "vos", ["tes", "votre"], "Vous de politesse, pluriel : vos clés."),
    q("À deux amis : « C’est ___ voiture ? »", "votre", ["ta", "leur"], "Deux personnes : vous → votre voiture."),
  ]),
  lsT(A1, "a1-ls-possessifs-dialogue", "La photo de famille", "Famille", 6, "Complétez le dialogue avec un adjectif possessif.", [
    t("— C’est ___ famille sur la photo ? (tu)", "ta", "Famille est féminin : ta famille."),
    t("— Oui ! Là, c’est ___ frère Lucas. (je)", "mon", "Frère est masculin : mon frère."),
    t("— Et la femme à côté de Lucas ? — C’est ___ femme, Emma. (il)", "sa", "Femme est féminin : sa femme."),
    t("— Ils ont des enfants ? — Oui, ___ fils a trois ans. (ils)", "leur", "Un fils, deux possesseurs : leur fils."),
    t("— Et ___ parents, ils habitent où ? (tu)", "tes", "Parents est pluriel : tes parents."),
    t("— À Nantes. ___ appartement est près de la Loire. (ils)", "Leur", "Un appartement, deux possesseurs : leur."),
  ]),
  ce(A1, "a1-ce-famille-courriel", "Un courriel de Lina", "Famille", 6, "Lisez le courriel de Lina à sa nouvelle correspondante et répondez aux questions.", {
    titre: "De : Lina — Objet : Ma famille",
    contenu: "Salut Clara !\nMerci pour ton message. Moi aussi, je te présente ma famille. Mon père s’appelle Karim, il est chauffeur de taxi. Ma mère, Nadia, travaille dans une pharmacie. J’ai un frère, Samir, il a 16 ans et il adore le basket. Ma grand-mère habite avec nous : elle fait la cuisine et ses gâteaux sont délicieux ! Nous avons aussi un chat, Pacha.\nEt toi, tu as des frères et sœurs ?\nBises,\nLina",
  }, [
    q("Que fait le père de Lina ?", "Il est chauffeur de taxi.", ["Il travaille dans une pharmacie.", "Il fait la cuisine."], "« Mon père s’appelle Karim, il est chauffeur de taxi »."),
    q("Qui travaille dans une pharmacie ?", "La mère de Lina", ["La grand-mère de Lina", "Lina"], "« Ma mère, Nadia, travaille dans une pharmacie »."),
    q("Samir est…", "le frère de Lina", ["le cousin de Lina", "le père de Lina"], "« J’ai un frère, Samir »."),
    q("Qui habite avec la famille ?", "La grand-mère", ["Clara", "Un oncle"], "« Ma grand-mère habite avec nous »."),
    q("Pacha est…", "un chat", ["un chien", "le grand-père"], "« Nous avons aussi un chat, Pacha »."),
  ]),

  // ── C’est, il est, il y a ──
  lsQ(A1, "a1-ls-cest-il-est", "C’est ou il est ?", "Identité et présentation", 5, "Choisissez la bonne réponse.", [
    q("Regarde, ___ mon voisin.", "c’est", ["il est", "il y a"], "C’est + déterminant + nom : c’est mon voisin."),
    q("Mon voisin ? ___ très gentil.", "Il est", ["C’est", "Il y a"], "Il est + adjectif : il est gentil."),
    q("Elle ___ dentiste.", "est", ["est une", "c’est"], "Profession sans article après être : elle est dentiste."),
    q("___ une excellente cuisinière.", "C’est", ["Elle est", "Il y a"], "Nom avec déterminant et adjectif : c’est une excellente cuisinière."),
    q("Ces enfants ? ___ les enfants de Marc.", "Ce sont", ["Ils sont", "Il y a"], "Pluriel + déterminant + nom : ce sont les enfants de Marc."),
    q("Le concert de ce soir ? ___ génial !", "C’est", ["Il est", "Il y a"], "Appréciation générale : c’est + adjectif masculin."),
  ]),
  lsT(A1, "a1-ls-il-y-a", "Il y a, il n’y a pas de", "Ville et quartier", 5, "Complétez pour décrire le quartier.", [
    t("Dans mon quartier, il y a ___ boulangerie et deux cafés.", "une", "Il y a + article indéfini : une boulangerie."),
    t("Il n’y a pas ___ cinéma.", "de", "Il n’y a pas de + nom."),
    t("Il n’y a pas ___ hôpital, mais il y a une pharmacie.", "d’", "De devient d’ devant un h muet : pas d’hôpital."),
    t("Est-ce qu’il ___ a un marché ?", "y", "Il y a → est-ce qu’il y a ?"),
    t("Il y ___ beaucoup de restaurants dans la rue principale.", "a", "Il y a ne change pas au pluriel."),
    t("Dans le parc, il y a ___ arbres magnifiques.", "des", "Pluriel indéfini : des arbres."),
  ]),
  lsT(A1, "a1-ls-decrire-personne", "Décrire une personne", "Identité et présentation", 6, "Complétez la description avec un seul mot.", [
    t("Ma sœur s’appelle Inès. ___ est grande et brune.", "Elle", "Il / elle est + adjectif."),
    t("Elle a les ___ longs et les yeux verts.", "cheveux", "Avoir les cheveux longs, les yeux verts."),
    t("C’est ___ fille très drôle.", "une", "C’est + déterminant + nom : une fille."),
    t("Elle ___ 27 ans.", "a", "L’âge se dit avec avoir."),
    t("Elle est ___ : elle travaille dans un hôpital.", ["infirmière", "médecin", "chirurgienne", "aide-soignante", "pharmacienne"], "Profession sans article, accordée au féminin."),
    t("___ sont ses amis sur la photo.", "Ce", "Ce sont + pluriel."),
  ]),
  {
    type: "production",
    competence: "PE",
    id: "a1-pe-decrire-ami",
    titre: "Je vous présente mon meilleur ami",
    niveau: "A1",
    examens: ["delf"],
    theme: "Identité et présentation",
    duree: 20,
    consigne: "Un site d’échanges linguistiques demande de présenter une personne importante pour vous. Vous décrivez votre meilleur ami ou votre meilleure amie : son nom, son âge, sa profession, son physique, son caractère et ce que vous faites ensemble (40 mots minimum).",
    motsMin: 40,
    motsMax: 70,
    grille: ["Nom, âge et profession de la personne", "Description physique et caractère (au moins deux adjectifs accordés)", "Activités faites ensemble", "C’est / il est (elle est) employés correctement"],
  },

  // ── Aller, venir, faire, prendre ──
  lsT(A1, "a1-ls-aller-venir", "Aller et venir au présent", "Ville et quartier", 5, "Conjuguez aller ou venir au présent.", [
    t("Le samedi, je ___ au marché. (aller)", "vais", "Aller : je vais."),
    t("— D’où ___-vous ? — Du Pérou. (venir)", "venez", "Venir : vous venez."),
    t("Mes enfants ___ à l’école à pied. (aller)", "vont", "Aller : ils vont."),
    t("Elle ___ de Lyon en train. (venir)", "vient", "Venir : elle vient."),
    t("Nous ___ au cinéma ce soir. (aller)", "allons", "Aller : nous allons."),
    t("Ils ___ du Brésil. (venir)", "viennent", "Venir : ils viennent (deux n)."),
  ]),
  lsQ(A1, "a1-ls-faire", "Le verbe faire", "Loisirs", 5, "Choisissez la bonne réponse.", [
    q("Vous ___ du sport ?", "faites", ["faisez", "fais"], "Vous faites : forme irrégulière."),
    q("Le dimanche, nous ___ les courses.", "faisons", ["faitons", "font"], "Nous faisons [fəzɔ̃]."),
    q("Mes parents ___ de la randonnée.", "font", ["faisent", "fait"], "Ils font."),
    q("Tu ___ la cuisine ce soir ?", "fais", ["fait", "faites"], "Tu fais."),
    q("Je fais ___ yoga le matin.", "du", ["de la", "le"], "Faire du + activité au masculin : du yoga."),
    q("Elle fait ___ natation.", "de la", ["du", "la"], "Faire de la + activité au féminin : de la natation."),
  ]),
  lsT(A1, "a1-ls-prendre", "Prendre, apprendre, comprendre", "Ville et quartier", 5, "Conjuguez le verbe au présent.", [
    t("Je ___ le métro tous les matins. (prendre)", "prends", "Je prends."),
    t("Ils ___ le bus de 8 heures. (prendre)", "prennent", "Ils prennent : deux n."),
    t("Nous ___ le français depuis six mois. (apprendre)", "apprenons", "Nous apprenons : un seul n."),
    t("Vous ___ la question ? (comprendre)", "comprenez", "Vous comprenez."),
    t("Elle ___ un café au lait. (prendre)", "prend", "Elle prend : d final muet."),
    t("Mes élèves ___ bien les explications. (comprendre)", "comprennent", "Ils comprennent : deux n."),
  ]),
  lsQ(A1, "a1-ls-irreguliers-melange", "Quatre verbes irréguliers", "Vie quotidienne", 5, "Choisissez la forme correcte.", [
    q("Ils ___ au travail en voiture.", "vont", ["allent", "vais"], "Aller : ils vont."),
    q("Vous ___ un dessert ?", "prenez", ["prendez", "prennez"], "Prendre : vous prenez."),
    q("Qu’est-ce que tu ___ ce week-end ?", "fais", ["faisez", "fait"], "Faire : tu fais."),
    q("Nous ___ de Barcelone.", "venons", ["venez", "viennons"], "Venir : nous venons."),
    q("Je ne ___ pas : vous pouvez répéter ?", "comprends", ["comprend", "comprenez"], "Comprendre : je comprends (avec s)."),
    q("Mon frère ___ à Montréal la semaine prochaine.", "va", ["vas", "allez"], "Aller : il va."),
  ]),
  lsT(A1, "a1-ls-irreguliers-dialogue", "Le week-end de Hugo", "Loisirs", 6, "Complétez le dialogue avec aller, venir, faire ou prendre au présent.", [
    t("— Qu’est-ce que tu ___ ce week-end, Hugo ?", "fais", "Faire : tu fais."),
    t("— Je ___ à la mer avec ma sœur.", "vais", "Aller : je vais."),
    t("— Vous ___ le train ?", "prenez", "Prendre : vous prenez."),
    t("— Non, nous y ___ en voiture.", "allons", "Aller : nous allons. Y remplace « à la mer »."),
    t("— Tu ___ dîner chez moi lundi ?", "viens", "Venir + infinitif : tu viens dîner."),
    t("— Oui, avec plaisir ! Je ___ le train de 19 heures.", "prends", "Prendre + moyen de transport : je prends le train."),
  ]),

  // ── Verbes pronominaux, la journée ──
  lsT(A1, "a1-ls-pronominaux", "Les verbes pronominaux", "Vie quotidienne", 6, "Complétez avec le pronom réfléchi (me, te, se, nous, vous, m’, t’, s’).", [
    t("Je ___ lève à 7 heures.", "me", "Je me lève."),
    t("Tu ___ couches tard ?", "te", "Tu te couches."),
    t("Elle ___ habille dans sa chambre.", "s’", "Se devient s’ devant une voyelle : elle s’habille."),
    t("Nous ___ promenons le dimanche.", "nous", "Nous nous promenons."),
    t("Vous ___ reposez après le travail ?", "vous", "Vous vous reposez."),
    t("Les enfants ___ brossent les dents.", "se", "Ils se brossent."),
  ]),
  lsQ(A1, "a1-ls-pronominaux-negation", "Ne… pas avec un verbe pronominal", "Vie quotidienne", 5, "Choisissez la phrase correcte.", [
    q("Le dimanche…", "je ne me lève pas tôt.", ["je me ne lève pas tôt.", "je ne lève me pas tôt."], "Ne + pronom + verbe + pas."),
    q("Le soir…", "il ne se couche jamais avant minuit.", ["il se ne couche jamais avant minuit.", "il ne se jamais couche avant minuit."], "Ne + pronom + verbe + jamais."),
    q("Le matin…", "nous ne nous dépêchons pas.", ["nous nous ne dépêchons pas.", "nous ne dépêchons nous pas."], "Ne + nous + verbe + pas."),
    q("Pendant les vacances…", "elles ne s’ennuient pas.", ["elles ne se ennuient pas.", "elles s’ennuient ne pas."], "Se devient s’ devant une voyelle : ne s’ennuient pas."),
    q("À l’hôtel…", "tu ne t’habilles pas tout de suite ?", ["tu ne te habilles pas tout de suite ?", "tu t’habilles ne pas tout de suite ?"], "Te devient t’ devant une voyelle."),
  ]),
  lsQ(A1, "a1-ls-frequence", "Toujours, souvent, jamais", "Vie quotidienne", 5, "Choisissez l’adverbe qui convient.", [
    q("Je bois un café tous les matins, sans exception : je bois ___ un café.", "toujours", ["parfois", "jamais"], "Tous les jours sans exception : toujours."),
    q("Il ne mange pas de viande, jamais : il ___ mange ___ de viande.", "ne… jamais", ["ne… toujours", "ne… souvent"], "La négation de fréquence est ne… jamais."),
    q("Nous allons au cinéma trois ou quatre fois par mois : nous y allons ___.", "souvent", ["jamais", "rarement"], "Plusieurs fois par mois : souvent."),
    q("Elle va à la piscine une ou deux fois par an : elle y va ___.", "rarement", ["toujours", "souvent"], "Très peu de fois : rarement."),
    q("Je prends le bus ou le métro, ça dépend : je prends ___ le bus.", "parfois", ["toujours", "ne… jamais"], "De temps en temps : parfois."),
    q("Où placer souvent ? « Je ___ ___ au restaurant. »", "vais souvent", ["souvent vais", "vais au souvent"], "L’adverbe se place après le verbe conjugué : je vais souvent au restaurant."),
  ]),
  lsT(A1, "a1-ls-routine-ordre", "D’abord, ensuite, enfin", "Vie quotidienne", 5, "Complétez avec d’abord, ensuite, puis, après ou enfin.", [
    t("___, je me réveille et je bois un verre d’eau.", ["D’abord", "Tout d’abord"], "Pour la première action : d’abord."),
    t("___, je me douche.", ["Ensuite", "Puis", "Après"], "Pour une action suivante : ensuite, puis ou après."),
    t("Je prends mon petit-déjeuner, ___ je pars au travail.", ["puis", "ensuite", "après"], "Puis relie deux actions qui se suivent."),
    t("Le soir, je dîne. ___ le dîner, je regarde une série.", "Après", "Après + nom : après le dîner."),
    t("___, je me couche vers 23 heures.", "Enfin", "Pour la dernière action : enfin."),
  ]),
  ce(A1, "a1-ce-journee-type", "La journée d’une boulangère", "Travail", 6, "Lisez l’article d’un journal de quartier et répondez aux questions.", {
    titre: "Portrait : Martine, boulangère rue des Lilas",
    contenu: "Martine se lève tous les jours à 3 heures du matin. Elle se prépare vite, puis elle va à pied à la boulangerie. D’abord, elle fait le pain ; ensuite, elle prépare les croissants. Le magasin ouvre à 7 heures. À midi, elle mange un sandwich, puis elle se repose une heure. Elle ne travaille jamais le lundi : c’est son jour de congé. Le soir, elle se couche à 20 heures. « C’est un métier difficile, mais j’adore mes clients ! »",
  }, [
    q("À quelle heure Martine se lève-t-elle ?", "À 3 heures du matin", ["À 7 heures", "À 20 heures"], "« Martine se lève tous les jours à 3 heures du matin »."),
    q("Comment va-t-elle à la boulangerie ?", "À pied", ["En bus", "À vélo"], "« elle va à pied à la boulangerie »."),
    q("Qu’est-ce qu’elle fait en premier ?", "Le pain", ["Les croissants", "Un sandwich"], "« D’abord, elle fait le pain »."),
    q("Quel est son jour de congé ?", "Le lundi", ["Le dimanche", "Le samedi"], "« Elle ne travaille jamais le lundi »."),
    q("Que pense Martine de son métier ?", "C’est difficile, mais elle aime ses clients.", ["C’est facile et elle aime dormir.", "Elle veut changer de métier."], "« C’est un métier difficile, mais j’adore mes clients ! »"),
  ]),
  {
    type: "production",
    competence: "PE",
    id: "a1-pe-ma-journee",
    titre: "Ma journée de travail ou d’études",
    niveau: "A1",
    examens: ["delf"],
    theme: "Vie quotidienne",
    duree: 20,
    consigne: "Votre correspondant français vous demande comment se passe une journée normale pour vous. Vous lui écrivez un courriel : vous racontez votre journée du matin au soir, avec les heures (40 mots minimum).",
    motsMin: 40,
    motsMax: 70,
    grille: ["Courriel amical : formule d’appel et formule finale", "Au moins quatre activités dans l’ordre, avec des heures", "Verbes pronominaux bien conjugués (je me lève…)", "Mots d’enchaînement : d’abord, ensuite, puis, enfin"],
  },
  co(A1, "a1-co-emploi-du-temps", "L’emploi du temps de la semaine", "Vie quotidienne", 5, "Vous écoutez Léo qui parle de sa semaine (deux écoutes). Répondez aux questions.", {
    titre: "Léo parle de sa semaine",
    contenu: "Ma semaine est très organisée. Le lundi et le mercredi, je vais à l’université de 8 heures à 13 heures. L’après-midi, je travaille dans un café. Le mardi soir, je fais de la boxe. Le jeudi, je n’ai pas de cours : je me lève tard, vers 10 heures. Le vendredi soir, je sors avec mes amis. Et le week-end, je me repose !",
  }, [
    q("Quels jours Léo va-t-il à l’université ?", "Le lundi et le mercredi", ["Le mardi et le jeudi", "Le lundi et le vendredi"], "« Le lundi et le mercredi, je vais à l’université »."),
    q("Où travaille-t-il ?", "Dans un café", ["À l’université", "Dans une salle de sport"], "« L’après-midi, je travaille dans un café »."),
    q("Que fait-il le mardi soir ?", "De la boxe", ["Il sort avec ses amis", "Il se repose"], "« Le mardi soir, je fais de la boxe »."),
    q("Pourquoi se lève-t-il tard le jeudi ?", "Il n’a pas de cours.", ["Il est malade.", "Il travaille le soir."], "« Le jeudi, je n’ai pas de cours »."),
  ]),

  // ── Goûts et loisirs ──
  lsT(A1, "a1-ls-gouts-articles", "J’aime le…, je ne mange pas de…", "Loisirs", 5, "Complétez avec le, la, l’, les, du, de la ou de.", [
    t("J’adore ___ musique classique.", "la", "Après adorer : article défini."),
    t("Mon frère déteste ___ épinards.", "les", "Après détester : article défini."),
    t("Je n’aime pas ___ café : je bois du thé.", "le", "Après (ne pas) aimer : article défini, même à la forme négative."),
    t("Le matin, je mange ___ pain avec du beurre.", "du", "Manger + quantité non comptée : partitif du."),
    t("Je ne mange pas ___ viande.", "de", "Après ne… pas (sauf avec aimer, adorer, détester) : de."),
    t("Elle aime beaucoup ___ opéra.", "l’", "Article défini, élidé devant une voyelle : l’opéra."),
  ]),
  lsQ(A1, "a1-ls-jouer-faire", "Jouer au, jouer du, faire du", "Loisirs", 5, "Choisissez la bonne réponse.", [
    q("Il joue ___ football le samedi.", "au", ["du", "le"], "Jouer à + sport : à + le = au football."),
    q("Elle joue ___ piano depuis dix ans.", "du", ["au", "le"], "Jouer de + instrument : de + le = du piano."),
    q("Nous faisons ___ escalade.", "de l’", ["à l’", "l’"], "Faire de + activité ; devant une voyelle : de l’escalade."),
    q("Tu joues ___ guitare ?", "de la", ["à la", "la"], "Jouer de la + instrument féminin."),
    q("Mes grands-parents jouent ___ cartes.", "aux", ["des", "les"], "Jouer à + jeu au pluriel : aux cartes."),
    q("Je ne fais pas ___ sport.", "de", ["du", "le"], "Après la négation : pas de sport."),
  ]),
  lsQ(A1, "a1-ls-gouts-intensite", "Du plus au moins", "Loisirs", 5, "Choisissez la bonne réponse.", [
    q("Quelle phrase exprime le goût le plus fort ?", "J’adore le chocolat.", ["J’aime bien le chocolat.", "Je n’aime pas trop le chocolat."], "Adorer est plus fort qu’aimer bien."),
    q("Quelle phrase exprime le goût le plus négatif ?", "Je déteste le froid.", ["Je n’aime pas trop le froid.", "J’aime bien le froid."], "Détester est le plus négatif."),
    q("« J’aime bien le jazz » signifie…", "J’aime le jazz, sans passion.", ["Je déteste le jazz.", "Le jazz est ma passion."], "Aimer bien : un goût modéré."),
    q("— J’adore la danse. — ___", "Moi aussi !", ["Moi non plus !", "Moi si !"], "Accord avec une phrase positive : moi aussi."),
    q("— Je n’aime pas le rap. — ___", "Moi non plus.", ["Moi aussi.", "Moi oui non."], "Accord avec une phrase négative : moi non plus."),
    q("— Je n’aime pas les chats. — Moi, ___ ! Je les adore.", "si", ["aussi", "non plus"], "Désaccord avec une phrase négative : moi si."),
  ]),
  lsT(A1, "a1-ls-gouts-infinitif", "Aimer + infinitif", "Loisirs", 5, "Complétez avec un verbe à l’infinitif.", [
    t("J’adore ___ des romans policiers.", "lire", "Lire des romans."),
    t("Il déteste ___ la vaisselle.", "faire", "Faire la vaisselle."),
    t("Nous aimons ___ en famille le dimanche.", ["déjeuner", "dîner", "manger", "cuisiner", "jouer"], "Aimer + infinitif : déjeuner, dîner, manger…"),
    t("Tu aimes ___ de la musique ?", "écouter", "Écouter de la musique."),
    t("Elle n’aime pas ___ : elle préfère rester à la maison.", ["sortir", "voyager"], "Ne pas aimer + infinitif ; le contraire de rester à la maison : sortir."),
    t("Mon père adore ___ du vélo en montagne.", "faire", "Faire du vélo."),
  ]),

  // ── Partitifs et quantités ──
  lsT(A1, "a1-ls-partitifs", "Du, de la, de l’, des", "Courses et achats", 6, "Complétez avec du, de la, de l’ ou des.", [
    t("Au petit-déjeuner, je bois ___ thé.", "du", "Thé est masculin, non compté : du thé."),
    t("Je mets ___ confiture sur mon pain.", "de la", "Confiture est féminin : de la confiture."),
    t("Les enfants boivent ___ eau.", "de l’", "Devant une voyelle : de l’eau."),
    t("Pour la salade, j’achète ___ tomates.", "des", "Plusieurs choses comptables : des tomates."),
    t("Tu veux ___ sucre dans ton café ?", "du", "Sucre est masculin : du sucre."),
    t("Ce soir, nous mangeons ___ poisson.", "du", "Poisson (aliment) est masculin : du poisson."),
  ]),
  lsQ(A1, "a1-ls-partitifs-negation", "Pas de, plus de", "Courses et achats", 5, "Choisissez la bonne réponse.", [
    q("Il ne boit pas ___ alcool.", "d’", ["de l’", "l’"], "Après la négation : de, élidé en d’ devant une voyelle."),
    q("Il n’y a plus ___ lait dans le frigo.", "de", ["du", "le"], "Ne… plus : de lait."),
    q("Je ne mange pas ___ sucre.", "de", ["du", "des"], "Pas de sucre."),
    q("Désolé, nous n’avons plus ___ croissants.", "de", ["des", "les"], "Plus de croissants."),
    q("Ce n’est pas ___ eau, c’est de la limonade.", "de l’", ["d’", "de"], "Avec c’est / ce n’est pas, l’article ne change pas : ce n’est pas de l’eau."),
    q("Elle n’aime pas ___ fromage.", "le", ["de", "du"], "Avec aimer, on garde l’article défini : elle n’aime pas le fromage."),
  ]),
  lsT(A1, "a1-ls-quantites", "Un kilo de, une bouteille de", "Courses et achats", 5, "Complétez la liste de courses avec un mot de quantité.", [
    t("un ___ de pommes de terre (1 kg)", "kilo", "Un kilo de pommes de terre."),
    t("une ___ d’huile d’olive", "bouteille", "Une bouteille d’huile."),
    t("un ___ de pâtes", "paquet", "Un paquet de pâtes."),
    t("une ___ de thon", "boîte", "Une boîte de thon (une conserve)."),
    t("six ___ de jambon", "tranches", "Une tranche de jambon, six tranches."),
    t("une ___ d’œufs (12 œufs)", "douzaine", "Une douzaine = 12."),
  ]),
  lsQ(A1, "a1-ls-beaucoup-peu", "Beaucoup de, un peu de, trop de", "Courses et achats", 5, "Choisissez la bonne réponse.", [
    q("Il y a beaucoup ___ monde au marché.", "de", ["du", "des"], "Beaucoup de + nom, sans article."),
    q("Je voudrais un peu ___ sucre.", "de", ["du", "le"], "Un peu de sucre."),
    q("Ce plat est trop salé : il y a trop ___ sel.", "de", ["du", "des"], "Trop de sel."),
    q("Tu as assez ___ argent ?", "d’", ["de l’", "des"], "Assez de, élidé devant une voyelle : assez d’argent."),
    q("Mon fils mange ___ légumes : seulement des pâtes !", "peu de", ["beaucoup de", "trop des"], "Peu de = une petite quantité (sens négatif)."),
    q("Pour ce gâteau, il faut ___ beurre : 250 grammes.", "beaucoup de", ["beaucoup du", "beaucoup le"], "Beaucoup de, jamais « beaucoup du »."),
  ]),

  // ── Acheter, commander ──
  lsQ(A1, "a1-ls-commander", "Commander poliment", "Courses et achats", 5, "Choisissez la phrase la plus polie et correcte.", [
    q("Au café :", "Je voudrais un thé, s’il vous plaît.", ["Je veux un thé.", "Donne-moi un thé."], "Je voudrais + s’il vous plaît : demande polie."),
    q("Pour demander un prix :", "C’est combien, s’il vous plaît ?", ["Combien vous coûtez ?", "C’est quel argent ?"], "C’est combien ? / Ça coûte combien ?"),
    q("Pour demander le total :", "Ça fait combien ?", ["Ça fait quoi ?", "Combien c’est fait ?"], "Ça fait combien ? : pour le total."),
    q("Au restaurant, à la fin du repas :", "L’addition, s’il vous plaît.", ["La facture de manger, s’il vous plaît.", "Le prix, maintenant !"], "Au restaurant, on demande l’addition."),
    q("La vendeuse dit : « Et avec ceci ? » Vous ne voulez rien d’autre :", "C’est tout, merci.", ["C’est ceci, merci.", "Avec rien."], "« Et avec ceci ? » = vous voulez autre chose ? On répond : c’est tout."),
    q("Pour payer :", "Je peux payer par carte ?", ["Je peux payer avec carte ?", "Je paie en carte ?"], "On dit payer par carte, en espèces."),
  ]),
  lsQ(A1, "a1-ls-commerces", "Où acheter ?", "Courses et achats", 5, "Où achetez-vous ces produits ?", [
    q("du pain et des croissants", "à la boulangerie", ["à la boucherie", "à la librairie"], "Le boulanger vend du pain."),
    q("un steak et du poulet", "à la boucherie", ["à la poissonnerie", "à la pharmacie"], "Le boucher vend de la viande."),
    q("des médicaments", "à la pharmacie", ["à la droguerie", "chez le boucher"], "On achète les médicaments à la pharmacie."),
    q("un roman et un dictionnaire", "à la librairie", ["à la bibliothèque", "à la boulangerie"], "La librairie vend des livres ; la bibliothèque les prête."),
    q("des crevettes et du saumon", "à la poissonnerie", ["à la boucherie", "à la boulangerie"], "Le poissonnier vend du poisson et des fruits de mer."),
    q("une tarte au citron", "à la pâtisserie", ["à la pharmacie", "à la quincaillerie"], "Le pâtissier vend des gâteaux."),
  ]),
  lsT(A1, "a1-ls-acheter-dialogue", "Un dialogue à la boulangerie", "Courses et achats", 6, "Complétez le dialogue avec un seul mot.", [
    t("— ___, madame !", ["Bonjour", "Bonsoir"], "On salue en entrant."),
    t("— Bonjour. Je ___ deux croissants et une baguette, s’il vous plaît.", "voudrais", "Je voudrais : demande polie."),
    t("— Voilà. Et avec ___ ?", ["ceci", "ça"], "« Et avec ceci ? » ou « Et avec ça ? »"),
    t("— C’est tout. Ça ___ combien ?", "fait", "Ça fait combien ? : le total."),
    t("— Trois euros quarante. Vous payez ___ carte ?", "par", "Payer par carte."),
    t("— Non, en espèces. Voilà. Merci, au ___ !", "revoir", "On dit au revoir en sortant."),
  ]),
  co(A1, "a1-co-boulangerie", "À la boulangerie", "Courses et achats", 5, "Vous écoutez un dialogue dans une boulangerie (deux écoutes). Répondez aux questions.", {
    titre: "Dialogue",
    contenu: "Boulanger : Bonjour monsieur !\nClient : Bonjour. Je voudrais une baguette et quatre croissants, s’il vous plaît.\nBoulanger : Je suis désolé, il me reste seulement deux croissants.\nClient : Bon, alors deux croissants et deux pains au chocolat.\nBoulanger : Très bien. Et avec ceci ?\nClient : C’est tout. Ça fait combien ?\nBoulanger : Six euros dix, s’il vous plaît.\nClient : Voilà dix euros.\nBoulanger : Et voici votre monnaie : trois euros quatre-vingt-dix. Bonne journée !",
  }, [
    q("Combien de croissants le client achète-t-il ?", "Deux", ["Quatre", "Six"], "Il en voulait quatre, mais il n’en reste que deux."),
    q("Qu’est-ce qu’il achète aussi ?", "Une baguette et deux pains au chocolat", ["Deux baguettes", "Une tarte"], "« une baguette » puis « deux pains au chocolat »."),
    q("Combien paie-t-il ?", "6,10 €", ["10 €", "3,90 €"], "« Six euros dix »."),
    q("Le boulanger lui rend…", "3,90 €", ["4,90 €", "6,10 €"], "10 € − 6,10 € = 3,90 €."),
  ]),

  // ── Démonstratifs, vêtements, couleurs ──
  lsT(A1, "a1-ls-demonstratifs", "Ce, cet, cette, ces", "Courses et achats", 5, "Complétez avec ce, cet, cette ou ces.", [
    t("J’aime beaucoup ___ robe rouge.", "cette", "Robe est féminin : cette."),
    t("Combien coûte ___ manteau ?", "ce", "Manteau est masculin, consonne : ce."),
    t("___ anorak est imperméable.", "Cet", "Anorak est masculin et commence par une voyelle : cet."),
    t("Je peux essayer ___ chaussures ?", "ces", "Pluriel : ces."),
    t("___ homme est le vendeur.", "Cet", "Homme commence par un h muet : cet."),
    t("___ pull est en laine.", "Ce", "Pull est masculin : ce."),
  ]),
  lsQ(A1, "a1-ls-cet-cette", "Cet ou cette ?", "Courses et achats", 4, "Choisissez le démonstratif correct.", [
    q("___ hôtel est très confortable.", "Cet", ["Cette", "Ce"], "Hôtel est masculin, h muet : cet hôtel."),
    q("___ écharpe est douce.", "Cette", ["Cet", "Ce"], "Écharpe est féminin : cette écharpe."),
    q("___ ordinateur est neuf.", "Cet", ["Cette", "Ce"], "Ordinateur est masculin, voyelle : cet ordinateur."),
    q("___ affiche est jolie.", "Cette", ["Cet", "Ces"], "Affiche est féminin : cette affiche."),
    q("___ été, nous partons en Grèce.", "Cet", ["Cette", "Ce"], "Été est masculin, voyelle : cet été."),
  ]),
  lsQ(A1, "a1-ls-couleurs", "Les couleurs", "Courses et achats", 5, "Choisissez la forme correcte de l’adjectif de couleur.", [
    q("une chemise ___", "blanche", ["blanc", "blance"], "Blanc → blanche au féminin."),
    q("des chaussures ___", "noires", ["noir", "noirs"], "Féminin pluriel : noires."),
    q("une jupe ___", "violette", ["violet", "violete"], "Violet → violette."),
    q("des yeux ___", "marron", ["marrons", "marronnes"], "Marron ne s’accorde pas."),
    q("une veste ___", "grise", ["gris", "grisse"], "Gris → grise."),
    q("des sacs ___", "orange", ["oranges", "orangés"], "Orange (couleur) ne s’accorde pas."),
  ]),
  lsT(A1, "a1-ls-demonstratifs-magasin", "Dans un magasin de vêtements", "Courses et achats", 6, "Complétez le dialogue avec un seul mot.", [
    t("— Bonjour, je peux essayer ___ veste bleue ?", "cette", "Veste est féminin : cette veste."),
    t("— Bien sûr. Vous faites ___ taille ?", "quelle", "Quelle taille ? : taille est féminin."),
    t("— Du 40. Et ___ pantalon, il existe en noir ?", "ce", "Pantalon est masculin : ce pantalon."),
    t("— Oui, et aussi en ___ (comme le ciel).", "bleu", "Le ciel est bleu."),
    t("— Les cabines sont où ? — Au fond, à ___ de la caisse.", "côté", "À côté de : près de."),
    t("— ___ chaussures sont en promotion aussi ?", "Ces", "Pluriel : ces chaussures."),
  ]),
  lsQ(A1, "a1-ls-vetements", "Les vêtements", "Courses et achats", 5, "Choisissez le mot qui convient.", [
    q("Il pleut : je prends mon ___.", "imperméable", ["maillot de bain", "short"], "Un imperméable protège de la pluie."),
    q("Il fait très froid : je mets des ___ et une écharpe.", "gants", ["sandales", "lunettes de soleil"], "Les gants protègent les mains du froid."),
    q("Pour aller à la plage, je prends mon ___.", "maillot de bain", ["manteau", "costume"], "On se baigne en maillot de bain."),
    q("Pour un mariage, il porte un ___ et une cravate.", "costume", ["pyjama", "jogging"], "Un costume pour une occasion élégante."),
    q("Aux pieds, je porte des ___.", "chaussures", ["chapeaux", "chemises"], "Les chaussures se portent aux pieds."),
    q("Sur la tête, elle porte un ___.", "chapeau", ["pantalon", "pull"], "Un chapeau se porte sur la tête."),
  ]),
  co(A1, "a1-co-magasin-vetements", "Au magasin de vêtements", "Courses et achats", 5, "Vous écoutez un dialogue dans un magasin (deux écoutes). Répondez aux questions.", {
    titre: "Dialogue",
    contenu: "Vendeuse : Bonjour madame, je peux vous aider ?\nCliente : Oui, je cherche un manteau pour l’hiver.\nVendeuse : Ce manteau gris est très chaud. Vous faites quelle taille ?\nCliente : Du 38. Il coûte combien ?\nVendeuse : Cent vingt euros. Mais cet anorak bleu est en promotion : soixante-quinze euros.\nCliente : Je peux essayer l’anorak ?\nVendeuse : Bien sûr, la cabine est à gauche.\nCliente : Il est parfait. Je le prends !",
  }, [
    q("Qu’est-ce que la cliente cherche ?", "Un manteau pour l’hiver", ["Une robe pour l’été", "Des chaussures"], "« je cherche un manteau pour l’hiver »."),
    q("Quelle taille fait-elle ?", "38", ["36", "40"], "« Du 38 »."),
    q("Combien coûte l’anorak ?", "75 €", ["120 €", "65 €"], "« soixante-quinze euros »."),
    q("Qu’est-ce qu’elle achète ?", "L’anorak bleu", ["Le manteau gris", "Rien"], "Elle essaie l’anorak : « Il est parfait. Je le prends ! »"),
  ]),

  // ── Vouloir, pouvoir, devoir ──
  lsT(A1, "a1-ls-modaux", "Vouloir, pouvoir, devoir", "Vie quotidienne", 6, "Conjuguez le verbe au présent.", [
    t("Tu ___ venir au cinéma avec nous ? (vouloir)", "veux", "Tu veux."),
    t("Désolé, je ne ___ pas : je travaille. (pouvoir)", "peux", "Je peux."),
    t("Les élèves ___ arriver à l’heure. (devoir)", "doivent", "Ils doivent."),
    t("Nous ___ visiter le musée demain. (vouloir)", "voulons", "Nous voulons."),
    t("Vous ___ parler plus lentement, s’il vous plaît ? (pouvoir)", "pouvez", "Vous pouvez."),
    t("Mes amis ___ partir en vacances en août. (vouloir)", "veulent", "Ils veulent."),
  ]),
  lsQ(A1, "a1-ls-modaux-sens", "Souhait, permission ou obligation ?", "Vie quotidienne", 5, "Choisissez le verbe qui convient.", [
    q("À la bibliothèque, on ___ parler doucement. (c’est la règle)", "doit", ["veut", "peut"], "Une règle, une obligation : devoir."),
    q("— Je ___ ouvrir la fenêtre ? — Oui, bien sûr.", "peux", ["dois", "veux"], "Demander la permission : pouvoir."),
    q("J’ai faim : je ___ manger une pizza !", "veux", ["dois", "peux"], "Un désir : vouloir."),
    q("Mon fils a 5 ans : il ne ___ pas encore lire.", "sait", ["doit", "veut"], "Une capacité apprise (lire, nager) : savoir. Pouvoir indique plutôt une possibilité."),
    q("Je suis malade : je ___ aller chez le médecin.", "dois", ["veux bien", "peux bien"], "Une nécessité : devoir."),
    q("Au restaurant : « Je ___ réserver une table pour ce soir. »", "voudrais", ["veux", "dois"], "Demande polie : je voudrais."),
  ]),
  lsQ(A1, "a1-ls-modaux-infinitif", "Verbe + infinitif", "Vie quotidienne", 5, "Choisissez la phrase correcte.", [
    q("Ce soir…", "je dois faire mes devoirs.", ["je dois fais mes devoirs.", "je dois de faire mes devoirs."], "Devoir + infinitif, sans préposition."),
    q("Le samedi…", "nous voulons dormir tard.", ["nous voulons dormons tard.", "nous voulons à dormir tard."], "Vouloir + infinitif."),
    q("Excusez-moi…", "vous pouvez m’aider ?", ["vous pouvez m’aidez ?", "vous pouvez de m’aider ?"], "Pouvoir + infinitif : aider (et non aidez)."),
    q("Désolée…", "je ne peux pas venir.", ["je ne peux venir pas.", "je peux ne pas venir pas."], "Ne… pas entoure le verbe conjugué : je ne peux pas venir."),
    q("Dans le train…", "on ne doit pas fumer.", ["on doit ne fumer pas.", "on ne doit fumer pas."], "On ne doit pas fumer."),
  ]),
  lsT(A1, "a1-ls-modaux-dialogue", "Une invitation", "Loisirs", 6, "Complétez le dialogue avec vouloir, pouvoir ou devoir au présent.", [
    t("— Salut Inès ! Tu ___ venir à ma fête samedi ?", "veux", "Proposer : tu veux venir ?"),
    t("— Oh, merci ! Mais je ne ___ pas : je pars à Lyon.", "peux", "Refuser : je ne peux pas."),
    t("— Dommage ! Et ton frère, il ___ venir ?", "peut", "Il peut : une possibilité."),
    t("— Non, il ___ travailler samedi soir.", "doit", "Une obligation : il doit travailler."),
    t("— Et dimanche, vous ___ déjeuner avec nous ?", "voulez", "Proposer à deux personnes : vous voulez ?"),
    t("— Oui, avec plaisir ! Nous ___ apporter le dessert.", "pouvons", "Proposer son aide : nous pouvons apporter…"),
  ]),

  // ── Villes, pays, lieux ──
  lsT(A1, "a1-ls-pays-prepositions", "À, en, au, aux + ville ou pays", "Voyages", 6, "Complétez avec à, en, au ou aux.", [
    t("J’habite ___ Lima.", "à", "Ville : à."),
    t("Ma sœur travaille ___ Allemagne.", "en", "Pays féminin : en."),
    t("Nous passons nos vacances ___ Maroc.", "au", "Pays masculin : au."),
    t("Mon cousin fait ses études ___ États-Unis.", "aux", "Pays pluriel : aux."),
    t("Elle vit ___ Mexique depuis deux ans.", "au", "Le Mexique est masculin (malgré le e final) : au Mexique."),
    t("Ils partent ___ Équateur.", "en", "Pays masculin commençant par une voyelle : en Équateur."),
  ]),
  lsT(A1, "a1-ls-a-la-au", "Au cinéma, à la gare", "Ville et quartier", 5, "Complétez avec au, à la, à l’ ou aux.", [
    t("Ce soir, nous allons ___ cinéma.", "au", "À + le = au."),
    t("Je vais ___ gare pour prendre le train.", "à la", "Féminin : à la gare."),
    t("Les enfants sont ___ école.", "à l’", "Devant une voyelle : à l’école."),
    t("Après le match, les joueurs vont ___ vestiaires.", "aux", "À + les = aux vestiaires."),
    t("Le dimanche, ils vont ___ marché.", "au", "À + le = au marché."),
    t("Ma grand-mère est ___ hôpital.", "à l’", "Hôpital commence par un h muet : à l’hôpital."),
  ]),
  lsQ(A1, "a1-ls-venir-de", "Je viens de…", "Voyages", 5, "Choisissez la bonne réponse.", [
    q("Je viens ___ Colombie.", "de", ["du", "en"], "Pays féminin : de Colombie."),
    q("Il vient ___ Japon.", "du", ["de", "au"], "Pays masculin : du Japon."),
    q("Nous venons ___ Pays-Bas.", "des", ["du", "de"], "Pays pluriel : des Pays-Bas."),
    q("Elle vient ___ Montréal.", "de", ["du", "à"], "Ville : de Montréal."),
    q("Vous venez ___ Italie ?", "d’", ["de l’", "du"], "Pays féminin commençant par une voyelle : d’Italie."),
    q("Ils viennent ___ Pérou.", "du", ["de", "des"], "Pays masculin : du Pérou."),
  ]),
  lsQ(A1, "a1-ls-chez", "Chez ou à ?", "Ville et quartier", 5, "Choisissez la bonne réponse.", [
    q("J’ai mal aux dents : je vais ___ dentiste.", "chez le", ["au", "à la"], "Avec une personne : chez le dentiste."),
    q("Je vais ___ pharmacie.", "à la", ["chez la", "en"], "Avec un lieu : à la pharmacie."),
    q("Ce soir, on dîne ___ moi.", "chez", ["à", "au"], "Chez + pronom : chez moi = dans ma maison."),
    q("Elle va ___ coiffeur samedi.", "chez le", ["à la", "en"], "Avec une personne : chez le coiffeur."),
    q("Nous allons ___ boulangerie.", "à la", ["chez la", "au"], "Avec un lieu : à la boulangerie (mais chez le boulanger)."),
    q("Tu viens ___ Paul ce week-end ?", "chez", ["à", "au"], "Chez + nom de personne : chez Paul."),
  ]),
  ce(A1, "a1-ce-voyage-europe", "Un voyage en Europe", "Voyages", 6, "Lisez le message d’Andrea sur un réseau social et répondez aux questions.", {
    titre: "Andrea — Mon grand voyage !",
    contenu: "Bonjour à tous ! Je suis équatorienne et j’habite à Guayaquil. Cet été, je fais un grand voyage en Europe avec ma cousine Lucía. Nous arrivons à Madrid le 2 juillet. Ensuite, nous allons au Portugal, à Lisbonne, en train. Le 15 juillet, nous partons en France : quatre jours à Paris ! Pour finir, nous allons aux Pays-Bas, à Amsterdam. Nous revenons en Équateur le 30 juillet. Vous avez des conseils ?",
  }, [
    q("Andrea vient…", "d’Équateur", ["d’Espagne", "du Portugal"], "« Je suis équatorienne et j’habite à Guayaquil »."),
    q("Dans quelle ville arrivent-elles en Europe ?", "À Madrid", ["À Lisbonne", "À Paris"], "« Nous arrivons à Madrid le 2 juillet »."),
    q("Comment vont-elles au Portugal ?", "En train", ["En avion", "En voiture"], "« nous allons au Portugal, à Lisbonne, en train »."),
    q("Combien de jours restent-elles à Paris ?", "Quatre", ["Quinze", "Deux"], "« quatre jours à Paris »."),
    q("Quel est le dernier pays du voyage ?", "Les Pays-Bas", ["La France", "L’Espagne"], "« Pour finir, nous allons aux Pays-Bas »."),
  ]),

  // ── Localiser, itinéraire ──
  lsQ(A1, "a1-ls-localisation", "Sur, sous, devant, derrière", "Logement", 5, "Choisissez la préposition qui convient.", [
    q("Le livre est ___ la table : on le voit sur le plateau de la table.", "sur", ["sous", "dans"], "Sur : au-dessus, en contact."),
    q("Le chat dort ___ le lit : on ne le voit pas.", "sous", ["sur", "devant"], "Sous : en dessous."),
    q("Les clés sont ___ mon sac.", "dans", ["sur", "entre"], "Dans : à l’intérieur."),
    q("La voiture est garée ___ la maison, côté rue.", "devant", ["derrière", "sous"], "Devant : du côté de la façade."),
    q("Le jardin est ___ la maison, on ne le voit pas de la rue.", "derrière", ["devant", "sur"], "Derrière : à l’arrière."),
    q("La pharmacie est ___ la banque et la poste.", "entre", ["dans", "sous"], "Entre… et… : au milieu de deux choses."),
  ]),
  lsQ(A1, "a1-ls-a-cote-de", "À côté du, en face de la", "Ville et quartier", 5, "Choisissez la bonne réponse.", [
    q("Le café est à côté ___ cinéma.", "du", ["de le", "de"], "De + le = du : à côté du cinéma."),
    q("La boulangerie est en face ___ gare.", "de la", ["du", "des"], "Gare est féminin : en face de la gare."),
    q("L’hôtel est près ___ aéroport.", "de l’", ["du", "de le"], "Devant une voyelle : de l’aéroport."),
    q("Le parking est au bout ___ rue.", "de la", ["du", "à la"], "Au bout de la rue."),
    q("Le musée est loin ___ centre-ville.", "du", ["de la", "des"], "Centre-ville est masculin : du centre-ville."),
    q("Les toilettes sont à gauche ___ escaliers.", "des", ["de les", "du"], "De + les = des : à gauche des escaliers."),
  ]),
  lsT(A1, "a1-ls-imperatif", "L’impératif pour indiquer le chemin", "Ville et quartier", 6, "Conjuguez le verbe à l’impératif (vous ou tu).", [
    t("___ tout droit jusqu’au feu. (aller, vous)", "Allez", "Impératif, vous : allez."),
    t("___ la deuxième rue à droite. (prendre, vous)", "Prenez", "Impératif, vous : prenez."),
    t("___ à gauche après la boulangerie. (tourner, tu)", "Tourne", "Impératif, tu, verbe en -er : tourne, sans s."),
    t("___ la place, la poste est en face. (traverser, vous)", "Traversez", "Impératif, vous : traversez."),
    t("___ tout droit, c’est à cinq minutes. (continuer, tu)", "Continue", "Impératif, tu : continue, sans s."),
    t("___ le bus 12, c’est plus rapide. (prendre, tu)", "Prends", "Impératif, tu : prends (verbe en -re, avec s)."),
  ]),
  lsQ(A1, "a1-ls-itineraire", "Comprendre un itinéraire", "Ville et quartier", 5, "Choisissez la bonne réponse.", [
    q("« Allez tout droit » signifie…", "continuez devant vous, sans tourner", ["tournez à droite", "revenez en arrière"], "Tout droit ≠ à droite."),
    q("« Prenez la première à gauche » signifie…", "tournez dans la première rue à gauche", ["prenez le premier bus", "allez à gauche de la place"], "La première (rue) à gauche."),
    q("« C’est au coin de la rue » signifie…", "à l’angle de deux rues", ["au milieu de la rue", "très loin"], "Le coin = l’angle."),
    q("Pour demander poliment le chemin, on dit :", "Excusez-moi, pour aller à la gare, s’il vous plaît ?", ["Où est gare ?", "Donnez-moi la gare !"], "Excusez-moi + pour aller à… + s’il vous plaît."),
    q("La forme négative de « Traversez ici » est…", "Ne traversez pas ici.", ["Traversez ne pas ici.", "Pas traversez ici."], "Ne… pas entoure le verbe à l’impératif."),
  ]),
  co(A1, "a1-co-itineraire", "Demander son chemin", "Ville et quartier", 5, "Vous écoutez une touriste qui demande son chemin (deux écoutes). Répondez aux questions.", {
    titre: "Dans la rue",
    contenu: "Touriste : Excusez-moi, monsieur. Pour aller au musée des Beaux-Arts, s’il vous plaît ?\nPassant : Le musée ? Alors, allez tout droit jusqu’à la place. Là, tournez à droite, rue Victor-Hugo. Prenez la deuxième rue à gauche. Le musée est en face d’un grand parc.\nTouriste : C’est loin ?\nPassant : Non, à dix minutes à pied.\nTouriste : Merci beaucoup !\nPassant : Je vous en prie.",
  }, [
    q("Où va la touriste ?", "Au musée des Beaux-Arts", ["Au parc", "À la place Victor-Hugo"], "« Pour aller au musée des Beaux-Arts »."),
    q("Qu’est-ce qu’elle doit faire à la place ?", "Tourner à droite", ["Tourner à gauche", "Aller tout droit"], "« Là, tournez à droite »."),
    q("Quelle rue doit-elle prendre ensuite ?", "La deuxième à gauche", ["La première à droite", "La deuxième à droite"], "« Prenez la deuxième rue à gauche »."),
    q("Où est le musée ?", "En face d’un parc", ["À côté de la place", "Derrière la gare"], "« en face d’un grand parc »."),
    q("Combien de temps faut-il ?", "Dix minutes à pied", ["Deux minutes", "Dix minutes en bus"], "« à dix minutes à pied »."),
  ]),
  ce(A1, "a1-ce-plan-quartier", "Bienvenue dans la résidence", "Logement", 6, "Lisez le mot d’accueil d’une résidence étudiante et répondez aux questions.", {
    titre: "Résidence Les Tilleuls — Informations pratiques",
    contenu: "Bienvenue ! Votre studio est au deuxième étage. La laverie est au sous-sol, à côté du local à vélos. La salle commune est au rez-de-chaussée, en face de l’accueil. Pour faire vos courses, sortez de la résidence et tournez à gauche : le supermarché est à 200 mètres, à côté de la pharmacie. L’arrêt de bus est devant la résidence. Ne laissez pas vos vélos dans le couloir !",
  }, [
    q("Où est la laverie ?", "Au sous-sol", ["Au deuxième étage", "Au rez-de-chaussée"], "« La laverie est au sous-sol »."),
    q("La salle commune est…", "en face de l’accueil", ["à côté du local à vélos", "devant la résidence"], "« au rez-de-chaussée, en face de l’accueil »."),
    q("Pour aller au supermarché, il faut…", "tourner à gauche en sortant", ["tourner à droite en sortant", "prendre le bus"], "« sortez de la résidence et tournez à gauche »."),
    q("Où est l’arrêt de bus ?", "Devant la résidence", ["À côté de la pharmacie", "Derrière la résidence"], "« L’arrêt de bus est devant la résidence »."),
    q("Qu’est-ce qui est interdit ?", "Laisser son vélo dans le couloir", ["Utiliser la laverie", "Aller à la salle commune"], "« Ne laissez pas vos vélos dans le couloir ! »"),
  ]),
  {
    type: "oral",
    competence: "PO",
    id: "a1-po-demander-chemin",
    titre: "Dialogue simulé : demander son chemin",
    niveau: "A1",
    examens: ["delf"],
    theme: "Ville et quartier",
    duree: 7,
    consigne: "Préparation : 5 minutes. Vous êtes en visite dans une ville française. Vous voulez aller au musée, puis trouver un restaurant. L’examinateur joue un passant : vous demandez votre chemin, vous vérifiez la distance et vous remerciez. Durée : 2 minutes environ.",
    preparation: 5,
    parole: 2,
    documents: [{ titre: "Votre plan (simplifié)", texte: "Vous êtes : place de la Mairie\nMusée d’histoire : ?\nRestaurant « Le Bouchon » : ?\nArrêt de bus : devant la mairie" }],
    points: ["J’ai salué et attiré l’attention poliment (Excusez-moi…)", "J’ai demandé le chemin pour deux lieux", "J’ai vérifié une information (C’est loin ? C’est à droite ?)", "J’ai remercié et pris congé", "J’ai vouvoyé le passant"],
    aide: ["Excusez-moi, monsieur, pour aller au musée, s’il vous plaît ?", "C’est loin d’ici ?", "Je tourne à droite ou à gauche ?", "Merci beaucoup, bonne journée !"],
  },

  // ── Formulaires (DELF A1, PE exercice 1) ──
  formulaireA1("a1-pe-fiche-cuisine", "S’inscrire à un atelier de cuisine", "Loisirs", "Vous voulez participer à un atelier de cuisine française dans votre ville.", "Atelier « Saveurs de France » — inscription", ["Nom", "Prénom", "Âge", "Nationalité", "Adresse électronique", "Profession", "Plat préféré", "Jour préféré pour l’atelier", "Allergies alimentaires", "Pourquoi voulez-vous participer ? (une phrase)"]),
  formulaireA1("a1-pe-fiche-transport", "Demander une carte de transport", "Ville et quartier", "Vous habitez maintenant à Toulouse et vous demandez une carte d’abonnement pour le bus et le métro.", "Demande de carte Tisséo — abonnement mensuel", ["Nom", "Prénom", "Date de naissance", "Adresse", "Code postal et ville", "Numéro de téléphone", "Statut (étudiant, salarié…)", "Ligne de bus ou de métro la plus utilisée", "Début de l’abonnement (mois)", "Comment allez-vous utiliser cette carte ? (une phrase)"]),
  formulaireA1("a1-pe-fiche-association", "Devenir bénévole dans une association", "Vie quotidienne", "Vous voulez aider une association de quartier qui organise des activités pour les enfants.", "Association Quartier Solidaire — fiche de bénévole", ["Nom", "Prénom", "Âge", "Pays d’origine", "Langues parlées", "Téléphone", "Jours disponibles", "Activité que vous pouvez proposer (sport, musique, dessin…)", "Expérience avec les enfants (oui / non)", "Pourquoi voulez-vous être bénévole ? (une phrase)"]),
  formulaireA1("a1-pe-fiche-location-vacances", "Réserver un gîte pour les vacances", "Voyages", "Vous partez une semaine en vacances en Bretagne avec votre famille. Vous réservez un gîte (une maison de vacances) sur un site internet.", "Gîte « Les Embruns » — demande de réservation", ["Nom", "Prénom", "Ville et pays de résidence", "Adresse électronique", "Date d’arrivée", "Date de départ", "Nombre d’adultes", "Nombre d’enfants (et âges)", "Animal (oui / non)", "Message pour le propriétaire (une phrase)"]),
  formulaireA1("a1-pe-fiche-concours", "Participer à un concours photo", "Loisirs", "La mairie de votre ville organise un concours de photos sur le thème « Ma ville ». Vous vous inscrivez.", "Concours photo « Ma ville » — bulletin de participation", ["Nom", "Prénom", "Date de naissance", "Ville", "Profession", "Titre de la photo", "Lieu de la photo", "Date de la photo", "Appareil utilisé (téléphone, appareil photo)", "Pourquoi avez-vous choisi ce lieu ? (une phrase)"]),
  formulaireA1("a1-pe-fiche-salle-sport", "S’inscrire à la salle de sport", "Loisirs", "Vous voulez faire du sport et vous vous inscrivez dans une salle de sport près de chez vous.", "Club Forme et Santé — fiche d’inscription", ["Nom", "Prénom", "Sexe", "Date de naissance", "Adresse", "Téléphone", "Sport(s) pratiqué(s)", "Horaires souhaités", "Abonnement choisi (mois / année)", "Quel est votre objectif ? (une phrase)"]),
  lsQ(A1, "a1-ls-formulaire-rubriques", "Comprendre les rubriques d’un formulaire", "Identité et présentation", 5, "Choisissez la réponse qui correspond à la rubrique.", [
    q("Nom :", "Rodríguez", ["Camila", "colombienne"], "Le nom, c’est le nom de famille ; le prénom, c’est Camila."),
    q("Prénom :", "Camila", ["Rodríguez", "Bogotá"], "Le prénom est le nom personnel."),
    q("Nationalité :", "colombienne", ["Colombie", "Bogotá"], "La nationalité est un adjectif ; le pays est la Colombie."),
    q("Lieu de naissance :", "Bogotá (Colombie)", ["12/05/2001", "étudiante"], "Le lieu = une ville, un pays ; la date = un jour."),
    q("Situation de famille :", "célibataire", ["deux enfants et un chat", "en bonne santé"], "Situation de famille : célibataire, marié(e), pacsé(e), divorcé(e)…"),
    q("Motif de votre inscription (une phrase) :", "Je voudrais améliorer mon français pour mon travail.", ["Français, travail.", "Améliorer."], "Une phrase complète, avec un sujet et un verbe."),
  ]),
];

/** Activités nouvelles de ce fichier (marquées « nouveau · à relire » dans le cahier de relecture). */
export const ACTIVITES_PROGRAMME: Activite[] = [...PROGRAMME_A1];
export const NOUVEAUTES_PROGRAMME = new Set(ACTIVITES_PROGRAMME.map((a) => a.id));

/** Activités (nouvelles ou déjà existantes) rattachées à chaque fiche du programme. */
export const LIENS_PROGRAMME: Record<string, string[]> = {
  // A1
  "a1-saluer-politesse": ["a1-ls-tu-vous", "a1-ls-salutations", "a1-ls-politesse-dialogue", "a1-ls-ton-votre", "a1-po-presentation", "a1-po-echange", "a1-co-nouveau-voisin", "a1-pe-message", "a1-pe-remerciement", "a1-po-billet-train", "a1-po-demander-chemin"],
  "a1-alphabet-sons": ["a1-ls-alphabet-epeler", "a1-ls-lettres-muettes", "a1-ls-nasales", "a1-ls-liaison", "a1-ls-accents", "a1-co-epeler", "a1-ls-present-je", "a1-ls-articles-elision", "a1-ls-articles-pluriel", "a1-ls-present-nous"],
  "a1-genre-nombre": ["a1-ls-nationalites-feminin", "a1-ls-professions-feminin", "a1-ls-adjectifs-accord", "a1-ls-pluriel-noms", "a1-ls-place-adjectif", "a1-ce-correspondants", "a1-ls-articles-genre", "a1-ls-articles-pluriel", "a1-ls-questions-quel", "a1-po-presentation"],
  "a1-nombres-date-heure": ["a1-ls-nombres", "a1-ls-heure", "a1-ls-date", "a1-co-numeros", "a1-co-gare", "a1-co-aeroport", "a1-ce-horaires-bus", "a1-ce-affiche", "a1-co-cabinet-medical", "a1-co-cafe", "a1-co-emploi-du-temps"],
  "a1-possessifs": ["a1-ls-possessifs", "a1-ls-possessifs-voyelle", "a1-ls-son-sa-leur", "a1-ls-ton-votre", "a1-ls-possessifs-dialogue", "a1-ce-famille-courriel", "lexique-a1-famille", "lexique-sens-a1-famille", "lexique-phrases-a1-famille", "a1-pe-ma-famille"],
  "a1-cest-il-est": ["a1-ls-cest-il-est", "a1-ls-il-y-a", "a1-ls-decrire-personne", "a1-pe-decrire-ami", "a1-ls-articles-portrait", "a1-ls-articles-ville", "a1-pe-ma-ville", "a1-co-nouveau-voisin", "a1-ce-correspondants", "a1-po-echange-quartier"],
  "a1-verbes-irreguliers": ["a1-ls-aller-venir", "a1-ls-faire", "a1-ls-prendre", "a1-ls-irreguliers-melange", "a1-ls-irreguliers-dialogue", "a1-po-ma-journee", "a1-po-billet-train", "a1-pe-sortie-collegue", "a1-po-echange-vacances", "a1-co-sortie-cinema"],
  "a1-pronominaux-journee": ["a1-ls-pronominaux", "a1-ls-pronominaux-negation", "a1-ls-frequence", "a1-ls-routine-ordre", "a1-ce-journee-type", "a1-pe-ma-journee", "a1-co-emploi-du-temps", "a1-po-ma-journee", "a1-ls-present-journee", "a1-ls-negation-portrait"],
  "a1-gouts": ["a1-ls-gouts-articles", "a1-ls-jouer-faire", "a1-ls-gouts-intensite", "a1-ls-gouts-infinitif", "a1-po-mes-gouts", "a1-ls-present-er-loisirs", "a1-ls-articles-phrase-correcte", "a1-co-publicite-sport", "a1-co-sortie-cinema", "a1-pe-sortie-collegue"],
  "a1-partitifs-quantites": ["a1-ls-partitifs", "a1-ls-partitifs-negation", "a1-ls-quantites", "a1-ls-beaucoup-peu", "lexique-a1-courses", "lexique-sens-a1-courses", "lexique-phrases-a1-courses", "a1-ce-recette", "a1-co-marche", "a1-ls-articles-courses"],
  "a1-acheter-commander": ["a1-ls-commander", "a1-ls-commerces", "a1-ls-acheter-dialogue", "a1-co-boulangerie", "a1-co-cafe", "a1-po-restaurant", "a1-po-billet-train", "a1-po-location-velo", "a1-co-marche", "a1-ce-menu", "a1-co-magasin-vetements"],
  "a1-demonstratifs": ["a1-ls-demonstratifs", "a1-ls-cet-cette", "a1-ls-couleurs", "a1-ls-demonstratifs-magasin", "a1-ls-vetements", "a1-co-magasin-vetements", "a1-ls-questions-quel", "a1-ls-adjectifs-accord", "a1-ls-place-adjectif", "a1-ls-articles-genre"],
  "a1-vouloir-pouvoir-devoir": ["a1-ls-modaux", "a1-ls-modaux-sens", "a1-ls-modaux-infinitif", "a1-ls-modaux-dialogue", "a1-po-location-velo", "a1-po-restaurant", "a1-pe-message-voisin", "a1-pe-sortie-collegue", "a1-ce-mot-colocataire", "a1-pe-message", "a1-co-cabinet-medical"],
  "a1-prepositions-lieux": ["a1-ls-pays-prepositions", "a1-ls-a-la-au", "a1-ls-venir-de", "a1-ls-chez", "a1-ce-voyage-europe", "lexique-a1-ville", "lexique-sens-a1-ville", "lexique-phrases-a1-ville", "a1-po-echange-vacances", "a1-pe-carte"],
  "a1-localiser-itineraire": ["a1-ls-localisation", "a1-ls-a-cote-de", "a1-ls-imperatif", "a1-ls-itineraire", "a1-co-itineraire", "a1-ce-plan-quartier", "a1-po-demander-chemin", "a1-ce-panneaux", "a1-po-echange-quartier", "a1-co-consignes-classe", "a1-ce-recette"],
  "a1-comprendre-documents": ["a1-co-gare", "a1-co-marche", "a1-co-cabinet-medical", "a1-co-meteo", "a1-co-aeroport", "a1-ce-message", "a1-ce-affiche", "a1-ce-petites-annonces", "a1-ce-ecole-langues", "a1-ce-fete-voisins", "a1-ce-horaires-bus"],
  "a1-remplir-formulaire": ["a1-pe-fiche-cuisine", "a1-pe-fiche-transport", "a1-pe-fiche-association", "a1-pe-fiche-location-vacances", "a1-pe-fiche-concours", "a1-pe-fiche-salle-sport", "a1-ls-formulaire-rubriques", "a1-pe-fiche-mediatheque", "a1-pe-fiche-hotel", "a1-pe-fiche-cours", "a1-ls-date"],
};
