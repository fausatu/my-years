'use client';
import { useEffect, useId, useState } from 'react';
import { AUTOCOLLANTS } from '../art/autocollants';
import classe from '../art/classe';
import film from '../art/film';
import mer from '../art/mer';
import type { Depot, TypeImage } from '../lib/types';

type Boite = [number, number, number, number];
export const DESSINS: Record<string, { nom: string; art: string; cadre: Boite; entier: Boite }> = {
  film: { nom: 'Devant un film', art: film, cadre: [0, 131, 240, 174], entier: [0, 96, 240, 230] },
  main: { nom: 'Main levée', art: classe, cadre: [0, 0, 366, 320], entier: [0, 0, 366, 320] },
  mer: { nom: 'Face à la mer', art: mer, cadre: [0, 0, 366, 300], entier: [0, 0, 366, 300] },
};
export { AUTOCOLLANTS };

/** Chaque copie d'un dessin reçoit ses propres identifiants, pour que les dégradés ne se mélangent pas. */
function renommer(art: string, suffixe: string) {
  return art.replace(/ id="([^"]+)"/g, ` id="$1${suffixe}"`).replace(/url\(#([^)]+)\)/g, `url(#$1${suffixe})`);
}

export function usePhoto(depot: Depot, ref: string | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let vivant = true;
    setUrl(null);
    if (ref) depot.photo(ref).then((u) => vivant && setUrl(u)).catch(() => {});
    return () => { vivant = false; };
  }, [depot, ref]);
  return url;
}

export function Autocollant({ nom, transform }: { nom: string | null; transform?: string }) {
  const a = AUTOCOLLANTS[nom ?? ''] ?? AUTOCOLLANTS.etoile;
  return <g transform={transform} dangerouslySetInnerHTML={{ __html: a.art }} />;
}

type Props = {
  depot: Depot;
  type: TypeImage;
  nom: string | null;
  x: number; y: number; l: number; h: number;
  /** « entier » montre toute l'image, « cadre » la recadre pour remplir la case. */
  mode?: 'cadre' | 'entier';
  apercu?: string | null; // photo choisie, pas encore enregistrée
};

export function Art({ depot, type, nom, x, y, l, h, mode = 'cadre', apercu }: Props) {
  const suffixe = useId().replace(/[^a-zA-Z0-9]/g, '');
  const url = usePhoto(depot, type === 'photo' && !apercu ? nom : null);
  const ratio = mode === 'entier' ? 'xMidYMid meet' : 'xMidYMid slice';
  if (type === 'photo') {
    const src = apercu ?? url;
    return (
      <g>
        <rect x={x} y={y} width={l} height={h} fill="#F3EEFF" />
        {src && <image href={src} x={x} y={y} width={l} height={h} preserveAspectRatio={ratio} />}
      </g>
    );
  }
  if (type === 'autocollant') {
    // Rayons violets derrière, l'autocollant en entier au milieu.
    return (
      <svg x={x} y={y} width={l} height={h} viewBox="-70 -68 140 136" preserveAspectRatio="xMidYMid meet" overflow="hidden">
        <rect x={-500} y={-500} width={1000} height={1000} fill="#5B2BE0" />
        {Array.from({ length: 18 }, (_, i) => {
          const a = (i * Math.PI) / 9;
          return <path key={i} d={`M0 0L${500 * Math.cos(a)} ${500 * Math.sin(a)} ${500 * Math.cos(a + 0.17)} ${500 * Math.sin(a + 0.17)}Z`} fill="#6B3DF0" />;
        })}
        <Autocollant nom={nom} transform="rotate(-4)" />
      </svg>
    );
  }
  const d = DESSINS[nom ?? ''] ?? DESSINS.film;
  return (
    <svg x={x} y={y} width={l} height={h} viewBox={(mode === 'entier' ? d.entier : d.cadre).join(' ')} preserveAspectRatio={ratio}
      dangerouslySetInnerHTML={{ __html: renommer(d.art, suffixe) }} />
  );
}
