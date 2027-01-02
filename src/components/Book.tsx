'use client';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { MOIS, mois } from '../lib/dates';
import { useManque } from '../lib/ecran';
import { disposer, enRangees, tient, type Pt } from '../lib/cases';
import { mesurer, styles, type Style } from '../lib/etiquette';
import TexteCase from './Etiquette';
import { useFormes } from '../lib/formes';
import type { Depot, Moment } from '../lib/types';
import { Art } from './Art';
import { Chevron, ENCRE, Etiquette, Rayons, Silhouette } from './decor';
import PhraseSeule from './PhraseSeule';

const L = 362, H = 662;
/** Un dessin ou un autocollant remplit toute sa case ; une photo reste entière sur son fond. */
const pleine = (m: Moment) => m.imageType === 'dessin' || m.imageType === 'autocollant';

export type Feuille = { mois: number; cases: Moment[]; suite: boolean; no: number; total: number; rang: number };

/** Trois moments par page. Les mois sans rien sont sautés, sauf le mois en cours qui porte « À suivre ». */
export function feuilles(moments: Moment[], moisEnCours: number): Feuille[] {
  const tri = [...moments].sort((a, b) => a.jour.localeCompare(b.jour) || a.creeLe.localeCompare(b.creeLe));
  const dernier = Math.max(moisEnCours, ...tri.map((m) => mois(m.jour)));
  const out: Feuille[] = [];
  let rang = 0; // place du moment dans l'année, pour alterner les décors
  for (let m = 0; m <= dernier; m++) {
    const duMois = tri.filter((x) => mois(x.jour) === m);
    const paquets: Moment[][] = [];
    for (const x of duMois) {
      const p = paquets[paquets.length - 1];
      if (p && tient([...p, x].map(pleine))) p.push(x);
      else paquets.push([x]);
    }
    // « À suivre » a besoin de sa place sur la dernière page.
    const fin = paquets[paquets.length - 1];
    if (m === dernier && (!fin || !tient([...fin.map(pleine), false]))) paquets.push([]);
    paquets.forEach((cases, i) => {
      out.push({ mois: m, cases, suite: m === dernier && i === paquets.length - 1, no: i + 1, total: paquets.length, rang });
      rang += cases.length;
    });
  }
  return out;
}

const boite = (q: Pt) => {
  const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, l: Math.max(...xs) - x, h: Math.max(...ys) - y };
};
/** La phrase est à cheval sur le bord du bas : seules les très longues prennent de la place à la photo. */
const reserve = (hauteur: number) => Math.max(0, hauteur - 56);
/** Le plus grand rectangle droit dans la case (dont les bords sont en biais), avec une petite marge. */
const zonePhoto = (q: Pt, phrase: number) => {
  const x = Math.max(q[0][0], q[3][0]) + 7;
  const y = Math.max(q[0][1], q[1][1]) + 7;
  const l = Math.min(q[1][0], q[2][0]) - 7 - x;
  const h = Math.min(q[2][1], q[3][1]) - 7 - reserve(phrase) - y;
  return { x, y, l, h };
};
const points = (q: Pt) => q.map((p) => p.join(',')).join(' ');

/** La place de la phrase en bas d'une case. */
function legende(moment: Moment, q: Pt, style: Style) {
  if (moment.imageType === 'aucune') return null;
  return mesurer(moment.phrase, style.forme, Math.min(q[2][0] - q[3][0], boite(q).l) - (pleine(moment) ? 40 : 20));
}

