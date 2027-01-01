import { annee } from './dates';
import type { Depot, Moment } from './types';

// Version d'essai : les moments restent dans ce navigateur (IndexedDB).
function ouvrir(): Promise<IDBDatabase> {
  return new Promise((ok, non) => {
    const r = indexedDB.open('my-years-essai', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('moments', { keyPath: 'id' }); r.result.createObjectStore('photos'); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => non(r.error);
  });
}
async function faire<T>(magasin: string, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await ouvrir();
  return new Promise((ok, non) => {
    const t = db.transaction(magasin, mode);
    const r = f(t.objectStore(magasin));
    t.oncomplete = () => { db.close(); ok(r.result); };
    t.onerror = () => { db.close(); non(t.error); };
  });
}

export const depotEssai: Depot = {
  async moments(a) {
    const tout = await faire<Moment[]>('moments', 'readonly', (s) => s.getAll());
    return tout.filter((m) => annee(m.jour) === a);
  },
  async goals() { return []; },
  async enregistrer({ photo, ...saisie }, avant) {
    let imageRef = saisie.imageRef;
    if (photo) {
      imageRef = crypto.randomUUID();
      await faire('photos', 'readwrite', (s) => s.put(photo, imageRef!));
    }
    const moment: Moment = { ...saisie, imageRef, id: avant?.id ?? crypto.randomUUID(), creeLe: avant?.creeLe ?? new Date().toISOString() };
    await faire('moments', 'readwrite', (s) => s.put(moment));
    if (avant?.imageType === 'photo' && avant.imageRef && avant.imageRef !== imageRef) await faire('photos', 'readwrite', (s) => s.delete(avant.imageRef!));
    return moment;
  },
  async supprimer(m) {
    await faire('moments', 'readwrite', (s) => s.delete(m.id));
    if (m.imageType === 'photo' && m.imageRef) await faire('photos', 'readwrite', (s) => s.delete(m.imageRef!));
  },
  async photo(ref) {
    const blob = await faire<Blob>('photos', 'readonly', (s) => s.get(ref));
    if (!blob) throw new Error('Photo introuvable');
    return URL.createObjectURL(blob);
  },
};
