'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ESSAI } from '../lib/config';
import { annee, aujourdhui, mois } from '../lib/dates';
import { base, depotBase } from '../lib/depot-base';
import { depotEssai } from '../lib/depot-essai';
import { Manque, useManque } from '../lib/ecran';
import { surveiller } from '../lib/maj';
import type { Depot, Goal, Moment, Saisie } from '../lib/types';
import * as verrou from '../lib/verrou';
import AddCase from './AddCase';
import Book, { feuilles } from './Book';
import { ENCRE } from './decor';
import OpenCase from './OpenCase';
import { Connexion, Verrou } from './Porte';

const depot: Depot = ESSAI ? depotEssai : depotBase;
/** Au-delà d'une minute en arrière-plan, l'app redemande le code. */
const REVERROU = 60_000;

/** La maquette fait 390 × 844. On remplit toute la largeur, et l'écran peut descendre à 760 de haut sans marges. */
function useEcran() {
  const [e, setE] = useState({ echelle: 1, hauteur: 844 });
  useEffect(() => {
    const f = () => {
      // Le clavier du téléphone ne doit pas rétrécir l'app pendant qu'on écrit.
      if (document.activeElement?.tagName === 'INPUT') return;
      const echelle = Math.min(innerWidth / 390, innerHeight / 760);
      setE({ echelle, hauteur: Math.min(844, Math.round(innerHeight / echelle)) });
    };
    f();
    addEventListener('resize', f);
    return () => removeEventListener('resize', f);
  }, []);
  return e;
}