function Case({ depot, moment, q, id, rang, neuve, style }: { depot: Depot; moment: Moment; q: Pt; id: string; rang: number; neuve: boolean; style: Style }) {
  const b = boite(q);
  const sans = moment.imageType === 'aucune';
  const hc = legende(moment, q, style)?.h ?? 0;
  return (
    <g role="button" tabIndex={0} aria-label={`Revoir le moment, ${moment.phrase}`} data-moment={moment.id}>
      {neuve && <polygon points={points(q)} fill="#FFE600" stroke="#FFE600" strokeWidth={17} strokeLinejoin="round" />}
      <clipPath id={id}><polygon points={points(q)} /></clipPath>
      <g clipPath={`url(#${id})`}>
        {sans
          ? <PhraseSeule phrase={moment.phrase} b={b} decor={rang % 3} />
          : pleine(moment)
            ? <Art depot={depot} type={moment.imageType} nom={moment.imageRef} colles={moment.colles} {...b} plein />
            : <Art depot={depot} type={moment.imageType} nom={moment.imageRef} colles={moment.colles} {...b} zone={zonePhoto(q, hc)} fond={style.fond} />}
      </g>
      <polygon points={points(q)} fill="transparent" stroke={ENCRE} strokeWidth={5.5} strokeLinejoin="round" />
    </g>
  );
}

/** La phrase, posée par-dessus les cases. Sur une case pleine, elle est à cheval sur le bord du bas. */
function Legende({ moment, q, style }: { moment: Moment; q: Pt; style: Style }) {
  const m = legende(moment, q, style);
  if (!m) return null;
  const bas = Math.min(q[2][1], q[3][1]);
  const y = pleine(moment)
    ? Math.min((q[2][1] + q[3][1]) / 2 - m.h / 2, 630 - m.h)
    : Math.min(Math.max(bas - m.h / 2, bas - 29 - reserve(m.h)), 634 - m.h);
  return <g data-moment={moment.id}><TexteCase m={m} style={style} x={(q[3][0] + q[2][0] - m.l) / 2 - 2} y={y} /></g>;
}

function ASuivre({ q }: { q: Pt }) {
  const x0 = Math.max(q[0][0], q[3][0]), y0 = Math.max(q[0][1], q[1][1]);
  const l = Math.min(q[1][0], q[2][0]) - x0, h = Math.min(q[2][1], q[3][1]) - y0;
  const etroit = l < 200;
  const bas = h < 200; // case basse : tout est resserré
  return (
    <g role="button" tabIndex={0} aria-label="Raconter un moment" data-suivre="1">
      <rect x={x0} y={y0} width={l} height={h} fill="#F3EEFF" stroke="#5B2BE0" strokeWidth={5} strokeDasharray="14 10" />
      {!etroit && h > 220 && <Silhouette transform={`translate(${x0 - 54} ${y0 + h - 154})`} />}
      <rect x={x0 + 24} y={y0 + (bas ? 19 : 32)} width={46} height={46} fill={ENCRE} />
      <rect x={x0 + 19} y={y0 + (bas ? 14 : 27)} width={46} height={46} fill="#5B2BE0" stroke={ENCRE} strokeWidth={4.5} />
      <path d={`M${x0 + 42} ${y0 + (bas ? 25 : 38)}v24M${x0 + 30} ${y0 + (bas ? 37 : 50)}h24`} stroke="#fff" strokeWidth={6} strokeLinecap="round" />
      <text className="titre" x={x0 + 18} y={y0 + (bas ? 96 : 112)} fontSize={l < 150 ? 20 : etroit ? 23 : 26} fill={ENCRE}>À suivre</text>
      {(etroit ? ['Raconte', 'un moment'] : ['Raconte un moment']).map((t, i) => <text key={t} x={x0 + 18} y={y0 + (bas ? 120 : 138) + i * 20} fontSize={l < 150 ? 14 : 16} fill={ENCRE}>{t}</text>)}
    </g>
  );
}

