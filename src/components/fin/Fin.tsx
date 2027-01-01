'use client';
import { useState } from 'react';
import { useManque } from '../../lib/ecran';
import { lignes } from '../../lib/texte';
import type { Depot, Goal, Moment } from '../../lib/types';
import { BoutonFermer, ENCRE, Rayons } from '../decor';
import { ArtGoal, cleAffiche, faites, fini } from '../goals/art';
import { couverture } from '../MesAnnees';
import Film, { Enveloppe } from './Film';

const DELA = "'Dela Gothic One', sans-serif";

/** Le mot est gardé brouillé dans la base, pour ne pas être lu par hasard avant son jour. */
const ouvrir = (t: string) => {
  try { return new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g, '')), (c) => c.charCodeAt(0))); } catch { return ''; }
};

function Bande({ texte }: { texte: string }) {
  return <h1 className="titre abs" style={{ left: 15, top: 24, height: 48, margin: 0, padding: '0 16px', display: 'flex', alignItems: 'center', fontSize: 25, whiteSpace: 'nowrap', background: '#FFE600', border: `4.5px solid ${ENCRE}`, boxShadow: `6px 6px 0 ${ENCRE}`, transform: 'rotate(-2deg)' }}>{texte}</h1>;
}

type Props = {
  depot: Depot;
  annee: number;
  moments: Moment[];
  goals: Goal[];
  enveloppe: string | null;
  onFermer: () => void;
  /** Copie les goals choisis dans le tome suivant puis l'ouvre. */
  onEmmener: (goals: { goal: Goal; deja: number }[]) => Promise<void>;
};

