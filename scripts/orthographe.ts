// Vérifie l’orthographe de tout le contenu pédagogique avec le dictionnaire français de Hunspell :
//   npm run check:orthographe   (nécessite hunspell et hunspell-fr : sudo apt-get install hunspell hunspell-fr)
// Les mots inconnus volontaires (noms propres, sigles, fautes proposées comme pièges dans les exercices)
// sont listés dans scripts/orthographe-exceptions.txt, avec la raison.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { textesDuContenu } from "./textes.ts";

// Les transcriptions phonétiques entre crochets ([ʒe], [lezami], [ga]) ne sont pas des mots : on les retire.
const PHONETIQUE = /\[(?=[^\]]*[ɑɔɛəʁʃʒœøɲŋɥ̃ː])[^\]\s]*\]|\[[a-z]{1,10}\]/g;
const textes = textesDuContenu().map((t) => ({ ...t, texte: t.texte.replace(/\s+/g, " ").replace(PHONETIQUE, " ") }));

const exceptions = new Set(
  readFileSync(new URL("./orthographe-exceptions.txt", import.meta.url), "utf8")
    .split("\n")
    .map((l) => l.replace(/#.*/, "").trim())
    .filter(Boolean),
);
// Sigles (DELF, NCLC…), niveaux (B1, A1-B2) et morceaux de mots (-tion, ci-) : acceptés d’office.
const accepte = (m: string) =>
  exceptions.has(m) || exceptions.has(m.replace(/\.$/, "")) || /^[A-Z]{2,6}\.?$/.test(m) || /^([ABC][12])(-[ABC][12])?\.?$/.test(m) || /^-|-\.?$/.test(m);

const r = spawnSync("hunspell", ["-d", "fr", "-l", "-i", "utf-8"], { input: textes.map((t) => t.texte.replace(/’/g, "'")).join("\n"), encoding: "utf8" });
if (r.error) {
  console.log("Hunspell n’est pas installé : vérification orthographique sautée (sudo apt-get install hunspell hunspell-fr).");
  process.exit(0);
}
const inconnus = [...new Set(r.stdout.split("\n").map((m) => m.trim()).filter(Boolean))].filter((m) => !accepte(m));
if (inconnus.length) {
  console.error(`${inconnus.length} mot(s) inconnu(s) du dictionnaire :`);
  for (const m of inconnus) {
    const ou = textes.find((t) => t.texte.replace(/’/g, "'").includes(m));
    console.error(`  « ${m} » — ${ou?.chemin ?? "?"} : ${ou?.texte.slice(0, 120) ?? ""}`);
  }
  console.error("Corrigez la faute, ou ajoutez le mot à scripts/orthographe-exceptions.txt avec la raison.");
  process.exit(1);
}
console.log(`✓ Orthographe : ${textes.length} textes vérifiés, aucun mot inconnu.`);
