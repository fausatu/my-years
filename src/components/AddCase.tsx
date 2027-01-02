'use client';
import { useEffect, useRef, useState } from 'react';
import { annee, aujourdhui, jourEnClair } from '../lib/dates';
import { useManque } from '../lib/ecran';
import { useForme } from './OpenCase';
import { preparerPhoto } from '../lib/photo';
import type { Depot, Goal, Moment, Saisie, TypeImage } from '../lib/types';
import { Art, Autocollant, AUTOCOLLANTS, dessinDe, DESSINS, usePhoto } from './Art';
import Autocollants from './Autocollants';
import Coller from './Coller';
import { ArtGoal, cleAffiche } from './goals/art';
import Planche from './Planche';
import { BoutonFermer, ENCRE, Rayons, Silhouette } from './decor';

const ICONES: Record<Exclude<TypeImage, 'aucune'>, { nom: string; couleur: string }> = {
  photo: { nom: 'Photo', couleur: '#1CCBEF' },
  dessin: { nom: 'Moi en dessin', couleur: '#FF2E88' },
  autocollant: { nom: 'Autocollant', couleur: '#FFE600' },
};

function Icone({ type }: { type: Exclude<TypeImage, 'aucune'> }) {
  const p = { fill: ICONES[type].couleur, stroke: ENCRE, strokeWidth: 3.6, strokeLinejoin: 'round' as const };
  return (
    <svg viewBox="-22 -20 44 40" width={44} height={40} aria-hidden="true">
      {type === 'photo' && <><path d="M-17-9H-9L-5-15H5L9-9H17V13H-17Z" {...p} /><circle cy={2} r={6.5} fill="#fff" stroke={ENCRE} strokeWidth={3.4} /></>}
      {type === 'dessin' && <><path d="M-17 15C-17 4-9 1 0 1S17 4 17 15Z" {...p} /><path d="M-10 2C-13-20 13-20 10 2L6 4 3-1-3 4-6 1Z" fill={ENCRE} stroke={ENCRE} strokeWidth={2.5} strokeLinejoin="round" /></>}
      {type === 'autocollant' && <polygon points="0,-18 5,-12 12.700,-12.700 12,-5 18,0 12,5 12.700,12.700 5,12 0,18 -5,12 -12.700,12.700 -12,5 -18,0 -12,-5 -12.700,-12.700 -5,-12" {...p} />}
    </svg>
  );
}

type Props = { depot: Depot; goals: Goal[]; avant?: Moment; annee: number; goalDepart?: string; phraseDepart?: string; onFermer: () => void; onEnregistrer: (s: Saisie) => Promise<void> };

