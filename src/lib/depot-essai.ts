import { annee } from './dates';
import type { Depot, Goal, Moment } from './types';

// Version d'essai : les moments restent dans ce navigateur (IndexedDB).
function ouvrir(): Promise<IDBDatabase> {
  return new Promise((ok, non) => {
    const r = indexedDB.open('my-years-essai', 2);
    r.onupgradeneeded = (e) => {
      if (e.oldVersion < 1) { r.result.createObjectStore('moments', { keyPath: 'id' }); r.result.createObjectStore('photos'); }
      r.result.createObjectStore('goals', { keyPath: 'id' });
    };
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
  async goals(a) {
    const tout = await faire<(Goal & { retire?: boolean })[]>('goals', 'readonly', (s) => s.getAll());
    return tout.filter((g) => g.annee === a && !g.retire);
  },
  async enregistrerGoal(g, avant) {
    const goal = { ...g, id: avant?.id ?? `${Date.now()}-${crypto.randomUUID()}` };
    await faire('goals', 'readwrite', (s) => s.put(goal));
    return goal;
  },
  async retirerGoal(g) {
    await faire('goals', 'readwrite', (s) => s.put({ ...g, retire: true }));
  },
  async infos() { return { filRouge: 'Mon fil rouge', enveloppe: btoa('Un mot d\'essai.') }; },
  async annees() {
    const tout = await faire<Moment[]>('moments', 'readonly', (s) => s.getAll());
    return [...new Set(tout.map((m) => annee(m.jour)))].sort();
  },
  async enregistrer({ photo, ...saisie }, avant) {
    let imageRef = saisie.imageRef;
    if (photo) {
      imageRef = crypto.randomUUID();
      await faire('photos', 'readwrite', (s) => s.put(photo, imageRef!));
    }
    const moment: Moment = { ...saisie, imageRef, id: avant?.id ?? crypto.randomUUID(), creeLe: avant?.creeLe ?? new Date().toISOString(), forme: avant?.forme ?? null, couleur: avant?.couleur ?? null };
    await faire('moments', 'readwrite', (s) => s.put(moment));
    if (avant?.imageType === 'photo' && avant.imageRef && avant.imageRef !== imageRef) await faire('photos', 'readwrite', (s) => s.delete(avant.imageRef!));
    return moment;
  },
  async habiller(m, forme, couleur) {
    const moment: Moment = { ...m, forme, couleur };
    await faire('moments', 'readwrite', (s) => s.put(moment));
    return moment;
  },
  // En essai, un faux autocollant personnel (un simple rond) pour voir le groupe « Moi ».
  async perso() { return [{ cle: 'moi/essai', nom: 'Essai', art: '<circle r="46" fill="#1CCBEF" stroke="#fff" stroke-width="10"/>' }]; },
  async importerPerso() {},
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
