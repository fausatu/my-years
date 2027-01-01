'use client';
import { useEffect, useState } from 'react';
import { base } from '../lib/depot-base';
import * as verrou from '../lib/verrou';
import { ENCRE, Rayons } from './decor';

function Fond({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <div style={{ position: 'relative', height: 844 }}>
      <svg viewBox="0 0 390 844" width={390} height={844} aria-hidden="true" style={{ position: 'absolute' }}>
        <clipPath id="pe"><path d="M0 0H390V230L0 270Z" /></clipPath>
        <g clipPath="url(#pe)"><Rayons h={280} cy={110} /></g>
        <path d="M0 270L390 230" stroke={ENCRE} strokeWidth={5} />
      </svg>
      <h1 className="titre abs" style={{ left: 30, top: 90, margin: 0, fontSize: 30, padding: '6px 16px', background: '#FFE600', border: `4.5px solid ${ENCRE}`, boxShadow: `6px 6px 0 ${ENCRE}`, transform: 'rotate(-2.5deg)' }}>{titre}</h1>
      <div className="abs" style={{ left: 15, width: 360, top: 300, display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>{children}</div>
    </div>
  );
}

/** Connexion à la base, avec le même compte que Mon budget. */
export function Connexion() {
  const [mail, setMail] = useState('');
  const [passe, setPasse] = useState('');
  const [etat, setEtat] = useState<'' | 'envoi' | 'erreur'>('');
  return (
    <Fond titre="My Years">
      <form style={{ display: 'contents' }} onSubmit={async (e) => {
        e.preventDefault();
        setEtat('envoi');
        const { error } = await base().auth.signInWithPassword({ email: mail.trim(), password: passe });
        setEtat(error ? 'erreur' : '');
      }}>
        <input className="champ" type="email" autoComplete="username" placeholder="Ton e-mail" aria-label="Ton e-mail" required value={mail} onChange={(e) => setMail(e.target.value)} />
        <input className="champ" type="password" autoComplete="current-password" placeholder="Ton mot de passe" aria-label="Ton mot de passe" required value={passe} onChange={(e) => setPasse(e.target.value)} />
        <button className="gros" disabled={etat === 'envoi'}>{etat === 'envoi' ? 'Un instant…' : 'Entrer'}</button>
        {etat === 'erreur' && <p className="erreur" role="alert">Connexion refusée. Vérifie l&apos;e-mail, le mot de passe et le réseau.</p>}
        <p style={{ color: '#5A5273', fontSize: 14, textAlign: 'center' }}>Le même compte que Mon budget.</p>
      </form>
    </Fond>
  );
}

function Pave({ onChiffre, onEfface, n }: { onChiffre: (c: string) => void; onEfface: () => void; n: number }) {
  const touche = { width: 88, height: 62, fontSize: 24, background: '#fff', border: `4px solid ${ENCRE}` };
  useEffect(() => {
    const clavier = (e: KeyboardEvent) => { if (/^\d$/.test(e.key)) onChiffre(e.key); else if (e.key === 'Backspace') onEfface(); };
    addEventListener('keydown', clavier);
    return () => removeEventListener('keydown', clavier);
  });
  return (
    <>
      <div aria-label={`${n} chiffres sur 4`} style={{ display: 'flex', gap: 16, height: 22 }}>
        {[0, 1, 2, 3].map((k) => <span key={k} style={{ width: 22, height: 22, borderRadius: 11, border: `4px solid ${ENCRE}`, background: k < n ? '#5B2BE0' : '#fff' }} />)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 88px)', gap: 12 }}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((c) => <button key={c} style={touche} onClick={() => onChiffre(c)}>{c}</button>)}
        <span />
        <button style={touche} onClick={() => onChiffre('0')}>0</button>
        <button style={{ ...touche, fontSize: 14 }} onClick={onEfface}>Effacer</button>
      </div>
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
      <Fond titre="Plus vite ?">
        <p style={{ textAlign: 'center', fontWeight: 600 }}>Ouvrir avec ton empreinte ou ton visage.<br />Le code marche toujours.</p>
        <button className="gros" onClick={() => verrou.activerEmpreinte().then(onOuvert).catch(() => setMessage('Ça n’a pas marché. Tu peux continuer avec le code.'))}>Oui, l&apos;activer</button>
        <button className="gros blanc" onClick={onOuvert}>Seulement le code</button>
        {message && <p className="erreur">{message}</p>}
      </Fond>
    );
  }
  return (
    <Fond titre={nouveau ? (premier ? 'Encore une fois' : 'Choisis un code') : 'My Years'}>
      <Pave n={code.length} onChiffre={chiffre} onEfface={() => !occupe && setCode(code.slice(0, -1))} />
      <p className="erreur" role="alert" style={{ minHeight: 20 }}>{message}</p>
      {!nouveau && (
        <div style={{ display: 'flex', gap: 10, marginTop: -8 }}>
          {verrou.aEmpreinte() && <button className="lien" onClick={empreinte}>Empreinte</button>}
          <button className="lien" onClick={onOublie}>J&apos;ai oublié mon code</button>
        </div>
      )}
    </Fond>
  );
}
