export const ENCRE = '#150A35';

/** Les rayons violets des en-têtes. */
export function Rayons({ h, cx = 195, cy = 40 }: { h: number; cx?: number; cy?: number }) {
  const p = (a: number) => `${Math.round(cx + 500 * Math.cos(a))} ${Math.round(cy + 500 * Math.sin(a))}`;
  return (
    <>
      <rect width={390} height={h} fill="#5B2BE0" />
      {Array.from({ length: 22 }, (_, i) => {
        const a = (i * Math.PI) / 11;
        return <path key={i} d={`M${cx} ${cy}L${p(a)} ${p(a + 0.15)}Z`} fill="#6B3DF0" />;
      })}
    </>
  );
}

/** Étiquette jaune penchée avec son ombre. */
export function Etiquette({ l, h = 46, cx = 90 }: { l: number; h?: number; cx?: number }) {
  return (
    <g transform={`rotate(-2.5 ${cx} 50)`}>
      <rect x={21} y={30} width={l} height={h} fill={ENCRE} />
      <rect x={15} y={24} width={l} height={h} fill="#FFE600" stroke={ENCRE} strokeWidth={4.5} />
    </g>
  );
}

/** Silhouette au crayon, la case à remplir. */
export function Silhouette({ transform }: { transform: string }) {
  return (
    <g transform={transform} stroke="#8F78E8" strokeWidth={3.2} fill="none" strokeDasharray="8 7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M232 142C232 112 246 102 270 98V88C256 82 252 66 254 52 258 24 306 24 310 52 312 66 308 82 294 88V98C318 102 332 112 332 142" />
      <path d="M258 50C252 62 252 78 254 92M306 50C312 62 312 78 310 92" />
    </g>
  );
}

export function BoutonFermer({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button aria-label={label} onClick={onClick} className="abs"
      style={{ left: 328, top: 24, width: 50, height: 50, padding: 0, background: '#fff', border: `4.5px solid ${ENCRE}` }}>
      <svg viewBox="0 0 41 41" width={41} height={41} aria-hidden="true">
        <path d="M11.500 11.500L29.500 29.500M29.500 11.500L11.500 29.500" stroke={ENCRE} strokeWidth={5} strokeLinecap="round" />
      </svg>
    </button>
  );
}

export function Chevron({ sens, couleur = '#5B2BE0' }: { sens: -1 | 1; couleur?: string }) {
  return (
    <svg viewBox="0 0 46 46" width={46} height={46} aria-hidden="true" style={{ flexShrink: 0 }}>
      <path d={`M${23 - 6 * sens} 12L${23 + 6 * sens} 23 ${23 - 6 * sens} 34`} stroke={couleur} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
