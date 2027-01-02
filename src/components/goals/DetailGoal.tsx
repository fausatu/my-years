'use client';
import { useState } from 'react';
import { MOIS } from '../../lib/dates';
import { useManque } from '../../lib/ecran';
import { lignes } from '../../lib/texte';
import type { Depot, Goal, Moment } from '../../lib/types';
import { Art } from '../Art';
import { ENCRE } from '../decor';
import PhraseSeule from '../PhraseSeule';
import { ArtGoal, cleAffiche, faites, fini } from './art';
import { Tete } from './commun';

const dateCourte = (jour: string) => `${Number(jour.slice(8))} ${MOIS[Number(jour.slice(5, 7)) - 1].toLowerCase()}`;

type Props = {
  depot: Depot;
  goal: Goal;
  /** Les moments reliés à ce goal. */
  cases: Moment[];
  onFermer: () => void;
  onOuvrirCase: (id: string) => void;
  /** Ouvre « Nouvelle case » avec ce goal déjà choisi. */
  onSuivre: (phrase?: string) => void;
  onModifier: () => void;
  onRetirer: () => Promise<void>;
};

function Vignette({ depot, m, rang, onOuvrir }: { depot: Depot; m: Moment; rang: number; onOuvrir: () => void }) {
  return (
    <button onClick={onOuvrir} aria-label={`${m.phrase}, ${dateCourte(m.jour)}`} style={{ background: 'none', border: 0, padding: 0, textAlign: 'left', width: 114 }}>
      <svg viewBox="0 0 114 112" width={114} height={112} aria-hidden="true">
        {m.imageType === 'aucune'
          ? <PhraseSeule phrase={m.phrase} b={{ x: 0, y: 0, l: 114, h: 112 }} decor={rang % 3} />
          : <Art depot={depot} type={m.imageType} nom={m.imageRef} colles={m.colles} x={0} y={0} l={114} h={112} />}
        <rect width={114} height={112} fill="none" stroke={ENCRE} strokeWidth={9} />
      </svg>
      {m.imageType !== 'aucune' && <span style={{ display: 'block', fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.phrase}</span>}
      <span style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#5A5273' }}>{dateCourte(m.jour)}</span>
    </button>
  );
}

export default function DetailGoal({ depot, goal, cases, onFermer, onOuvrirCase, onSuivre, onModifier, onRetirer }: Props) {
  const d = useManque();
  const [sur, setSur] = useState(false);
  const [erreur, setErreur] = useState('');
  const recents = [...cases].sort((a, b) => b.jour.localeCompare(a.jour) || b.creeLe.localeCompare(a.creeLe));
  const uneFois = goal.rythme === 'une_fois' && !goal.etapes;
  const termine = fini(goal, cases);
  const cle = cleAffiche(goal);
  const tomes = goal.affiche === 'tomes' && !!goal.etapes;
  const tome = goal.etapes ? Math.min(goal.etapes, faites(goal, cases) + 1) : 0;
  const finirTome = () => onSuivre(`Tome ${tome}, fini`);
  const bas = 652 - d; // où commencent les boutons

  const suivre = (
    <button onClick={() => onSuivre()} aria-label="Ajouter une case à ce goal"
      style={{ width: 114, height: 112, padding: 0, background: '#F3EEFF', border: '4.5px dashed #5B2BE0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      <svg viewBox="0 0 48 48" width={44} height={44} aria-hidden="true"><rect x={5} y={5} width={40} height={40} fill={ENCRE} /><rect x={1} y={1} width={40} height={40} fill="#5B2BE0" stroke={ENCRE} strokeWidth={4} /><path d="M21 11V31M11 21H31" stroke="#fff" strokeWidth={5.5} strokeLinecap="round" /></svg>
      <span className="titre" style={{ fontFamily: "'Dela Gothic One', sans-serif", fontWeight: 400, fontSize: 15 }}>À suivre</span>
    </button>
  );
  const grille = (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 114px)', gap: '14px 12px', alignItems: 'start' }}>
      {suivre}
      {recents.map((m, i) => <Vignette key={m.id} depot={depot} m={m} rang={i} onOuvrir={() => onOuvrirCase(m.id)} />)}
    </div>
  );

  const hArt = uneFois ? 380 - d : tomes ? 220 : 182;
  const titreLignes = uneFois ? lignes(goal.titre, 350, "400 22px 'Dela Gothic One'", 2).lignes : [];

  return (
    <div style={{ position: 'relative', height: 844 - d, background: '#fff' }}>
      <Tete titre={uneFois ? 'Mon rêve' : goal.titre} onFermer={onFermer} />
      <svg viewBox={`0 0 390 ${hArt + 20}`} width={390} height={hArt + 20} role="img" aria-label={goal.titre} style={{ position: 'absolute', left: 0, top: 88 }}>
        <clipPath id="dg"><path d={`M12 4H378V${hArt - 2}L12 ${hArt + 10}Z`} /></clipPath>
        <g clipPath="url(#dg)">
          {tomes && <rect x={12} y={hArt - 30} width={366} height={50} fill="#6B3A1E" />}
          <ArtGoal cle={cle} goal={goal} cases={cases} x={12} y={4} l={366} h={hArt} onTome={finirTome} />
        </g>
        <path d={`M12 4H378V${hArt - 2}L12 ${hArt + 10}Z`} fill="none" stroke={ENCRE} strokeWidth={5.5} strokeLinejoin="round" />
        {uneFois && termine && (
          <g transform={`translate(250 ${hArt - 74}) rotate(-8)`}>
            <rect width={112} height={46} fill="#FFE600" stroke={ENCRE} strokeWidth={4.5} />
            <text className="titre" x={56} y={32} textAnchor="middle" fontSize={24} fill={ENCRE}>FINI !</text>
          </g>
        )}
      </svg>

      <div className="abs" style={{ left: 12, width: 366, top: 112 + hArt, height: bas - 124 - hArt, overflowY: 'auto', touchAction: 'pan-y' }}>
        {uneFois ? (
          <>
            {titreLignes.map((t, i) => <p key={i} className="titre" style={{ margin: 0, fontSize: 22, lineHeight: '29px' }}>{t}</p>)}
            <p style={{ margin: '4px 0 8px', fontWeight: 600, fontSize: 15, color: '#5A5273' }}>{termine ? 'Tu l’as vécu.' : 'Une seule fois, quand tu veux.'}</p>
            {termine && (
              <button className="lien" style={{ color: '#5B2BE0', padding: 0 }} onClick={() => onOuvrirCase(recents[0].id)}>Revoir la case</button>
            )}
          </>
        ) : (
          <>
            <p className="titre" style={{ margin: 0, fontSize: 21 }}>{tomes ? (termine ? 'Tout est fini !' : 'Tu viens d’en finir un ?') : goal.etapes ? `${Math.min(goal.etapes, faites(goal, cases))} sur ${goal.etapes}` : cases.length ? `${cases.length} ${cases.length > 1 ? 'cases' : 'case'} cette année` : 'Pas encore de case'}</p>
            <p style={{ margin: '4px 0 14px', fontWeight: 600, fontSize: 15, color: '#5A5273' }}>{tomes && !termine ? 'Touche le tome, il prend ses couleurs.' : cases.length ? 'Touche une case pour la revoir.' : 'La première case t’attend.'}</p>
            {grille}
          </>
        )}
      </div>

      {uneFois && !termine && <button className="gros abs" style={{ left: 12, top: bas - 70 }} onClick={() => onSuivre(goal.titre)}>C&apos;est fait</button>}
      <button className="gros blanc abs" style={{ left: 12, top: bas + 8 }} onClick={onModifier}>Modifier</button>
      {sur ? (
        <div className="abs" style={{ left: 0, width: 390, top: 736 - d, textAlign: 'center' }}>
          <button className="lien" style={{ color: '#B00040' }} onClick={() => onRetirer().catch(() => setErreur('Pas enlevé. Vérifie le réseau.'))}>Oui, l&apos;enlever du mur</button>
          <button className="lien" onClick={() => setSur(false)}>Garder</button>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: '#5A5273' }}>{erreur || 'Ses cases restent dans ton livre.'}</p>
        </div>
      ) : (
        <button className="lien abs" style={{ left: 12, width: 366, top: 736 - d }} onClick={() => setSur(true)}>Je n&apos;en ai plus envie</button>
      )}
    </div>
  );
}