export default function App() {
  const { echelle, hauteur } = useEcran();
  const [session, setSession] = useState<'?' | 'non' | 'oui'>(ESSAI ? 'oui' : '?');
  const [ouvert, setOuvert] = useState(false);

  useEffect(() => {
    if (ESSAI) return;
    const { data } = base().auth.onAuthStateChange((_, s) => { setSession(s ? 'oui' : 'non'); if (!s) setOuvert(false); });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let parti = 0;
    const f = () => {
      if (document.hidden) parti = Date.now();
      // Le sélecteur de photos cache aussi l'app, d'où le délai avant de reverrouiller.
      else if (parti && Date.now() - parti > REVERROU) setOuvert(false);
    };
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, []);

  useEffect(surveiller, []);

  const oublie = async () => {
    verrou.oublier();
    // Code oublié : il faut redonner son mot de passe avant d'en choisir un autre.
    if (ESSAI) location.reload();
    else await base().auth.signOut({ scope: 'local' });
  };

  // Une fois ouverte, l'app reste en place sous le verrou : ce qu'on était en train d'écrire n'est pas perdu.
  const dejaOuvert = useRef(false);
  if (ouvert) dejaOuvert.current = true;
  if (session === 'non') dejaOuvert.current = false;

  return (
    <Manque.Provider value={844 - hauteur}>
    <div className="scene" style={{ height: hauteur, transform: `translateX(-50%) scale(${echelle})` }}>
      {session === 'non' && <Connexion />}
      {session === 'oui' && dejaOuvert.current && <div inert={!ouvert} hidden={!ouvert}><Annee /></div>}
      {session === 'oui' && !ouvert && <Verrou onOuvert={() => setOuvert(true)} onOublie={oublie} />}
    </div>
    </Manque.Provider>
  );
}

type Vue = { ecran: 'livre' } | { ecran: 'ajout' } | { ecran: 'case'; id: string } | { ecran: 'modif'; id: string } | { ecran: 'goals' } | { ecran: 'annees' };

function Annee() {
  const d = useManque();
  const jour = aujourdhui();
  const an = annee(jour);
  const [moments, setMoments] = useState<Moment[] | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [vue, setVue] = useState<Vue>({ ecran: 'livre' });
  const [page, setPage] = useState(9999); // l'app s'ouvre sur la dernière page
  const [neuve, setNeuve] = useState<string | null>(null);
  const [panne, setPanne] = useState(false);

  const charger = useCallback(() => {
    setPanne(false);
    Promise.all([depot.moments(an), depot.goals(an)]).then(([m, g]) => { setMoments(m); setGoals(g); }).catch(() => setPanne(true));
  }, [an]);
  useEffect(charger, [charger]);

  const pages = useMemo(() => feuilles(moments ?? [], mois(jour)), [moments, jour]);
  const tri = useMemo(() => pages.flatMap((p) => p.cases), [pages]);
  const versLivre = () => setVue({ ecran: 'livre' });
  const versPage = (m: Moment, liste: Moment[]) => setPage(feuilles(liste, mois(jour)).findIndex((f) => f.cases.some((c) => c.id === m.id)));

  const enregistrer = async (s: Saisie, avant?: Moment) => {
    const m = await depot.enregistrer(s, avant);
    const liste = [...(moments ?? []).filter((x) => x.id !== m.id), m];
    setMoments(liste);
    versPage(m, liste);
    if (!avant) setNeuve(m.id);
    setVue(avant ? { ecran: 'case', id: m.id } : { ecran: 'livre' });
  };

  if (!moments) {
    return (
      <div style={{ height: 844 - d, display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center', justifyContent: 'center', fontWeight: 600 }}>
        {panne ? <><p>Impossible de lire ton année. Vérifie le réseau.</p><button className="gros" onClick={charger}>Réessayer</button></> : <p>J&apos;ouvre ton livre…</p>}
      </div>
    );
  }

  const choisi = 'id' in vue ? moments.find((m) => m.id === vue.id) : undefined;
  if (vue.ecran === 'ajout') return <AddCase depot={depot} goals={goals} annee={an} onFermer={versLivre} onEnregistrer={(s) => enregistrer(s)} />;
  if (vue.ecran === 'modif' && choisi) return <AddCase depot={depot} goals={goals} annee={an} avant={choisi} onFermer={() => setVue({ ecran: 'case', id: choisi.id })} onEnregistrer={(s) => enregistrer(s, choisi)} />;
  if (vue.ecran === 'case' && choisi) {
    const k = tri.findIndex((m) => m.id === choisi.id);
    return (
      <OpenCase key={choisi.id} depot={depot} moment={choisi} avant={tri[k - 1]} apres={tri[k + 1]}
        onVoir={(id) => { const m = tri.find((x) => x.id === id)!; versPage(m, moments); setVue({ ecran: 'case', id }); }}
        onFermer={() => { versPage(choisi, moments); versLivre(); }}
        onModifier={() => setVue({ ecran: 'modif', id: choisi.id })}
        onSupprimer={async () => { await depot.supprimer(choisi); setMoments(moments.filter((m) => m.id !== choisi.id)); versLivre(); }} />
    );
  }

  const onglets = [['livre', String(an)], ['goals', 'Goals'], ['annees', 'Mes années']] as const;
  return (
    <>
      {vue.ecran === 'goals' || vue.ecran === 'annees' ? (
        <div style={{ height: 772 - d, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <h1 className="titre" style={{ margin: 0 }}>{vue.ecran === 'goals' ? 'Goals' : 'Mes années'}</h1>
          <p style={{ fontWeight: 600, color: '#5A5273' }}>Cette page arrive bientôt.</p>
        </div>
      ) : (
        <Book depot={depot} annee={an} pages={pages} page={page} onPage={setPage} neuve={neuve}
          onAjouter={() => { setNeuve(null); setVue({ ecran: 'ajout' }); }}
          onOuvrir={(id) => { setNeuve(null); setVue({ ecran: 'case', id }); }} />
      )}
      <nav aria-label="Menu" style={{ height: 72, borderTop: `5px solid ${ENCRE}`, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', background: '#fff' }}>
        {onglets.map(([e, nom], k) => {
          const actif = vue.ecran === e;
          return (
            <button key={e} className="titre" aria-current={actif ? 'page' : undefined} onClick={() => setVue({ ecran: e })}
              style={{ fontFamily: "'Dela Gothic One', sans-serif", fontWeight: 400, fontSize: 16, border: 0, borderLeft: k ? `3px solid ${ENCRE}` : 0, background: actif ? '#FFE600' : '#fff' }}>{nom}</button>
          );
        })}
      </nav>
    </>
  );
}
