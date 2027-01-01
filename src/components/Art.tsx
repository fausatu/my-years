'use client';
import { useEffect, useId, useState } from 'react';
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
export const AUTOCOLLANTS: Record<string, { nom: string; fond: string; forme: string }> = {
  etoile: { nom: 'Étoile', fond: '#5B2BE0', forme: 'M100 22L120 72 174 76 133 111 146 164 100 135 54 164 67 111 26 76 80 72Z' },
  coeur: { nom: 'Cœur', fond: '#1CCBEF', forme: 'M100 168C40 126 22 98 22 70C22 44 42 28 64 28C80 28 93 37 100 52C107 37 120 28 136 28C158 28 178 44 178 70C178 98 160 126 100 168Z' },
  eclat: { nom: 'Éclat', fond: '#FF2E88', forme: 'M100 16L117 56 160 40 144 83 184 100 144 117 160 160 117 144 100 184 83 144 40 160 56 117 16 100 56 83 40 40 83 56Z' },
};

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
    const a = AUTOCOLLANTS[nom ?? ''] ?? AUTOCOLLANTS.etoile;
    return (
      <svg x={x} y={y} width={l} height={h} viewBox="0 0 200 200" preserveAspectRatio="xMidYMid meet" overflow="hidden">
        <rect x={-300} y={-300} width={800} height={800} fill={a.fond} />
        <path d={a.forme} fill="none" stroke="#fff" strokeWidth={20} strokeLinejoin="round" />
        <path d={a.forme} fill="#FFE600" stroke="#150A35" strokeWidth={6} strokeLinejoin="round" />
      </svg>
    );
  }
  const d = DESSINS[nom ?? ''] ?? DESSINS.film;
  return (
    <svg x={x} y={y} width={l} height={h} viewBox={(mode === 'entier' ? d.entier : d.cadre).join(' ')} preserveAspectRatio={ratio}
      dangerouslySetInnerHTML={{ __html: renommer(d.art, suffixe) }} />
  );
}
