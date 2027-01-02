'use client';
import { useState } from 'react';
import { useManque } from '../lib/ecran';
import { COULEURS, FORMES, mesurer, styles, type Style } from '../lib/etiquette';
import type { Couleur, Depot, Forme, Moment } from '../lib/types';
import { Art } from './Art';
import { BoutonFermer, ENCRE, Rayons } from './decor';
import Etiquette from './Etiquette';

type Props = { depot: Depot; moment: Moment; style: Style; onFermer: () => void; onGarder: (forme: Forme | null, couleur: Couleur | null) => Promise<void> };

/** « Ma phrase » : choisir la forme et la couleur du texte d'une case. */
export default function MaPhrase({ depot, moment, style, onFermer, onGarder }: Props) {
  const d = useManque();
  const [forme, setForme] = useState<Forme | null>(moment.forme);
  const [couleur, setCouleur] = useState<Couleur | null>(moment.couleur);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const auto = styles([{ ...moment, forme: null, couleur: null }]).get(moment.id)!;
  const vu: Style = { ...style, forme: forme ?? auto.forme, couleur: couleur ?? (moment.couleur ? auto.couleur : style.couleur) };
  const m = mesurer(moment.phrase, vu.forme, 350, true);
  const haut = 330 - d;
  const image = Math.max(100, haut - 24 - m.h);
  const surprise = !forme && !couleur;
  const choix: [Forme | null, string][] = [...(Object.entries(FORMES) as [Forme, string][]), [null, 'Surprise']];
  const garder = async () => {
    setEnvoi(true);
    setErreur('');
    try { await onGarder(forme, couleur); } catch { setErreur('Pas enregistré. Vérifie le réseau.'); setEnvoi(false); }
  };
  return (
    <div style={{ position: 'relative', height: 844 - d }}>
      <svg viewBox="0 0 390 844" width={390} height={844} aria-hidden="true" style={{ position: 'absolute' }}>
        <rect width={390} height={844} fill="#fff" />
        <clipPath id="mp"><rect width={390} height={haut + 90} /></clipPath>
        <g clipPath="url(#mp)"><Rayons h={haut + 90} /></g>
        <path d={`M0 ${haut + 90}H390`} stroke={ENCRE} strokeWidth={5} />
        <Art depot={depot} type={moment.imageType} nom={moment.imageRef} x={20} y={90} l={350} h={image} />
        <rect x={20} y={90} width={350} height={image} fill="none" stroke={ENCRE} strokeWidth={5} />
        <Etiquette m={m} style={vu} x={195 - m.l / 2} y={90 + image + 10} />
      </svg>
      <h1 className="abs titre" style={{ left: 12, top: 24, margin: 0, padding: '8px 16px', background: '#FFE600', border: `4.5px solid ${ENCRE}`, fontSize: 22 }}>Ma phrase</h1>
      <BoutonFermer label="Fermer sans garder" onClick={onFermer} />
      {choix.map(([f, nom], k) => {
        const actif = f ? forme === f : !forme;
        return (
          <button key={nom} type="button" aria-pressed={actif} className="abs" onClick={() => { setForme(f); if (!f) setCouleur(null); }}
            style={{ left: 12 + k * 94, top: 444 - d, width: 84, height: 80, padding: 0, background: actif ? '#FFE600' : '#fff', border: `4px solid ${ENCRE}`, boxShadow: actif ? `5px 5px 0 ${ENCRE}` : 'none', fontSize: 14, fontWeight: 600 }}>{nom}</button>
        );
      })}
      <h2 className="titre abs" style={{ left: 14, top: 548 - d, margin: 0, fontSize: 18 }}>Couleur</h2>
      {(Object.keys(COULEURS) as Couleur[]).map((c, k) => (
        <button key={c} type="button" aria-label={COULEURS[c].nom} aria-pressed={couleur === c} className="abs" onClick={() => setCouleur(c)}
          style={{ left: 14 + k * 78.5, top: 586 - d, width: 48, height: 48, padding: 0, background: COULEURS[c].fond, border: `${couleur === c ? 7 : 4}px solid ${couleur === c ? '#5B2BE0' : ENCRE}`, outline: couleur === c ? `3px solid ${ENCRE}` : 'none' }} />
      ))}
      <p className="abs" style={{ left: 0, width: 390, top: 654 - d, margin: 0, textAlign: 'center', fontWeight: 600, color: '#5A5273', fontSize: 15 }}>{surprise ? 'Surprise, l’app choisit pour toi.' : ''}</p>
      {erreur && <p className="erreur abs" role="alert" style={{ left: 12, width: 366, top: 690 - d }}>{erreur}</p>}
      <button className="gros abs" disabled={envoi} onClick={garder} style={{ left: 12, top: 746 - d }}>{envoi ? 'Un instant…' : 'Garder'}</button>
    </div>
  );
}
