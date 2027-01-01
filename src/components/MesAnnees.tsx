'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { couvertures, etagere, piece, tranches } from '../art/collection';
import { useManque } from '../lib/ecran';
import { ENCRE, Etiquette } from './decor';

const PREMIER = 2027;
const tour = (a: number) => (((a - PREMIER) % 4) + 4) % 4;
const tome = (a: number) => a - PREMIER + 1;

/** La couverture d'une année : les quatre dessins reviennent à tour de rôle, avec le bon millésime. */
export function couverture(a: number) {
  const k = tour(a);
  return couvertures[k]
    .replaceAll(`${PREMIER + k}`, String(a))
    .replaceAll(`>Tome ${k + 1}<`, `>Tome ${tome(a)}<`)
    .replaceAll('>30<', `>${String(a).slice(2)}<`)
    .replace(/ id="([^"]+)"/g, ` id="$1-${a}"`).replace(/url\(#([^)]+)\)/g, `url(#$1-${a})`);
}
function tranche(a: number) {
  const k = tour(a);
  return tranches[k].replace(`>${PREMIER + k}<`, `>${a}<`).replace(`>${k + 1}<`, `>${tome(a)}<`)
    .replace(/ id="([^"]+)"/g, ` id="t$1-${a}"`).replace(/url\(#([^)]+)\)/g, `url(#t$1-${a})`);
}

type Props = { annees: number[]; choisie: number; onChoisir: (a: number) => void; onOuvrir: (a: number) => void; onBoucle?: () => void; onRappel: () => void };

/**
 * Le livre choisi est en grand, les autres sont rangés. Quand on glisse, c'est le même livre
 * qui grandit depuis l'étagère pendant que l'autre rétrécit jusqu'à sa place, en suivant le doigt.
 */