export default function AddCase({ depot, goals, avant, annee: an, goalDepart, phraseDepart, onFermer, onEnregistrer }: Props) {
  // Sur un écran plus court, la photo perd un peu de hauteur et le bouton remonte.
  const d = useManque();
  const r = Math.max(0, d - 30);
  const [phrase, setPhrase] = useState(avant?.phrase ?? phraseDepart ?? '');
  const [type, setType] = useState<TypeImage>(avant?.imageType ?? 'aucune');
  const [nom, setNom] = useState<string | null>(avant?.imageRef ?? null);
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [jour, setJour] = useState(() => {
    if (avant) return avant.jour;
    const auj = aujourdhui();
    return annee(auj) === an ? auj : annee(auj) > an ? `${an}-12-31` : `${an}-01-01`;
  });
  const [goalId, setGoalId] = useState<string | null>(avant?.goalId ?? goalDepart ?? null);
  const [envoi, setEnvoi] = useState(false);
  const [lecture, setLecture] = useState(false); // photo en cours de préparation
  const [erreur, setErreur] = useState('');
  const fichier = useRef<HTMLInputElement>(null);
  // Avec une photo, le cadre prend sa forme : elle le remplit sans être coupée.
  const [formePhoto, setFormePhoto] = useState(1);
  const formeGardee = useForme(depot, { imageType: type, imageRef: nom });
  const forme = photo ? formePhoto : formeGardee;
  const [planche, setPlanche] = useState(false);
  const [colles, setColles] = useState(avant?.colles ?? []);
  const [coller, setColler] = useState(false);
  const gardee = usePhoto(depot, type === 'photo' && !photo ? nom : null);
  const urlPhoto = type === 'photo' ? photo?.url ?? gardee : null;
  const [poses, setPoses] = useState(false);
  const [choixGoal, setChoixGoal] = useState(false);
  // Les deux dessins proposés sous les tuiles, celui déjà choisi en premier.
  const [dessins, setDessins] = useState<string[]>(() => {
    const deja = avant?.imageType === 'dessin' && avant.imageRef && DESSINS[avant.imageRef] ? avant.imageRef : 'saute';
    return [deja, deja === 'ecole' ? 'saute' : 'ecole'];
  });
  const goal = goals.find((g) => g.id === goalId);
  const affiche = goal && cleAffiche(goal) !== 'tomes' ? cleAffiche(goal) : null;
  // Les deux autocollants proposés sous les tuiles, celui déjà choisi en premier.
  const [rangee, setRangee] = useState<string[]>(() => {
    const deja = avant?.imageType === 'autocollant' && avant.imageRef && AUTOCOLLANTS[avant.imageRef] ? avant.imageRef : AUTOCOLLANTS['moi/joie'] ? 'moi/joie' : 'mood-joie';
    return [deja, deja === 'etoile' ? 'mood-joie' : 'etoile'];
  });

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

  const choisir = (t: Exclude<TypeImage, 'aucune'>) => {
    if (t === 'photo') { fichier.current?.click(); return; }
    // Retoucher la même tuile enlève l'image : elle reste facultative.
    if (type === t) { setType('aucune'); setNom(null); }
    else { setType(t); setNom(t === 'dessin' ? dessins[0] : rangee[0]); }
    setPhoto(null);
  };

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phrase.trim() || envoi || lecture) return;
    setEnvoi(true);
    setErreur('');
    try {
      await onEnregistrer({ jour, phrase: phrase.trim(), imageType: type, imageRef: type === 'aucune' || photo ? null : nom, goalId, colles: type === 'photo' ? colles : [], photo: photo?.blob });
    } catch {
      setErreur("Pas enregistré. Vérifie le réseau et réessaie, ta phrase est toujours là.");
      setEnvoi(false);
    }
  };

  const prendre = (k: string) => {
    if (!rangee.includes(k)) setRangee([k, rangee[0]]);
    setNom(k);
    setPlanche(false);
  };
  const prendreDessin = (k: string) => {
    if (!dessins.includes(k)) setDessins([k, dessins[0]]);
    setNom(k);
    setPoses(false);
  };
  const titre = avant ? 'Modifier la case' : 'Nouvelle case';
  const ligne = { position: 'absolute' as const, left: 12, width: 366, height: 48, borderBottom: '2px solid rgba(21,10,53,.18)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px', fontWeight: 600, fontSize: 16 };
  const cache = { position: 'absolute' as const, inset: 0, width: '100%', height: '100%', opacity: 0, fontSize: 16, cursor: 'pointer' };
  const fleche = <svg width={14} height={18} viewBox="0 0 14 18" aria-hidden="true" style={{ display: 'inline-block', marginLeft: 12, verticalAlign: -3 }}><path d="M3 2L10 9 3 16" stroke="#5B2BE0" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>;

  // Une photo ou un dessin donne sa forme au cadre.
  const ajuste = type === 'photo' || !!dessinDe(type, nom);
  const lp = ajuste ? Math.max(120, Math.min(366, (270 - r) * forme)) : 366;
  const xp = 12 + (366 - lp) / 2;
  const hp = Math.max(120, Math.min(270 - r, lp / forme));
  const yp = 92 + (270 - r - hp) / 2;
  const pts = ajuste ? `${xp},${yp} ${xp + lp},${yp} ${xp + lp},${yp + hp} ${xp},${yp + hp}` : `12,92 378,92 378,${350 - r} 12,${362 - r}`;
  if (coller && urlPhoto) {
    return <Coller url={urlPhoto} forme={forme} colles={colles} onFermer={() => setColler(false)} onGarder={(c) => { setColles(c); setColler(false); }} />;
  }
  return (
    <form onSubmit={envoyer} data-brouillon style={{ position: 'relative', height: 844 - d }}>
      <svg viewBox="0 0 390 844" width={390} height={844} aria-hidden="true" style={{ position: 'absolute' }}>
        <clipPath id="ah"><path d="M0 0H390V150L0 190Z" /></clipPath>
        <rect width={390} height={844} fill="#fff" />
        <g clipPath="url(#ah)"><Rayons h={200} /></g>
        <path d="M0 190L390 150" stroke={ENCRE} strokeWidth={5} />
        <g transform="rotate(-2 120 50)">
          <rect x={21} y={30} width={266} height={48} fill={ENCRE} />
          <rect x={15} y={24} width={266} height={48} fill="#FFE600" stroke={ENCRE} strokeWidth={4.5} />
        </g>
        {type === 'aucune' ? (
          <>
            <polygon points={pts} fill="#F3EEFF" stroke="#5B2BE0" strokeWidth={5} strokeDasharray="14 10" strokeLinejoin="round" />
            <Silhouette transform={`translate(-196 ${100 - r}) scale(1.45)`} />
          </>
        ) : (
          <>
            <clipPath id="ap"><polygon points={pts} /></clipPath>
            <g clipPath="url(#ap)"><Art depot={depot} type={type} nom={nom} apercu={photo?.url} colles={colles} x={ajuste ? xp : 12} y={ajuste ? yp : 92} l={ajuste ? lp : 366} h={ajuste ? hp : 270 - r} /></g>
            <polygon points={pts} fill="none" stroke={ENCRE} strokeWidth={5.5} strokeLinejoin="round" />
          </>
        )}
      </svg>
      <h1 className="titre abs" style={{ left: 30, top: 31, margin: 0, fontSize: avant ? 21 : 25, lineHeight: '34px', transform: 'rotate(-2deg)', whiteSpace: 'nowrap' }}>{titre}</h1>
      <BoutonFermer label="Fermer sans garder" onClick={onFermer} />
      {urlPhoto && (
        <button type="button" aria-label="Coller un autocollant" onClick={() => setColler(true)} className="abs"
          style={{ right: 16, top: 308 - r, height: 44, padding: '0 12px 0 8px', display: 'flex', alignItems: 'center', gap: 6, background: '#fff', border: `4px solid ${ENCRE}`, boxShadow: `4px 4px 0 ${ENCRE}`, fontWeight: 600, fontSize: 16 }}>
          <svg viewBox="-55 -55 110 110" width={28} height={28} aria-hidden="true"><Autocollant nom="etoile" /></svg>
          Autocollant
        </button>
      )}

      <input className="champ abs" aria-label="Raconte en une phrase" placeholder="Raconte en une phrase" value={phrase} maxLength={160} enterKeyHint="done"
        onChange={(e) => setPhrase(e.target.value)} style={{ left: 12, top: 370 - r, width: 366, background: phrase ? '#FFE600' : '#fff' }} />

      {(Object.keys(ICONES) as (keyof typeof ICONES)[]).map((t, k) => (
        <button key={t} type="button" aria-pressed={type === t} onClick={() => choisir(t)} className="abs"
          style={{ left: 12 + k * 127, top: 432 - r, width: 112, height: 80, padding: 0, background: type === t ? '#FFE600' : '#fff', border: `4px solid ${ENCRE}`, boxShadow: type === t ? `5px 5px 0 ${ENCRE}` : 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>
          <Icone type={t} />{ICONES[t].nom}
        </button>
      ))}
      <input ref={fichier} type="file" accept="image/*" hidden onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (!f) return;
        setLecture(true);
        try {
          const blob = await preparerPhoto(f);
          const img = await createImageBitmap(blob);
          setFormePhoto(img.width / img.height);
          img.close();
          setPhoto({ blob, url: URL.createObjectURL(blob) });
          setColles([]); // les autocollants appartenaient à l'ancienne photo
          setType('photo');
          setNom(null);
          setErreur('');
        } catch { setErreur("Cette photo n'a pas pu être lue."); }
        setLecture(false);
      }} />

      {type === 'dessin' && (
        <>
          {dessins.map((k, n) => (
            <button key={k} type="button" aria-label={DESSINS[k].nom} aria-pressed={nom === k} onClick={() => setNom(k)} className="abs"
              style={{ left: 12 + n * 127, top: 522 - r, width: 112, height: 86, padding: 0, border: `${nom === k ? 7 : 4}px solid ${nom === k ? '#5B2BE0' : ENCRE}`, background: '#fff', overflow: 'hidden' }}>
              <svg viewBox="0 0 112 82" width="100%" height="100%"><Art depot={depot} type="dessin" nom={k} x={0} y={0} l={112} h={82} /></svg>
            </button>
          ))}
          <button type="button" aria-label="Voir tous les dessins" onClick={() => setPoses(true)} className="abs"
            style={{ left: 266, top: 522 - r, width: 112, height: 86, background: '#fff', border: `4px solid ${ENCRE}`, fontFamily: "'Dela Gothic One', sans-serif", fontWeight: 400, fontSize: 17, lineHeight: '22px' }}>Tout<br />voir</button>
        </>
      )}
      {type === 'autocollant' && (
        <>
          {(affiche && !AUTOCOLLANTS[affiche] ? [affiche, rangee[0]] : rangee).map((k, n) => (
            <button key={k} type="button" aria-label={AUTOCOLLANTS[k]?.nom ?? 'Image du goal'} aria-pressed={nom === k} onClick={() => setNom(k)} className="abs"
              style={{ left: 12 + n * 127, top: 522 - r, width: 112, height: 86, padding: 0, border: `${nom === k ? 7 : 4}px solid ${nom === k ? '#5B2BE0' : ENCRE}`, background: '#F3EEFF' }}>
              <svg viewBox="-66 -66 132 132" width="100%" height="100%" aria-hidden="true">{AUTOCOLLANTS[k] ? <Autocollant nom={k} /> : <ArtGoal cle={k} x={-66} y={-66} l={132} h={132} />}</svg>
            </button>
          ))}
          <button type="button" aria-label="Voir tous les autocollants" onClick={() => setPlanche(true)} className="titre abs"
            style={{ left: 266, top: 522 - r, width: 112, height: 86, background: '#fff', border: `4px solid ${ENCRE}`, fontFamily: "'Dela Gothic One', sans-serif", fontWeight: 400, fontSize: 17, lineHeight: '22px' }}>Tout<br />voir</button>
        </>
      )}
      {type === 'aucune' && affiche && (
        <button type="button" onClick={() => { setType('autocollant'); setNom(affiche); setPhoto(null); }} className="abs"
          style={{ left: 12, top: 522 - r, width: 366, height: 86, padding: '0 12px 0 0', display: 'flex', alignItems: 'center', gap: 14, background: '#fff', border: `4px solid ${ENCRE}`, fontSize: 16, textAlign: 'left' }}>
          <svg viewBox="0 0 96 78" width={96} height={78} aria-hidden="true"><ArtGoal cle={affiche} x={0} y={0} l={96} h={78} /></svg>
          Prendre l&apos;image du goal
        </button>
      )}
      {type === 'aucune' && !affiche && (
        <div className="abs" style={{ left: 0, width: 390, top: 536 - r, textAlign: 'center', fontWeight: 600, fontSize: 16, lineHeight: '25px' }}>
          Une image si tu veux.<br /><span style={{ color: '#5A5273' }}>Ta phrase suffit aussi.</span>
        </div>
      )}

      <label style={{ ...ligne, top: 620 - r }}>
        <span style={{ color: '#5A5273' }}>Date</span>
        <span>{jour === aujourdhui() ? "Aujourd'hui" : jourEnClair(jour)}{fleche}</span>
        <input type="date" aria-label="Date" value={jour} min={`${an}-01-01`} max={an === annee(aujourdhui()) ? aujourdhui() : `${an}-12-31`}
          onChange={(e) => e.target.value && setJour(e.target.value)} onClick={(e) => { try { e.currentTarget.showPicker(); } catch { /* navigateur sans sélecteur */ } }} style={cache} />
      </label>
      <button type="button" aria-label="Goal" onClick={() => setChoixGoal(true)} style={{ ...ligne, top: 668 - r, background: 'none', borderTop: 0, borderLeft: 0, borderRight: 0 }}>
        <span style={{ color: '#5A5273' }}>Goal</span>
        <span style={{ maxWidth: 280, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{goal?.titre ?? 'Aucun'}{fleche}</span>
      </button>
      {erreur && <p className="erreur abs" role="alert" style={{ left: 12, width: 366, top: 722 - r, fontSize: 13, lineHeight: '16px' }}>{erreur}</p>}
      <button className="gros abs" disabled={!phrase.trim() || envoi || lecture} style={{ left: 12, top: 760 - d }}>
        {envoi || lecture ? 'Un instant…' : avant ? 'Enregistrer' : 'Ajouter à ma BD'}
      </button>
      {poses && (
        <Planche titre="Moi en dessin" choisi={nom} onChoisir={prendreDessin} onFermer={() => setPoses(false)}
          choix={Object.entries(DESSINS).map(([cle, v]) => ({ cle, nom: v.nom, image: <Art depot={depot} type="dessin" nom={cle} x={0} y={0} l={112} h={100} /> }))} />
      )}
      {choixGoal && (
        <Planche titre="Quel goal ?" entiers choisi={goalId ?? ''} onFermer={() => setChoixGoal(false)}
          onChoisir={(id) => { setGoalId(id || null); setChoixGoal(false); }}
          choix={[
            { cle: '', nom: 'Aucun goal', vide: true, image: null },
            ...goals.map((g) => ({ cle: g.id, nom: g.titre, image: <ArtGoal cle={cleAffiche(g)} goal={g} x={0} y={0} l={112} h={100} /> })),
          ]} />
      )}
      {planche && <Autocollants choisi={nom} onChoisir={prendre} onFermer={() => setPlanche(false)} />}
    </form>
  );
}
