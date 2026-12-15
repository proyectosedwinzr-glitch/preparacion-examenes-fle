import { useEffect, useState } from "react";
import { backend } from "../lib/instance";

/** Lecteur de l’enregistrement joint à une prise de parole (élève, ou professeur lié). */
export default function EcouteEnregistrement({ chemin }: { chemin: string }) {
  const [url, setUrl] = useState<string>();
  const [erreur, setErreur] = useState("");
  useEffect(() => {
    let actif = true;
    let local: string | undefined; // adresse créée dans le navigateur, à libérer
    setUrl(undefined);
    setErreur("");
    backend
      .urlEnregistrement(chemin)
      .then((u) => {
        if (u.startsWith("blob:")) local = u;
        if (actif) setUrl(u);
        else if (local) URL.revokeObjectURL(local);
      })
      .catch((e: Error) => actif && setErreur(e.message));
    return () => {
      actif = false;
      if (local) URL.revokeObjectURL(local);
    };
  }, [chemin]);
  if (erreur) return <p className="petit texte-alerte">{erreur}</p>;
  if (!url) return <p className="petit">Chargement de l’enregistrement…</p>;
  return <LecteurAudio src={url} label="Enregistrement de la prise de parole" />;
}

/**
 * Lecteur audio. Les fichiers produits par l’enregistreur du navigateur (webm de Chrome) n’indiquent
 * pas leur durée : on la fait calculer en se plaçant une fois à la fin, puis on revient au début.
 */
export function LecteurAudio({ src, label }: { src: string; label: string }) {
  return (
    <audio
      controls
      preload="metadata"
      src={src}
      aria-label={label}
      onLoadedMetadata={(e) => {
        const el = e.currentTarget;
        if (Number.isFinite(el.duration)) return;
        const revenir = () => {
          el.removeEventListener("timeupdate", revenir);
          el.currentTime = 0;
        };
        el.addEventListener("timeupdate", revenir);
        el.currentTime = 1e101;
      }}
    />
  );
}
