'use client';
import { useEffect, useState } from 'react';
import livre from '../art/entree';
import { base } from '../lib/depot-base';
import { useManque } from '../lib/ecran';
import * as verrou from '../lib/verrou';
import { ENCRE, Rayons } from './decor';

/** Sur un écran plus court, tout l'écran d'entrée remonte un peu. */
const usePlein = () => ({ position: 'relative', height: 844, marginTop: -Math.min(useManque(), 26) } as const);

function Titre({ texte }: { texte: string }) {
  // L'étiquette jaune s'adapte à la longueur du titre.
  return (
    <h1 className="titre abs" style={{ left: 15, top: 30, margin: 0, height: 48, padding: '0 16px', display: 'flex', alignItems: 'center', fontSize: 25, whiteSpace: 'nowrap', background: '#FFE600', border: `4.5px solid ${ENCRE}`, boxShadow: `6px 6px 0 ${ENCRE}`, transform: 'rotate(-2deg)' }}>{texte}</h1>
  );
}

/** Rayons violets en haut, coupés en biais à la hauteur « bas ». */
function Fond({ bas, cy, children }: { bas: number; cy: number; children?: React.ReactNode }) {
  return (
    <svg viewBox="0 0 390 844" width={390} height={844} aria-hidden="true" style={{ position: 'absolute' }}>
      <Rayons h={844} cy={cy} />
      <path d={`M0 ${bas + 34}L390 ${bas}V844H0Z`} fill="#fff" />
      <path d={`M0 ${bas + 34}L390 ${bas}`} stroke={ENCRE} strokeWidth={5} />
      {children}
    </svg>
  );
}

function Cadenas({ x, y, s, ouvert, children }: { x: number; y: number; s: number; ouvert?: boolean; children: React.ReactNode }) {
  const anse = ouvert ? 'M-34-6V-58A34 34 0 0 1 34-58V-44' : 'M-34-6V-38A34 34 0 0 1 34-38V-6';
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={anse} fill="none" stroke={ENCRE} strokeWidth={27} strokeLinecap="round" />
      <path d={anse} fill="none" stroke="#DCD3F5" strokeWidth={15} strokeLinecap="round" />
      <path d={ouvert ? 'M-27-60A27 27 0 0 1 -4-84' : 'M-27-40A27 27 0 0 1 -4-64'} fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" />
      <rect x={-51} y={-7} width={116} height={92} rx={9} fill={ENCRE} />
      <rect x={-58} y={-14} width={116} height={92} rx={9} fill="#FFE600" stroke={ENCRE} strokeWidth={6} />
      <path d="M-47-3H47" stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.8} />
      {children}
    </g>
  );
}
const Serrure = () => <path d="M0 12A13 13 0 0 1 8 35L13 58H-13L-8 35A13 13 0 0 1 0 12Z" fill={ENCRE} />;

/** Connexion à la base, avec le même compte que Mon budget. */
export function Connexion() {
  const [mail, setMail] = useState('');
  const [passe, setPasse] = useState('');
  const [etat, setEtat] = useState<'' | 'envoi' | 'erreur'>('');
  const plein = usePlein();
  return (
    <div style={plein}>
      <svg viewBox="0 0 390 844" width={390} height={844} role="img" aria-label="My Years, ton livre fermé" style={{ position: 'absolute' }} dangerouslySetInnerHTML={{ __html: livre }} />
      <form onSubmit={async (e) => {
        e.preventDefault();
        setEtat('envoi');
        const { error } = await base().auth.signInWithPassword({ email: mail.trim(), password: passe });
        setEtat(error ? 'erreur' : '');
      }}>
        <input className="champ abs" style={{ left: 12, width: 366, height: 56, top: 526 }} type="email" autoComplete="username" placeholder="Ton e-mail" aria-label="Ton e-mail" required value={mail} onChange={(e) => setMail(e.target.value)} />
        <input className="champ abs" style={{ left: 12, width: 366, height: 56, top: 594 }} type="password" autoComplete="current-password" placeholder="Ton mot de passe" aria-label="Ton mot de passe" required value={passe} onChange={(e) => setPasse(e.target.value)} />
        <button className="gros abs" style={{ left: 12, top: 672 }} disabled={etat === 'envoi'}>{etat === 'envoi' ? 'Un instant…' : 'Ouvrir mon livre'}</button>
        <p className="abs" style={{ left: 12, width: 366, top: 748, margin: 0, textAlign: 'center', color: '#5A5273', fontWeight: 600, fontSize: 15 }}>Le même compte que Mon budget</p>
        {etat === 'erreur' && <p className="erreur abs" role="alert" style={{ left: 12, width: 366, top: 780 }}>Connexion refusée. Vérifie l&apos;e-mail, le mot de passe et le réseau.</p>}
      </form>
    </div>
  );
}

