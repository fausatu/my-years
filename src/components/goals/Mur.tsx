'use client';
import { useManque } from '../../lib/ecran';
import { lignes } from '../../lib/texte';
import type { Goal, Moment } from '../../lib/types';
import { ENCRE, Rayons } from '../decor';
import { ArtGoal, cleAffiche, fini } from './art';

const DELA = "'Dela Gothic One'";
type Place = { g: Goal | null; x: number; y: number; l: number; h: number; r: number };

/** Les tomes prennent toute la largeur, les autres affiches vont deux par deux. « Un rêve ? » vient en dernier. */
function placer(goals: Goal[]): { places: Place[]; bas: number } {
  const grandes = goals.filter((g) => g.affiche === 'tomes');
  const autres: (Goal | null)[] = [...goals.filter((g) => g.affiche !== 'tomes'), null];
  const places: Place[] = [];
  let y = 100;
  grandes.forEach((g, i) => { places.push({ g, x: 14, y, l: 360, h: 232, r: i % 2 ? 1 : -1 }); y += 252; });
  autres.forEach((g, i) => {
    const gauche = i % 2 === 0;
    places.push({ g, x: gauche ? 14 : 202, y: y + Math.floor(i / 2) * 208 + (gauche ? 4 : 0), l: 174, h: 188, r: [1.5, -1.5, -2, 1.5][i % 4] });
  });
  return { places, bas: y + Math.ceil(autres.length / 2) * 208 };
}

type Props = { annee: number; goals: Goal[]; moments: Moment[]; filRouge: string | null; onOuvrir: (id: string) => void; onAjouter: () => void };

