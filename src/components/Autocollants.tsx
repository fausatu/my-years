import { useState } from 'react';
import { depot } from '../lib/depot';
import { useManque } from '../lib/ecran';
import { lirePerso } from '../lib/perso';
import { ajouterPerso, AUTOCOLLANTS, Autocollant, GROUPES } from './Art';
import { BoutonFermer, ENCRE, Rayons } from './decor';

const MOTS = ['waouh', 'ha-ha', 'yes', 'trop-bien', 'couronne', 'lunettes', 'chapeau-de-fete', 'noeud'];
/** Calculés à l'ouverture : les autocollants personnels arrivent après la connexion. */
function groupes(): [string, string[]][] {
  const cles = Object.keys(AUTOCOLLANTS);
  const tous: [string, string[]][] = [
    // « Moi » d'abord, puis les autres groupes personnels dans l'ordre du fichier.
    ...[...new Set(['Moi', ...cles.map((k) => GROUPES[k]).filter(Boolean)])]
      .map((g): [string, string[]] => [g, cles.filter((k) => GROUPES[k] === g)]),
    ['Mood', cles.filter((k) => k.startsWith('mood-'))],
    ['Mots et accessoires', MOTS],
    ['Le reste', cles.filter((k) => !k.startsWith('moi/') && !k.startsWith('mood-') && !MOTS.includes(k))],
  ];
  return tous.filter(([t, c]) => c.length || t === 'Moi');
}

/** La planche des autocollants, qui défile, par-dessus l'écran d'ajout. */
export default function Autocollants({ choisi, onChoisir, onFermer }: { choisi: string | null; onChoisir: (nom: string) => void; onFermer: () => void }) {
  const d = useManque();
  const [etat, setEtat] = useState('');
  const importer = async (f: File) => {
    setEtat('Un instant…');
    try {
      const liste = lirePerso(await f.text());
      await depot.importerPerso(liste);
      ajouterPerso(liste);
      setEtat(`${liste.length} autocollants ajoutés.`);
    } catch {
      setEtat('Import impossible. Vérifie le fichier et le réseau.');
    }
  };
  return (
    <div role="dialog" aria-label="Autocollants" className="abs" style={{ inset: 0, background: '#fff', zIndex: 2 }}>
      <svg viewBox="0 0 390 844" width={390} height={844} aria-hidden="true" style={{ position: 'absolute' }}>
        <clipPath id="au"><rect width={390} height={98} /></clipPath>
        <g clipPath="url(#au)"><Rayons h={98} /></g>
        <path d="M0 98H390" stroke={ENCRE} strokeWidth={5} />
        <g transform="rotate(-2 120 50)">
          <rect x={21} y={30} width={266} height={48} fill={ENCRE} />
          <rect x={15} y={24} width={266} height={48} fill="#FFE600" stroke={ENCRE} strokeWidth={4.5} />
        </g>
      </svg>
      <h2 className="titre abs" style={{ left: 30, top: 31, margin: 0, fontSize: 25, lineHeight: '34px', transform: 'rotate(-2deg)' }}>Autocollants</h2>
      <BoutonFermer label="Fermer les autocollants" onClick={onFermer} />
      <div className="abs" style={{ left: 0, top: 101, width: 390, height: 743 - d, overflowY: 'auto', touchAction: 'pan-y', display: 'grid', gridTemplateColumns: 'repeat(4, 84px)', gridAutoRows: 'max-content', gap: 10, padding: '12px 12px', boxSizing: 'border-box', alignContent: 'start' }}>
        {groupes().flatMap(([titre, cles]) => [
          <h3 key={titre} className="titre" style={{ gridColumn: '1 / -1', margin: '4px 0 0', fontSize: 16 }}>{titre}</h3>,
          ...cles.map((k, i) => (
            <button key={k} type="button" aria-pressed={choisi === k} onClick={() => onChoisir(k)}
              style={{ width: 84, height: 104, padding: '0 0 6px', background: '#F3EEFF', border: `${choisi === k ? 7 : 4}px solid ${choisi === k ? '#5B2BE0' : ENCRE}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', fontSize: 12, overflow: 'hidden' }}>
              <svg viewBox="-66 -66 132 132" width={68} height={68} aria-hidden="true"><Autocollant nom={k} transform={`rotate(${[-6, 4, -3, 5][i % 4]})`} /></svg>
              <span style={{ lineHeight: '13px', padding: '0 2px' }}>{AUTOCOLLANTS[k].nom}</span>
            </button>
          )),
          ...(titre === 'Moi' ? [
            <label key="importer" style={{ gridColumn: '1 / -1', padding: '10px', textAlign: 'center', background: '#fff', border: `4px dashed #5B2BE0`, fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>
              {etat || 'Importer mes autocollants'}
              <input type="file" accept=".json,application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) importer(f); }} />
            </label>,
          ] : []),
        ])}
      </div>
    </div>
  );
}
