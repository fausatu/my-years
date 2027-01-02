import { useManque } from '../lib/ecran';
import { BoutonFermer, ENCRE, Rayons } from './decor';

type Props = {
  titre: string;
  choix: { cle: string; nom: string; image: React.ReactNode }[];
  choisi: string | null;
  onChoisir: (cle: string) => void;
  onFermer: () => void;
};

/** Une planche d'images à faire défiler, par-dessus l'écran en cours. */
export default function Planche({ titre, choix, choisi, onChoisir, onFermer }: Props) {
  const d = useManque();
  return (
    <div role="dialog" aria-label={titre} className="abs" style={{ inset: 0, background: '#fff', zIndex: 2 }}>
      <svg viewBox="0 0 390 100" width={390} height={100} aria-hidden="true" style={{ position: 'absolute' }}>
        <Rayons h={110} />
        <path d="M0 98H390" stroke={ENCRE} strokeWidth={5} />
        <g transform="rotate(-2 120 50)">
          <rect x={21} y={30} width={266} height={48} fill={ENCRE} />
          <rect x={15} y={24} width={266} height={48} fill="#FFE600" stroke={ENCRE} strokeWidth={4.5} />
        </g>
      </svg>
      <h2 className="titre abs" style={{ left: 30, top: 31, margin: 0, fontSize: 23, lineHeight: '34px', transform: 'rotate(-2deg)', whiteSpace: 'nowrap' }}>{titre}</h2>
      <BoutonFermer label="Fermer la planche" onClick={onFermer} />
      <div className="abs" style={{ left: 0, top: 101, width: 390, height: 743 - d, overflowY: 'auto', touchAction: 'pan-y', display: 'grid', gridTemplateColumns: 'repeat(3, 112px)', gridAutoRows: 'max-content', gap: 15, padding: 12, boxSizing: 'border-box', alignContent: 'start' }}>
        {choix.map((c) => (
          <button key={c.cle} type="button" aria-pressed={choisi === c.cle} onClick={() => onChoisir(c.cle)}
            style={{ width: 112, height: 134, padding: 0, background: '#F3EEFF', border: `${choisi === c.cle ? 7 : 4}px solid ${choisi === c.cle ? '#5B2BE0' : ENCRE}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 6, fontSize: 13, overflow: 'hidden' }}>
            <svg viewBox="0 0 112 100" width="100%" height={96} aria-hidden="true">{c.image}</svg>
            <span style={{ whiteSpace: 'nowrap' }}>{c.nom}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
