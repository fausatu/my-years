'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ESSAI } from '../lib/config';
import { annee, aujourdhui, mois } from '../lib/dates';
import { base, depotBase } from '../lib/depot-base';
import { depotEssai } from '../lib/depot-essai';
import { Manque, useManque } from '../lib/ecran';
import { surveiller } from '../lib/maj';
import type { Depot, Goal, Moment, Saisie, SaisieGoal, Annee as Infos } from '../lib/types';
import { styles } from '../lib/etiquette';
import * as verrou from '../lib/verrou';
import AddCase from './AddCase';
import { ajouterPerso } from './Art';
import Book, { feuilles } from './Book';
import { ENCRE } from './decor';
import DetailGoal from './goals/DetailGoal';
import FormGoal from './goals/FormGoal';
import MaPhrase from './MaPhrase';
import Mur from './goals/Mur';
import MesAnnees from './MesAnnees';
import Fin from './fin/Fin';
import Rappel from './Rappel';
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

// « retour » garde le goal d'où l'on vient, pour y revenir après avoir ajouté ou regardé une case.
type Vue =
  | { ecran: 'livre' } | { ecran: 'ajout'; goal?: string; phrase?: string }
  | { ecran: 'case'; id: string; retour?: string } | { ecran: 'modif'; id: string; retour?: string } | { ecran: 'phrase'; id: string; retour?: string }
  | { ecran: 'goals' } | { ecran: 'goal'; id: string } | { ecran: 'goalForm'; id?: string }
  | { ecran: 'annees' } | { ecran: 'fin' } | { ecran: 'rappel' };