function Page({ depot, f, j, neuve, habits }: { depot: Depot; f: Feuille; j: number; neuve: string | null; habits: Map<string, Style> }) {
  const nom = `${MOIS[f.mois]}, page ${f.no}${f.total > 1 && !f.cases.length ? '' : f.total > 1 ? ` sur ${f.total}` : ''}`;
  const n = f.cases.length;
  const photos = useFormes(depot, f.cases);
  // « À suivre » est une case comme les autres, qui s'adapte à la place qui reste.
  const place = (i: number, q: Pt) => (f.cases[i] ? reserve(legende(f.cases[i], q, habits.get(f.cases[i].id)!)?.h ?? 0) + 2 : 0);
  const pleines = f.cases.map(pleine);
  if (f.suite && n && n < 3) pleines.push(false);
  const formes = pleines.includes(true) ? enRangees(pleines, photos.map((x, i) => (pleines[i] ? null : x)))
    : f.suite && n ? disposer([...photos, null], place) : disposer(photos, place);
  const coin = !f.suite;
  return (
    <svg viewBox={`0 0 ${L} ${H}`} width={L} height={H} role="group" aria-label={nom}>
      <defs>
        <linearGradient id={`pli${j}`} x1="0" x2="1"><stop offset="0" stopColor={ENCRE} stopOpacity=".28" /><stop offset="1" stopColor={ENCRE} stopOpacity="0" /></linearGradient>
      </defs>
      {coin
        ? <path d={`M2.500 2.500H${L - 2.5}V${H - 46}L${L - 46} ${H - 2.5}H2.500Z`} fill="#fff" stroke={ENCRE} strokeWidth={5} strokeLinejoin="round" />
        : <rect x={2.5} y={2.5} width={L - 5} height={H - 5} fill="#fff" stroke={ENCRE} strokeWidth={5} />}
      {f.cases.map((m, i) => <Case key={m.id} depot={depot} moment={m} q={formes[i]} id={`q${j}-${i}`} rang={f.rang + i} neuve={m.id === neuve} style={habits.get(m.id)!} />)}
      {f.suite && n === 0 && (
        <>
          <text className="titre" x={20} y={76} fontSize={MOIS[f.mois].length > 7 ? 40 : 48} fill={ENCRE}>{MOIS[f.mois]}</text>
          <text x={22} y={106} fontSize={17} fill="#5A5273">{f.total > 1 ? 'La suite' : 'Un nouveau chapitre'}</text>
          <ASuivre q={[[14, 128], [348, 128], [348, 608], [14, 608]]} />
        </>
      )}
      {f.suite && n > 0 && n < 3 && <ASuivre q={formes[n]} />}
      {f.cases.map((m, i) => <Legende key={m.id} moment={m} q={formes[i]} style={habits.get(m.id)!} />)}
      <text x={181} y={646} textAnchor="middle" fontSize={15} fill="#5A5273">{nom}</text>
      {coin && <path d={`M${L} ${H - 44}L${L - 44} ${H}V${H - 44}Z`} fill="#E4DBFF" stroke={ENCRE} strokeWidth={4} strokeLinejoin="round" />}
      <rect x={5} y={5} width={26} height={H - 10} fill={`url(#pli${j})`} pointerEvents="none" />
    </svg>
  );
}

type Props = {
  depot: Depot;
  annee: number;
  pages: Feuille[];
  page: number;
  onPage: (p: number) => void;
  onAjouter: () => void;
  onOuvrir: (id: string) => void;
  neuve: string | null;
};

