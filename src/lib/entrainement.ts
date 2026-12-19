import { activite, type Activite } from "../data/activities.ts";
import { LIENS_THEMES } from "../data/activites4.ts";
import { idPhrasesLexique, idQuizLexique, idSensLexique } from "../data/themes.ts";

/** Activités proposées pour une révision thématique : les exercices de lexique, puis la banque. */
export function activitesDuTheme(themeId: string): Activite[] {
  const ids = [idQuizLexique(themeId), idSensLexique(themeId), idPhrasesLexique(themeId), ...(LIENS_THEMES[themeId] ?? [])];
  return [...new Set(ids)].map((id) => activite(id)).filter((a): a is Activite => a !== undefined);
}
