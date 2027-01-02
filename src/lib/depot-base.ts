import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { CLE_PUBLIQUE, URL_BASE } from './config';
import { deballer, emballer } from './coffre';
import { annee } from './dates';
import { lirePerso } from './perso';
import type { Colle, Couleur, Depot, Forme, Goal, Moment, TypeImage } from './types';

let client: SupabaseClient | null = null;
export const base = () => (client ??= createClient(URL_BASE, CLE_PUBLIQUE, { auth: { storageKey: 'my-years-session' } }));

const SEAU = 'my-years';
type Ligne = { id: string; jour: string; phrase: string; image_type: TypeImage; image_ref: string | null; goal_id: string | null; cree_le: string; forme: Forme | null; couleur: Couleur | null; colles: Colle[] | null };
const lire = (l: Ligne): Moment => ({ id: l.id, jour: l.jour, phrase: l.phrase, imageType: l.image_type, imageRef: l.image_ref, goalId: l.goal_id, creeLe: l.cree_le, forme: l.forme ?? null, couleur: l.couleur ?? null, colles: l.colles ?? [] });

const CHAMPS_GOAL = 'id,annee,titre,rythme,discret,affiche,etapes,deja';

const adresses = new Map<string, { url: Promise<string>; fin: number }>();

async function coffre() {
  const { data } = await base().auth.getSession();
  if (!data.session) throw new Error('Reconnecte-toi');
  return `${data.session.user.id}/perso/autocollants.png`;
}

export const depotBase: Depot = {
  async moments(a) {
    // L'API rend au plus 1000 lignes à la fois, on lit donc par paquets.
    const tout: Ligne[] = [];
    for (let debut = 0; ; debut += 1000) {
      const { data, error } = await base().from('myyears_moments').select('*')
        .gte('jour', `${a}-01-01`).lte('jour', `${a}-12-31`).order('jour').order('cree_le').order('id').range(debut, debut + 999);
      if (error) throw error;
      tout.push(...(data as Ligne[]));
      if (data.length < 1000) break;
    }
    return tout.map(lire);
  },
  async goals(a) {
    const { data, error } = await base().from('myyears_goals').select(CHAMPS_GOAL).eq('annee', a).is('retire_le', null).order('cree_le').order('id');
    if (error) throw error;
    return data as Goal[];
  },
  async enregistrerGoal(g, avant) {
    const q = avant ? base().from('myyears_goals').update(g).eq('id', avant.id) : base().from('myyears_goals').insert(g);
    const { data, error } = await q.select(CHAMPS_GOAL).single();
    if (error) throw error;
    return data as Goal;
  },
  async retirerGoal(g) {
    const { error } = await base().from('myyears_goals').update({ retire_le: new Date().toISOString() }).eq('id', g.id);
    if (error) throw error;
  },
  async infos(a) {
    const { data, error } = await base().from('myyears_annees').select('fil_rouge,enveloppe').eq('annee', a).maybeSingle();
    if (error) throw error;
    return { filRouge: data?.fil_rouge ?? null, enveloppe: data?.enveloppe ?? null };
  },
  async annees() {
    // La première et la dernière case suffisent : les années entre les deux existent forcément sur l'étagère.
    const bout = async (croissant: boolean) => {
      const { data, error } = await base().from('myyears_moments').select('jour').order('jour', { ascending: croissant }).limit(1);
      if (error) throw error;
      return data[0] ? annee(data[0].jour) : null;
    };
    const [a, b] = await Promise.all([bout(true), bout(false)]);
    return a && b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [];
  },
  async enregistrer({ photo, ...saisie }, avant) {
    const { data: s } = await base().auth.getSession();
    if (!s.session) throw new Error('Reconnecte-toi');
    let imageRef = saisie.imageRef;
    if (photo) {
      imageRef = `${s.session.user.id}/${crypto.randomUUID()}.jpg`;
      const { error } = await base().storage.from(SEAU).upload(imageRef, photo, { contentType: 'image/jpeg' });
      if (error) throw error;
    }
    const ligne = { jour: saisie.jour, phrase: saisie.phrase, image_type: saisie.imageType, image_ref: imageRef, goal_id: saisie.goalId, colles: saisie.colles.length ? saisie.colles : null };
    const q = avant
      ? base().from('myyears_moments').update(ligne).eq('id', avant.id)
      : base().from('myyears_moments').insert(ligne);
    const { data, error } = await q.select().single();
    if (error) {
      if (photo && imageRef) await base().storage.from(SEAU).remove([imageRef]);
      throw error;
    }
    if (avant?.imageType === 'photo' && avant.imageRef && avant.imageRef !== imageRef) await base().storage.from(SEAU).remove([avant.imageRef]);
    return lire(data as Ligne);
  },
  async habiller(m, forme, couleur) {
    const { data, error } = await base().from('myyears_moments').update({ forme, couleur }).eq('id', m.id).select().single();
    if (error) throw error;
    return lire(data as Ligne);
  },
  async perso() {
    const { data, error } = await base().storage.from(SEAU).download(await coffre());
    // Rien d'importé pour l'instant : le fichier n'existe pas encore.
    if (error) return [];
    return lirePerso(deballer(new Uint8Array(await data.arrayBuffer())));
  },
  async importerPerso(liste) {
    const image = new Blob([emballer(JSON.stringify({ autocollants: liste }))], { type: 'image/png' });
    const { error } = await base().storage.from(SEAU).upload(await coffre(), image, { contentType: 'image/png', upsert: true, cacheControl: '0' });
    if (error) throw error;
  },
  async supprimer(m) {
    const { error } = await base().from('myyears_moments').delete().eq('id', m.id);
    if (error) throw error;
    if (m.imageType === 'photo' && m.imageRef) await base().storage.from(SEAU).remove([m.imageRef]);
  },
  photo(ref) {
    const deja = adresses.get(ref);
    if (deja && deja.fin > Date.now()) return deja.url;
    const url = base().storage.from(SEAU).createSignedUrl(ref, 3600).then(({ data, error }) => {
      if (error) { adresses.delete(ref); throw error; }
      return data.signedUrl;
    });
    adresses.set(ref, { url, fin: Date.now() + 3_000_000 });
    return url;
  },
};
