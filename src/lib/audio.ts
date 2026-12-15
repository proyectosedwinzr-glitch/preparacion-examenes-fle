// Enregistrements des prises de parole : formats, limites et noms de fichiers.
// Mêmes limites que l’espace de stockage (migration 007).

export const ESPACE_ORAL = "productions-orales";
/** Taille maximale d’un fichier (12 Mio). */
export const MAX_OCTETS_ENREGISTREMENT = 12 * 1024 * 1024;
/** Durée maximale d’un enregistrement, en minutes : l’enregistrement s’arrête seul. */
export const DUREE_MAX_ENREGISTREMENT = 12;

/** Formats proposés au navigateur, du plus compact au plus répandu (Safari enregistre en MP4). */
export const FORMATS_ENREGISTREMENT = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/webm", "audio/mp4"];

/** Type MIME sans ses paramètres : « audio/webm;codecs=opus » → « audio/webm ». */
export const typeDeBase = (mime: string) => mime.split(";")[0].trim().toLowerCase();

const EXTENSIONS: Record<string, string> = { "audio/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "m4a", "audio/mpeg": "mp3", "audio/aac": "aac" };

/** Extension du fichier, ou undefined si le format n’est pas accepté par l’espace de stockage. */
export const extensionAudio = (mime: string): string | undefined => EXTENSIONS[typeDeBase(mime)];

/** Chemin du fichier : dossier de l’élève, puis un identifiant unique. */
export const cheminEnregistrement = (eleveId: string, id: string, mime: string) => `${eleveId}/${id}.${extensionAudio(mime) ?? "webm"}`;

/** Élève propriétaire d’un enregistrement, d’après son chemin. */
export const eleveDuChemin = (chemin: string) => chemin.split("/")[0];

/** 75 → « 1:15 » */
export const duree = (secondes: number) => `${Math.floor(secondes / 60)}:${String(Math.floor(secondes % 60)).padStart(2, "0")}`;

/** Message d’erreur si l’enregistrement ne peut pas être envoyé tel quel. */
export function problemeEnregistrement(audio: Blob): string | undefined {
  if (!extensionAudio(audio.type || "audio/webm")) return "Ce format d’enregistrement n’est pas accepté : essayez avec un autre navigateur.";
  if (audio.size > MAX_OCTETS_ENREGISTREMENT) return `Enregistrement trop volumineux (plus de ${DUREE_MAX_ENREGISTREMENT} minutes environ) : enregistrez une prise de parole plus courte.`;
  if (audio.size === 0) return "L’enregistrement est vide : vérifiez le micro, puis recommencez.";
  return undefined;
}
