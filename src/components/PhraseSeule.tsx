import { lignes } from '../lib/texte';
import { ENCRE } from './decor';

type Boite = { x: number; y: number; l: number; h: number };
const police = (z: number) => `400 ${z}px 'Dela Gothic One'`;

/** La plus grande taille de texte qui tient dans la place donnée : une phrase courte est écrite en grand. */
function ajuster(phrase: string, l: number, h: number, max: number) {
  const mots = phrase.trim().split(/\s+/);
  for (let z = max; z > 12; z--) {
    const motsEntiers = mots.every((m) => lignes(m, l, police(z), 2).lignes.length === 1);
    if (!motsEntiers) continue;
    const r = lignes(phrase, l, police(z), 99);
    if (r.lignes.length * z * 1.22 <= h) return { z, ls: r.lignes };
  }
  return { z: 12, ls: lignes(phrase, l, police(12), Math.max(1, Math.floor(h / 14.6))).lignes };
}

const contour = { stroke: ENCRE, strokeWidth: 5, paintOrder: 'stroke' as const, strokeLinejoin: 'round' as const };

/** Une case sans image. Trois décors, que l'app fait tourner pour que deux voisines soient différentes. */
export default function PhraseSeule({ phrase, b, decor }: { phrase: string; b: Boite; decor: number }) {
  const grand = b.l > 200;
  const cx = b.x + b.l / 2;

  if (decor === 0) {
    // Bulle blanche sur rayons cyan.
    const t = ajuster(phrase, b.l - (grand ? 84 : 42), b.h * 0.62, grand ? 33 : 22);
    const pas = t.z * 1.22;
    const hb = t.ls.length * pas + 30;
    const bx = b.x + (grand ? 30 : 11), bl = b.l - (grand ? 60 : 22);
    const by = b.y + Math.max(12, (b.h - hb - 36) / 2);
    const bas = by + hb;
    const bulle = `M${bx} ${by}H${bx + bl}V${bas}H${bx + bl * 0.4}L${bx + bl * 0.25} ${bas + 30} ${bx + bl * 0.26} ${bas}H${bx}Z`;
    const cy = b.y + b.h * 0.45;
    return (
      <g>
        <rect x={b.x} y={b.y} width={b.l} height={b.h} fill="#1CCBEF" />
        {Array.from({ length: 18 }, (_, i) => {
          const a = (i * Math.PI) / 9;
          return <path key={i} d={`M${cx} ${cy}L${cx + 500 * Math.cos(a)} ${cy + 500 * Math.sin(a)} ${cx + 500 * Math.cos(a + 0.17)} ${cy + 500 * Math.sin(a + 0.17)}Z`} fill="#4FDCF5" />;
        })}
        <path d={bulle} fill={ENCRE} transform="translate(7 7)" />
        <path d={bulle} fill="#fff" stroke={ENCRE} strokeWidth={5.5} strokeLinejoin="round" />
        {t.ls.map((l, i) => <text key={i} className="titre" x={cx} y={by + 15 + pas * i + t.z} textAnchor="middle" fontSize={t.z} fill={ENCRE}>{l}</text>)}
      </g>
    );
  }

  // Points roses, ou ville la nuit : texte blanc en haut à gauche.
  const t = ajuster(phrase, b.l - (grand ? 56 : 32), b.h * (decor === 1 ? 0.72 : 0.6), grand ? 34 : 21);
  const haut = b.y + (decor === 1 ? (grand ? 40 : 28) : grand ? 56 : 40);
  return (
    <g>
      <rect x={b.x} y={b.y} width={b.l} height={b.h} fill={decor === 1 ? '#FF2E88' : '#5B2BE0'} />
      {decor === 1
        ? Array.from({ length: 8 }, (_, r) => Array.from({ length: Math.ceil(b.l / 15) + 1 }, (_, c) => (
            <circle key={`${r}-${c}`} cx={b.x + c * 15 + (r % 2) * 7.5} cy={b.y + b.h - 6 - r * 13} r={7.4 - r * 0.8} fill="#FF7DB5" />
          )))
        : (
          <>
            <circle cx={b.x + b.l - 24} cy={b.y + 28} r={15} fill="#FFE600" stroke={ENCRE} strokeWidth={4} />
            <svg x={b.x} y={b.y + b.h * 0.6} width={b.l} height={b.h * 0.4} viewBox="176 510 180 110" preserveAspectRatio="xMidYMax slice" overflow="hidden">
              {[[176, 40, 70], [214, 34, 104], [246, 44, 58], [288, 32, 90], [318, 40, 66]].map(([x, w, h]) => (
                <g key={x}>
                  <rect x={x} y={620 - h} width={w} height={h} fill="#2A1660" stroke={ENCRE} strokeWidth={3.5} />
                  {Array.from({ length: Math.floor((w - 8) / 12) }, (_, i) => [0, 1, 2].map((j) => (i + j + x) % 3 ? <rect key={`${i}-${j}`} x={x + 8 + i * 12} y={620 - h + 10 + j * 15} width={5} height={7} fill="#FFE600" /> : null))}
                </g>
              ))}
            </svg>
          </>
        )}
      {t.ls.map((l, i) => <text key={i} className="titre" x={b.x + (grand ? 28 : 16)} y={haut + t.z * 1.28 * i} fontSize={t.z} fill="#fff" {...contour}>{l}</text>)}
    </g>
  );
}