export default function Mur({ annee, goals, moments, filRouge, onOuvrir, onAjouter }: Props) {
  const d = useManque();
  const vue = 772 - d;
  const { places, bas } = placer(goals);
  const haut = Math.max(vue, bas + (filRouge ? 70 : 20));
  // Le fil rouge va de punaise en punaise.
  const punaises = places.filter((p) => p.g).map((p, i) => [p.x + (i % 2 ? 22 : p.l - 44), p.y + 3]);
  const fil = punaises.length ? punaises.reduce((t, [x, y], i) => {
    const [px, py] = i ? punaises[i - 1] : [240, 52];
    return `${t} C${px + (x - px) * 0.2} ${py + 55} ${x - (x - px) * 0.2} ${y + 45} ${x} ${y}`;
  }, 'M240 52') : '';
  const activer = (f: () => void) => ({ role: 'button', tabIndex: 0, onClick: f, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter') f(); } });

  return (
    <div style={{ position: 'relative', height: vue }}>
      <div style={{ height: vue, overflowY: 'auto', overflowX: 'hidden', touchAction: 'pan-y' }}>
        <div style={{ position: 'relative', height: haut }}>
          <svg viewBox={`0 0 390 ${haut}`} width={390} height={haut} aria-label="Le mur de tes goals" role="group" style={{ position: 'absolute' }}>
            <Rayons h={haut} cy={195} />
            <g transform="rotate(-2.5 130 50)">
              <rect x={21} y={30} width={230} height={50} fill={ENCRE} />
              <rect x={15} y={24} width={230} height={50} fill="#FFE600" stroke={ENCRE} strokeWidth={4.5} />
            </g>
            {fil && (
              <g pointerEvents="none">
                <path d={fil} stroke={ENCRE} strokeWidth={7} fill="none" strokeLinecap="round" />
                <path d={fil} stroke="#FF3B5C" strokeWidth={3.6} fill="none" strokeLinecap="round" />
              </g>
            )}
            {places.map(({ g, x, y, l, h, r }) => {
              const tourne = `translate(${x} ${y}) rotate(${r} ${l / 2} ${h / 2})`;
              if (!g) {
                return (
                  <g key="plus" transform={`translate(${x} ${y})`} aria-label="Ajouter un goal" {...activer(onAjouter)}>
                    <rect width={l} height={h} fill={ENCRE} fillOpacity={0.3} stroke="#fff" strokeWidth={4} strokeDasharray="11 8" />
                    <rect x={l / 2 - 20} y={h / 2 - 48} width={44} height={44} fill={ENCRE} />
                    <rect x={l / 2 - 24} y={h / 2 - 52} width={44} height={44} fill="#FFE600" stroke={ENCRE} strokeWidth={4} />
                    <path d={`M${l / 2 - 2} ${h / 2 - 42}v24M${l / 2 - 14} ${h / 2 - 30}h24`} stroke={ENCRE} strokeWidth={5.5} strokeLinecap="round" />
                    <text className="titre" x={l / 2} y={h / 2 + 30} textAnchor="middle" fontSize={16} fill="#fff">Un rêve ?</text>
                  </g>
                );
              }
              const cases = moments.filter((m) => m.goalId === g.id);
              const large = l > 200;
              const taille = large ? 20 : 15;
              const titre = lignes(g.titre, l - 24, `400 ${taille}px ${DELA}`, large ? 1 : 2);
              const sousH = large ? 46 : 22 + titre.lignes.length * 19 + (cases.length ? 10 : 0);
              return (
                <g key={g.id} transform={tourne} aria-label={`${g.titre}, ${cases.length} cases`} {...activer(() => onOuvrir(g.id))}>
                  <rect x={6} y={6} width={l} height={h} fill={ENCRE} />
                  <rect width={l} height={h} fill="#fff" stroke={ENCRE} strokeWidth={4.5} />
                  <ArtGoal cle={cleAffiche(g)} goal={g} cases={cases} x={8} y={8} l={l - 16} h={h - 16 - sousH} />
                  <rect x={8} y={8} width={l - 16} height={h - 16 - sousH} fill="none" stroke={ENCRE} strokeWidth={3.5} />
                  {titre.lignes.map((t, i) => <text key={i} className="titre" x={12} y={h - sousH + 12 + i * 19 + (large ? 8 : 0)} fontSize={taille} fill={ENCRE}>{t}</text>)}
                  {!large && cases.length > 0 && <text x={12} y={h - 10} fontSize={13} fill="#5A5273">{cases.length > 1 ? `${cases.length} cases` : '1 case'}</text>}
                  {fini(g, cases) && (
                    <g transform={`translate(${l - 78} ${h - sousH - 30}) rotate(-8)`}>
                      <rect width={72} height={28} fill="#FF2E88" stroke={ENCRE} strokeWidth={3.5} />
                      <text className="titre" x={36} y={20} textAnchor="middle" fontSize={15} fill={ENCRE}>FINI !</text>
                    </g>
                  )}
                </g>
              );
            })}
            <g pointerEvents="none">
              {punaises.map(([x, y], i) => (
                <g key={i}>
                  <circle cx={x} cy={y} r={8} fill="#FF3B5C" stroke={ENCRE} strokeWidth={3.5} />
                  <circle cx={x - 2.5} cy={y - 2.5} r={2.2} fill="#fff" />
                </g>
              ))}
            </g>
          </svg>
          <h1 className="titre abs" style={{ left: 30, top: 30, margin: 0, fontSize: 30, lineHeight: '38px', transform: 'rotate(-2.5deg)', whiteSpace: 'nowrap' }}>Goals {annee}</h1>
        </div>
      </div>
      {filRouge && (
        <div className="abs" style={{ left: 47, bottom: 14, maxWidth: 296, height: 40, padding: '0 16px', display: 'flex', alignItems: 'center', gap: 10, background: '#fff', border: `4px solid ${ENCRE}`, boxShadow: `5px 5px 0 ${ENCRE}`, fontWeight: 600, fontSize: 16, whiteSpace: 'nowrap' }}>
          <span aria-hidden="true" style={{ width: 14, height: 14, borderRadius: 7, background: '#FF3B5C', border: `3px solid ${ENCRE}` }} />{filRouge}
        </div>
      )}
    </div>
  );
}