function Annee() {
  const d = useManque();
  const jour = aujourdhui();
  const [an, setAn] = useState(annee(jour)); // le livre choisi, celui de l'année en cours à l'ouverture
  const [charge, setCharge] = useState(0); // l'année dont les cases sont en mémoire
  const [annees, setAnnees] = useState<number[]>([annee(jour)]);
  const [moments, setMoments] = useState<Moment[] | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [vue, setVue] = useState<Vue>({ ecran: 'livre' });
  const [page, setPage] = useState(9999); // l'app s'ouvre sur la dernière page
  const [neuve, setNeuve] = useState<string | null>(null);
  const [panne, setPanne] = useState(false);
  const [infos, setInfos] = useState<Infos>({ filRouge: null, enveloppe: null });

  // Le 31 décembre (et tant que ce n'est pas vu, début janvier), le tome fini se présente tout seul.
  const auj = aujourdhui();
  const finie = (x: number) => auj >= `${x}-12-31`;
  useEffect(() => {
    const y = annee(auj);
    const cible = auj.slice(5) === '12-31' ? y : auj.slice(5, 7) === '01' ? y - 1 : 0;
    if (cible < 2027 || localStorage.getItem(`my-years-fin-${cible}`)) return;
    depot.moments(cible).then((m) => { if (m.length) { setAn(cible); setVue({ ecran: 'fin' }); } }).catch(() => {});
  }, [auj]);
  const fermerFin = () => { localStorage.setItem(`my-years-fin-${an}`, 'vu'); setVue({ ecran: 'annees' }); };
  const emmener = async (choisis: { goal: Goal; deja: number }[]) => {
    const deja = new Set((await depot.goals(an + 1)).map((g) => g.titre));
    for (const { goal, deja: faits } of choisis) {
      if (deja.has(goal.titre)) continue;
      const { titre, rythme, discret, affiche, etapes } = goal;
      await depot.enregistrerGoal({ annee: an + 1, titre, rythme, discret, affiche, etapes, deja: faits });
    }
    localStorage.setItem(`my-years-fin-${an}`, 'vu');
    setAnnees((a) => [...new Set([...a, an + 1])].sort());
    setAn(an + 1);
    setVue({ ecran: 'goals' });
  };

  const charger = useCallback(() => {
    setPanne(false);
    // Sans les autocollants personnels (hors connexion), le livre s'ouvre quand même.
    Promise.all([depot.moments(an), depot.goals(an), depot.infos(an), depot.perso().then(ajouterPerso).catch(() => {})]).then(([m, g, i]) => { setMoments(m); setGoals(g); setInfos(i); setCharge(an); setPage(9999); }).catch(() => setPanne(true));
  }, [an]);
  useEffect(charger, [charger]);
  useEffect(() => {
    depot.annees().then((a) => setAnnees([...new Set([...a, annee(jour), ...(jour.slice(5) === '12-31' ? [annee(jour) + 1] : [])])].sort())).catch(() => {});
  }, [jour, vue.ecran]);

  // Un livre fini s'arrête à décembre, celui de l'année en cours au mois d'aujourd'hui.
  const moisFin = an < annee(jour) ? 11 : an > annee(jour) ? 0 : mois(jour);
  const pages = useMemo(() => feuilles(moments ?? [], moisFin), [moments, moisFin]);
  const tri = useMemo(() => pages.flatMap((p) => p.cases), [pages]);
  const versLivre = () => setVue({ ecran: 'livre' });
  const versPage = (m: Moment, liste: Moment[]) => setPage(feuilles(liste, moisFin).findIndex((f) => f.cases.some((c) => c.id === m.id)));

  const enregistrer = async (s: Saisie, avant?: Moment) => {
    const m = await depot.enregistrer(s, avant);
    const liste = [...(moments ?? []).filter((x) => x.id !== m.id), m];
    setMoments(liste);
    versPage(m, liste);
    if (!avant) setNeuve(m.id);
    if (vue.ecran === 'ajout' && vue.goal) setVue({ ecran: 'goal', id: vue.goal });
    else if (vue.ecran === 'modif') setVue({ ecran: 'case', id: m.id, retour: vue.retour });
    else setVue({ ecran: 'livre' });
  };

  const enregistrerGoal = async (g: SaisieGoal, avant?: Goal) => {
    const neuf = await depot.enregistrerGoal(g, avant);
    setGoals(avant ? goals.map((x) => (x.id === avant.id ? neuf : x)) : [...goals, neuf]);
    setVue(avant ? { ecran: 'goal', id: neuf.id } : { ecran: 'goals' });
  };

  if (!moments) {
    return (
      <div style={{ height: 844 - d, display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center', justifyContent: 'center', fontWeight: 600 }}>
        {panne ? <><p>Impossible de lire ton année. Vérifie le réseau.</p><button className="gros" onClick={charger}>Réessayer</button></> : <p>J&apos;ouvre ton livre…</p>}
      </div>
    );
  }

  if (vue.ecran === 'fin') {
    if (charge !== an) return <div style={{ height: 844 - d, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600 }}><p>J&apos;ouvre ton livre…</p></div>;
    return <Fin depot={depot} annee={an} moments={moments} goals={goals} enveloppe={infos.enveloppe} onFermer={fermerFin} onEmmener={emmener} />;
  }

  if (vue.ecran === 'rappel') return <Rappel onFermer={() => setVue({ ecran: 'annees' })} />;

  const choisi = vue.ecran === 'case' || vue.ecran === 'modif' || vue.ecran === 'phrase' ? moments.find((m) => m.id === vue.id) : undefined;
  if (vue.ecran === 'ajout') {
    const depuis = vue.goal;
    return <AddCase depot={depot} goals={goals} annee={an} goalDepart={depuis} phraseDepart={vue.phrase}
      onFermer={depuis ? () => setVue({ ecran: 'goal', id: depuis }) : versLivre} onEnregistrer={(s) => enregistrer(s)} />;
  }
  if (vue.ecran === 'modif' && choisi) return <AddCase depot={depot} goals={goals} annee={an} avant={choisi} onFermer={() => setVue({ ecran: 'case', id: choisi.id, retour: vue.retour })} onEnregistrer={(s) => enregistrer(s, choisi)} />;
  if (vue.ecran === 'phrase' && choisi) {
    const revenir = () => setVue({ ecran: 'case', id: choisi.id, retour: vue.retour });
    return <MaPhrase depot={depot} moment={choisi} style={styles(tri).get(choisi.id)!} onFermer={revenir}
      onGarder={async (forme, couleur) => {
        const m = await depot.habiller(choisi, forme, couleur);
        setMoments(moments.map((x) => (x.id === m.id ? m : x)));
        revenir();
      }} />;
  }
  if (vue.ecran === 'case' && choisi) {
    const retour = vue.retour;
    const liste = retour ? tri.filter((m) => m.goalId === retour) : tri;
    const k = liste.findIndex((m) => m.id === choisi.id);
    const fermer = () => {
      if (retour) setVue({ ecran: 'goal', id: retour });
      else { versPage(choisi, moments); versLivre(); }
    };
    return (
      <OpenCase key={choisi.id} depot={depot} moment={choisi} style={styles(tri).get(choisi.id)!}
        onPhrase={() => setVue({ ecran: 'phrase', id: choisi.id, retour })} avant={liste[k - 1]} apres={liste[k + 1]}
        onVoir={(id) => { const m = tri.find((x) => x.id === id)!; versPage(m, moments); setVue({ ecran: 'case', id, retour }); }}
        onFermer={fermer}
        onModifier={() => setVue({ ecran: 'modif', id: choisi.id, retour })}
        onSupprimer={async () => { await depot.supprimer(choisi); setMoments(moments.filter((m) => m.id !== choisi.id)); if (retour) setVue({ ecran: 'goal', id: retour }); else versLivre(); }} />
    );
  }
  if (vue.ecran === 'goalForm') {
    const avant = goals.find((g) => g.id === vue.id);
    return <FormGoal annee={an} avant={avant} onFermer={() => setVue(avant ? { ecran: 'goal', id: avant.id } : { ecran: 'goals' })} onEnregistrer={(g) => enregistrerGoal(g, avant)} />;
  }
  if (vue.ecran === 'goal') {
    const goal = goals.find((g) => g.id === vue.id);
    if (goal) {
      return (
        <DetailGoal key={goal.id} depot={depot} goal={goal} cases={moments.filter((m) => m.goalId === goal.id)}
          onFermer={() => setVue({ ecran: 'goals' })}
          onOuvrirCase={(id) => setVue({ ecran: 'case', id, retour: goal.id })}
          onSuivre={(phrase) => setVue({ ecran: 'ajout', goal: goal.id, phrase })}
          onModifier={() => setVue({ ecran: 'goalForm', id: goal.id })}
          onRetirer={async () => { await depot.retirerGoal(goal); setGoals(goals.filter((g) => g.id !== goal.id)); setVue({ ecran: 'goals' }); }} />
      );
    }
  }

  const onglets = [['livre', String(an)], ['goals', 'Goals'], ['annees', 'Mes années']] as const;
  return (
    <>
      {vue.ecran === 'goals' ? (
        <Mur annee={an} goals={goals} moments={moments} filRouge={infos.filRouge}
          onOuvrir={(id) => setVue({ ecran: 'goal', id })} onAjouter={() => setVue({ ecran: 'goalForm' })} />
      ) : vue.ecran === 'annees' ? (
        <MesAnnees annees={annees} choisie={an} onChoisir={setAn} onOuvrir={(x) => { setAn(x); versLivre(); }}
          onRappel={() => setVue({ ecran: 'rappel' })}
          onBoucle={finie(an) && charge === an && moments.length ? () => setVue({ ecran: 'fin' }) : undefined} />
      ) : charge !== an ? (
        <div style={{ height: 772 - d, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600 }}>{panne ? <button className="gros" onClick={charger}>Réessayer</button> : <p>J&apos;ouvre ton livre…</p>}</div>
      ) : (
        <Book key={an} depot={depot} annee={an} pages={pages} page={page} onPage={setPage} neuve={neuve}
          onAjouter={() => { setNeuve(null); setVue({ ecran: 'ajout' }); }}
          onOuvrir={(id) => { setNeuve(null); setVue({ ecran: 'case', id }); }} />
      )}
      <nav aria-label="Menu" style={{ height: 72, borderTop: `5px solid ${ENCRE}`, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', background: '#fff' }}>
        {onglets.map(([e, nom], k) => {
          const actif = vue.ecran === e || (e === 'livre' && !['goals', 'annees', 'goal'].includes(vue.ecran));
          return (
            <button key={e} className="titre" aria-current={actif ? 'page' : undefined} onClick={() => setVue({ ecran: e })}
              style={{ fontFamily: "'Dela Gothic One', sans-serif", fontWeight: 400, fontSize: 16, border: 0, borderLeft: k ? `3px solid ${ENCRE}` : 0, background: actif ? '#FFE600' : '#fff' }}>{nom}</button>
          );
        })}
      </nav>
    </>
  );
}
