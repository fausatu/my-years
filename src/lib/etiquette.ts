// La forme et la couleur du texte d'une case. Sans choix (« Surprise »), l'app varie toute seule.
import { lignes } from './texte';
import type { Couleur, Forme, Moment } from './types';

export const COULEURS: Record<Couleur, { nom: string; fond: string }> = {
  blanc: { nom: 'Blanc', fond: '#FFFFFF' },
  jaune: { nom: 'Jaune', fond: '#FFE600' },
  rose: { nom: 'Rose', fond: '#FF2E88' },
  bleu: { nom: 'Bleu', fond: '#1CCBEF' },
  violet: { nom: 'Violet', fond: '#5B2BE0' },
};
export const FORMES: Record<Forme, string> = { bulle: 'Bulle', eclat: 'Éclat', bandeau: 'Bandeau' };
const ORDRE = Object.keys(COULEURS) as Couleur[];

/** Le fond à points derrière l'image, toujours d'une autre couleur que le texte. */
const FONDS: [string, string][] = [['#5B2BE0', '#7C55F5'], ['#FFE600', '#FFC400'], ['#FF2E88', '#FF6BAA'], ['#1CCBEF', '#8FEBFF'], ['#12B58A', '#3CD39A']];

export type Style = { forme: Forme; couleur: Couleur; fond: [string, string]; penche: number };

const empreinte = (t: string) => [...t].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Le style de chaque case, dans l'ordre du livre : stable pour une case, jamais deux voisines de la même couleur. */
export function styles(cases: Moment[]): Map<string, Style> {
  const out = new Map<string, Style>();
  let avant: Couleur | null = null;
  for (const m of cases) {
    const h = empreinte(m.id);
    const courte = m.phrase.length <= 18 && m.phrase.trim().split(/\s+/).length <= 3;
    const forme: Forme = m.forme ?? (courte ? 'eclat' : h % 2 ? 'bulle' : 'bandeau');
    let i = m.couleur ? ORDRE.indexOf(m.couleur) : h % ORDRE.length;
    if (!m.couleur && ORDRE[i] === avant) i = (i + 1) % ORDRE.length;
    avant = ORDRE[i];
    out.set(m.id, { forme, couleur: ORDRE[i], fond: FONDS[(i + 2) % FONDS.length], penche: ((h >> 3) % 3) - 1 });
  }
  return out;
}

export type Mesure = { lignes: string[]; texte: number; corps: number; pas: number; police: string; l: number; h: number };

/** La place que prend la phrase, toujours en entier. « large » est la largeur disponible. */
export function mesurer(phrase: string, forme: Forme, large: number, grand = false): Mesure {
  const police = forme === 'eclat' ? "'Dela Gothic One'" : 'Lexend';
  const graisse = forme === 'eclat' ? 400 : 600;
  const dispo = forme === 'eclat' ? (large - 24) / 1.3 : large - (forme === 'bulle' ? 32 : 24);
  const mots = phrase.trim().split(/\s+/);
  let corps = grand ? 20 : 15;
  const couper = () => lignes(phrase, dispo, `${graisse} ${corps}px ${police}`, 60);
  // On rapetisse tant qu'un mot est coupé en deux ou que le texte fait trop de lignes.
  const serre = (t: { lignes: string[] }) => t.lignes.length > 3 || mots.some((m) => lignes(m, dispo, `${graisse} ${corps}px ${police}`, 3).lignes.length > 1);
  let t = couper();
  while (corps > 11 && serre(t)) { corps -= 1; t = couper(); }
  const pas = corps + (forme === 'eclat' ? 4 : 3);
  const th = t.lignes.length * pas;
  const [l, h] = forme === 'eclat' ? [Math.min(large, t.largeur * 1.3 + 30), th * 1.35 + 30]
    : forme === 'bulle' ? [t.largeur + 32, th + 16 + 12]
    : [t.largeur + 24, th + 14];
  return { lignes: t.lignes, texte: t.largeur, corps, pas, police, l, h: Math.ceil(h) };
}
