'use client';
import { useRef, useState } from 'react';
import { useManque } from '../lib/ecran';
import type { Colle } from '../lib/types';
import { Autocollant, AUTOCOLLANTS } from './Art';
import Autocollants from './Autocollants';
import { BoutonFermer, ENCRE, Rayons } from './decor';

const MAX = 10;
type Point = { x: number; y: number };
const borne = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

type Props = { url: string; forme: number; colles: Colle[]; onGarder: (colles: Colle[]) => void; onFermer: () => void };

/**
 * Coller des autocollants sur une photo. La photo n'est jamais modifiée : on garde seulement
 * une liste (place, taille et angle), relative à la photo pour un rendu identique partout.
 */
export default function Coller({ url, forme, colles, onGarder, onFermer }: Props) {
  const d = useManque();
  const [liste, setListe] = useState(colles);
  const [choisi, setChoisi] = useState(colles.length - 1);
  const [planche, setPlanche] = useState(false);
  const [rangee, setRangee] = useState(() => [...['moi/joie', 'mood-joie', 'etoile', 'coeur', 'doudou'].filter((k) => AUTOCOLLANTS[k])].slice(0, 4));
  const svg = useRef<SVGSVGElement>(null);
  const doigts = useRef(new Map<number, Point>());
  const geste = useRef<{ quoi: 'poser' | 'poignee'; i: number; depart: Point[]; avant: Colle } | null>(null);

  // La photo, entière et centrée dans sa place.
  const H = 420 - d;
  const pl = Math.min(350, H * forme), ph = pl / forme;
  const px = (390 - pl) / 2, py = 90 + (H - ph) / 2;
  const centre = (c: Colle): Point => ({ x: px + c.x * pl, y: py + c.y * ph });

  const ou = (e: React.PointerEvent): Point => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());
    return { x: p.x, y: p.y };
  };
  const commencer = (e: React.PointerEvent, quoi: 'poser' | 'poignee', i: number) => {
    e.stopPropagation();
    svg.current!.setPointerCapture(e.pointerId);
    doigts.current.set(e.pointerId, ou(e));
    setChoisi(i);
    geste.current = { quoi, i, depart: [...doigts.current.values()], avant: liste[i] };
  };
  // Un deuxième doigt posé n'importe où agrandit et tourne l'autocollant choisi.
  const appui = (e: React.PointerEvent) => {
    if (!geste.current) { setChoisi(-1); return; }
    doigts.current.set(e.pointerId, ou(e));
    svg.current!.setPointerCapture(e.pointerId);
    geste.current = { ...geste.current, depart: [...doigts.current.values()], avant: liste[geste.current.i] };
  };
  const bouger = (e: React.PointerEvent) => {
    const g = geste.current;
    if (!g || !doigts.current.has(e.pointerId)) return;
    doigts.current.set(e.pointerId, ou(e));
    const maintenant = [...doigts.current.values()];
    const vecteur = (a: Point, b: Point) => ({ l: Math.hypot(b.x - a.x, b.y - a.y), a: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI });
    let c = g.avant;
    if (maintenant.length >= 2 && g.depart.length >= 2) {
      const u = vecteur(g.depart[0], g.depart[1]), v = vecteur(maintenant[0], maintenant[1]);
      c = { ...c, t: borne(c.t * (v.l / Math.max(1, u.l)), 0.12, 1.2), a: c.a + v.a - u.a };
    } else if (g.quoi === 'poignee') {
      const o = centre(g.avant);
      const u = vecteur(o, g.depart[0]), v = vecteur(o, maintenant[0]);
      c = { ...c, t: borne(c.t * (v.l / Math.max(1, u.l)), 0.12, 1.2), a: c.a + v.a - u.a };
    } else {
      c = { ...c, x: borne(c.x + (maintenant[0].x - g.depart[0].x) / pl, 0, 1), y: borne(c.y + (maintenant[0].y - g.depart[0].y) / ph, 0, 1) };
    }
    setListe((l) => l.map((x, i) => (i === g.i ? c : x)));
  };
  const lacher = (e: React.PointerEvent) => {
    doigts.current.delete(e.pointerId);
    const g = geste.current;
    if (!g) return;
    if (!doigts.current.size) geste.current = null;
    else geste.current = { quoi: 'poser', i: g.i, depart: [...doigts.current.values()], avant: liste[g.i] };
  };

  const coller = (nom: string) => {
    setPlanche(false);
    if (!rangee.includes(nom)) setRangee([nom, ...rangee.slice(0, 3)]);
    if (liste.length >= MAX) return;
    // Chaque nouveau se pose un peu à côté du précédent, pour qu'on les voie tous.
    const k = liste.length;
    setListe([...liste, { nom, x: 0.5 + ((k % 3) - 1) * 0.18, y: 0.35 + (Math.floor(k / 3) % 3) * 0.15, t: 0.34, a: ((k % 3) - 1) * 10 }]);
    setChoisi(k);
  };

  const s = liste[choisi];
  const cadre = s && { o: centre(s), r: (s.t * pl) / 2 };
  const coin = (sx: number, sy: number): Point => {
    const a = (s!.a * Math.PI) / 180, x = sx * cadre!.r, y = sy * cadre!.r;
    return { x: borne(cadre!.o.x + x * Math.cos(a) - y * Math.sin(a), 24, 366), y: borne(cadre!.o.y + x * Math.sin(a) + y * Math.cos(a), 90, 500 - d) };
  };
  return (
    <div style={{ position: 'relative', height: 844 - d }}>
      <svg ref={svg} viewBox="0 0 390 844" width={390} height={844} role="group" aria-label="Ta photo" style={{ position: 'absolute', touchAction: 'none' }}
        onPointerDown={appui} onPointerMove={bouger} onPointerUp={lacher} onPointerCancel={lacher}>
        <clipPath id="co"><rect width={390} height={520 - d} /></clipPath>
        <rect width={390} height={844} fill="#fff" />
        <g clipPath="url(#co)"><Rayons h={530 - d} /></g>
        <path d={`M0 ${520 - d}H390`} stroke={ENCRE} strokeWidth={5} />
        <image href={url} x={px} y={py} width={pl} height={ph} preserveAspectRatio="none" />
        <rect x={px} y={py} width={pl} height={ph} fill="none" stroke={ENCRE} strokeWidth={5} />
        {liste.map((c, i) => {
          const o = centre(c);
          return (
            <g key={i} data-colle={i} transform={`translate(${o.x} ${o.y}) rotate(${c.a})`} onPointerDown={(e) => commencer(e, 'poser', i)}>
              <circle r={Math.max(22, (c.t * pl) / 2)} fill="transparent" />
              <Autocollant nom={c.nom} transform={`scale(${(c.t * pl) / 92})`} />
            </g>
          );
        })}
        {s && cadre && (
          <>
            <g transform={`translate(${cadre.o.x} ${cadre.o.y}) rotate(${s.a})`} pointerEvents="none">
              <rect x={-cadre.r} y={-cadre.r} width={cadre.r * 2} height={cadre.r * 2} fill="none" stroke="#fff" strokeWidth={7} />
              <rect x={-cadre.r} y={-cadre.r} width={cadre.r * 2} height={cadre.r * 2} fill="none" stroke="#5B2BE0" strokeWidth={3.5} strokeDasharray="9 7" />
            </g>
            <g role="button" aria-label="Enlever cet autocollant" transform={`translate(${coin(-1, -1).x} ${coin(-1, -1).y})`}
              onPointerDown={(e) => { e.stopPropagation(); geste.current = null; doigts.current.clear(); setListe(liste.filter((_, i) => i !== choisi)); setChoisi(-1); }}>
              <circle r={22} fill="#fff" stroke={ENCRE} strokeWidth={4} /><path d="M-7-7L7 7M7-7L-7 7" stroke={ENCRE} strokeWidth={4.5} strokeLinecap="round" />
            </g>
            <g role="button" aria-label="Agrandir ou tourner" transform={`translate(${coin(1, 1).x} ${coin(1, 1).y})`} onPointerDown={(e) => commencer(e, 'poignee', choisi)}>
              <circle r={22} fill="#FFE600" stroke={ENCRE} strokeWidth={4} /><path d="M-7 7L7-7M-2-7H7V2M-7-2V7H2" stroke={ENCRE} strokeWidth={3.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </>
        )}
      </svg>
      <h1 className="abs titre" style={{ left: 12, top: 24, margin: 0, padding: '8px 16px', background: '#FFE600', border: `4.5px solid ${ENCRE}`, fontSize: 22 }}>Autocollants</h1>
      <BoutonFermer label="Fermer sans rien changer" onClick={onFermer} />
      <p className="abs" style={{ left: 0, width: 390, top: 538 - d, margin: 0, textAlign: 'center', fontWeight: 600, color: '#5A5273', fontSize: 16 }}>
        {liste.length >= MAX ? 'Dix, c’est le maximum.' : liste.length ? 'Glisse-le où tu veux.' : 'Touche un autocollant pour le coller.'}
      </p>
      {rangee.map((k, n) => (
        <button key={k} type="button" aria-label={`Coller ${AUTOCOLLANTS[k].nom}`} onClick={() => coller(k)} className="abs"
          style={{ left: 12 + n * 75, top: 576 - d, width: 66, height: 76, padding: 0, background: '#F3EEFF', border: `4px solid ${ENCRE}` }}>
          <svg viewBox="-66 -66 132 132" width="100%" height="100%" aria-hidden="true"><Autocollant nom={k} /></svg>
        </button>
      ))}
      <button type="button" aria-label="Voir tous les autocollants" onClick={() => setPlanche(true)} className="abs"
        style={{ left: 312, top: 576 - d, width: 66, height: 76, padding: 0, background: '#fff', border: `4px solid ${ENCRE}`, fontFamily: "'Dela Gothic One', sans-serif", fontSize: 14 }}>Tout<br />voir</button>
      <button type="button" className="gros abs" onClick={() => onGarder(liste)} style={{ left: 12, top: 746 - d }}>Garder</button>
      {planche && <Autocollants choisi={null} onChoisir={coller} onFermer={() => setPlanche(false)} />}
    </div>
  );
}
