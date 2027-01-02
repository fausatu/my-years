'use client';
import { useId } from 'react';
import { code, nous, sortir } from '../../art/affiches';
import { IMAGES } from '../../art/images-goals';
import type { Goal, Moment } from '../../lib/types';
import { Autocollant, AUTOCOLLANTS, DESSINS } from '../Art';
import { ENCRE } from '../decor';

const AU_HASARD = ['etoile', 'soleil', 'fleur', 'trophee', 'voyage', 'eclair'];

/** L'image d'un goal. Sans choix enregistré, l'app en prend une toute seule, toujours la même pour ce goal. */
export function cleAffiche(g: Pick<Goal, 'affiche' | 'rythme'> & { id?: string }) {
  if (g.affiche) return g.affiche;
  if (g.rythme === 'une_fois') return 'mer';
  return AU_HASARD[[...(g.id ?? '')].reduce((n, c) => n + c.charCodeAt(0), 0) % AU_HASARD.length];
}

const DESSINEES: Record<string, string> = { parler: 'Prendre la parole', mer: 'La mer', film: 'Un film', code: 'Coder', sortir: 'Sortir', nous: 'Ensemble' };

/** Les images qu'on peut choisir pour un goal. */
export const imagesDeGoal = () => [
  ...Object.entries(IMAGES).map(([cle, v]) => ({ cle, nom: v.nom })),
  ...Object.entries(DESSINEES).map(([cle, nom]) => ({ cle, nom })),
  ...Object.entries(AUTOCOLLANTS).map(([cle, v]) => ({ cle, nom: v.nom })),
];
export const estImageDeGoal = (cle: string) => !!(IMAGES[cle] || DESSINEES[cle]);

/** Le dessin d'une image de goal et ses bornes, pour le montrer en entier dans une case. */
export function dessinDeGoal(cle: string): { art: string; vue: [number, number, number, number] } | null {
  if (IMAGES[cle]) return { art: IMAGES[cle].art, vue: [0, 0, 170, 150] };
  const d = cle === 'parler' ? DESSINS.main : cle === 'mer' ? DESSINS.mer : cle === 'film' ? DESSINS.film : null;
  if (d) return { art: d.art, vue: d.entier };
  if (cle === 'code') return { art: code, vue: [0, 0, 158, 140] };
  if (cle === 'sortir') return { art: sortir, vue: [0, 0, 99, 90] };
  if (cle === 'nous') return { art: nous, vue: [0, 0, 99, 90] };
  return null;
}

export const faites = (g: Goal, cases: Moment[]) => g.deja + cases.length;
export const fini = (g: Goal, cases: Moment[]) => (g.etapes ? faites(g, cases) >= g.etapes : g.rythme === 'une_fois' && cases.length > 0);

const STYLE_TOME = { fontFamily: "'Dela Gothic One', sans-serif" };

