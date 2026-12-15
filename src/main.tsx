import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { typographieFrancaise } from "./lib/typographie";
import "./styles.css";

const racine = document.getElementById("root")!;
typographieFrancaise(racine);
createRoot(racine).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Application installable et consultable hors connexion (version publiée uniquement).
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      /* navigateur sans service worker : l’application fonctionne normalement en ligne */
    });
  });
}
