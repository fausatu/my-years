import { COULEURS, type Mesure, type Style } from '../lib/etiquette';
import { ENCRE } from './decor';

/** La phrase d'une case : bulle, éclat ou bandeau. (x, y) est le coin haut gauche de la place qu'elle prend. */
export default function Etiquette({ m, style, x, y }: { m: Mesure; style: Style; x: number; y: number }) {
  const { forme, couleur, penche } = style;
  const fond = COULEURS[couleur].fond;
  const cx = x + m.l / 2, cy = y + m.h / 2;
  let chemin: string;
  let milieu = cy;
  if (forme === 'bulle') {
    // La pointe monte vers l'image.
    const t = y + 12, u = y + m.h, a = x, b = x + m.l, r = Math.min(18, (u - t) / 2);
    const p = a + Math.max(r + 2, m.l * 0.22);
    chemin = `M${a + r} ${t}H${p}L${p + 2} ${y} ${p + 18} ${t}H${b - r}Q${b} ${t} ${b} ${t + r}V${u - r}Q${b} ${u} ${b - r} ${u}H${a + r}Q${a} ${u} ${a} ${u - r}V${t + r}Q${a} ${t} ${a + r} ${t}Z`;
    milieu = (t + u) / 2;
  } else if (forme === 'eclat') {
    const n = 15;
    chemin = 'M' + Array.from({ length: 2 * n }, (_, i) => {
      const k = i % 2 ? 0.84 : 1, a = (i * Math.PI) / n - 1.5;
      return `${(cx + (m.l / 2) * k * Math.cos(a)).toFixed(1)} ${(cy + (m.h / 2) * k * Math.sin(a)).toFixed(1)}`;
    }).join('L') + 'Z';
  } else {
    chemin = `M${x} ${y}H${x + m.l}V${y + m.h}H${x}Z`;
  }
  return (
    <g transform={`rotate(${forme === 'bulle' ? 0 : penche * (forme === 'eclat' ? 3 : 1.5)} ${cx} ${cy})`}>
      <path d={chemin} fill={ENCRE} transform="translate(4 4)" />
      <path d={chemin} fill={fond} stroke={ENCRE} strokeWidth={4} strokeLinejoin="round" />
      {m.lignes.map((t, i) => (
        <text key={i} x={cx} y={milieu - ((m.lignes.length - 1) * m.pas) / 2 + m.corps * 0.36 + i * m.pas} textAnchor="middle" fontSize={m.corps}
          fill={couleur === 'violet' ? '#fff' : ENCRE} style={{ fontFamily: m.police === 'Lexend' ? 'Lexend, sans-serif' : m.police, fontWeight: m.police === 'Lexend' ? 600 : 400 }}>{t}</text>
      ))}
    </g>
  );
}