/** Le 31 décembre : le tome est fini, le film, le mot scellé, le bilan, puis ce qu'on emmène. */
export default function Fin({ depot, annee, moments, goals, enveloppe, onFermer, onEmmener }: Props) {
  const d = useManque();
  const [etape, setEtape] = useState<'fini' | 'film' | 'mot' | 'bilan' | 'emmener'>('fini');
  const [ouvert, setOuvert] = useState(false);
  const [choix, setChoix] = useState<string[]>([]);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const mot = enveloppe ? ouvrir(enveloppe) : '';
  const cases = (g: Goal) => moments.filter((m) => m.goalId === g.id);
  const ecran = { position: 'relative', height: 844 - d, overflow: 'hidden', background: '#fff' } as const;

  if (etape === 'film') {
    return <Film depot={depot} annee={annee} moments={moments} goals={goals} motScelle={!!mot} onFini={() => setEtape(mot ? 'mot' : 'bilan')} />;
  }

  if (etape === 'fini') {
    return (
      <div style={{ ...ecran, background: '#5B2BE0' }}>
        <svg viewBox="0 0 390 844" width={390} height={844} role="img" aria-label={`Ton tome ${annee}`} style={{ position: 'absolute', top: -d / 2 }}>
          <Rayons h={844} cy={320} />
          <g dangerouslySetInnerHTML={{ __html: couverture(annee) }} />
        </svg>
        <svg viewBox="0 0 390 284" width={390} height={284} aria-hidden="true" style={{ position: 'absolute', left: 0, bottom: 0 }}>
          <path d="M0 30L390 0V284H0Z" fill="#fff" />
          <path d="M0 30L390 0" stroke={ENCRE} strokeWidth={5} />
        </svg>
        <Bande texte="31 décembre" />
        <div className="abs" style={{ left: 0, width: 390, bottom: 160, textAlign: 'center' }}>
          <p className="titre" style={{ margin: 0, fontSize: 24 }}>Ton tome {annee} est fini</p>
          <p style={{ margin: '6px 0 0', fontWeight: 600, fontSize: 17, color: '#5A5273' }}>Un an de ta vie, en cases.</p>
        </div>
        <button className="gros abs" style={{ left: 12, bottom: 78 }} onClick={() => setEtape('film')}>Entrer dans la boucle temporelle</button>
        <button className="lien abs" style={{ left: 12, width: 366, bottom: 18 }} onClick={onFermer}>Plus tard</button>
      </div>
    );
  }

  if (etape === 'mot') {
    return (
      <div style={{ ...ecran, background: '#5B2BE0' }}>
        <svg viewBox="0 0 390 844" width={390} height={844} aria-hidden="true" style={{ position: 'absolute' }}>
          <Rayons h={844} cy={300} />
          {!ouvert && <g transform="translate(45 250)"><Enveloppe /></g>}
        </svg>
        <Bande texte="Un mot pour toi" />
        {ouvert ? (
          <>
            <div className="abs" style={{ left: 18, width: 354, top: 100, maxHeight: 844 - d - 200, overflowY: 'auto', touchAction: 'pan-y', background: '#fff', border: `4.5px solid ${ENCRE}`, boxShadow: `8px 8px 0 ${ENCRE}`, padding: '20px 18px', fontWeight: 600, fontSize: 17, lineHeight: '26px', whiteSpace: 'pre-wrap' }}>{mot}</div>
            <button className="gros blanc abs" style={{ left: 12, bottom: 24 }} onClick={() => setEtape('bilan')}>Continuer</button>
          </>
        ) : (
          <>
            <button aria-label="Ouvrir l'enveloppe" onClick={() => setOuvert(true)} className="abs" style={{ left: 45, top: 250, width: 300, height: 196, background: 'none', border: 0 }} />
            <p className="titre abs" style={{ left: 0, width: 390, top: 490, margin: 0, textAlign: 'center', color: '#fff', fontSize: 20 }}>Touche pour l&apos;ouvrir</p>
          </>
        )}
      </div>
    );
  }

  if (etape === 'bilan') {
    return (
      <div style={{ ...ecran, background: '#5B2BE0' }}>
        <div style={{ height: 844 - d - 106, overflowY: 'auto', touchAction: 'pan-y' }}>
          <svg viewBox="0 0 390 372" width={390} height={372} role="img" aria-label={`${moments.length} moments à toi`}>
            <Rayons h={372} cy={220} />
            <polygon points={Array.from({ length: 36 }, (_, i) => { const a = (i * Math.PI) / 18, r = i % 2 ? 105 : 138; return `${195 + r * Math.cos(a)},${228 + r * Math.sin(a)}`; }).join(' ')} fill="#FFE600" stroke={ENCRE} strokeWidth={5} strokeLinejoin="round" />
            <text className="titre" x={195} y={244} textAnchor="middle" fontSize={72} fill={ENCRE}>{moments.length}</text>
            <text className="titre" x={195} y={276} textAnchor="middle" fontSize={17} fill={ENCRE}>{moments.length > 1 ? 'moments à toi' : 'moment à toi'}</text>
          </svg>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, padding: '0 14px 20px' }}>
            {goals.map((g) => {
              const c = cases(g), large = g.affiche === 'tomes', l = large ? 362 : 174;
              return (
                <svg key={g.id} viewBox={`0 0 ${l} 170`} width={l} height={170} role="img" aria-label={g.titre}>
                  <rect x={2} y={2} width={l - 4} height={166} fill="#fff" stroke={ENCRE} strokeWidth={4} />
                  <ArtGoal cle={cleAffiche(g)} goal={g} cases={c} x={8} y={8} l={l - 16} h={112} />
                  <text className="titre" x={10} y={142} fontSize={15} fill={ENCRE}>{lignes(g.titre, l - 24, `400 15px ${DELA}`, 1).lignes[0]}</text>
                  <text x={10} y={160} fontSize={13} fill="#5A5273">{g.etapes ? `${Math.min(g.etapes, faites(g, c))} sur ${g.etapes}` : c.length > 1 ? `${c.length} cases` : c.length ? '1 case' : ''}</text>
                  {fini(g, c) && (
                    <g transform={`translate(${l - 48} 112) rotate(-8)`}>
                      <rect x={-34} y={-14} width={68} height={28} fill="#FF2E88" stroke={ENCRE} strokeWidth={3.5} />
                      <text className="titre" y={5} textAnchor="middle" fontSize={14} fill={ENCRE}>FINI !</text>
                    </g>
                  )}
                </svg>
              );
            })}
          </div>
        </div>
        <Bande texte="Mon année" />
        <BoutonFermer label="Fermer" onClick={onFermer} />
        <div className="abs" style={{ left: 0, right: 0, bottom: 0, height: 106, background: '#fff', borderTop: `5px solid ${ENCRE}` }} />
        <button className="gros abs" style={{ left: 12, bottom: 24 }} onClick={() => setEtape('emmener')}>Préparer {annee + 1}</button>
      </div>
    );
  }

  const proposes = goals.filter((g) => !fini(g, cases(g)));
  const valider = async () => {
    setEnvoi(true);
    setErreur('');
    try {
      await onEmmener(proposes.filter((g) => choix.includes(g.id)).map((g) => ({ goal: g, deja: g.etapes ? Math.min(g.etapes, faites(g, cases(g))) : 0 })));
    } catch {
      setErreur('Pas enregistré. Vérifie le réseau et réessaie.');
      setEnvoi(false);
    }
  };
  return (
    <div style={ecran}>
      <div className="abs" style={{ left: 0, width: 390, top: 92, bottom: 106, overflowY: 'auto', touchAction: 'pan-y', padding: '0 14px' }}>
        <p className="titre" style={{ margin: '8px 0 0', fontSize: 22 }}>Tu emmènes quoi ?</p>
        <p style={{ margin: '4px 0 16px', fontWeight: 600, fontSize: 15, color: '#5A5273' }}>Le reste est bien au chaud dans ton tome.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, paddingBottom: 16 }}>
          {proposes.map((g) => {
            const oui = choix.includes(g.id);
            return (
              <button key={g.id} role="checkbox" aria-checked={oui} aria-label={g.titre} onClick={() => setChoix(oui ? choix.filter((x) => x !== g.id) : [...choix, g.id])} style={{ position: 'relative', width: 174, height: 172, padding: 0, background: 'none', border: 0 }}>
                <svg viewBox="0 0 174 172" width={174} height={172} aria-hidden="true">
                  <rect x={2} y={2} width={170} height={168} fill="#fff" stroke={ENCRE} strokeWidth={4} />
                  <ArtGoal cle={cleAffiche(g)} goal={g} cases={cases(g)} x={8} y={8} l={158} h={124} />
                  <text className="titre" x={10} y={158} fontSize={15} fill={ENCRE}>{lignes(g.titre, 150, `400 15px ${DELA}`, 1).lignes[0]}</text>
                  <rect x={128} y={10} width={36} height={36} fill={oui ? '#5B2BE0' : '#fff'} stroke={ENCRE} strokeWidth={4.5} />
                  {oui && <path d="M137 28L144 35 156 20" stroke="#fff" strokeWidth={5.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
                </svg>
              </button>
            );
          })}
        </div>
      </div>
      <Bande texte={`Vers ${annee + 1}`} />
      <BoutonFermer label="Fermer" onClick={onFermer} />
      {erreur && <p className="erreur abs" role="alert" style={{ left: 12, width: 366, bottom: 92 }}>{erreur}</p>}
      <button className="gros abs" disabled={envoi} style={{ left: 12, bottom: 24 }} onClick={valider}>{envoi ? 'Un instant…' : `Ouvrir le tome ${annee + 1}`}</button>
    </div>
  );
}