export default function MesAnnees({ annees, choisie, onChoisir, onOuvrir, onBoucle, onRappel }: Props) {
  const d = useManque();
  // L'étagère a quatre places : au-delà, on montre les quatre autour du livre choisi.
  const debut = Math.max(0, Math.min(annees.indexOf(choisie) - 1, annees.length - 4));
  const vues = annees.slice(debut, debut + 4);
  const N = vues.length;
  const i = Math.max(0, vues.indexOf(choisie));

  const livres = useRef<(HTMLDivElement | null)[]>([]);
  const dos = useRef<(HTMLDivElement | null)[]>([]);
  const o = useRef<number[]>([]); // 1 : le livre est en grand. 0 : il est rangé.
  const sens = useRef<number[]>([]);
  const elastique = useRef(0);
  const image = useRef(0);
  const doigt = useRef<{ x: number; d: number; t: number; w: number } | null>(null);
  const [courant, setCourant] = useState(i);
  const ici = useRef(i);

  // Sur un écran plus court, le décor est coupé en haut et le grand livre rétrécit un peu.
  const grand = useRef(0);
  grand.current = d;
  const dessiner = useCallback(() => {
    const m = grand.current, taille = (440 - m) / 440;
    for (let j = 0; j < 4; j++) {
      const e = livres.current[j], f = dos.current[j];
      if (!e || !f) continue;
      const s = o.current[j] ?? 0, h0 = 18 + 48 * j + 22.5, cote = sens.current[j] ?? 1;
      const w = 45 + (342 * taille - 45) * Math.pow(s, 1.25), h = 138 + (302 - m) * s;
      const cx = h0 + (191 - h0) * s + Math.sin(Math.PI * s) * 62 * cote + elastique.current * s;
      const cy = 686 - m + (319 - m / 2 - (686 - m)) * (1 - Math.pow(1 - s, 1.35)), rot = Math.sin(Math.PI * s) * 5 * cote;
      e.style.visibility = s > 0.002 ? 'visible' : 'hidden';
      e.style.zIndex = String(10 + Math.round(s * 20));
      f.style.zIndex = String(11 + Math.round(s * 20));
      e.style.transform = `translate(${cx - 191}px, ${cy - 319}px) rotate(${rot}deg) scale(${w / 342}, ${h / 440})`;
      f.style.transform = `translate(${cx - h0}px, ${cy - (686 - m)}px) rotate(${rot}deg) scale(${w / 45}, ${h / 138})`;
      f.style.opacity = String(Math.max(0, 1 - s / 0.42));
      f.style.visibility = s > 0.43 ? 'hidden' : 'visible';
    }
  }, []);

  const aller = useCallback((n: number, doux = false) => {
    n = Math.max(0, Math.min(N - 1, n));
    cancelAnimationFrame(image.current);
    if (n !== ici.current) { sens.current[n] = n > ici.current ? 1 : -1; sens.current[ici.current] = -sens.current[n]; }
    ici.current = n;
    setCourant(n);
    const a = [0, 1, 2, 3].map((j) => o.current[j] ?? 0), g = elastique.current;
    const ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : doux ? 480 : 760;
    let t0 = 0;
    const f = (t: number) => {
      if (!t0) t0 = t;
      const x = Math.min(1, (t - t0) / ms), k = doux ? 1 - Math.pow(1 - x, 3) : 0.5 - Math.cos(Math.PI * x) / 2;
      o.current = a.map((v, j) => v + ((j === n ? 1 : 0) - v) * k);
      elastique.current = g * (1 - k);
      dessiner();
      if (x < 1) image.current = requestAnimationFrame(f);
      else if (vues[n] !== choisie) onChoisir(vues[n]);
    };
    image.current = requestAnimationFrame(f);
  }, [N, vues, choisie, onChoisir, dessiner]);

  // À l'arrivée, le livre choisi est déjà en grand.
  useLayoutEffect(() => {
    if (doigt.current) return;
    o.current = [0, 1, 2, 3].map((j) => (j === i ? 1 : 0));
    ici.current = i;
    setCourant(i);
    dessiner();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [choisie, annees.join(), d]);
  useEffect(() => () => cancelAnimationFrame(image.current), []);

  const fin = (e: React.PointerEvent) => {
    const g = doigt.current;
    doigt.current = null;
    if (!g) return;
    if (Math.abs(g.d) < 0.02) { if (e.type === 'pointerup') onOuvrir(vues[ici.current]); return; }
    const vite = Math.abs(g.d) / Math.max(1, e.timeStamp - g.t) > 0.0006;
    aller(Math.abs(g.d) > 0.22 || (vite && Math.abs(g.d) > 0.04) ? ici.current + (g.d < 0 ? 1 : -1) : ici.current, true);
  };

  return (
    <div style={{ position: 'relative', height: 772 - d, overflow: 'hidden', background: '#5B2BE0' }}>
        <svg viewBox="0 0 390 772" width={390} height={772 - d} preserveAspectRatio="xMidYMax slice" aria-hidden="true" style={{ position: 'absolute' }} dangerouslySetInnerHTML={{ __html: piece }} />
        <svg viewBox="0 0 390 772" width={390} height={772 - d} preserveAspectRatio="xMidYMax slice" aria-hidden="true" style={{ position: 'absolute' }} dangerouslySetInnerHTML={{ __html: etagere }} />
        {vues.map((a, j) => (
          <div key={a} ref={(e) => { livres.current[j] = e; }} style={{ position: 'absolute', left: 0, top: 0, width: 390, height: 600, transformOrigin: '191px 319px', willChange: 'transform', pointerEvents: 'none' }}>
            <svg viewBox="0 0 390 600" width={390} height={600} role="img" aria-label={`Tome ${tome(a)}, ${a}`} dangerouslySetInnerHTML={{ __html: couverture(a) }} />
          </div>
        ))}
        {vues.map((a, j) => (
          <div key={a} ref={(e) => { dos.current[j] = e; }} style={{ position: 'absolute', left: 15 + 48 * j, top: 614 - d, width: 51, height: 144, willChange: 'transform,opacity', pointerEvents: 'none' }}>
            <svg viewBox={`${15 + 48 * tour(a)} 614 51 144`} width={51} height={144} aria-hidden="true" dangerouslySetInnerHTML={{ __html: tranche(a) }} />
          </div>
        ))}
        <svg viewBox="0 0 390 100" width={390} height={100} aria-hidden="true" style={{ position: 'absolute', pointerEvents: 'none', zIndex: 50 }}><Etiquette l={224} h={50} cx={130} /></svg>
        <h1 className="titre abs" style={{ left: 30, top: 30, margin: 0, fontSize: 28, lineHeight: '38px', transform: 'rotate(-2.5deg)', whiteSpace: 'nowrap', zIndex: 51 }}>Mes années</h1>
        <div role="button" tabIndex={0} aria-label={`Ouvrir le tome ${vues[courant] ?? choisie}`}
          onKeyDown={(e) => { if (e.key === 'Enter') onOuvrir(vues[ici.current]); else if (e.key === 'ArrowRight') aller(ici.current + 1); else if (e.key === 'ArrowLeft') aller(ici.current - 1); }}
          onPointerDown={(e) => {
            cancelAnimationFrame(image.current);
            doigt.current = { x: e.clientX, d: 0, t: e.timeStamp, w: e.currentTarget.getBoundingClientRect().width };
            try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* pointeur déjà parti */ }
          }}
          onPointerMove={(e) => {
            const g = doigt.current;
            if (!g) return;
            g.d = (e.clientX - g.x) / g.w;
            if (Math.abs(g.d) < 0.02) return;
            const n = ici.current + (g.d < 0 ? 1 : -1), v = Math.min(1, Math.abs(g.d) * 1.35);
            o.current = [0, 0, 0, 0];
            if (n < 0 || n >= N) { o.current[ici.current] = 1; elastique.current = g.d * 90; }
            else { elastique.current = 0; sens.current[n] = g.d < 0 ? 1 : -1; sens.current[ici.current] = -sens.current[n]; o.current[ici.current] = 1 - v; o.current[n] = v; }
            dessiner();
          }}
          onPointerUp={fin} onPointerCancel={fin}
          style={{ position: 'absolute', left: 0, top: 80, width: 390, height: 520 - d, zIndex: 60, cursor: 'grab', touchAction: 'pan-y', userSelect: 'none' }} />
        <button aria-label="Régler le rappel" onClick={onRappel} className="abs"
          style={{ left: 328, top: 24, width: 50, height: 50, padding: 0, zIndex: 70, background: '#fff', border: `4.5px solid ${ENCRE}`, boxShadow: `4px 4px 0 ${ENCRE}` }}>
          <svg viewBox="0 0 41 41" width={41} height={41} aria-hidden="true">
            <path d="M9 29C13 25 11 12 20.5 10S28 25 32 29Z" fill="#FFE600" stroke={ENCRE} strokeWidth={3.5} strokeLinejoin="round" />
            <path d="M17 33Q20.5 37 24 33M20.5 6V10" stroke={ENCRE} strokeWidth={3.5} strokeLinecap="round" fill="none" />
          </svg>
        </button>
        {onBoucle && vues[courant] === choisie && (
          <button className="gros abs" style={{ left: 12, top: 540 - d, zIndex: 70, fontSize: 16 }} onClick={onBoucle}>Entrer dans la boucle temporelle</button>
        )}
        {vues.map((a, j) => j !== courant && (
          <button key={a} aria-label={`Voir le tome ${tome(a)}, ${a}`} onClick={() => aller(j)}
            style={{ position: 'absolute', left: 17 + 48 * j, top: 606 - d, width: 48, height: 149, zIndex: 60, padding: 0, background: 'none', border: 0, outlineColor: ENCRE }} />
        ))}
    </div>
  );
}
