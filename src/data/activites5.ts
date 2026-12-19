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

// ─────────────────────────── A2 ───────────────────────────
const A2 = "A2" as const;
export const PROGRAMME_A2: Activite[] = [
  // ── Imparfait ──
  lsT(A2, "a2-ls-imparfait-formes", "Former l’imparfait", "Vie quotidienne", 6, "Conjuguez le verbe à l’imparfait.", [
    t("Quand j’étais petit, je ___ du vélo tous les jours. (faire)", "faisais", "Nous faisons → je faisais."),
    t("Nous ___ à la campagne. (habiter)", "habitions", "Nous habitons → nous habitions."),
    t("Mes parents ___ beaucoup. (travailler)", "travaillaient", "Ils travaillaient : terminaison -aient."),
    t("Tu ___ le bus pour aller à l’école ? (prendre)", "prenais", "Nous prenons → tu prenais."),
    t("Ma grand-mère ___ des gâteaux le dimanche. (préparer)", "préparait", "Elle préparait : terminaison -ait."),
    t("Vous ___ souvent à la plage ? (aller)", "alliez", "Nous allons → vous alliez."),
  ]),
  lsQ(A2, "a2-ls-imparfait-etre", "Être, avoir et les verbes particuliers à l’imparfait", "Vie quotidienne", 5, "Choisissez la forme correcte de l’imparfait.", [
    q("En 2010, nous ___ étudiants.", "étions", ["sommes", "étaient"], "Être est irrégulier : nous étions."),
    q("Il ___ froid et il neigeait.", "faisait", ["fesait", "faisa"], "Faire : il faisait (prononcé [fəzɛ])."),
    q("Avant, il y ___ un cinéma dans cette rue.", "avait", ["a eu", "était"], "Il y a → il y avait."),
    q("Nous ___ à la cantine tous les midis.", "mangions", ["mangeions", "mangons"], "Nous mangeons → je mangeais, mais nous mangions (pas de e devant i)."),
    q("Elle ___ ses cours à 8 heures.", "commençait", ["commencait", "commençais"], "Devant a : ç pour garder le son [s]."),
    q("Vous ___ l’espagnol à l’école ?", "étudiiez", ["étudiez", "étudier"], "Nous étudions → vous étudiiez : deux i."),
  ]),
  lsT(A2, "a2-ls-imparfait-habitudes", "Avant, je…", "Vie quotidienne", 6, "Complétez avec le verbe à l’imparfait pour parler des habitudes d’avant.", [
    t("Avant, j’___ au travail en voiture ; maintenant, je prends le métro. (aller)", "allais", "Habitude passée : j’allais."),
    t("Quand nous étions enfants, nous ___ dans la rue avec les voisins. (jouer)", "jouions", "Nous jouions."),
    t("Autrefois, les gens ___ des lettres ; aujourd’hui, ils envoient des messages. (écrire)", "écrivaient", "Nous écrivons → ils écrivaient."),
    t("À 15 ans, mon frère ___ toujours tard le week-end. (se lever)", ["se levait"], "Verbe pronominal : il se levait."),
    t("Avant, tu ___ de la musique classique ? (écouter)", "écoutais", "Tu écoutais."),
    t("Mon grand-père ___ à pied au travail : 3 kilomètres ! (venir)", "venait", "Nous venons → il venait."),
  ]),
  lsT(A2, "a2-ls-imparfait-description", "Décrire une scène au passé", "Loisirs", 6, "Complétez la description avec le verbe à l’imparfait.", [
    t("C’___ un samedi de juillet.", "était", "Le décor : c’était."),
    t("Il ___ très chaud.", "faisait", "Le temps qu’il faisait : imparfait."),
    t("Sur la place, des enfants ___ au ballon.", "jouaient", "Une action en cours dans le décor : ils jouaient."),
    t("Les terrasses ___ pleines de monde.", "étaient", "Description : elles étaient pleines."),
    t("Moi, j’___ un peu fatiguée, mais heureuse.", "étais", "Un sentiment, un état : j’étais."),
    t("Nous ___ des glaces à la vanille.", "mangions", "Nous mangions : pas de e devant i."),
  ]),
  ce(A2, "a2-ce-souvenir-ecole", "Souvenirs d’école", "Vie quotidienne", 7, "Lisez le témoignage publié dans un magazine et répondez aux questions.", {
    titre: "« Mon école, il y a cinquante ans » — Jeanne, 68 ans",
    contenu: "Quand j’étais petite, j’habitais dans un village de Bourgogne. L’école avait une seule classe : les enfants de 6 à 11 ans étaient ensemble, avec la même maîtresse, Mme Perrin. Nous écrivions avec un stylo à plume et de l’encre violette. Le matin, nous marchions deux kilomètres pour arriver à l’école. En hiver, il faisait froid dans la classe et la maîtresse allumait un poêle. Le jeudi, il n’y avait pas d’école : nous aidions nos parents à la ferme. Aujourd’hui, l’école du village est fermée, mais je garde de très bons souvenirs de cette époque.",
  }, [
    q("Combien de classes avait l’école de Jeanne ?", "Une seule", ["Deux", "Six"], "« L’école avait une seule classe »."),
    q("Comment les enfants allaient-ils à l’école ?", "À pied", ["En bus", "À vélo"], "« nous marchions deux kilomètres »."),
    q("Que faisait la maîtresse en hiver ?", "Elle allumait un poêle.", ["Elle fermait l’école.", "Elle faisait la classe dehors."], "« la maîtresse allumait un poêle »."),
    q("Quel jour n’y avait-il pas d’école ?", "Le jeudi", ["Le mercredi", "Le samedi"], "« Le jeudi, il n’y avait pas d’école »."),
    q("Aujourd’hui, l’école du village…", "est fermée", ["a deux classes", "est un musée"], "« Aujourd’hui, l’école du village est fermée »."),
  ]),

  // ── Futur simple ──
  lsT(A2, "a2-ls-futur-simple-formes", "Former le futur simple", "Travail", 6, "Conjuguez le verbe au futur simple.", [
    t("L’année prochaine, je ___ en Espagne. (travailler)", "travaillerai", "Infinitif + -ai : je travaillerai."),
    t("Tu ___ tes études en juin ? (finir)", "finiras", "Infinitif + -as : tu finiras."),
    t("Nous ___ le train de 9 heures. (prendre)", "prendrons", "Prendre → prendr- + -ons : nous prendrons."),
    t("Demain, il ___ 30 degrés. (faire)", "fera", "Faire → fer- : il fera."),
    t("Les invités ___ vers 20 heures. (arriver)", "arriveront", "Infinitif + -ont : ils arriveront."),
    t("Vous ___ contents de ce cadeau ! (être)", "serez", "Être → ser- : vous serez."),
  ]),
  lsQ(A2, "a2-ls-futur-irreguliers", "Les futurs irréguliers", "Voyages", 5, "Choisissez la forme correcte du futur simple.", [
    q("Cet été, nous ___ au Canada. (aller)", "irons", ["allerons", "allons"], "Aller → ir- : nous irons."),
    q("Je ___ te voir dimanche. (venir)", "viendrai", ["venirai", "viens"], "Venir → viendr- : je viendrai."),
    q("Tu ___ le résultat demain. (savoir)", "sauras", ["savoiras", "saveras"], "Savoir → saur- : tu sauras."),
    q("Ils ___ partir tôt. (devoir)", "devront", ["devoiront", "doivront"], "Devoir → devr- : ils devront."),
    q("Est-ce que vous ___ venir ? (pouvoir)", "pourrez", ["pouvrez", "pouvez"], "Pouvoir → pourr- : vous pourrez."),
    q("Elle ___ ses grands-parents samedi. (voir)", "verra", ["voira", "voirra"], "Voir → verr- : elle verra."),
  ]),
  lsT(A2, "a2-ls-futur-si", "Si + présent, futur", "Loisirs", 6, "Conjuguez le verbe entre parenthèses au présent ou au futur simple.", [
    t("S’il ___ beau demain, nous irons à la plage. (faire)", "fait", "Après si : présent (il fait)."),
    t("Si tu viens samedi, je ___ une paella. (préparer)", "préparerai", "Dans la conséquence : futur."),
    t("Si vous ___ le bus de 8 heures, vous arriverez à l’heure. (prendre)", "prenez", "Après si : présent."),
    t("Si j’ai assez d’argent, j’___ un vélo électrique. (acheter)", "achèterai", "Futur ; acheter prend un accent grave : j’achèterai."),
    t("Si nous ___ en retard, nous vous appellerons. (être)", "sommes", "Après si : présent (nous sommes)."),
    t("Si elle réussit son examen, elle ___ à l’université. (aller)", "ira", "Futur irrégulier : elle ira."),
  ]),
  lsQ(A2, "a2-ls-futur-ou-proche", "Futur proche ou futur simple ?", "Travail", 5, "Choisissez la forme la plus naturelle.", [
    q("Attention, le bébé ___ ! (dans quelques secondes)", "va tomber", ["tombera un jour", "tombait"], "Action imminente : futur proche."),
    q("Dans vingt ans, les voitures ___ toutes électriques.", "seront", ["vont être tout de suite", "sont été"], "Prévision lointaine : futur simple."),
    q("Je te promets, je ne ___ plus en retard.", "serai", ["vais être déjà", "suis été"], "Promesse : futur simple (le futur proche est possible à l’oral)."),
    q("Regarde ces nuages : il ___ !", "va pleuvoir", ["pleuvra dans un an", "pleuvait"], "Signe visible, action proche : futur proche."),
    q("Si tu as faim, je te ___ un sandwich.", "préparerai", ["préparais", "vais préparé"], "Après si + présent : futur simple (ou futur proche « je vais te préparer »)."),
  ]),
  ce(A2, "a2-ce-ville-2030", "La ville en 2030", "Ville et quartier", 7, "Lisez l’article du journal municipal et répondez aux questions.", {
    titre: "Notre ville en 2030 : les grands projets",
    contenu: "Dans cinq ans, le centre-ville sera piéton : les voitures ne pourront plus entrer dans les rues principales. Deux nouvelles lignes de tramway relieront la gare à l’université et à l’hôpital. La mairie plantera 3 000 arbres et transformera l’ancien parking de la place du Marché en jardin public. Une nouvelle médiathèque ouvrira en 2028 ; elle sera gratuite pour les moins de 18 ans. Les habitants pourront donner leur avis sur ces projets lors d’une réunion publique le 15 mars à la salle des fêtes.",
  }, [
    q("Qu’est-ce qui changera dans le centre-ville ?", "Les voitures ne pourront plus y entrer.", ["Il y aura un nouveau parking.", "Les tramways seront supprimés."], "« le centre-ville sera piéton »."),
    q("Combien de lignes de tramway la ville construira-t-elle ?", "Deux", ["Trois", "Une"], "« Deux nouvelles lignes de tramway »."),
    q("Que deviendra le parking de la place du Marché ?", "Un jardin public", ["Une médiathèque", "Une gare"], "« transformera l’ancien parking… en jardin public »."),
    q("Pour qui la médiathèque sera-t-elle gratuite ?", "Pour les moins de 18 ans", ["Pour tous les habitants", "Pour les étudiants seulement"], "« gratuite pour les moins de 18 ans »."),
    q("Que peuvent faire les habitants le 15 mars ?", "Donner leur avis lors d’une réunion", ["Visiter la médiathèque", "Planter des arbres"], "« Les habitants pourront donner leur avis… lors d’une réunion publique le 15 mars »."),
  ]),

  // ── Pronoms y et en ──
  lsT(A2, "a2-ls-y-lieu", "Le pronom y", "Voyages", 5, "Répondez avec le pronom y. Écrivez seulement le mot qui manque.", [
    t("— Tu vas à la piscine ce soir ? — Oui, j’___ vais avec Marc.", "y", "Y remplace un lieu introduit par à : j’y vais."),
    t("— Vous habitez en Suisse ? — Oui, nous ___ habitons depuis 2020.", "y", "Y remplace en Suisse."),
    t("— Elle est chez le médecin ? — Oui, elle ___ est depuis une heure.", "y", "Y remplace chez le médecin."),
    t("— Tu retournes au Japon cet été ? — Non, je n’___ retourne pas.", "y", "À la forme négative : je n’y retourne pas."),
    t("— On va au marché demain ? — D’accord, allons-___ !", "y", "À l’impératif affirmatif : allons-y."),
    t("— Tu es déjà allé à Lisbonne ? — Oui, j’___ suis allé l’année dernière.", "y", "Au passé composé, y se place devant l’auxiliaire : j’y suis allé."),
  ]),
  lsT(A2, "a2-ls-en-quantite", "Le pronom en", "Courses et achats", 5, "Répondez avec le pronom en. Écrivez seulement le mot qui manque.", [
    t("— Tu bois du café ? — Oui, j’___ bois tous les matins.", "en", "En remplace du café."),
    t("— Vous avez des enfants ? — Oui, nous ___ avons trois.", "en", "En + nombre : nous en avons trois."),
    t("— Il reste de la salade ? — Non, il n’___ reste plus.", "en", "À la forme négative : il n’en reste plus."),
    t("— Combien de pommes voulez-vous ? — J’___ voudrais un kilo.", "en", "En + quantité : j’en voudrais un kilo."),
    t("— Tu reviens de la boulangerie ? — Oui, j’___ reviens.", "en", "En remplace un lieu introduit par de."),
    t("— Tu as un stylo ? — Oui, j’___ ai un.", "en", "Avec un nom compté, on garde un : j’en ai un."),
  ]),
  lsQ(A2, "a2-ls-y-ou-en", "Y ou en ?", "Vie quotidienne", 5, "Choisissez le pronom qui convient.", [
    q("— Tu vas souvent au cinéma ? — Oui, j’___ vais une fois par semaine.", "y", ["en", "le"], "Un lieu avec à : y."),
    q("— Tu manges de la viande ? — Non, je n’___ mange pas.", "en", ["y", "la"], "Une quantité avec de la : en."),
    q("— Elle travaille dans cette entreprise ? — Oui, elle ___ travaille depuis un an.", "y", ["en", "la"], "Un lieu avec dans : y."),
    q("— Vous voulez des fraises ? — Oui, j’___ prends 500 grammes.", "en", ["y", "les"], "Une quantité : en."),
    q("— Ils sont rentrés de vacances ? — Oui, ils ___ sont rentrés hier.", "en", ["y", "les"], "Un lieu d’origine avec de : en."),
    q("— Tu penses à ton examen ? — Oui, j’___ pense tout le temps.", "y", ["en", "lui"], "Penser à quelque chose : y (pour une chose)."),
  ]),
  lsQ(A2, "a2-ls-y-en-place", "Où placer y et en ?", "Vie quotidienne", 5, "Choisissez la phrase correcte.", [
    q("Aller à la poste (futur proche)", "Je vais y aller demain.", ["J’y vais aller demain.", "Je vais aller y demain."], "Avec un infinitif, y se place devant l’infinitif."),
    q("Manger du pain (négation)", "Je n’en mange jamais.", ["Je ne mange en jamais.", "Je n’en jamais mange."], "Ne + en + verbe + jamais."),
    q("Être allé à Rome (passé composé)", "Nous y sommes allés en mai.", ["Nous sommes y allés en mai.", "Nous sommes allés y en mai."], "Au passé composé : y devant l’auxiliaire."),
    q("Prendre des photos (impératif)", "Prends-en !", ["En prends !", "Prends-y !"], "Impératif affirmatif : prends-en, avec un trait d’union."),
    q("Vouloir des fraises (négation)", "Je n’en veux pas.", ["Je ne veux en pas.", "Je ne veux pas en."], "Ne + en + verbe + pas."),
    q("Aller au parc (impératif)", "Vas-y !", ["Va-y !", "Y va !"], "Va + y : on ajoute un s pour la liaison : vas-y."),
  ]),
  lsT(A2, "a2-ls-y-en-dialogue", "Au marché", "Courses et achats", 6, "Complétez le dialogue avec y ou en.", [
    t("— Tu vas au marché ce matin ? — Oui, j’___ vais tout de suite.", "y", "Lieu : y."),
    t("— Tu peux acheter des tomates ? — Oui, j’___ prends combien ?", "en", "Quantité : en."),
    t("— Prends-___ un kilo, s’il te plaît.", "en", "Impératif + en : prends-en un kilo."),
    t("— Et du fromage ? — Il ___ reste dans le frigo.", "en", "Quantité : il en reste."),
    t("— Tu passes à la boulangerie aussi ? — Non, je n’___ passe pas aujourd’hui.", "y", "Lieu : je n’y passe pas."),
    t("— D’accord. Et le marché ferme à quelle heure ? Il faut ___ être avant midi.", "y", "Devant l’infinitif : il faut y être."),
  ]),

  // ── Situer dans le temps ──
  lsQ(A2, "a2-ls-depuis-il-y-a", "Depuis ou il y a ?", "Travail", 5, "Choisissez l’expression qui convient.", [
    q("J’habite à Montréal ___ trois ans.", "depuis", ["il y a", "dans"], "Situation qui continue (présent) : depuis."),
    q("Je suis arrivée à Montréal ___ trois ans.", "il y a", ["depuis", "pendant"], "Action terminée (passé composé), située dans le passé : il y a."),
    q("Il est malade ___ lundi.", "depuis", ["il y a", "pendant"], "Point de départ (une date) d’une situation qui continue : depuis."),
    q("Nous nous sommes rencontrés ___ dix ans.", "il y a", ["depuis", "dans"], "Moment passé : il y a."),
    q("— ___ combien de temps apprends-tu le piano ? — Depuis deux ans.", "Depuis", ["Il y a", "Pendant"], "Question sur une durée qui continue : depuis combien de temps ?"),
    q("Le film a commencé ___ un quart d’heure.", "il y a", ["depuis", "en"], "Moment passé : il y a un quart d’heure."),
  ]),
  lsT(A2, "a2-ls-pendant-dans-en", "Pendant, dans ou en ?", "Voyages", 5, "Complétez avec pendant, dans ou en.", [
    t("J’ai vécu à Lima ___ cinq ans, puis je suis partie.", "pendant", "Durée d’une action terminée : pendant."),
    t("Le train part ___ dix minutes : dépêche-toi !", "dans", "Moment futur : dans."),
    t("Il a fait le marathon ___ trois heures et demie.", "en", "Temps nécessaire : en."),
    t("Nous partons en vacances ___ une semaine, le 15 juillet.", "dans", "Moment futur, une semaine après aujourd’hui : dans."),
    t("Elle a dormi ___ tout le voyage.", "pendant", "Durée : pendant tout le voyage."),
    t("On peut aller de Paris à Lyon ___ deux heures en TGV.", "en", "Temps nécessaire : en deux heures."),
  ]),
  lsT(A2, "a2-ls-temps-dialogue", "Un entretien d’embauche", "Travail", 6, "Complétez avec depuis, il y a, pendant, dans ou en.", [
    t("— Vous travaillez dans la restauration ___ longtemps ?", "depuis", "Question sur une situation qui continue : depuis longtemps."),
    t("— Oui, j’ai commencé ___ six ans, dans un café à Bogotá.", "il y a", "Moment passé (passé composé) : il y a."),
    t("— J’y ai travaillé ___ quatre ans.", "pendant", "Durée terminée : pendant."),
    t("— Et vous êtes en France ___ quand ?", "depuis", "Depuis quand ? : on demande le point de départ."),
    t("— Je suis arrivé ___ 2024.", "en", "En + année : en 2024."),
    t("— Très bien. Nous vous donnerons une réponse ___ une semaine.", "dans", "Moment futur : dans une semaine."),
  ]),
  ce(A2, "a2-ce-annonce-cours", "Des cours de cuisine", "Loisirs", 6, "Lisez l’annonce et répondez aux questions.", {
    titre: "L’Atelier des saveurs — cours de cuisine",
    contenu: "L’Atelier des saveurs existe depuis 2015. Nos chefs vous proposent des cours pour tous les niveaux.\n\nCours « Cuisine du monde » : le mardi soir, de 19 h à 21 h, pendant dix semaines, à partir du 6 octobre.\n\nAtelier « Pâtisserie express » : apprenez à faire trois desserts en une heure ! Le samedi à 10 h.\n\nInscriptions jusqu’au 30 septembre. Attention : les cours commencent dans trois semaines et il ne reste que cinq places !",
  }, [
    q("Depuis quand l’Atelier existe-t-il ?", "Depuis 2015", ["Depuis dix semaines", "Depuis le 6 octobre"], "« L’Atelier des saveurs existe depuis 2015 »."),
    q("Combien de temps dure le cours « Cuisine du monde » au total ?", "Dix semaines", ["Deux heures", "Trois semaines"], "« pendant dix semaines »."),
    q("Combien de temps faut-il pour faire les trois desserts ?", "Une heure", ["Une journée", "Deux heures"], "« trois desserts en une heure »."),
    q("Jusqu’à quand peut-on s’inscrire ?", "Jusqu’au 30 septembre", ["Jusqu’au 6 octobre", "Jusqu’à samedi"], "« Inscriptions jusqu’au 30 septembre »."),
    q("Combien de places reste-t-il ?", "Cinq", ["Trois", "Dix"], "« il ne reste que cinq places »."),
  ]),

  // ── Négations ──
  lsQ(A2, "a2-ls-negations", "Plus, jamais, rien, personne", "Vie quotidienne", 5, "Choisissez la négation qui convient.", [
    q("Avant, il fumait ; maintenant, il ne fume ___.", "plus", ["jamais", "rien"], "Une action qui a cessé : ne… plus."),
    q("Je n’ai ___ mangé depuis ce matin : j’ai très faim !", "rien", ["personne", "plus"], "Aucune chose : ne… rien."),
    q("Il n’y a ___ dans la salle : tout le monde est parti.", "personne", ["rien", "jamais"], "Aucune personne : ne… personne."),
    q("Elle ne boit ___ d’alcool, même pendant les fêtes.", "jamais", ["personne", "rien"], "À aucun moment : ne… jamais."),
    q("— Tu as encore faim ? — Non, je n’ai ___ faim, merci.", "plus", ["rien", "personne"], "Ne… plus : ce n’est plus le cas."),
    q("___ n’a téléphoné pendant ton absence.", "Personne", ["Rien", "Jamais"], "Personne comme sujet : personne n’a téléphoné."),
  ]),
  lsT(A2, "a2-ls-ne-rien-personne", "Répondre négativement", "Vie quotidienne", 6, "Répondez à la forme négative avec plus, jamais, rien ou personne. Écrivez seulement le mot qui manque.", [
    t("— Tu vois quelque chose ? — Non, je ne vois ___.", "rien", "Quelque chose → ne… rien."),
    t("— Tu connais quelqu’un ici ? — Non, je ne connais ___.", "personne", "Quelqu’un → ne… personne."),
    t("— Vous habitez encore à Paris ? — Non, nous n’habitons ___ à Paris.", "plus", "Encore → ne… plus."),
    t("— Tu vas souvent au théâtre ? — Non, je n’y vais ___.", "jamais", "Souvent, toujours → ne… jamais."),
    t("— Il y a encore du lait ? — Non, il n’y en a ___.", "plus", "Encore → ne… plus."),
    t("— Quelqu’un est venu ? — Non, ___ n’est venu.", "personne", "Quelqu’un (sujet) → personne n’est venu."),
  ]),
  lsQ(A2, "a2-ls-negation-pc", "La négation au passé composé", "Loisirs", 5, "Choisissez la phrase correcte.", [
    q("Hier, au concert…", "je n’ai vu personne.", ["je n’ai personne vu.", "je n’ai vu pas personne."], "Personne se place après le participe passé."),
    q("Pendant le cours…", "il n’a rien compris.", ["il n’a compris rien.", "il ne rien a compris."], "Rien se place entre l’auxiliaire et le participe."),
    q("Cette année…", "nous ne sommes jamais allés à la plage.", ["nous ne sommes allés jamais à la plage.", "nous jamais ne sommes allés à la plage."], "Jamais se place entre l’auxiliaire et le participe."),
    q("Depuis son départ…", "elle n’a plus écrit.", ["elle n’a écrit plus.", "elle plus n’a écrit."], "Plus se place entre l’auxiliaire et le participe."),
    q("Ce matin…", "personne n’est arrivé en retard.", ["personne est arrivé pas en retard.", "personne n’est pas arrivé en retard."], "Personne sujet + ne, sans pas."),
  ]),
  lsQ(A2, "a2-ls-ne-que", "Ne… que : seulement", "Courses et achats", 5, "Choisissez la phrase qui a le même sens.", [
    q("J’ai seulement dix euros.", "Je n’ai que dix euros.", ["Je n’ai pas dix euros.", "Je n’ai plus dix euros."], "Ne… que = seulement."),
    q("Elle boit seulement de l’eau.", "Elle ne boit que de l’eau.", ["Elle ne boit pas d’eau.", "Elle ne boit jamais d’eau."], "Après ne… que, on garde l’article : de l’eau."),
    q("Il reste seulement deux places.", "Il ne reste que deux places.", ["Il ne reste plus de places.", "Il ne reste rien."], "Ne… que exprime une restriction, pas une négation."),
    q("Le musée est ouvert seulement le week-end.", "Le musée n’est ouvert que le week-end.", ["Le musée n’est pas ouvert le week-end.", "Le musée n’est jamais ouvert."], "Ne… que + complément."),
    q("« Je n’ai que des pièces » signifie…", "J’ai seulement des pièces.", ["Je n’ai pas de pièces.", "J’ai beaucoup de billets."], "Ne… que = seulement."),
  ]),
  lsT(A2, "a2-ls-negations-dialogue", "Rien ne va pendant ce week-end", "Loisirs", 6, "Complétez avec plus, jamais, rien, personne ou que.", [
    t("— Alors, ton week-end à la montagne ? — Horrible ! Il n’y avait ___ dans l’hôtel, tout était vide.", "personne", "Aucune personne : ne… personne."),
    t("— Il a plu tout le temps : nous n’avons ___ visité.", "rien", "Aucune chose : ne… rien."),
    t("— Et le restaurant ? — Il n’y avait ___ de la soupe : ils n’avaient pas autre chose !", "que", "Restriction : il n’y avait que de la soupe (= seulement de la soupe)."),
    t("— Je ne retournerai ___ dans cet hôtel.", "jamais", "À aucun moment dans le futur : ne… jamais."),
    t("— Et ta voiture ? — Elle ne démarre ___ depuis dimanche.", "plus", "Elle démarrait avant : ne… plus."),
    t("— Et tu n’as appelé ___ pour t’aider ? — Si, un garagiste !", "personne", "Personne après le participe."),
  ]),

  // ── Pronoms toniques ──
  lsT(A2, "a2-ls-toniques", "Moi, toi, lui, elle…", "Vie quotidienne", 5, "Complétez avec un pronom tonique.", [
    t("___, je préfère le thé. Et toi ?", "Moi", "Pour insister sur je : moi."),
    t("Ce cadeau est pour ___, maman !", "toi", "Après une préposition : toi."),
    t("— Tu dînes chez Paul ? — Oui, chez ___.", "lui", "Paul → lui."),
    t("Mes parents ? Je pense souvent à ___.", "eux", "Parents (masculin pluriel ou mixte) → eux."),
    t("— Qui a fait ce gâteau ? — C’est ___, Sophie et moi !", "nous", "Sophie et moi → nous."),
    t("Ma sœur ne vient pas : je pars sans ___.", "elle", "Ma sœur → elle."),
  ]),
  lsQ(A2, "a2-ls-toniques-preposition", "Après une préposition", "Vie quotidienne", 5, "Choisissez la phrase correcte.", [
    q("Tu viens…", "avec moi ?", ["avec je ?", "avec me ?"], "Après avec : pronom tonique."),
    q("Ces fleurs sont…", "pour elle.", ["pour la.", "pour lui elle."], "Après pour : elle."),
    q("Nous habitons…", "à côté d’eux.", ["à côté d’ils.", "à côté de les."], "Après de : eux."),
    q("La réponse ?", "C’est lui qui l’a trouvée.", ["C’est il qui l’a trouvée.", "C’est le qui l’a trouvée."], "Après c’est : lui."),
    q("Ce soir, on mange…", "chez toi ou chez moi ?", ["chez tu ou chez je ?", "chez te ou chez me ?"], "Après chez : toi, moi."),
    q("Mon frère ? Je ne peux pas vivre…", "sans lui.", ["sans il.", "sans le."], "Après sans : lui."),
  ]),
  lsQ(A2, "a2-ls-penser-a", "Je lui parle ou je pense à lui ?", "Famille", 5, "Choisissez la phrase correcte.", [
    q("Ma grand-mère (téléphoner à)", "Je lui téléphone.", ["Je téléphone à elle.", "Je la téléphone."], "Téléphoner à quelqu’un : pronom lui devant le verbe."),
    q("Mon ami (penser à)", "Je pense à lui.", ["Je lui pense.", "Je le pense."], "Penser à quelqu’un : à + pronom tonique."),
    q("Mes collègues (parler à)", "Je leur parle.", ["Je parle à eux.", "Je les parle."], "Parler à quelqu’un : leur devant le verbe."),
    q("Mes enfants (s’occuper de)", "Je m’occupe d’eux.", ["Je leur m’occupe.", "Je m’en occupe d’eux."], "S’occuper de quelqu’un : de + pronom tonique."),
    q("Ce stylo (être à moi)", "Ce stylo est à moi.", ["Ce stylo me est.", "Ce stylo est à je."], "Être à + pronom tonique : la possession."),
  ]),
  lsQ(A2, "a2-ls-moi-aussi", "Moi aussi, moi non plus, moi si, pas moi", "Loisirs", 5, "Choisissez la réaction qui convient.", [
    q("— J’adore le chocolat. — ___ ! J’en mange tous les jours.", "Moi aussi", ["Moi non plus", "Moi si"], "Accord avec une phrase positive : moi aussi."),
    q("— Je n’aime pas le froid. — ___ : je préfère l’été.", "Moi non plus", ["Moi aussi", "Pas moi"], "Accord avec une phrase négative : moi non plus."),
    q("— Je ne parle pas allemand. — ___ ! Je l’ai appris à l’école.", "Moi si", ["Moi non plus", "Moi aussi"], "Désaccord avec une phrase négative : moi si."),
    q("— J’aime me lever tôt. — ___ ! Je déteste ça.", "Pas moi", ["Moi aussi", "Moi si"], "Désaccord avec une phrase positive : pas moi (ou moi non)."),
    q("— Mes parents adorent le jazz. — ___ : il l’écoute tous les soirs.", "Mon frère aussi", ["Mon frère non plus", "Mon frère si"], "Accord avec une phrase positive."),
  ]),
  lsT(A2, "a2-ls-toniques-dialogue", "Qui vient au pique-nique ?", "Loisirs", 6, "Complétez avec un pronom tonique.", [
    t("— Tu viens au pique-nique avec ___ samedi ? Il y aura toute la classe !", "nous", "Après avec : nous (le groupe dont je fais partie)."),
    t("— Oui ! Et Karim, il vient avec ___ ?", "toi", "Avec toi : la personne à qui on parle."),
    t("— Non, il va chez ses parents. Il passe le week-end chez ___.", "eux", "Ses parents → eux."),
    t("— Et Léa ? — ___, elle ne peut pas : elle travaille.", "Elle", "Pour insister : elle."),
    t("— Qui apporte les boissons ? — ___ ! J’ai déjà tout acheté.", "Moi", "Réponse courte : moi."),
    t("— Super. Les sandwichs, c’est ___, Tom et toi ?", "vous", "Tom et toi → vous."),
  ]),

  // ── Météo ──
  lsQ(A2, "a2-ls-meteo", "Quel temps fait-il ?", "Voyages", 5, "Choisissez la phrase correcte.", [
    q("Il y a du soleil et 28 degrés :", "il fait chaud.", ["il est chaud.", "il a chaud dehors."], "Pour le temps : il fait chaud."),
    q("L’eau tombe du ciel :", "il pleut.", ["il fait pluie.", "il y a pleut."], "Pleuvoir : il pleut."),
    q("Le ciel est gris, avec beaucoup de nuages :", "le ciel est couvert.", ["le ciel est dégagé.", "il fait beau."], "Couvert = plein de nuages."),
    q("Il fait −5 degrés et l’eau devient de la glace :", "il gèle.", ["il fond.", "il fait doux."], "Geler : il gèle."),
    q("Le vent souffle fort :", "il y a du vent.", ["il fait du vent fort.", "il est venteux."], "Il y a du vent."),
    q("On ne voit pas à 50 mètres, l’air est blanc et humide :", "il y a du brouillard.", ["il y a de la neige.", "il fait clair."], "Le brouillard empêche de voir loin."),
  ]),
  lsT(A2, "a2-ls-meteo-temps", "La météo au passé, au présent et au futur", "Voyages", 5, "Conjuguez le verbe au temps indiqué.", [
    t("Hier, il ___ toute la journée. (pleuvoir, passé composé)", "a plu", "Pleuvoir au passé composé : il a plu."),
    t("Demain, il ___ en montagne. (neiger, futur simple)", "neigera", "Il neigera."),
    t("Quand nous sommes arrivés, il ___ très froid. (faire, imparfait)", "faisait", "Description : il faisait froid."),
    t("Ce week-end, il ___ beau sur toute la France. (faire, futur simple)", "fera", "Il fera beau."),
    t("Regarde, il ___ ! Prends ton parapluie. (pleuvoir, présent)", "pleut", "Il pleut."),
    t("Cet hiver, il ___ plusieurs fois : les routes étaient dangereuses. (geler, passé composé)", "a gelé", "Il a gelé."),
  ]),
  co(A2, "a2-co-bulletin-meteo", "Le bulletin météo", "Voyages", 6, "Vous écoutez la météo à la radio (deux écoutes). Répondez aux questions.", {
    titre: "Météo du week-end",
    contenu: "Et voici la météo pour ce week-end. Samedi, le temps sera gris et pluvieux dans le nord du pays, avec des températures fraîches : 12 degrés à Lille. Dans le sud, au contraire, il fera beau et chaud : jusqu’à 26 degrés à Marseille. Attention : un vent fort soufflera sur les côtes bretonnes. Dimanche, la pluie s’arrêtera dans le nord et le soleil reviendra partout l’après-midi. En montagne, il pourra neiger au-dessus de 2 000 mètres. Bon week-end à tous !",
  }, [
    q("Quel temps fera-t-il samedi dans le nord ?", "Gris et pluvieux", ["Beau et chaud", "Neigeux"], "« le temps sera gris et pluvieux dans le nord »."),
    q("Quelle température est prévue à Marseille ?", "26 degrés", ["12 degrés", "16 degrés"], "« jusqu’à 26 degrés à Marseille »."),
    q("Où y aura-t-il du vent fort ?", "Sur les côtes bretonnes", ["À Marseille", "En montagne"], "« un vent fort soufflera sur les côtes bretonnes »."),
    q("Dimanche après-midi…", "le soleil reviendra partout.", ["il pleuvra partout.", "il neigera dans le nord."], "« le soleil reviendra partout l’après-midi »."),
    q("Où peut-il neiger ?", "Au-dessus de 2 000 mètres", ["À Lille", "Sur la côte"], "« En montagne, il pourra neiger au-dessus de 2 000 mètres »."),
  ]),
  ce(A2, "a2-ce-meteo-vacances", "Quand partir en vacances ?", "Voyages", 6, "Lisez la page d’un guide de voyage et répondez aux questions.", {
    titre: "Partir au Québec : quelle saison choisir ?",
    contenu: "En hiver (de décembre à mars), il fait très froid : les températures descendent souvent à −20 degrés. C’est la saison idéale pour le ski et les sports de glisse.\n\nAu printemps, la neige fond et il pleut souvent. C’est la saison du sirop d’érable : on visite les cabanes à sucre.\n\nEn été, il fait chaud et parfois humide (25 à 30 degrés). Il y a beaucoup de festivals.\n\nEn automne, les arbres deviennent rouges et orange : c’est le célèbre « été indien ». Les températures sont douces en septembre, mais fraîches en novembre.",
  }, [
    q("Quelle saison est la meilleure pour skier ?", "L’hiver", ["Le printemps", "L’été"], "« C’est la saison idéale pour le ski »."),
    q("Que se passe-t-il au printemps ?", "La neige fond et il pleut souvent.", ["Il fait −20 degrés.", "Les arbres deviennent rouges."], "« la neige fond et il pleut souvent »."),
    q("Quand visite-t-on les cabanes à sucre ?", "Au printemps", ["En été", "En automne"], "« C’est la saison du sirop d’érable »."),
    q("En été, le temps est…", "chaud et parfois humide", ["froid et sec", "frais et pluvieux"], "« il fait chaud et parfois humide »."),
    q("En novembre, les températures sont…", "fraîches", ["douces", "très chaudes"], "« douces en septembre, mais fraîches en novembre »."),
  ]),
  lsQ(A2, "a2-ls-saisons", "Les saisons et les mois", "Voyages", 4, "Choisissez la bonne réponse.", [
    q("On dit…", "au printemps", ["en printemps", "à printemps"], "Au printemps (mais en été, en automne, en hiver)."),
    q("On dit…", "en automne", ["au automne", "à l’automne seulement"], "En automne (on entend aussi « à l’automne »)."),
    q("Dans l’hémisphère Nord, juillet est en…", "été", ["hiver", "automne"], "Juillet : été (dans l’hémisphère Nord)."),
    q("Le mois après avril, c’est…", "mai", ["mars", "juin"], "Avril, mai, juin."),
    q("Les feuilles tombent des arbres…", "en automne", ["au printemps", "en été"], "L’automne est la saison des feuilles mortes."),
  ]),
  {
    type: "production",
    competence: "PE",
    id: "a2-pe-vacances-meteo",
    titre: "Des vacances sous la pluie",
    niveau: "A2",
    examens: ["delf"],
    theme: "Voyages",
    duree: 25,
    consigne: "Vous êtes en vacances depuis une semaine, mais il fait mauvais. Vous écrivez un courriel à un ami : vous décrivez le temps qu’il a fait, ce que vous avez fait malgré tout et vos projets pour la fin du séjour (60 mots minimum).",
    motsMin: 60,
    motsMax: 90,
    grille: ["Courriel amical : formule d’appel et formule finale", "Description du temps (il fait, il y a, il pleut) au présent et au passé", "Activités racontées au passé composé", "Projets au futur (futur proche ou futur simple)"],
  },

  // ── Logement ──
  lsQ(A2, "a2-ls-logement-pieces", "Les pièces et les meubles", "Logement", 5, "Choisissez le mot qui convient.", [
    q("On prépare les repas dans…", "la cuisine", ["la chambre", "l’entrée"], "La cuisine sert à préparer les repas."),
    q("On dort dans…", "la chambre", ["le séjour", "la salle de bains"], "La chambre sert à dormir."),
    q("On prend une douche dans…", "la salle de bains", ["la cave", "le salon"], "La salle de bains : douche, baignoire, lavabo."),
    q("On range ses vêtements dans…", "une armoire", ["un évier", "un canapé"], "Une armoire ou un placard."),
    q("On s’assoit pour regarder la télévision sur…", "le canapé", ["le lit superposé", "l’étagère"], "Le canapé est dans le séjour."),
    q("On fait la vaisselle dans…", "l’évier", ["la baignoire", "le four"], "L’évier est dans la cuisine."),
  ]),
  lsQ(A2, "a2-ls-annonce-abreviations", "Lire une annonce immobilière", "Logement", 5, "Que signifie l’abréviation ?", [
    q("T3", "trois pièces principales", ["trois chambres", "troisième étage"], "T3 = trois pièces principales (par exemple un séjour et deux chambres)."),
    q("4e ét. avec asc.", "quatrième étage avec ascenseur", ["quatre étages avec un escalier", "quatre pièces avec un balcon"], "Ét. = étage ; asc. = ascenseur."),
    q("650 € CC", "650 euros, charges comprises", ["650 euros, chauffage collectif", "650 euros de caution"], "CC = charges comprises."),
    q("cuis. éq.", "cuisine équipée", ["cuisine équipe", "cuisine extérieure"], "Une cuisine équipée a déjà des appareils."),
    q("dispo. imm.", "disponible immédiatement", ["disponible dans l’immeuble", "dispositif immobilier"], "Disponible tout de suite."),
    q("45 m²", "45 mètres carrés", ["45 mètres de long", "45 minutes du centre"], "La surface du logement."),
  ]),
  co(A2, "a2-co-visite-appartement", "La visite d’un appartement", "Logement", 6, "Vous écoutez une conversation pendant la visite d’un appartement (deux écoutes). Répondez aux questions.", {
    titre: "Visite",
    contenu: "Agent : Voilà, nous sommes au troisième étage. Ici, c’est le séjour : il fait 25 mètres carrés, avec un balcon.\nCliente : C’est lumineux ! Et la cuisine ?\nAgent : Elle est à gauche, elle est équipée : il y a un four et un lave-vaisselle.\nCliente : Il y a combien de chambres ?\nAgent : Deux. La grande chambre a un placard. La salle de bains est au fond du couloir.\nCliente : Et le loyer ?\nAgent : 890 euros par mois, charges comprises. L’appartement est libre le 1er novembre.\nCliente : Parfait, je suis intéressée !",
  }, [
    q("À quel étage est l’appartement ?", "Au troisième", ["Au premier", "Au rez-de-chaussée"], "« nous sommes au troisième étage »."),
    q("Qu’est-ce qu’il y a dans le séjour ?", "Un balcon", ["Une cheminée", "Un placard"], "« 25 mètres carrés, avec un balcon »."),
    q("Combien de chambres a l’appartement ?", "Deux", ["Une", "Trois"], "« Deux »."),
    q("Le loyer de 890 euros…", "comprend les charges", ["ne comprend pas les charges", "est pour deux mois"], "« charges comprises »."),
    q("Quand l’appartement est-il libre ?", "Le 1er novembre", ["Le 1er septembre", "Tout de suite"], "« libre le 1er novembre »."),
  ]),
  {
    type: "production",
    competence: "PE",
    id: "a2-pe-decrire-logement",
    titre: "Mon nouveau logement",
    niveau: "A2",
    examens: ["delf"],
    theme: "Logement",
    duree: 25,
    consigne: "Vous venez de déménager. Vous écrivez à une amie francophone pour décrire votre nouveau logement (pièces, meubles, quartier), dire ce que vous aimez et ce que vous n’aimez pas, et l’inviter à venir le voir (60 mots minimum).",
    motsMin: 60,
    motsMax: 90,
    grille: ["Courriel amical : formule d’appel et formule finale", "Description du logement (pièces, meubles, localisation)", "Ce qui plaît et ce qui ne plaît pas, avec une justification", "Invitation avec une date ou une proposition"],
  },

  // ── Santé ──
  lsQ(A2, "a2-ls-chez-medecin", "Chez le médecin", "Santé", 5, "Choisissez la réponse qui convient.", [
    q("Le médecin : « Qu’est-ce qui ne va pas ? » Vous répondez :", "J’ai mal à la gorge depuis hier.", ["Ça va bien, merci.", "Je vais à la pharmacie."], "On explique ses symptômes."),
    q("Le médecin écrit la liste des médicaments sur…", "une ordonnance", ["une notice", "une addition"], "L’ordonnance est la prescription du médecin."),
    q("« Vous avez de la fièvre ? » Cela signifie :", "votre température est trop haute ?", ["vous avez froid ?", "vous avez faim ?"], "Fièvre = température du corps élevée."),
    q("« Prenez un comprimé matin et soir » signifie :", "deux comprimés par jour", ["un comprimé par semaine", "trois comprimés le matin"], "Matin et soir = deux fois par jour."),
    q("Vous toussez et vous avez le nez qui coule. Vous êtes…", "enrhumé", ["en forme", "à jeun"], "Être enrhumé = avoir un rhume."),
    q("Pour un problème de dents, on va chez…", "le dentiste", ["le kinésithérapeute", "l’opticien"], "Le dentiste soigne les dents."),
  ]),
  lsT(A2, "a2-ls-il-faut-conseils", "Il faut, vous devez, prenez…", "Santé", 5, "Complétez les conseils du médecin avec un seul mot.", [
    t("Vous avez de la fièvre : il ___ rester au lit.", "faut", "Il faut + infinitif."),
    t("Vous ___ boire beaucoup d’eau.", "devez", "Vous devez + infinitif."),
    t("___ ce sirop trois fois par jour. (impératif de prendre)", "Prenez", "Impératif, vous : prenez."),
    t("Il ne faut ___ faire de sport pendant une semaine.", "pas", "Il ne faut pas + infinitif."),
    t("Évitez ___ sortir le soir.", "de", "Éviter de + infinitif."),
    t("Revenez me ___ si ça ne va pas mieux dans trois jours.", "voir", "Revenir voir quelqu’un."),
  ]),
  co(A2, "a2-co-rdv-medecin", "Prendre rendez-vous chez le médecin", "Santé", 5, "Vous écoutez un appel téléphonique au cabinet médical (deux écoutes). Répondez aux questions.", {
    titre: "Appel au cabinet",
    contenu: "Secrétaire : Cabinet du docteur Lambert, bonjour.\nPatient : Bonjour madame. Je voudrais un rendez-vous avec le docteur, s’il vous plaît. J’ai mal au dos depuis une semaine.\nSecrétaire : Le docteur est en vacances jusqu’à lundi. Je peux vous proposer mardi à 9 h 30.\nPatient : Mardi, je travaille le matin. Vous avez quelque chose l’après-midi ?\nSecrétaire : Mardi à 17 h 15, ça vous convient ?\nPatient : Oui, parfait.\nSecrétaire : C’est à quel nom ?\nPatient : Benali. B, E, N, A, L, I.\nSecrétaire : C’est noté, monsieur Benali. N’oubliez pas votre carte Vitale.",
  }, [
    q("Pourquoi le patient appelle-t-il ?", "Il a mal au dos.", ["Il a de la fièvre.", "Il a mal aux dents."], "« J’ai mal au dos depuis une semaine »."),
    q("Pourquoi le docteur n’est-il pas disponible avant mardi ?", "Il est en vacances.", ["Il est malade.", "Le cabinet est fermé pour travaux."], "« Le docteur est en vacances jusqu’à lundi »."),
    q("Pourquoi le patient refuse-t-il 9 h 30 ?", "Il travaille le matin.", ["Il a un autre rendez-vous.", "C’est trop tard."], "« Mardi, je travaille le matin »."),
    q("Quand est le rendez-vous ?", "Mardi à 17 h 15", ["Lundi à 17 h 15", "Mardi à 9 h 30"], "« Mardi à 17 h 15, ça vous convient ? — Oui »."),
    q("Qu’est-ce que le patient doit apporter ?", "Sa carte Vitale", ["Une ordonnance", "Une radio du dos"], "« N’oubliez pas votre carte Vitale »."),
  ]),

  // ── Voyages ──
  lsQ(A2, "a2-ls-transports", "En train, à pied", "Voyages", 5, "Choisissez la préposition qui convient.", [
    q("Je vais au travail ___ métro.", "en", ["à", "par le"], "On entre dans le métro : en métro."),
    q("Elle se promène ___ vélo le dimanche.", "à", ["en", "dans"], "On monte sur un vélo : à vélo (on entend aussi « en vélo » à l’oral)."),
    q("Nous partons au Mexique ___ avion.", "en", ["à", "par"], "En avion."),
    q("L’école est près d’ici : j’y vais ___ pied.", "à", ["en", "par"], "À pied."),
    q("Ils ont visité la Provence ___ voiture.", "en", ["à", "sur"], "En voiture."),
    q("Pour traverser la Manche, on peut prendre le ferry ou y aller ___ train.", "en", ["à", "dans"], "En train (par le tunnel sous la Manche)."),
  ]),
  lsT(A2, "a2-ls-reserver-hotel", "Réserver une chambre", "Voyages", 6, "Complétez le dialogue au téléphone avec un seul mot.", [
    t("— Hôtel du Lac, bonjour. — Bonjour, je voudrais ___ une chambre pour le week-end.", "réserver", "Réserver une chambre."),
    t("— Pour combien de ___ ? — Deux nuits, vendredi et samedi.", "nuits", "À l’hôtel, on compte les nuits."),
    t("— Une chambre simple ou ___ ? — Double, s’il vous plaît.", "double", "Simple (une personne) ou double (deux personnes)."),
    t("— Le petit-déjeuner est ___ ? — Non, il coûte 12 euros par personne.", "compris", "Compris = inclus dans le prix."),
    t("— C’est à quel ___ ? — Morales, M, O, R, A, L, E, S.", "nom", "C’est à quel nom ? : pour la réservation."),
    t("— Et si je dois ___ ? — C’est gratuit jusqu’à 48 heures avant l’arrivée.", "annuler", "Annuler une réservation."),
  ]),
  co(A2, "a2-co-annonce-aeroport", "Annonces à l’aéroport", "Voyages", 5, "Vous entendez deux annonces dans un aéroport (deux écoutes). Répondez aux questions.", {
    titre: "Annonces",
    contenu: "Annonce 1 : Mesdames et messieurs, les passagers du vol AF 432 à destination de Montréal sont invités à se présenter porte 22 pour l’embarquement immédiat. Nous rappelons que chaque passager peut emporter un seul bagage cabine.\n\nAnnonce 2 : Information aux passagers du vol IB 3417 pour Madrid : en raison des mauvaises conditions météorologiques, votre vol est retardé d’une heure. Le départ est maintenant prévu à 15 h 40. Merci de votre compréhension.",
  }, [
    q("Où vont les passagers du vol AF 432 ?", "À Montréal", ["À Madrid", "À Paris"], "« à destination de Montréal »."),
    q("Ils doivent se présenter…", "porte 22", ["porte 32", "porte 2"], "« porte 22 pour l’embarquement immédiat »."),
    q("Combien de bagages cabine peut-on emporter ?", "Un seul", ["Deux", "Aucun"], "« un seul bagage cabine »."),
    q("Pourquoi le vol pour Madrid est-il retardé ?", "À cause de la météo", ["À cause d’une grève", "À cause d’un problème technique"], "« en raison des mauvaises conditions météorologiques »."),
    q("À quelle heure partira le vol pour Madrid ?", "À 15 h 40", ["À 14 h 40", "À 16 h 40"], "« Le départ est maintenant prévu à 15 h 40 »."),
  ]),

  // ── Téléphoner ──
  lsQ(A2, "a2-ls-telephone-formules", "Les formules du téléphone", "Travail", 5, "Choisissez la réponse qui convient.", [
    q("Pour se présenter au téléphone :", "Bonjour, c’est Marc Dubois à l’appareil.", ["Bonjour, je suis au téléphone Marc.", "Allô, qui est là ? C’est moi."], "« … à l’appareil » : formule pour se présenter."),
    q("Pour demander quelqu’un :", "Je voudrais parler à Mme Simon, s’il vous plaît.", ["Donnez-moi Mme Simon.", "Mme Simon est où ?"], "Formule polie pour demander quelqu’un."),
    q("« Ne quittez pas » signifie…", "restez en ligne", ["raccrochez", "rappelez plus tard"], "On vous demande d’attendre au téléphone."),
    q("La personne est absente. On vous propose :", "Vous voulez laisser un message ?", ["Vous voulez quitter ?", "Vous voulez répéter ?"], "Laisser un message."),
    q("Vous n’avez pas compris le numéro :", "Vous pouvez répéter, s’il vous plaît ?", ["Je ne quitte pas.", "C’est noté."], "Pour faire répéter poliment."),
    q("Pour terminer un appel professionnel :", "Merci, bonne journée. Au revoir.", ["Salut, bisous !", "C’est fini, au revoir."], "Formule de fin polie."),
  ]),
  lsT(A2, "a2-ls-message-repondeur", "Laisser un message", "Travail", 6, "Complétez le message laissé sur un répondeur avec un seul mot.", [
    t("Bonjour, ___ Clara Fontaine, de l’agence Voyages Plus.", "ici", "Bonjour, ici… : pour se présenter sur un répondeur."),
    t("Je vous appelle au ___ de votre réservation pour Rome.", "sujet", "Au sujet de = à propos de."),
    t("Il ___ un problème avec l’hôtel : il est complet.", "y a", "Il y a un problème."),
    t("Je vous propose un autre hôtel, au même ___.", "prix", "Au même prix."),
    t("Merci de me ___ avant vendredi au 01 45 67 89 10.", "rappeler", "Merci de me rappeler : téléphoner de nouveau."),
    t("Bonne journée et à ___ !", "bientôt", "Formule de fin : à bientôt."),
  ]),
  co(A2, "a2-co-appel-standard", "Un appel au service clients", "Travail", 6, "Vous écoutez un appel téléphonique (deux écoutes). Répondez aux questions.", {
    titre: "Service clients",
    contenu: "Standard : Société Électroplus, bonjour. Que puis-je faire pour vous ?\nCliente : Bonjour. Je voudrais parler à M. Garnier, du service après-vente.\nStandard : Ne quittez pas, je vous le passe… Désolée, il est en réunion jusqu’à 14 heures. Vous voulez laisser un message ?\nCliente : Oui. Je m’appelle Nadia Ferrand. J’ai acheté un aspirateur il y a deux semaines et il ne fonctionne plus. J’aimerais savoir si je peux l’échanger.\nStandard : Très bien. Il peut vous rappeler à quel numéro ?\nCliente : Au 06 18 44 52 97, de préférence avant 18 heures.\nStandard : C’est noté. Il vous rappellera cet après-midi.",
  }, [
    q("Avec qui la cliente veut-elle parler ?", "M. Garnier", ["Mme Ferrand", "Le directeur"], "« Je voudrais parler à M. Garnier »."),
    q("Pourquoi M. Garnier ne peut-il pas répondre ?", "Il est en réunion.", ["Il est en vacances.", "Il est parti déjeuner."], "« il est en réunion jusqu’à 14 heures »."),
    q("Quel est le problème de la cliente ?", "Son aspirateur ne fonctionne plus.", ["Elle n’a pas reçu sa commande.", "Elle veut un remboursement de sa télévision."], "« il ne fonctionne plus »."),
    q("Qu’est-ce qu’elle demande ?", "Un échange", ["Une réduction", "Une réparation à domicile"], "« savoir si je peux l’échanger »."),
    q("Quand peut-on la rappeler ?", "Avant 18 heures", ["Après 18 heures", "Seulement le matin"], "« de préférence avant 18 heures »."),
  ]),
  {
    type: "oral",
    competence: "PO",
    id: "a2-po-interaction-telephone",
    titre: "Exercice en interaction : prendre rendez-vous par téléphone",
    niveau: "A2",
    examens: ["delf"],
    theme: "Vie quotidienne",
    duree: 9,
    consigne: "Préparation : 5 minutes. Vous voulez vous inscrire à un cours de yoga. Vous téléphonez au centre. L’examinateur joue la personne de l’accueil : vous vous présentez, vous posez des questions (horaires, prix, matériel), vous prenez rendez-vous pour un cours d’essai et vous laissez vos coordonnées. Durée : 3 à 4 minutes.",
    preparation: 5,
    parole: 4,
    points: ["Je me suis présenté et j’ai dit pourquoi j’appelais", "J’ai posé des questions sur les horaires, le prix et le matériel", "J’ai fixé un rendez-vous (jour et heure)", "J’ai donné mon nom (épelé) et mon numéro", "J’ai employé les formules du téléphone et vouvoyé mon interlocuteur"],
    aide: ["Bonjour, je vous appelle pour avoir des renseignements sur vos cours de yoga.", "Quels sont les horaires des cours ?", "Est-ce que je peux faire un cours d’essai ?", "Mon nom, c’est… Je vous l’épelle : …"],
  },

  // ── Conseiller ──
  lsQ(A2, "a2-ls-conseils-imperatif", "Donner des conseils", "Vie quotidienne", 5, "Choisissez le conseil le mieux formulé.", [
    q("Votre ami est fatigué :", "Couche-toi plus tôt !", ["Te couche plus tôt !", "Couche plus tôt toi !"], "Impératif d’un verbe pronominal : couche-toi."),
    q("Votre ami part au Canada en hiver :", "N’oublie pas ton manteau !", ["Oublie pas ne ton manteau !", "Ne oublie pas ton manteau !"], "Impératif négatif : n’oublie pas."),
    q("Un touriste vous demande un conseil pour visiter :", "Prenez le bus touristique, c’est pratique.", ["Prends-vous le bus touristique.", "Prenez-vous le bus touristique."], "Impératif, vous : prenez."),
    q("Votre sœur a un examen demain :", "Il faut bien dormir cette nuit.", ["Il faut que dormir cette nuit.", "Il faut dors bien cette nuit."], "Il faut + infinitif."),
    q("Votre collègue a mal au dos :", "Tu dois voir un médecin.", ["Tu dois vois un médecin.", "Tu dois de voir un médecin."], "Devoir + infinitif, sans préposition. Au niveau B1, le conditionnel « tu devrais » rendra le conseil plus doux."),
    q("Votre ami veut apprendre le français vite :", "Essaie de parler tous les jours avec des Français.", ["Essaie parler tous les jours avec des Français.", "Essaie à parler tous les jours avec des Français."], "Essayer de + infinitif."),
  ]),
  lsT(A2, "a2-ls-il-faut", "Il faut, il ne faut pas", "Voyages", 5, "Complétez avec il faut ou il ne faut pas. Écrivez seulement le mot qui manque.", [
    t("Pour entrer au Canada, il ___ un passeport valide.", "faut", "Il faut + nom : une nécessité."),
    t("Dans le métro, il ne faut ___ fumer.", "pas", "Il ne faut pas : interdiction."),
    t("Il ___ réserver le restaurant : il est toujours complet.", "faut", "Il faut + infinitif."),
    t("Il ne faut pas ___ ton parapluie : il va pleuvoir. (oublier)", "oublier", "Il ne faut pas + infinitif."),
    t("Avant, il ___ trois jours pour aller de Paris à Marseille. (falloir, imparfait)", "fallait", "Il faut → il fallait."),
    t("Demain, il ___ partir tôt. (falloir, futur)", "faudra", "Il faut → il faudra."),
  ]),
  lsQ(A2, "a2-ls-pronom-imperatif", "Appelle-moi, ne m’appelle pas", "Vie quotidienne", 5, "Choisissez la phrase correcte.", [
    q("Tu veux que je te téléphone ? — Oui…", "appelle-moi ce soir !", ["me appelle ce soir !", "appelle-me ce soir !"], "Impératif affirmatif : pronom après le verbe, me → moi."),
    q("Je dérange ? — Non…", "ne t’inquiète pas !", ["inquiète-toi pas !", "ne inquiète-toi pas !"], "Impératif négatif : pronom devant le verbe."),
    q("Je donne le livre à Marie ? — Oui…", "donne-le-lui.", ["lui donne-le.", "donne-lui-le."], "Ordre à l’impératif affirmatif : le avant lui."),
    q("On achète des fruits ? — Oui…", "achètes-en !", ["en achète !", "achète-les en !"], "Impératif + en : achètes-en (avec un s de liaison)."),
    q("Tu me dis la vérité ? — Oui, mais…", "ne le répète à personne !", ["répète-le pas à personne !", "le ne répète à personne !"], "Impératif négatif : ne + pronom + verbe."),
  ]),
  ce(A2, "a2-ce-conseils-sommeil", "Dix conseils pour mieux dormir", "Santé", 6, "Lisez l’article d’un magazine de santé et répondez aux questions.", {
    titre: "Bien dormir : nos conseils",
    contenu: "Vous dormez mal ? Voici quelques conseils simples.\n– Couchez-vous et levez-vous à la même heure tous les jours, même le week-end.\n– Ne buvez pas de café après 16 heures.\n– Il faut éviter les écrans (téléphone, ordinateur) une heure avant de dormir.\n– Faites du sport, mais pas le soir : votre corps doit se calmer avant la nuit.\n– Votre chambre doit être calme, sombre et pas trop chaude : 18 degrés, c’est l’idéal.\n– Si vous ne dormez pas après 20 minutes, levez-vous et lisez un peu.\nSi les problèmes continuent plus d’un mois, parlez-en à votre médecin.",
  }, [
    q("Selon l’article, il faut se lever…", "à la même heure tous les jours", ["plus tard le week-end", "très tôt le matin"], "« à la même heure tous les jours, même le week-end »."),
    q("Après quelle heure ne faut-il plus boire de café ?", "16 heures", ["18 heures", "20 heures"], "« Ne buvez pas de café après 16 heures »."),
    q("Quand faut-il arrêter les écrans ?", "Une heure avant de dormir", ["Juste avant de dormir", "Après le dîner seulement"], "« une heure avant de dormir »."),
    q("Quelle est la température idéale de la chambre ?", "18 degrés", ["21 degrés", "16 degrés"], "« 18 degrés, c’est l’idéal »."),
    q("Que faire si on ne dort pas après 20 minutes ?", "Se lever et lire un peu", ["Prendre un médicament", "Regarder la télévision"], "« levez-vous et lisez un peu »."),
  ]),

  // ── Raconter ──
  lsT(A2, "a2-ls-connecteurs-recit", "Les mots pour raconter", "Loisirs", 6, "Complétez le récit avec d’abord, ensuite, tout à coup, finalement, ce jour-là ou le lendemain.", [
    t("Samedi dernier, nous sommes partis en randonnée. ___, nous avons pris le train jusqu’à Annecy.", ["D’abord", "Tout d’abord"], "Première étape : d’abord."),
    t("___, nous avons marché trois heures dans la montagne.", ["Ensuite", "Puis", "Après"], "Étape suivante : ensuite."),
    t("Nous pique-niquions au bord d’un lac quand, ___, un orage a éclaté.", ["tout à coup", "soudain"], "Événement inattendu : tout à coup."),
    t("___, nous sommes rentrés trempés, mais contents.", ["Finalement", "Enfin"], "Fin du récit : finalement."),
    t("___, il faisait pourtant très beau le matin !", "Ce jour-là", "Ce jour-là : le jour dont on parle."),
    t("___, j’étais malade : j’avais attrapé un rhume !", "Le lendemain", "Le jour suivant : le lendemain."),
  ]),
  lsQ(A2, "a2-ls-recit-temps", "Passé composé ou imparfait dans un récit ?", "Loisirs", 5, "Choisissez le temps qui convient.", [
    q("Il ___ beau quand nous sommes arrivés à la plage.", "faisait", ["a fait", "fait"], "Description du décor : imparfait."),
    q("Tout à coup, le téléphone ___.", "a sonné", ["sonnait", "sonne"], "Événement soudain : passé composé."),
    q("Les enfants ___ dans le jardin quand il a commencé à pleuvoir.", "jouaient", ["ont joué", "jouent"], "Action en cours, interrompue : imparfait."),
    q("Ce matin-là, je ___ à 6 heures, puis j’ai pris le train.", "me suis levé", ["me levais", "me lève"], "Actions qui se suivent : passé composé."),
    q("J’___ très fatiguée, alors je suis rentrée tôt.", "étais", ["ai été", "suis"], "Un état, un sentiment qui explique : imparfait."),
  ]),
  {
    type: "production",
    competence: "PE",
    id: "a2-pe-raconter-voyage",
    titre: "Un souvenir de voyage",
    niveau: "A2",
    examens: ["delf"],
    theme: "Voyages",
    duree: 25,
    consigne: "Un magazine en ligne demande à ses lecteurs de raconter un voyage inoubliable. Vous racontez votre voyage : où, quand, avec qui, ce que vous avez fait, un moment particulier et ce que vous avez ressenti (60 mots minimum).",
    motsMin: 60,
    motsMax: 90,
    grille: ["Situation du voyage : lieu, date, personnes", "Événements racontés dans l’ordre avec des mots d’enchaînement", "Passé composé pour les actions, imparfait pour la description", "Impression ou sentiment final"],
  },
  {
    type: "production",
    competence: "PE",
    id: "a2-pe-raconter-rencontre",
    titre: "Une rencontre inattendue",
    niveau: "A2",
    examens: ["delf"],
    theme: "Vie quotidienne",
    duree: 25,
    consigne: "Hier, dans le train, vous avez rencontré par hasard un ancien camarade de classe. Vous écrivez à un ami pour raconter cette rencontre : les circonstances, la conversation et ce que vous avez décidé de faire ensemble (60 mots minimum).",
    motsMin: 60,
    motsMax: 90,
    grille: ["Courriel amical : formule d’appel et formule finale", "Circonstances de la rencontre (où, quand, comment)", "Récit organisé au passé (passé composé et imparfait)", "Projet commun exprimé au futur"],
  },

  // ── Opinion ──
  lsQ(A2, "a2-ls-avis-formules", "Donner son avis", "Loisirs", 5, "Choisissez la phrase correcte.", [
    q("Pour donner son avis :", "À mon avis, ce film est trop long.", ["En mon avis, ce film est trop long.", "Pour mon avis, ce film est trop long."], "On dit « à mon avis »."),
    q("Pour donner son avis :", "Je trouve que la ville est très agréable.", ["Je trouve la ville que est agréable.", "Je trouve que agréable la ville."], "Je trouve que + phrase complète."),
    q("Pour être d’accord :", "Je suis d’accord avec toi.", ["J’ai d’accord avec toi.", "Je suis d’accord de toi."], "Être d’accord avec quelqu’un."),
    q("Pour ne pas être d’accord :", "Je ne suis pas d’accord : je préfère la mer.", ["Je n’ai pas d’accord : je préfère la mer.", "Je suis pas d’accord avec à toi."], "Ne pas être d’accord."),
    q("Pour dire que l’autre a raison :", "Tu as raison.", ["Tu es raison.", "Tu fais raison."], "Avoir raison."),
    q("Pour donner son avis :", "Je pense que c’est une bonne idée.", ["Je pense que c’est un bon idée.", "Je pense c’est que une bonne idée."], "Idée est féminin : une bonne idée."),
  ]),
  lsT(A2, "a2-ls-cause-consequence", "Parce que, comme, donc, alors", "Vie quotidienne", 5, "Complétez avec parce que, comme, car, donc ou alors.", [
    t("Je ne suis pas venu ___ j’étais malade.", ["parce que", "car"], "Cause : parce que (ou car, plutôt à l’écrit)."),
    t("___ il pleuvait, nous avons annulé le pique-nique.", "Comme", "Cause en début de phrase : comme."),
    t("Il n’y avait plus de bus, ___ nous sommes rentrés à pied.", ["alors", "donc"], "Conséquence : alors ou donc."),
    t("— Pourquoi tu apprends le français ? — ___ je veux travailler au Québec.", "Parce que", "Réponse à pourquoi : parce que."),
    t("Le magasin était fermé, je n’ai ___ rien acheté.", "donc", "Donc peut se placer après le verbe : je n’ai donc rien acheté."),
    t("Nous prendrons le train, ___ c’est plus écologique que l’avion.", ["car", "parce que"], "Cause : car ou parce que."),
  ]),
  lsT(A2, "a2-ls-avis-dialogue", "Ville ou campagne ?", "Ville et quartier", 6, "Complétez le dialogue avec un seul mot.", [
    t("— Tu préfères vivre en ville ou à la campagne ? — Moi, je ___ que la ville est plus pratique.", ["trouve", "pense", "crois"], "Je trouve / je pense / je crois que…"),
    t("— Ah bon ? ___ mon avis, la campagne est plus calme.", "À", "À mon avis."),
    t("— C’est vrai, ___ il n’y a pas de transports.", "mais", "Mais : opposition."),
    t("— Tu as ___, mais avec une voiture, ce n’est pas un problème.", "raison", "Avoir raison."),
    t("— Je ne suis pas d’___ : la voiture coûte cher !", "accord", "Ne pas être d’accord."),
    t("— Bon, la ville est chère aussi, ___ c’est un choix difficile.", ["donc", "alors"], "Conséquence : donc, alors."),
  ]),
  {
    type: "oral",
    competence: "PO",
    id: "a2-po-monologue-ville-campagne",
    titre: "Monologue suivi : ville ou campagne ?",
    niveau: "A2",
    examens: ["delf"],
    theme: "Ville et quartier",
    duree: 7,
    consigne: "Préparation : 5 minutes. Sujet : « Préférez-vous vivre en ville ou à la campagne ? Expliquez pourquoi, en parlant de votre expérience. » Parlez environ 2 minutes.",
    preparation: 5,
    parole: 2,
    points: ["J’ai dit clairement ma préférence", "J’ai donné au moins deux raisons (parce que, comme…)", "J’ai parlé de mon expérience (au passé ou au présent)", "J’ai cité un inconvénient (mais, par contre)", "J’ai parlé environ deux minutes, avec des mots d’enchaînement"],
    aide: ["Moi, je préfère vivre en ville parce que…", "Quand j’habitais à la campagne, je…", "Par contre, en ville, il y a beaucoup de bruit.", "Pour conclure, je pense que…"],
  },

  // ── Phonétique ──
  lsQ(A2, "a2-ls-je-jai-je-ais", "Je parle, j’ai parlé, je parlais", "Vie quotidienne", 5, "Choisissez la bonne réponse.", [
    q("« J’ai mangé » se prononce…", "[ʒemɑ̃ʒe]", ["[ʒəmɑ̃ʒ]", "[ʒəmɑ̃ʒɛ]"], "J’ai [ʒe] + participe : passé composé."),
    q("Dans « je chantais », la fin du verbe se prononce…", "[ɛ]", ["[ə]", "[ɑ̃]"], "Terminaison de l’imparfait -ais : [ɛ]."),
    q("Vous entendez [ʒəfɛ]. C’est…", "je fais (présent)", ["j’ai fait (passé composé)", "je faisais (imparfait)"], "[ʒə] + [fɛ] : je fais."),
    q("Vous entendez [ʒefini]. C’est…", "j’ai fini (passé composé)", ["je finis (présent)", "je finissais (imparfait)"], "[ʒe] au début : j’ai, donc passé composé."),
    q("Dans « nous parlions », on entend…", "[jɔ̃] à la fin", ["[ɔ̃] seulement, comme au présent", "[ɛ] à la fin"], "Imparfait : nous parlions [paʁljɔ̃] ≠ présent nous parlons [paʁlɔ̃]."),
    q("Quelle forme est à l’imparfait ?", "ils dansaient", ["ils dansent", "ils ont dansé"], "Terminaison -aient : imparfait."),
  ]),
  lsT(A2, "a2-ls-homophones", "A ou à, et ou est, ou ou où, son ou sont", "Vie quotidienne", 6, "Complétez avec a, à, et, est, ou, où, son ou sont.", [
    t("Elle ___ rendez-vous chez le dentiste demain.", "a", "On peut dire « elle avait » : c’est le verbe avoir, sans accent."),
    t("Nous partons ___ Marseille en train.", "à", "Préposition : à, avec un accent."),
    t("Mon frère ___ médecin à Lyon.", "est", "On peut dire « était » : c’est le verbe être."),
    t("___ habites-tu maintenant ?", "Où", "Question sur le lieu : où, avec un accent."),
    t("Tu préfères le thé ___ le café ?", "ou", "Choix : ou (= ou bien), sans accent."),
    t("Ses enfants ___ très gentils.", "sont", "On peut dire « étaient » : c’est le verbe être."),
  ]),
  lsQ(A2, "a2-ls-u-ou", "Les sons [y] et [u]", "Vie quotidienne", 4, "Choisissez la bonne réponse.", [
    q("Dans quel mot entend-on [y] ?", "rue", ["roue", "route"], "U → [y] : rue."),
    q("Dans quel mot entend-on [u] ?", "doux", ["du", "dur"], "Ou → [u] : doux."),
    q("« Il est dessus » et « il est dessous » :", "deux sens différents : sur / sous", ["le même sens", "la même prononciation"], "Dessus [dəsy] = sur ; dessous [dəsu] = sous."),
    q("Quel mot ne contient pas le son [y] ?", "tout", ["tu", "salut"], "Tout [tu] : son [u]."),
    q("« Vous avez vu ? » contient…", "[u] puis [y]", ["deux fois [y]", "deux fois [u]"], "Vous [vu], vu [vy]."),
  ]),
  co(A2, "a2-co-present-passe", "Présent ou passé ?", "Vie quotidienne", 5, "Vous écoutez des phrases de Julien (deux écoutes). Pour chaque phrase, dites si l’action est au présent, au passé composé ou à l’imparfait.", {
    titre: "Julien parle de sa vie",
    contenu: "Phrase 1 : Je travaille dans une banque.\nPhrase 2 : J’ai travaillé à Londres pendant deux ans.\nPhrase 3 : Quand j’étais étudiant, je travaillais dans un restaurant.\nPhrase 4 : Hier, j’ai fini à 20 heures.\nPhrase 5 : En ce moment, je finis un grand projet.",
  }, [
    q("Phrase 1 : « Je travaille dans une banque. »", "Présent", ["Passé composé", "Imparfait"], "Je [ʒə] travaille : présent."),
    q("Phrase 2 : « J’ai travaillé à Londres… »", "Passé composé", ["Présent", "Imparfait"], "J’ai [ʒe] travaillé : passé composé."),
    q("Phrase 3 : « …je travaillais dans un restaurant. »", "Imparfait", ["Présent", "Passé composé"], "Terminaison [ɛ] : imparfait."),
    q("Phrase 4 : « Hier, j’ai fini à 20 heures. »", "Passé composé", ["Présent", "Imparfait"], "J’ai fini : passé composé (et l’indice « hier »)."),
    q("Phrase 5 : « En ce moment, je finis un grand projet. »", "Présent", ["Passé composé", "Imparfait"], "Je finis : présent (et l’indice « en ce moment »)."),
  ]),
];

