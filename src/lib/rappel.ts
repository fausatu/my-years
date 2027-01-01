// Le rappel de la semaine : l'appareil s'abonne, la base envoie même quand l'app est fermée.
import { base } from './depot-base';
import { ESSAI } from './config';

export type Reglage = { actif: boolean; jour: number; heure: number };
const DEFAUT: Reglage = { actif: false, jour: 0, heure: 19 };

export const possible = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

const octets = (t: string) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (x) => x.charCodeAt(0));
const abonnement = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() ?? null;

async function appeler(action: 'cle' | 'essai') {
  const { data, error } = await base().functions.invoke('myyears-rappel', { body: { action } });
  if (error) throw error;
  return data as { cle?: string; recus?: number };
}

/** Actif seulement si ce téléphone-ci est abonné. */
export async function lire(): Promise<Reglage> {
  if (ESSAI) return { ...DEFAUT, ...JSON.parse(localStorage.getItem('my-years-rappel') ?? '{}') };
  const { data, error } = await base().from('myyears_rappels').select('actif,jour,heure').maybeSingle();
  if (error) throw error;
  if (!data) return DEFAUT;
  const ici = possible() && Notification.permission === 'granted' && (await abonnement());
  return { ...data, actif: data.actif && !!ici };
}

export async function enregistrer(r: Reglage) {
  if (ESSAI) { localStorage.setItem('my-years-rappel', JSON.stringify(r)); return; }
  const { data: s } = await base().auth.getSession();
  if (!s.session) throw new Error('Reconnecte-toi');
  const { error } = await base().from('myyears_rappels').upsert({ personne: s.session.user.id, ...r });
  if (error) throw error;
}

/** À appeler depuis un toucher : l'iPhone ne demande la permission qu'à ce moment-là. */
export async function abonner(): Promise<'ok' | 'refuse'> {
  if (ESSAI) return 'ok';
  if ((await Notification.requestPermission()) !== 'granted') return 'refuse';
  const r = await navigator.serviceWorker.ready;
  const { cle } = await appeler('cle');
  const s = (await r.pushManager.getSubscription()) ?? (await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: octets(cle!) }));
  const k = s.toJSON();
  const { error } = await base().from('myyears_abonnements').upsert({ endpoint: k.endpoint, p256dh: k.keys!.p256dh, auth: k.keys!.auth }, { onConflict: 'endpoint' });
  if (error) throw error;
  return 'ok';
}

export async function essai() {
  if (ESSAI) return 1;
  return (await appeler('essai')).recus ?? 0;
}
