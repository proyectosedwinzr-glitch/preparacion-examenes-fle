// Typographie française de toute l’interface : espace insécable avant « : ; ! ? » et à l’intérieur
// des guillemets, y compris dans les textes fixes des pages. Le texte affiché est corrigé dès qu’il
// apparaît ou change ; les zones de saisie et les listes déroulantes (dont la valeur peut être le
// texte affiché) ne sont pas touchées. typo() ne fait que remplacer des espaces existantes : une
// faute de l’élève (« avis: ») reste visible pour le professeur.
import { typo } from "./util";

const EXCLUES = "textarea, input, select, option, script, style, code, pre, [contenteditable]";
const A_CORRIGER = / [:;!?»]|« /;

function corriger(n: Node) {
  if (n.nodeType === Node.TEXT_NODE) {
    const v = n.nodeValue ?? "";
    if (!A_CORRIGER.test(v) || n.parentElement?.closest(EXCLUES)) return;
    const t = typo(v);
    if (t !== v) n.nodeValue = t; // typo() est idempotente : pas de boucle avec l’observateur
  } else if (n.nodeType === Node.ELEMENT_NODE && !(n as Element).closest(EXCLUES)) {
    const parcours = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
    for (let t = parcours.nextNode(); t; t = parcours.nextNode()) corriger(t);
  }
}

export function typographieFrancaise(racine: HTMLElement) {
  corriger(racine);
  new MutationObserver((changements) => {
    for (const c of changements) {
      if (c.type === "characterData") corriger(c.target);
      else c.addedNodes.forEach(corriger);
    }
  }).observe(racine, { childList: true, characterData: true, subtree: true });
}
