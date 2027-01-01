import { useManque } from '../lib/ecran';
import { AUTOCOLLANTS, Autocollant } from './Art';
import { BoutonFermer, ENCRE, Rayons } from './decor';

/** La planche des douze autocollants, par-dessus l'écran d'ajout. */
export default function Autocollants({ choisi, onChoisir, onFermer }: { choisi: string | null; onChoisir: (nom: string) => void; onFermer: () => void }) {
  const d = Math.ceil(useManque() / 4);
  return (
    <div role="dialog" aria-label="Autocollants" className="abs" style={{ inset: 0, background: '#fff', zIndex: 2 }}>
      <svg viewBox="0 0 390 844" width={390} height={844} aria-hidden="true" style={{ position: 'absolute' }}>
        <clipPath id="au"><path d="M0 0H390V230L0 262Z" /></clipPath>
        <g clipPath="url(#au)"><Rayons h={270} /></g>
        <path d="M0 262L390 230" stroke={ENCRE} strokeWidth={5} />
        <g transform="rotate(-2 120 50)">
          <rect x={21} y={30} width={266} height={48} fill={ENCRE} />
          <rect x={15} y={24} width={266} height={48} fill="#FFE600" stroke={ENCRE} strokeWidth={4.5} />
        </g>
      </svg>
      <h2 className="titre abs" style={{ left: 30, top: 31, margin: 0, fontSize: 25, lineHeight: '34px', transform: 'rotate(-2deg)' }}>Autocollants</h2>
      <BoutonFermer label="Fermer les autocollants" onClick={onFermer} />
      {Object.entries(AUTOCOLLANTS).map(([k, a], i) => (
        <button key={k} type="button" aria-pressed={choisi === k} onClick={() => onChoisir(k)} className="abs"
          style={{ left: 12 + (i % 3) * 127, top: 112 + Math.floor(i / 3) * (172 - d), width: 112, height: 156 - d, padding: 0, background: '#F3EEFF', border: `${choisi === k ? 7 : 4}px solid ${choisi === k ? '#5B2BE0' : ENCRE}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 8, fontSize: 15 }}>
          <svg viewBox="-66 -66 132 132" width={100} height={112 - d} aria-hidden="true"><Autocollant nom={k} transform={`rotate(${[-6, 4, -3, 5][i % 4]})`} /></svg>
          {a.nom}
        </button>
      ))}
    </div>
  );
}
