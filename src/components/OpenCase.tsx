'use client';
import { useState } from 'react';
import { jourEnClair } from '../lib/dates';
import { useManque } from '../lib/ecran';
import { lignes } from '../lib/texte';
import type { Depot, Moment } from '../lib/types';
import { Art, DESSINS, usePhoto } from './Art';
import { BoutonFermer, Chevron, ENCRE, Rayons } from './decor';

/** Forme de l'image (largeur / hauteur) : en grand, le cadre la suit, sans jamais couper. */
export function useForme(depot: Depot, m: Pick<Moment, 'imageType' | 'imageRef'>) {
  const url = usePhoto(depot, m.imageType === 'photo' ? m.imageRef : null);
  const [photo, setPhoto] = useState<{ url: string; r: number } | null>(null);
  if (url && photo?.url !== url) {
    const i = new Image();
    i.onload = () => setPhoto({ url, r: i.naturalWidth / i.naturalHeight });
    i.src = url;
  }
  if (m.imageType === 'dessin') { const d = (DESSINS[m.imageRef ?? ''] ?? DESSINS.film).entier; return d[2] / d[3]; }
  if (m.imageType === 'autocollant') return 1;
  return photo?.r ?? 1;
}

type Props = {
  depot: Depot; moment: Moment; avant?: Moment; apres?: Moment;
  onVoir: (id: string) => void; onFermer: () => void; onModifier: () => void; onSupprimer: () => Promise<void>;
};

export default function OpenCase({ depot, moment, avant, apres, onVoir, onFermer, onModifier, onSupprimer }: Props) {
  const d = useManque();
  const [sur, setSur] = useState(false);
  const [erreur, setErreur] = useState('');
  const forme = useForme(depot, moment);
  const image = moment.imageType !== 'aucune';
  const l = Math.min(366, (350 - d) * forme);
  const h = l / forme;
  const x = (390 - l) / 2;
  const texte = lignes(moment.phrase, 316, "400 22px 'Dela Gothic One'", image ? 4 : 9);
  const hTexte = texte.lignes.length * 30 + 28;
  const yTexte = image ? 92 + h + 18 : 160;

  const voisin = (m: Moment | undefined, sens: -1 | 1) => m && (
    <button onClick={() => { setSur(false); onVoir(m.id); }} aria-label={`${sens < 0 ? 'Case précédente' : 'Case suivante'}, ${m.phrase}`}
      style={{ display: 'flex', alignItems: 'center', background: 'none', border: 0, padding: 0, fontSize: 15, flexDirection: sens < 0 ? 'row' : 'row-reverse', maxWidth: 178, marginLeft: sens > 0 ? 'auto' : 0 }}>
      <Chevron sens={sens} />
      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.phrase}</span>
    </button>
  );

  return (
    <div style={{ position: 'relative', height: 844 - d }}>
      <svg viewBox="0 0 390 844" width={390} height={844} role="group" aria-label={`${moment.phrase}, ${jourEnClair(moment.jour)}`} style={{ position: 'absolute' }}>
        <clipPath id="oh"><path d="M0 0H390V260L0 300Z" /></clipPath>
        <rect width={390} height={844} fill="#fff" />
        <g clipPath="url(#oh)"><Rayons h={310} /></g>
        <path d="M0 300L390 260" stroke={ENCRE} strokeWidth={5} />
        {image && (
          <>
            <rect x={x} y={92} width={l} height={h} fill="#fff" />
            <Art depot={depot} type={moment.imageType} nom={moment.imageRef} x={x} y={92} l={l} h={h} mode="entier" />
            <rect x={x} y={92} width={l} height={h} fill="none" stroke={ENCRE} strokeWidth={5.5} />
          </>
        )}
        <rect x={32} y={yTexte + 6} width={338} height={hTexte} fill={ENCRE} />
        <rect x={26} y={yTexte} width={338} height={hTexte} fill="#FFE600" stroke={ENCRE} strokeWidth={4.5} />
        {texte.lignes.map((t, k) => <text key={k} className="titre" x={40} y={yTexte + 37 + k * 30} fontSize={22} fill={ENCRE}>{t}</text>)}
      </svg>
      <h1 className="abs" style={{ left: 12, top: 24, width: 216, height: 50, margin: 0, background: '#fff', border: `4.5px solid ${ENCRE}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17 }}>{jourEnClair(moment.jour)}</h1>
      <BoutonFermer label="Fermer" onClick={onFermer} />
      <div className="abs" style={{ left: 12, width: 366, top: 618 - d, display: 'flex' }}>{voisin(avant, -1)}{voisin(apres, 1)}</div>
      <button className="gros blanc abs" style={{ left: 12, top: 680 - d }} onClick={onModifier}>Modifier</button>
      {sur ? (
        <div className="abs" style={{ left: 0, width: 390, top: 756 - d, display: 'flex', justifyContent: 'center', gap: 18 }}>
          <button className="lien" style={{ color: '#B00040' }} onClick={() => onSupprimer().catch(() => setErreur('Pas supprimée. Vérifie le réseau.'))}>Oui, supprimer pour de bon</button>
          <button className="lien" onClick={() => setSur(false)}>Garder</button>
        </div>
      ) : (
        <button className="lien abs" style={{ left: 12, width: 366, top: 756 - d }} onClick={() => setSur(true)}>Supprimer cette case</button>
      )}
      {erreur && <p className="erreur abs" role="alert" style={{ left: 12, width: 366, top: 806 - d }}>{erreur}</p>}
    </div>
  );
}
