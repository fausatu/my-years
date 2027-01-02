'use client';
import { useEffect, useId, useState } from 'react';
import { AUTOCOLLANTS } from '../art/autocollants';
import classe from '../art/classe';
import film from '../art/film';
import mer from '../art/mer';
import { POSES } from '../art/poses';
import { dessinDeGoal } from './goals/art';
import type { Colle, Depot, Perso, TypeImage } from '../lib/types';

type Boite = [number, number, number, number];
export const DESSINS: Record<string, { nom: string; art: string; cadre: Boite; entier: Boite }> = {
  film: { nom: 'Devant un film', art: film, cadre: [0, 131, 240, 174], entier: [0, 96, 240, 230] },
  main: { nom: 'Main levée', art: classe, cadre: [0, 0, 366, 320], entier: [0, 0, 366, 320] },
  mer: { nom: 'Face à la mer', art: mer, cadre: [0, 0, 366, 300], entier: [0, 0, 366, 300] },
};
for (const [k, p] of Object.entries(POSES)) DESSINS[k] = { ...p, cadre: [0, 0, 366, 320], entier: [0, 0, 366, 320] };
export { AUTOCOLLANTS };
/** Le groupe de chaque autocollant personnel, tel que l'indique le fichier importé. */
export const GROUPES: Record<string, string> = {};

/** Ajoute les dessins personnels, reçus une fois connecté. Une scène rejoint les dessins pleine case. */
export function ajouterPerso(liste: Perso[]) {
  // La liste reçue remplace la précédente, pour qu'un dessin retiré ne reste pas affiché.
  for (const k of Object.keys(GROUPES)) { delete GROUPES[k]; delete AUTOCOLLANTS[k]; }
  for (const k of Object.keys(DESSINS)) if (k.startsWith('moi/')) delete DESSINS[k];
  for (const a of liste) {
    if (a.scene) DESSINS[a.cle] = { nom: a.nom, art: a.art, cadre: [0, 0, 366, 320], entier: [0, 0, 366, 320] };
    else { AUTOCOLLANTS[a.cle] = { nom: a.nom, art: a.art }; GROUPES[a.cle] = a.groupe || 'Moi'; }
  }
}

/** Le dessin montré par une case, s'il y en a un (un dessin de Fausat ou l'image d'un goal). */
export function dessinDe(type: TypeImage, nom: string | null) {
  if (type === 'dessin') { const d = DESSINS[nom ?? ''] ?? DESSINS.film; return { art: d.art, vue: d.entier }; }
  if (type === 'autocollant' && nom && !AUTOCOLLANTS[nom]) return dessinDeGoal(nom);
  return null;
}

/** Chaque copie d'un dessin reçoit ses propres identifiants, pour que les dégradés ne se mélangent pas. */
function renommer(art: string, suffixe: string) {
  return art.replace(/ id="([^"]+)"/g, ` id="$1${suffixe}"`).replace(/url\(#([^)]+)\)/g, `url(#$1${suffixe})`);
}

const rayons = (cx: number, cy: number) =>
  Array.from({ length: 18 }, (_, i) => {
    const a = (i * Math.PI) / 9;
    return <path key={i} d={`M${cx} ${cy}L${cx + 500 * Math.cos(a)} ${cy + 500 * Math.sin(a)} ${cx + 500 * Math.cos(a + 0.17)} ${cy + 500 * Math.sin(a + 0.17)}Z`} fill="#6B3DF0" />;
  });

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

/** La forme (largeur / hauteur) d'une image, une fois chargée. */
function useRatio(src: string | null) {
  const [r, setR] = useState<{ src: string; v: number } | null>(null);
  useEffect(() => {
    if (!src) return;
    let vivant = true;
    const i = new Image();
    i.onload = () => { if (vivant) setR({ src, v: i.naturalWidth / i.naturalHeight }); };
    i.src = src;
    return () => { vivant = false; };
  }, [src]);
  return r && r.src === src ? r.v : null;
}

type Props = {
  depot: Depot;
  type: TypeImage;
  nom: string | null;
  x: number; y: number; l: number; h: number;
  apercu?: string | null; // photo choisie, pas encore enregistrée
  /** Partie de la case où l'image tient entière, sans les bords en biais ni la phrase. */
  zone?: { x: number; y: number; l: number; h: number };
  /** Dans le livre, un fond de couleur à points remplace les rayons violets. */
  fond?: [string, string];
  /** Le dessin ou l'autocollant remplit la case, d'un bord à l'autre. */
  plein?: boolean;
  /** Autocollants collés sur la photo. */
  colles?: Colle[];
};