function Pave({ onChiffre, onEfface, onEmpreinte }: { onChiffre: (c: string) => void; onEfface: () => void; onEmpreinte?: () => void }) {
  useEffect(() => {
    const clavier = (e: KeyboardEvent) => { if (/^\d$/.test(e.key)) onChiffre(e.key); else if (e.key === 'Backspace') onEfface(); };
    addEventListener('keydown', clavier);
    return () => removeEventListener('keydown', clavier);
  });
  const touche = (k: number, fond = '#fff') => ({ left: 12 + (k % 3) * 127, top: 428 + Math.floor(k / 3) * 78, width: 112, height: 62, padding: 0, background: fond, border: `4.5px solid ${ENCRE}` });
  const chiffre = (c: string, k: number) => (
    <button key={c} className="titre abs" onClick={() => onChiffre(c)}
      style={{ ...touche(k), fontFamily: "'Dela Gothic One', sans-serif", fontWeight: 400, fontSize: 27, boxShadow: `5px 5px 0 ${ENCRE}` }}>{c}</button>
  );
  return (
    <>
      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(chiffre)}
      {onEmpreinte && (
        <button className="abs" aria-label="Ouvrir avec ton visage ou ton empreinte" onClick={onEmpreinte} style={{ ...touche(9, '#F3EEFF'), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg viewBox="-24 -24 48 48" width={48} height={48} aria-hidden="true" fill="none" stroke="#5B2BE0" strokeLinecap="round" strokeLinejoin="round">
            <path d="M-20-10V-20H-10M10-20H20V-10M20 10V20H10M-10 20H-20V10" strokeWidth={5} />
            <path d="M-8-7V-3M8-7V-3M0-6V3H-3M-8 9Q0 15 8 9" strokeWidth={4} />
          </svg>
        </button>
      )}
      {chiffre('0', 10)}
      <button className="abs" aria-label="Effacer" onClick={onEfface} style={{ ...touche(11, '#F3EEFF'), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg viewBox="290 677 58 40" width={58} height={40} aria-hidden="true">
          <path d="M308 677H344V709H308L294 693Z" transform="translate(0 0)" fill="#fff" stroke={ENCRE} strokeWidth={4.5} strokeLinejoin="round" />
          <path d="M316 686L330 700M330 686L316 700" stroke={ENCRE} strokeWidth={4.5} strokeLinecap="round" />
        </svg>
      </button>
    </>
  );
}

/** Premier passage : choisir un code. Ensuite : le taper pour ouvrir. */
export function Verrou({ onOuvert, onOublie }: { onOuvert: () => void; onOublie: () => void }) {
  const [nouveau] = useState(() => !verrou.aUnCode());
  const [code, setCode] = useState('');
  const [premier, setPremier] = useState('');
  const [message, setMessage] = useState('');
  const [proposer, setProposer] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const [essais, setEssais] = useState(0);
  const plein = usePlein();
  const bas = Math.max(0, useManque() - 40);

  const empreinte = () => verrou.ouvrirParEmpreinte().then((ok) => ok && onOuvert()).catch(() => {});
  useEffect(() => { if (!nouveau && verrou.aEmpreinte()) empreinte(); /* eslint-disable-next-line */ }, []);

  const chiffre = async (c: string) => {
    if (occupe || code.length >= 4) return;
    const suite = code + c;
    setCode(suite);
    if (suite.length < 4) return;
    setOccupe(true);
    if (!nouveau) {
      if (await verrou.bonCode(suite)) return onOuvert();
      // Chaque erreur fait attendre un peu plus.
      await new Promise((r) => setTimeout(r, Math.min(10_000, 500 * 2 ** essais)));
      setEssais(essais + 1);
      setMessage('Ce n’est pas le bon code.');
    } else if (!premier) {
      setPremier(suite);
      setMessage('');
    } else if (premier === suite) {
      await verrou.choisirCode(suite);
      if (await verrou.empreintePossible().catch(() => false)) setProposer(true);
      else return onOuvert();
    } else {
      setPremier('');
      setMessage('Les deux codes sont différents. On recommence.');
    }
    setCode('');
    setOccupe(false);
  };

  if (proposer) {
    return (
      <div style={plein}>
        <Fond bas={430} cy={230}><Cadenas x={195} y={270} s={1.6} ouvert><Serrure /></Cadenas></Fond>
        <Titre texte="Plus vite ?" />
        <div className="abs" style={{ left: 0, width: 390, top: 508, textAlign: 'center' }}>
          <p className="titre" style={{ margin: 0, fontSize: 22, lineHeight: '30px' }}>Ouvrir sans taper<br />ton code ?</p>
          <p style={{ margin: '8px 0 0', fontWeight: 600, fontSize: 16, color: '#5A5273' }}>Avec ton visage ou ton empreinte.</p>
        </div>
        <button className="gros abs" style={{ left: 12, top: 630 }} onClick={() => verrou.activerEmpreinte().then(onOuvert).catch(() => setMessage('Ça n’a pas marché. Tu peux continuer avec le code.'))}>Oui, l&apos;activer</button>
        <button className="gros blanc abs" style={{ left: 12, top: 710 }} onClick={onOuvert}>Garder seulement le code</button>
        {message && <p className="erreur abs" role="alert" style={{ left: 12, width: 366, top: 784 }}>{message}</p>}
      </div>
    );
  }
  return (
    <div style={plein}>
      <Fond bas={372} cy={190}>
        <Cadenas x={195} y={222} s={1.5}>
          {[0, 1, 2, 3].map((k) => (
            <g key={k}>
              <rect x={-46 + k * 24} y={14} width={20} height={38} rx={3} fill="#fff" stroke={ENCRE} strokeWidth={4} />
              {k < code.length && <path transform={`translate(${-36 + k * 24} 33.5)`} d="M0-8.500L2.4-3.200 8.1-2.600 3.8 1.2 5 6.900 0 4-5 6.9-3.8 1.2-8.1-2.6-2.4-3.2Z" fill="#5B2BE0" />}
            </g>
          ))}
        </Cadenas>
      </Fond>
      <Titre texte={nouveau ? (premier ? 'Encore une fois' : 'Choisis un code') : 'Ton code'} />
      <span className="abs" role="status" style={{ left: -999 }}>{code.length} chiffres sur 4</span>
      <Pave onChiffre={chiffre} onEfface={() => !occupe && setCode(code.slice(0, -1))} onEmpreinte={!nouveau && verrou.aEmpreinte() ? empreinte : undefined} />
      <p className="erreur abs" role="alert" style={{ left: 12, width: 366, top: 740 - bas, fontSize: 14 }}>{message}</p>
      {!nouveau && <button className="lien abs" style={{ left: 12, width: 366, top: 764 - bas, color: '#5B2BE0' }} onClick={onOublie}>J&apos;ai oublié mon code</button>}
    </div>
  );
}