/** Activités nouvelles de ce fichier (marquées « nouveau · à relire » dans le cahier de relecture). */
export const ACTIVITES_PROGRAMME: Activite[] = [...PROGRAMME_A1, ...PROGRAMME_A2];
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
  // A2
  "a2-imparfait": ["a2-ls-imparfait-formes", "a2-ls-imparfait-etre", "a2-ls-imparfait-habitudes", "a2-ls-imparfait-description", "a2-ce-souvenir-ecole", "a2-co-souvenir-enfance", "a2-pe-ancien-logement", "a2-pe-changement-vie", "a2-ls-comparer-avant", "a2-ls-recit-temps"],
  "a2-futur-simple": ["a2-ls-futur-simple-formes", "a2-ls-futur-irreguliers", "a2-ls-futur-si", "a2-ls-futur-ou-proche", "a2-ce-ville-2030", "a2-ls-futur-proche-projets", "a2-ls-futur-ou-recent", "a2-pe-conseils-visite", "a2-po-entretien-parcours", "a2-ls-meteo-temps"],
  "a2-pronoms-y-en": ["a2-ls-y-lieu", "a2-ls-en-quantite", "a2-ls-y-ou-en", "a2-ls-y-en-place", "a2-ls-y-en-dialogue", "a2-ls-pronom-imperatif", "a2-ls-pronoms-place", "a2-ls-pronoms-eviter", "a2-ls-pronoms-pieges", "a2-ls-pronoms-imperatif"],
  "a2-situer-temps": ["a2-ls-depuis-il-y-a", "a2-ls-pendant-dans-en", "a2-ls-temps-dialogue", "a2-ce-annonce-cours", "a2-po-entretien-parcours", "a2-co-nouveau-travail", "a2-pe-excuse-absence", "a2-ls-passe-recent", "a2-ls-futur-ou-recent", "a2-co-rdv-medecin"],
  "a2-negations": ["a2-ls-negations", "a2-ls-ne-rien-personne", "a2-ls-negation-pc", "a2-ls-ne-que", "a2-ls-negations-dialogue", "a2-ls-pc-negation-pronominaux", "a2-ls-futur-proche-negation", "a2-pe-recit-week-end-rate", "a2-pe-changement-vie", "a2-co-reclamation"],
  "a2-pronoms-toniques": ["a2-ls-toniques", "a2-ls-toniques-preposition", "a2-ls-penser-a", "a2-ls-moi-aussi", "a2-ls-toniques-dialogue", "a2-ls-coi", "a2-ls-cod-ou-coi", "a2-ls-pronoms-pieges", "a2-ls-pronom-imperatif", "a2-po-interaction-sortie"],
  "a2-meteo-saisons": ["a2-ls-meteo", "a2-ls-meteo-temps", "a2-co-bulletin-meteo", "a2-ce-meteo-vacances", "a2-ls-saisons", "a2-pe-vacances-meteo", "a2-pe-message-vacances", "a2-ce-blog-voyage", "a2-co-radio-festival", "a2-pe-annuler-randonnee"],
  "a2-logement": ["a2-ls-logement-pieces", "a2-ls-annonce-abreviations", "a2-co-visite-appartement", "a2-pe-decrire-logement", "lexique-a2-logement", "lexique-sens-a2-logement", "lexique-phrases-a2-logement", "a2-ce-logement", "a2-co-agence-immobiliere", "a2-ce-reglement-residence", "a2-pe-reponse-annonce"],
  "a2-sante": ["a2-ls-chez-medecin", "a2-ls-il-faut-conseils", "a2-co-rdv-medecin", "lexique-a2-sante", "lexique-sens-a2-sante", "lexique-phrases-a2-sante", "a2-ls-sante-avoir-mal", "a2-co-pharmacie", "a2-ce-notice-sirop", "a2-po-interaction-medecin", "a2-ce-conseils-sommeil"],
  "a2-voyages": ["a2-ls-transports", "a2-ls-reserver-hotel", "a2-co-annonce-aeroport", "lexique-a2-voyages", "lexique-sens-a2-voyages", "lexique-phrases-a2-voyages", "a2-co-retard-train", "a2-ce-blog-voyage", "a2-pe-message-vacances", "a2-co-visite-guidee", "a2-pe-raconter-voyage"],
  "a2-telephoner": ["a2-ls-telephone-formules", "a2-ls-message-repondeur", "a2-co-appel-standard", "a2-po-interaction-telephone", "a2-co-repondeur", "a2-co-agence-immobiliere", "a2-co-reclamation", "a2-po-reservation", "a2-co-rdv-medecin", "a2-ls-reserver-hotel"],
  "a2-conseiller": ["a2-ls-conseils-imperatif", "a2-ls-il-faut", "a2-ls-pronom-imperatif", "a2-ce-conseils-sommeil", "a2-ls-il-faut-conseils", "a2-pe-conseils-visite", "a2-ce-reglement-residence", "a2-ce-mode-emploi", "a2-ls-pronoms-imperatif", "a2-po-interaction-medecin"],
  "a2-raconter": ["a2-ls-connecteurs-recit", "a2-ls-recit-temps", "a2-pe-raconter-voyage", "a2-pe-raconter-rencontre", "a2-pe-message-vacances", "a2-pe-recit-week-end-rate", "a2-ce-fait-divers", "a2-ce-blog-voyage", "a2-co-souvenir-enfance", "a2-po-monologue-fete"],
  "a2-opinion": ["a2-ls-avis-formules", "a2-ls-cause-consequence", "a2-ls-avis-dialogue", "a2-po-monologue-ville-campagne", "a2-po-monologue", "a2-po-monologue-sport", "a2-po-monologue-repas", "a2-po-interaction-sortie", "a2-ce-article-jardins", "a2-pe-changement-vie"],
  "a2-phonetique": ["a2-ls-je-jai-je-ais", "a2-ls-homophones", "a2-ls-u-ou", "a2-co-present-passe", "a2-ls-imparfait-formes", "a2-ls-pc-etre-avoir", "a2-ls-pc-participes", "a2-ls-futur-ou-recent", "a2-co-souvenir-enfance", "a2-ls-imparfait-etre"],
  "a2-comprendre-documents": ["a2-co-repondeur", "a2-co-supermarche", "a2-co-retard-train", "a2-co-radio-festival", "a2-co-pharmacie", "a2-co-visite-guidee", "a2-co-nouveau-travail", "a2-ce-courriel", "a2-ce-offre-emploi", "a2-ce-mode-emploi", "a2-ce-courriel-professeur"],
  "a2-reussir-oral": ["a2-po-entretien-parcours", "a2-po-monologue", "a2-po-monologue-fete", "a2-po-monologue-sport", "a2-po-monologue-repas", "a2-po-monologue-ville-campagne", "a2-po-reservation", "a2-po-interaction-echange-produit", "a2-po-interaction-sortie", "a2-po-interaction-medecin", "a2-po-interaction-telephone", "a2-po-interaction-voisin-bruit"],
  "a1-remplir-formulaire": ["a1-pe-fiche-cuisine", "a1-pe-fiche-transport", "a1-pe-fiche-association", "a1-pe-fiche-location-vacances", "a1-pe-fiche-concours", "a1-pe-fiche-salle-sport", "a1-ls-formulaire-rubriques", "a1-pe-fiche-mediatheque", "a1-pe-fiche-hotel", "a1-pe-fiche-cours", "a1-ls-date"],
};