/** L'étagère des tomes : ceux qui sont lus prennent leurs couleurs. */
function Tomes({ total, lus, onToucher }: { total: number; lus: number; onToucher?: () => void }) {
  const pas = Math.min(46, 276 / total);
  const l = pas - 5;
  return (
    <>
      <rect width={350} height={210} fill="#06523F" />
      <circle cx={292} cy={48} r={44} fill="#B9F5D8" opacity={0.16} />
      <circle cx={292} cy={48} r={32} fill="#E9FFD8" />
      <path d="M0 150L50 96 82 124 128 74 176 132 226 98 280 138 350 104V210H0Z" fill="#0A5A45" />
      <path d="M20 150V74H26V66H32V74H38V66H44V74H50V98H66V54L79 30 92 54V98H108V80H114V72H120V80H126V72H132V80H138V150Z" fill="#06382E" stroke={ENCRE} strokeWidth={3.5} strokeLinejoin="round" />
      <path d="M79 30V14L96 20 79 26" fill="#FF2E88" stroke={ENCRE} strokeWidth={3} strokeLinejoin="round" />
      <g transform="translate(216 70) scale(.8)"><path d="M-44 10C-30 14-22 4-8 4-12-16-26-26-40-28-22-38 2-30 10-8 16-28 34-38 52-34 40-26 32-12 30 4 40 2 48-2 52-10L66-12 72-4 60 4C54 14 40 20 24 18 6 20-10 16-22 22-34 26-46 20-44 10Z" fill="#0E8F5E" stroke={ENCRE} strokeWidth={4} strokeLinejoin="round" /></g>
      <rect x={-4} y={184} width={360} height={30} fill="#6B3A1E" stroke={ENCRE} strokeWidth={4.5} />
      {Array.from({ length: total }, (_, i) => {
        const x = 70 + i * pas;
        const suivant = i === lus && onToucher;
        return (
          <g key={i} role={suivant ? 'button' : undefined} tabIndex={suivant ? 0 : undefined} aria-label={suivant ? `Finir le tome ${i + 1}` : undefined}
            onClick={suivant ? onToucher : undefined} onKeyDown={suivant ? (e) => { if (e.key === 'Enter') onToucher(); } : undefined}>
            {i < lus ? (
              <>
                <rect x={x} y={92} width={l} height={92} fill="#16B57F" stroke={ENCRE} strokeWidth={4} strokeLinejoin="round" />
                <path d={`M${x + 2} 106H${x + l - 2}M${x + 2} 170H${x + l - 2}`} stroke="#FFE600" strokeWidth={3.5} />
              </>
            ) : (
              <rect x={x} y={92} width={l} height={92} fill={ENCRE} fillOpacity={0.42} stroke="#fff" strokeWidth={3.2} strokeDasharray="8 6" />
            )}
            {total <= 12 && <text x={x + l / 2} y={146} textAnchor="middle" style={STYLE_TOME} fontSize={Math.min(22, l - 8)} fill={i < lus ? ENCRE : '#fff'}>{i + 1}</text>}
          </g>
        );
      })}
    </>
  );
}

type Props = { cle: string; goal?: Goal; cases?: Moment[]; x: number; y: number; l: number; h: number; onTome?: () => void };

/** Dessine l'image d'une affiche dans un rectangle, en le remplissant. */
export function ArtGoal({ cle, goal, cases = [], x, y, l, h, onTome }: Props) {
  const suffixe = useId().replace(/[^a-zA-Z0-9]/g, '');
  const cadre = { x, y, width: l, height: h, preserveAspectRatio: 'xMidYMid slice' };
  if (cle === 'tomes' && goal?.etapes) {
    return <svg {...cadre} viewBox="0 0 350 210"><Tomes total={goal.etapes} lus={Math.min(goal.etapes, faites(goal, cases))} onToucher={onTome} /></svg>;
  }
  const renommer = (a: string) => a.replace(/ id="([^"]+)"/g, ` id="$1${suffixe}"`).replace(/url\(#([^)]+)\)/g, `url(#$1${suffixe})`);
  const image = IMAGES[cle];
  if (image) return <svg {...cadre} viewBox="0 0 170 150" dangerouslySetInnerHTML={{ __html: renommer(image.art) }} />;
  const dessin = cle === 'parler' ? DESSINS.main : cle === 'mer' ? DESSINS.mer : cle === 'film' ? DESSINS.film : null;
  if (dessin) return <svg {...cadre} viewBox={dessin.cadre.join(' ')} dangerouslySetInnerHTML={{ __html: renommer(dessin.art) }} />;
  const simple = cle === 'code' ? { art: code, vb: '0 0 158 140' } : cle === 'sortir' ? { art: sortir, vb: '0 0 99 90' } : cle === 'nous' ? { art: nous, vb: '0 0 99 90' } : null;
  if (simple) return <svg {...cadre} viewBox={simple.vb} dangerouslySetInnerHTML={{ __html: renommer(simple.art) }} />;
  const nom = AUTOCOLLANTS[cle] ? cle : 'etoile';
  const vl = (136 * l) / h;
  return (
    <svg x={x} y={y} width={l} height={h} viewBox={`${-vl / 2} -68 ${vl} 136`} overflow="hidden">
      <rect x={-vl / 2} y={-68} width={vl} height={136} fill="#1CCBEF" />
      {Array.from({ length: 18 }, (_, i) => {
        const a = (i * Math.PI) / 9;
        return <path key={i} d={`M0 0L${200 * Math.cos(a)} ${200 * Math.sin(a)} ${200 * Math.cos(a + 0.17)} ${200 * Math.sin(a + 0.17)}Z`} fill="#4FDCF5" />;
      })}
      <Autocollant nom={nom} transform="rotate(-4) scale(.92)" />
    </svg>
  );
}
