'use client';
import { useEffect, useState } from 'react';
import { ESSAI } from '../lib/config';
import { useManque } from '../lib/ecran';
import * as rappel from '../lib/rappel';
import { BoutonFermer, ENCRE, Rayons } from './decor';

const JOURS = [[1, 'Lun'], [2, 'Mar'], [3, 'Mer'], [4, 'Jeu'], [5, 'Ven'], [6, 'Sam'], [0, 'Dim']] as const;
const HEURES = [9, 12, 17, 19, 20, 21];

export default function Rappel({ onFermer }: { onFermer: () => void }) {
  const d = useManque();
  const [r, setR] = useState<rappel.Reglage | null>(null);
  const [message, setMessage] = useState('');
  const [occupe, setOccupe] = useState(false);
  const peut = ESSAI || rappel.possible();

  useEffect(() => { rappel.lire().then(setR).catch(() => setMessage('Impossible de lire le réglage. Vérifie le réseau.')); }, []);

  const faire = async (f: () => Promise<void>) => {
    setOccupe(true);
    setMessage('');
    try { await f(); } catch { setMessage('Ça n’a pas marché. Vérifie le réseau et réessaie.'); }
    setOccupe(false);
  };
  const changer = (neuf: rappel.Reglage) => faire(async () => { await rappel.enregistrer(neuf); setR(neuf); });
  const basculer = () => faire(async () => {
    if (!r) return;
    if (!r.actif && (await rappel.abonner()) === 'refuse') {
      setMessage('Les notifications sont bloquées. Autorise-les dans les réglages de ton téléphone, à « My Years ».');
      return;
    }
    const neuf = { ...r, actif: !r.actif };
    await rappel.enregistrer(neuf);
    setR(neuf);
  });

  const choix = (actif: boolean) => ({ height: 46, padding: 0, background: actif ? '#FFE600' : '#fff', border: `4px solid ${ENCRE}`, boxShadow: actif ? `4px 4px 0 ${ENCRE}` : 'none', fontSize: 15 });

  return (
    <div style={{ position: 'relative', height: 844 - d, background: '#fff' }}>
      <svg viewBox="0 0 390 196" width={390} height={196} aria-hidden="true" style={{ position: 'absolute' }}>
        <clipPath id="rp"><path d="M0 0H390V150L0 190Z" /></clipPath>
        <g clipPath="url(#rp)"><Rayons h={200} /></g>
        <path d="M0 190L390 150" stroke={ENCRE} strokeWidth={5} />
      </svg>
      <h1 className="titre abs" style={{ left: 15, top: 24, height: 48, margin: 0, padding: '0 16px', display: 'flex', alignItems: 'center', fontSize: 25, background: '#FFE600', border: `4.5px solid ${ENCRE}`, boxShadow: `6px 6px 0 ${ENCRE}`, transform: 'rotate(-2deg)' }}>Le rappel</h1>
      <BoutonFermer label="Fermer" onClick={onFermer} />

      <div className="abs" style={{ left: 14, top: 212, width: 362, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <p className="titre" style={{ margin: 0, fontSize: 19 }}>Un petit signe</p>
          <p style={{ margin: '4px 0 0', fontSize: 14, fontWeight: 600, color: '#5A5273' }}>Seulement si tu n’as rien ajouté<br />dans la semaine. Sans reproche.</p>
        </div>
        <button role="switch" aria-checked={!!r?.actif} aria-label="Rappel" disabled={!r || occupe || !peut} onClick={basculer}
          style={{ flexShrink: 0, width: 70, height: 40, padding: 1, display: 'flex', justifyContent: r?.actif ? 'flex-end' : 'flex-start', background: r?.actif ? '#5B2BE0' : '#E9E4F7', border: `4px solid ${ENCRE}` }}>
          <span style={{ width: 30, height: 30, background: '#fff', border: `3.5px solid ${ENCRE}` }} />
        </button>
      </div>

      {r?.actif && (
        <>
          <p className="titre abs" style={{ left: 14, top: 302, margin: 0, fontSize: 18 }}>Quel jour</p>
          <div className="abs" style={{ left: 12, top: 336, width: 366, display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
            {JOURS.map(([v, nom]) => <button key={v} aria-pressed={r.jour === v} disabled={occupe} onClick={() => changer({ ...r, jour: v })} style={choix(r.jour === v)}>{nom}</button>)}
          </div>
          <p className="titre abs" style={{ left: 14, top: 408, margin: 0, fontSize: 18 }}>Vers quelle heure</p>
          <div className="abs" style={{ left: 12, top: 442, width: 366, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            {HEURES.map((h) => <button key={h} aria-pressed={r.heure === h} disabled={occupe} onClick={() => changer({ ...r, heure: h })} style={choix(r.heure === h)}>{h} h</button>)}
          </div>
          <button className="gros blanc abs" style={{ left: 12, top: 746 - d }} disabled={occupe}
            onClick={() => faire(async () => { setMessage((await rappel.essai()) ? 'Essai envoyé, il arrive dans quelques secondes.' : 'L’essai n’est pas parti. Coupe le rappel puis remets-le.'); })}>Envoyer un essai</button>
        </>
      )}
      <p role="status" className="abs" style={{ left: 14, width: 362, top: r?.actif ? 580 : 320, margin: 0, fontSize: 15, fontWeight: 600, textAlign: 'center', color: '#5A5273' }}>
        {message || (!peut ? 'Ouvre l’app depuis l’icône de ton écran d’accueil pour activer le rappel.' : '')}
      </p>
    </div>
  );
}
