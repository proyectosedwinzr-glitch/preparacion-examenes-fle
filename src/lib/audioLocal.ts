// Mode démonstration : les enregistrements sont gardés dans le navigateur (IndexedDB),
// comme le reste des données de démonstration.
const BASE = "tremplin-demo-audio";
const MAGASIN = "enregistrements";

function ouvrir(): Promise<IDBDatabase> {
  return new Promise((ok, ko) => {
    const r = indexedDB.open(BASE, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(MAGASIN);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
}

async function operation<T>(mode: IDBTransactionMode, f: (m: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await ouvrir();
  try {
    return await new Promise<T>((ok, ko) => {
      const r = f(db.transaction(MAGASIN, mode).objectStore(MAGASIN));
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
    });
  } finally {
    db.close();
  }
}

export const garderAudio = (chemin: string, audio: Blob) => operation("readwrite", (m) => m.put(audio, chemin)).then(() => undefined);

export const lireAudio = (chemin: string) => operation<Blob | undefined>("readonly", (m) => m.get(chemin));

/** Efface les enregistrements d’un élève (suppression de son compte). */
export const effacerAudios = (eleveId: string) =>
  operation("readwrite", (m) => m.delete(IDBKeyRange.bound(`${eleveId}/`, `${eleveId}/￿`))).then(() => undefined);
