'use client';
import { lignes } from '../../lib/texte';
import { BoutonFermer, ENCRE, Rayons } from '../decor';

/** Le haut des écrans d'un goal : rayons, étiquette jaune et bouton fermer. */
export function Tete({ titre, onFermer }: { titre: string; onFermer: () => void }) {
  const taille = titre.length > 16 ? 18 : 25;
  const court = lignes(titre, 266, `400 ${taille}px 'Dela Gothic One'`, 1).lignes[0] ?? '';
  return (
    <>
      <svg viewBox="0 0 390 196" width={390} height={196} aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0 }}>
        <clipPath id="tg"><path d="M0 0H390V150L0 190Z" /></clipPath>
        <g clipPath="url(#tg)"><Rayons h={200} /></g>
        <path d="M0 190L390 150" stroke={ENCRE} strokeWidth={5} />
      </svg>
      <h1 className="titre abs" style={{ left: 15, top: 24, maxWidth: 300, height: 48, margin: 0, padding: '0 15px', display: 'flex', alignItems: 'center', whiteSpace: 'nowrap', fontSize: taille, background: '#FFE600', border: `4.5px solid ${ENCRE}`, boxShadow: `6px 6px 0 ${ENCRE}`, transform: 'rotate(-2deg)' }}>{court}</h1>
      <BoutonFermer label="Fermer" onClick={onFermer} />
    </>
  );
}
