'use client';
import { useState } from 'react';
import { useManque } from '../../lib/ecran';
import { lignes } from '../../lib/texte';
import type { Goal, Rythme, SaisieGoal } from '../../lib/types';
import { DESSINS } from '../Art';
import { ENCRE } from '../decor';
import { ArtGoal, cleAffiche, imagesDeGoal } from './art';
import { Tete } from './commun';
import Planche from '../Planche';

const RYTHMES: { v: Rythme; nom: string; aide: string }[] = [
  { v: 'une_fois', nom: 'Une seule fois', aide: 'Tu le vis, et c’est coché' },
  { v: 'plusieurs_fois', nom: 'En plusieurs fois', aide: 'Une case à chaque avancée' },
  { v: 'regulierement', nom: 'Régulièrement', aide: 'À ton rythme, avec un rappel doux' },
];

function Icone({ v }: { v: Rythme }) {
  return (
    <svg viewBox="-24 -24 48 48" width={48} height={48} aria-hidden="true" style={{ flexShrink: 0 }}>
      {v === 'une_fois' && <><path d="M-20-20H20V20H-20Z" fill="#fff" stroke={ENCRE} strokeWidth={4.5} /><path d="M-11 0L-3 9 13-10" stroke={ENCRE} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" /></>}
      {v === 'plusieurs_fois' && <>
        {[[-21, 3, '#1CCBEF'], [1, 3, '#FF2E88'], [-21, -17, '#FFE600']].map(([x, y, c]) => <rect key={`${x}${y}`} x={x} y={y} width={18} height={16} fill={c as string} stroke={ENCRE} strokeWidth={3.8} />)}
        <rect x={1} y={-17} width={18} height={16} fill="none" stroke={ENCRE} strokeWidth={3} strokeDasharray="4 3.5" />
      </>}
      {v === 'regulierement' && <>
        <path d="M-20-15H20V20H-20Z" fill="#fff" stroke={ENCRE} strokeWidth={4.5} /><path d="M-20-15H20V-4H-20Z" fill="#FF2E88" stroke={ENCRE} strokeWidth={4} />
        <path d="M-10-21V-12M10-21V-12" stroke={ENCRE} strokeWidth={5} strokeLinecap="round" /><circle cx={-8} cy={8} r={4} fill="#5B2BE0" /><circle cx={8} cy={8} r={4} fill="#5B2BE0" />
      </>}
    </svg>
  );
}

type Props = { annee: number; avant?: Goal; onFermer: () => void; onEnregistrer: (g: SaisieGoal) => Promise<void> };

/** Ses mots d'abord, puis « Ça se vit comment ? ». Rien d'autre n'est demandé. */
export default function FormGoal({ annee, avant, onFermer, onEnregistrer }: Props) {
  const d = useManque();
  const [etape, setEtape] = useState<1 | 2>(1);
  const [titre, setTitre] = useState(avant?.titre ?? '');
  const [rythme, setRythme] = useState<Rythme>(avant?.rythme ?? 'une_fois');
  const [discret, setDiscret] = useState(avant?.discret ?? false);
  const [deja, setDeja] = useState(avant?.deja ?? 0);
  const [affiche, setAffiche] = useState<string | null>(avant?.affiche ?? null);
  const [planche, setPlanche] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const net = titre.trim();

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!net || envoi) return;
    if (etape === 1) { (document.activeElement as HTMLElement | null)?.blur(); setEtape(2); return; }
    setEnvoi(true);
    setErreur('');
    try {
      await onEnregistrer({ annee, titre: net, rythme, discret, deja, affiche, etapes: avant?.etapes ?? null });
    } catch {
      setErreur('Pas enregistré. Vérifie le réseau et réessaie.');
      setEnvoi(false);
    }
  };
  const entete = avant ? 'Modifier' : 'Un rêve ?';

  if (etape === 1) {
    const bulle = lignes(net ? `${net}.` : '', 300, "400 18px 'Dela Gothic One'", 3).lignes;
    const basBulle = 154 + bulle.length * 27;
    return (
      <form onSubmit={envoyer} data-brouillon style={{ position: 'relative', height: 844 - d }}>
        <Tete titre={entete} onFermer={onFermer} />
        <svg viewBox="0 0 390 400" width={390} height={400} aria-hidden="true" style={{ position: 'absolute', left: 0, top: 88 }}>
          <g transform="translate(0 -88)">
            <clipPath id="fm"><path d="M12 92H378V472L12 486Z" /></clipPath>
            <g clipPath="url(#fm)">
              <svg x={-35} y={102} width={465} height={381} viewBox={DESSINS.mer.cadre.join(' ')} dangerouslySetInnerHTML={{ __html: DESSINS.mer.art }} />
              <rect x={12} y={92} width={366} height={14} fill="#FF2E88" />
            </g>
            <path d="M12 92H378V472L12 486Z" fill="none" stroke={ENCRE} strokeWidth={5.5} strokeLinejoin="round" />
            {net ? (
              <>
                <path d={`M26 106H364V${basBulle}H286L262 ${basBulle + 24} 254 ${basBulle}H26Z`} fill="#fff" stroke={ENCRE} strokeWidth={5} strokeLinejoin="round" />
                <text className="titre" x={195} y={138} textAnchor="middle" fontSize={18} fill={ENCRE}>J&apos;aimerais</text>
                {bulle.map((t, i) => <text key={i} className="titre" x={195} y={166 + i * 27} textAnchor="middle" fontSize={18} fill={ENCRE}>{t}</text>)}
              </>
            ) : (
              <>
                <path d="M70 114H320V182H286L262 210 254 182H70Z" fill="#fff" stroke={ENCRE} strokeWidth={5} strokeLinejoin="round" />
                <text className="titre" x={195} y={158} textAnchor="middle" fontSize={25} fill={ENCRE}>J&apos;aimerais…</text>
              </>
            )}
          </g>
        </svg>
        <input className="champ abs" aria-label="J'aimerais" placeholder="Écris avec tes mots" value={titre} maxLength={80} enterKeyHint="next"
          onChange={(e) => setTitre(e.target.value)} style={{ left: 12, width: 366, height: 56, top: 586 - d, background: net ? '#FFE600' : '#fff' }} />
        <button className="gros abs" disabled={!net} style={{ left: 12, top: 746 - d }}>Continuer</button>
      </form>
    );
  }

  return (
    <form onSubmit={envoyer} data-brouillon style={{ position: 'relative', height: 844 - d }}>
      <Tete titre={entete} onFermer={onFermer} />
      <button type="button" aria-label="Changer ma phrase" onClick={() => setEtape(1)} className="abs"
        style={{ left: 12, top: 92, width: 280, height: 56, background: '#fff', border: `4.5px solid ${ENCRE}`, fontSize: 18, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', padding: '0 12px' }}>{net}</button>
      {avant?.affiche !== 'tomes' && (
        <button type="button" aria-label="Choisir l'image" onClick={() => setPlanche(true)} className="abs"
          style={{ left: 300, top: 92, width: 78, height: 70, padding: 0, background: '#fff', border: `4.5px solid ${ENCRE}` }}>
          <svg viewBox="0 0 69 61" width="100%" height="100%" aria-hidden="true"><ArtGoal cle={cleAffiche({ affiche, rythme, id: avant?.id })} x={0} y={0} l={69} h={61} /></svg>
        </button>
      )}
      <p className="abs" style={{ left: 300, top: 166, width: 78, margin: 0, textAlign: 'center', fontSize: 13, fontWeight: 600 }}>{avant?.affiche !== 'tomes' && 'Image'}</p>
      <h2 className="titre abs" style={{ left: 14, top: 200, margin: 0, fontSize: 22 }}>Ça se vit comment ?</h2>
      {RYTHMES.map((r, i) => (
        <button key={r.v} type="button" aria-pressed={rythme === r.v} onClick={() => setRythme(r.v)} className="abs"
          style={{ left: 12, top: 244 + i * 104 - d / 4, width: rythme === r.v ? 362 : 366, height: 90, display: 'flex', alignItems: 'center', gap: 18, textAlign: 'left', padding: '0 18px', background: rythme === r.v ? '#FFE600' : '#fff', border: `4.5px solid ${ENCRE}`, boxShadow: rythme === r.v ? `6px 6px 0 ${ENCRE}` : 'none' }}>
          <Icone v={r.v} />
          <span><span className="titre" style={{ display: 'block', fontSize: 18 }}>{r.nom}</span><span style={{ fontSize: 14, color: rythme === r.v ? ENCRE : '#5A5273' }}>{r.aide}</span></span>
        </button>
      ))}
      {avant?.etapes ? (
        <div className="abs" style={{ left: 14, top: 566 - d / 2, width: 362, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 600 }}>
          <span>Déjà faits avant l&apos;app</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 20 }}>
            <button type="button" aria-label="Un de moins" onClick={() => setDeja(Math.max(0, deja - 1))} style={{ width: 44, height: 44, background: '#fff', border: `4px solid ${ENCRE}`, fontSize: 22 }}>−</button>
            {deja}
            <button type="button" aria-label="Un de plus" onClick={() => setDeja(Math.min(avant.etapes!, deja + 1))} style={{ width: 44, height: 44, background: '#fff', border: `4px solid ${ENCRE}`, fontSize: 22 }}>+</button>
          </span>
        </div>
      ) : null}
      <div className="abs" style={{ left: 14, top: 624 - d / 2, width: 362, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <p className="titre" style={{ margin: 0, fontSize: 18 }}>Garder discret</p>
          <p style={{ margin: '4px 0 0', fontSize: 14, fontWeight: 600, color: '#5A5273' }}>Jamais affiché en clair dans<br />un rappel ou un widget.</p>
        </div>
        <button type="button" role="switch" aria-checked={discret} aria-label="Garder discret" onClick={() => setDiscret(!discret)}
          style={{ width: 70, height: 40, padding: 1, display: 'flex', justifyContent: discret ? 'flex-end' : 'flex-start', background: discret ? '#5B2BE0' : '#E9E4F7', border: `4px solid ${ENCRE}` }}>
          <span style={{ width: 30, height: 30, background: '#fff', border: `3.5px solid ${ENCRE}` }} />
        </button>
      </div>
      {erreur && <p className="erreur abs" role="alert" style={{ left: 12, width: 366, top: 718 - d }}>{erreur}</p>}
      <button className="gros abs" disabled={envoi} style={{ left: 12, top: 746 - d }}>{envoi ? 'Un instant…' : avant ? 'Enregistrer' : 'Accrocher au mur'}</button>
      {planche && (
        <Planche titre="Image du goal" choisi={affiche} onChoisir={(k) => { setAffiche(k); setPlanche(false); }} onFermer={() => setPlanche(false)}
          choix={imagesDeGoal().map((c) => ({ ...c, image: <ArtGoal cle={c.cle} x={0} y={0} l={112} h={100} /> }))} />
      )}
    </form>
  );
}