export function Art({ depot, type, nom, x, y, l, h, apercu, zone, fond, plein, colles }: Props) {
  const suffixe = useId().replace(/[^a-zA-Z0-9]/g, '');
  const url = usePhoto(depot, type === 'photo' && !apercu ? nom : null);
  const ratio = useRatio(type === 'photo' && colles?.length ? apercu ?? url : null);
  const pois = fond && (
    <>
      <pattern id={`pois${suffixe}`} width={13} height={26} patternUnits="userSpaceOnUse">
        <circle cx={3} cy={6} r={2.6} fill={fond[1]} /><circle cx={9.5} cy={19} r={2.6} fill={fond[1]} />
      </pattern>
      <rect x={x} y={y} width={l} height={h} fill={fond[0]} />
      <rect x={x} y={y} width={l} height={h} fill={`url(#pois${suffixe})`} />
    </>
  );
  if (type === 'photo') {
    // Une photo est toujours entière et centrée, avec les rayons violets autour.
    const src = apercu ?? url;
    const z = zone ?? { x, y, l, h };
    return (
      <g>
        {pois || (
          <svg x={x} y={y} width={l} height={h} viewBox={`0 0 ${l} ${h}`} overflow="hidden">
            <rect width={l} height={h} fill="#5B2BE0" />
            {rayons(l / 2, h / 2)}
          </svg>
        )}
        {src && <image href={src} x={z.x} y={z.y} width={z.l} height={z.h} preserveAspectRatio="xMidYMid meet" />}
        {src && ratio && colles?.map((c, i) => {
          // Même place sur la photo, quelle que soit la taille de la case.
          const pl = Math.min(z.l, z.h * ratio), ph = pl / ratio;
          return (
            <g key={i} transform={`translate(${z.x + (z.l - pl) / 2 + c.x * pl} ${z.y + (z.h - ph) / 2 + c.y * ph}) rotate(${c.a})`}>
              <Autocollant nom={c.nom} transform={`scale(${(c.t * pl) / 92})`} />
            </g>
          );
        })}
      </g>
    );
  }
  // Un dessin se voit en entier, comme une photo, avec les rayons autour.
  const dessin = dessinDe(type, nom);
  if (dessin && plein) {
    // La case a presque la forme du dessin, on ne perd qu'un fin bord. Le film garde son bas.
    return (
      <svg x={x} y={y} width={l} height={h} viewBox={dessin.vue.join(' ')} preserveAspectRatio={nom === 'film' ? 'xMidYMax slice' : 'xMidYMid slice'} overflow="hidden"
        dangerouslySetInnerHTML={{ __html: renommer(dessin.art, suffixe) }} />
    );
  }
  if (dessin) {
    const z = zone ?? { x, y, l, h };
    const [, , vl, vh] = dessin.vue;
    const k = Math.min(z.l / vl, z.h / vh);
    return (
      <g>
        {pois || (
          <svg x={x} y={y} width={l} height={h} viewBox={`0 0 ${l} ${h}`} overflow="hidden">
            <rect width={l} height={h} fill="#5B2BE0" />
            {rayons(l / 2, h / 2)}
          </svg>
        )}
        <svg x={z.x + (z.l - vl * k) / 2} y={z.y + (z.h - vh * k) / 2} width={vl * k} height={vh * k} viewBox={dessin.vue.join(' ')} overflow="hidden"
          dangerouslySetInnerHTML={{ __html: renommer(dessin.art, suffixe) }} />
      </g>
    );
  }
  // Reste l'autocollant : rayons violets derrière, en entier au milieu.
  // Avec une longue phrase en bas, il remonte dans la place qui reste.
  const hauteur = zone && zone.h < h * 0.75 ? (136 * h) / zone.h : 136;
  return (
    <g>
      {pois}
      <svg x={x} y={y} width={l} height={h} viewBox={plein ? '-56 -56 112 112' : `-70 -68 140 ${hauteur}`} preserveAspectRatio="xMidYMid meet" overflow="hidden">
        {!fond && <><rect x={-500} y={-500} width={1000} height={1000} fill="#5B2BE0" />{rayons(0, 0)}</>}
        <Autocollant nom={nom} transform="rotate(-4)" />
      </svg>
    </g>
  );
}