export default function Book({ depot, annee, pages, page, onPage, onAjouter, onOuvrir, neuve }: Props) {
  const N = pages.length;
  const habits = useMemo(() => styles(pages.flatMap((p) => p.cases)), [pages]);
  const d = useManque();
  const k = (H - d) / H; // le livre rétrécit un peu sur un écran plus court
  const el = useRef<(HTMLDivElement | null)[]>([]);
  const an = useRef<number[]>([]);
  const deg = useRef<number[]>([]);
  const doigt = useRef<{ x: number; mv: number; l: number; cible: Element } | null>(null);
  const [i, setI] = useState(() => Math.min(page, N - 1));
  const courant = useRef(i);

  // Seules les pages proches sont peintes, pour rester fluide quand le livre grossit.
  const ranger = useCallback(() => {
    el.current.forEach((e, j) => {
      if (!e) return;
      e.style.visibility = (deg.current[j] ?? 0) <= -100 || Math.abs(j - courant.current) > 1 ? 'hidden' : 'visible';
    });
  }, []);

  const poser = useCallback((j: number, a: number) => {
    const e = el.current[j];
    if (!e) return;
    deg.current[j] = a;
    const s = Math.sin((Math.min(180, -a) * Math.PI) / 180);
    e.style.transform = `rotateY(${a.toFixed(2)}deg)`;
    e.style.visibility = a <= -100 ? 'hidden' : 'visible';
    (e.lastElementChild as HTMLElement).style.opacity = (s * 0.5).toFixed(3);
    const n = el.current[j + 1];
    if (n && !deg.current[j + 1]) (n.lastElementChild as HTMLElement).style.opacity = a === 0 ? '0' : (Math.max(0, 1 + a / 110) * 0.45).toFixed(3);
  }, []);

  const vers = useCallback((j: number, b: number, ms: number, attente: number, douce: boolean) => {
    cancelAnimationFrame(an.current[j]);
    const a = deg.current[j] ?? 0;
    if (a === b) return;
    let t0 = 0;
    const f = (t: number) => {
      if (!t0) t0 = t + attente;
      const x = Math.max(0, Math.min(1, (t - t0) / ms));
      const k = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      const q = douce ? 1 - Math.pow(1 - x, 3) : 0.35 * (1 - Math.pow(1 - x, 2)) + 0.65 * k;
      if (x > 0) poser(j, a + (b - a) * q);
      if (x < 1) an.current[j] = requestAnimationFrame(f);
      else { poser(j, b); ranger(); }
    };
    an.current[j] = requestAnimationFrame(f);
  }, [poser, ranger]);

  const aller = useCallback((cible: number, douce = false) => {
    const n = Math.max(0, Math.min(N - 1, cible));
    const avant = courant.current;
    courant.current = n;
    setI(n);
    onPage(n);
    const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const file: number[] = [];
    for (let j = 0; j < N; j++) if ((deg.current[j] ?? 0) !== (j < n ? -180 : 0)) file.push(j);
    if (n < avant) file.reverse();
    const ecart = calme ? 0 : Math.min(130, 500 / Math.max(1, file.length));
    file.forEach((j, k) => vers(j, j < n ? -180 : 0, calme ? 1 : douce ? 520 : 900, k * ecart, douce));
  }, [N, onPage, vers]);

  // À l'ouverture (et quand le nombre de pages change), on se pose directement sur la bonne page.
  useLayoutEffect(() => {
    const n = Math.max(0, Math.min(N - 1, page));
    courant.current = n;
    setI(n);
    an.current.forEach(cancelAnimationFrame);
    for (let j = 0; j < N; j++) poser(j, j < n ? -180 : 0);
    ranger();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [N]);
  useEffect(() => () => an.current.forEach(cancelAnimationFrame), []);

  const debuts = useMemo(() => pages.reduce<number[]>((d, f, j) => (j === 0 || pages[j - 1].mois !== f.mois ? [...d, j] : d), []), [pages]);
  const m = pages[Math.min(i, N - 1)].mois;
  const rangMois = debuts.findIndex((d) => pages[d].mois === m);

  const toucher = (cible: Element) => {
    const c = cible.closest('[data-moment]');
    if (c) { onOuvrir(c.getAttribute('data-moment')!); return true; }
    if (cible.closest('[data-suivre]')) { onAjouter(); return true; }
    return false;
  };

  const fin = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = doigt.current;
    doigt.current = null;
    if (!d) return;
    if (d.mv) aller(courant.current + (d.mv < -0.14 ? 1 : d.mv > 0.14 ? -1 : 0), true);
    else if (e.type === 'pointerup' && !toucher(d.cible)) {
      const r = e.currentTarget.getBoundingClientRect();
      aller(courant.current + (e.clientX - r.left > r.width / 2 ? 1 : -1));
    }
  };

  const fleche = (sens: -1 | 1) => {
    const cible = debuts[rangMois + sens];
    return (
      <button aria-label={sens < 0 ? 'Mois précédent' : 'Mois suivant'} disabled={cible === undefined} onClick={() => aller(cible)}
        style={{ width: 46, height: 46, padding: 0, background: 'none', border: 0 }}>
        <Chevron sens={sens} couleur={cible === undefined ? '#C9BCF2' : undefined} />
      </button>
    );
  };

  return (
    <div style={{ position: 'relative', height: 772 - d, overflow: 'hidden' }}>
      <svg viewBox="0 0 390 772" width={390} height={772} aria-hidden="true" style={{ position: 'absolute' }}>
        <clipPath id="entete"><path d="M0 0H390V150L0 190Z" /></clipPath>
        <rect width={390} height={772} fill="#fff" />
        <g clipPath="url(#entete)"><Rayons h={195} cy={60} /></g>
        <path d="M0 190L390 150" stroke={ENCRE} strokeWidth={5} />
        <Etiquette l={144} />
        <g transform={`translate(191 92) scale(${k}) translate(-191 -92)`}>
          {[9, 6, 3].map((e) => <rect key={e} x={10 + e} y={92 + e} width={L} height={H - 2} fill="#fff" stroke={ENCRE} strokeWidth={3.5} />)}
        </g>
      </svg>
      <h1 className="titre abs" style={{ left: 34, top: 27, margin: 0, fontSize: 30, lineHeight: '38px', transform: 'rotate(-2.5deg)' }}>{annee}</h1>
      <div className="abs" style={{ left: 192, top: 24, width: 186, height: 50, background: '#fff', border: `4.5px solid ${ENCRE}`, boxShadow: `5px 5px 0 ${ENCRE}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {fleche(-1)}
        <div className="titre" aria-live="polite" style={{ fontSize: MOIS[m].length > 7 ? 13 : 19 }}>{MOIS[m]}</div>
        {fleche(1)}
      </div>
      <div
        className="abs"
        style={{ left: 10, top: 92, width: L, height: H, transform: `scale(${k})`, transformOrigin: '50% 0', perspective: 2000, perspectiveOrigin: '50% 45%', cursor: 'grab', touchAction: 'pan-y', userSelect: 'none' }}
        onPointerDown={(e) => {
          doigt.current = { x: e.clientX, mv: 0, l: e.currentTarget.getBoundingClientRect().width, cible: e.target as Element };
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* pointeur déjà parti */ }
        }}
        onPointerMove={(e) => {
          const d = doigt.current;
          if (!d) return;
          const x = (e.clientX - d.x) / d.l;
          if (Math.abs(x) < 0.02 && !d.mv) return;
          d.mv = x;
          const j = x < 0 ? courant.current : courant.current - 1;
          if (j < 0 || j >= N - 1) return;
          cancelAnimationFrame(an.current[j]);
          poser(j, x < 0 ? Math.max(-178, x * 190) : Math.min(0, -180 + x * 190));
        }}
        onPointerUp={fin}
        onPointerCancel={fin}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') aller(courant.current + 1);
          else if (e.key === 'ArrowLeft') aller(courant.current - 1);
          else if ((e.key === 'Enter' || e.key === ' ') && toucher(e.target as Element)) e.preventDefault();
        }}
      >
        {pages.map((f, j) => (
          <div key={j} ref={(e) => { el.current[j] = e; }} inert={j !== i}
            style={{ position: 'absolute', inset: 0, zIndex: N - j, transformOrigin: '0 50%', backfaceVisibility: 'hidden', willChange: Math.abs(j - i) <= 1 ? 'transform' : undefined }}>
            <Page depot={depot} f={f} j={j} neuve={neuve} habits={habits} />
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(21,10,53,.1), rgba(21,10,53,.55))', opacity: 0, pointerEvents: 'none' }} />
          </div>
        ))}
      </div>
    </div>
  );
}
