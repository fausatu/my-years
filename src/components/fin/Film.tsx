'use client';
import { useEffect, useMemo, useRef } from 'react';
import { MOIS, mois } from '../../lib/dates';
import { useManque } from '../../lib/ecran';
import { lignes } from '../../lib/texte';
import type { Depot, Goal, Moment } from '../../lib/types';
import { Art } from '../Art';
import { ENCRE, Rayons } from '../decor';
import { ArtGoal, cleAffiche, fini } from '../goals/art';
import { couverture } from '../MesAnnees';
import { useForme } from '../OpenCase';
import PhraseSeule from '../PhraseSeule';

/*
 * Le film du 31 décembre, repris de la planche : la nuit, le livre qui tombe et s'ouvre, la boucle
 * temporelle, trois moments de l'année, le bilan, le tome rangé, puis le mot scellé.
 * Tout est en CSS : chaque élément qui bouge reçoit sa propre animation.
 */
const DELA = "'Dela Gothic One', sans-serif";
const REBOND = 'cubic-bezier(.2,1.6,.4,1)';
const DOUX = 'cubic-bezier(.15,.8,.25,1)';
const VIF = 'cubic-bezier(.6,0,.9,.4)';
type Cle = [number, string, string?];

function fabrique(duree: number) {
  const regles: string[] = [];
  /** Renvoie le style qui anime un élément selon des étapes [seconde, css, courbe]. */
  const an = (cles: Cle[], origine = 'center', boite = true): React.CSSProperties => {
    const nom = `film${regles.length}`;
    const tout: Cle[] = cles[cles.length - 1][0] >= duree ? cles : [...cles, [duree, cles[cles.length - 1][1]]];
    regles.push(`@keyframes ${nom}{${tout.map(([t, css, c]) => `${((Math.max(0, t) / duree) * 100).toFixed(3)}%{${css}${c ? `;animation-timing-function:${c}` : ''}}`).join('')}}`);
    return { animation: `${nom} ${duree}s linear 1 both`, transformOrigin: origine, transformBox: boite ? 'fill-box' : undefined };
  };
  const pop = (t: number, depuis = 'scale(0)', d = 0.45, courbe = REBOND) =>
    an([[0, `transform:${depuis};opacity:0`], [t - 0.01, `transform:${depuis};opacity:0`], [t, `transform:${depuis};opacity:1`, courbe], [t + d, 'transform:none;opacity:1']]);
  const scene = (a: number, b: number) =>
    an(a === 0 ? [[0, 'opacity:1'], [b - 0.01, 'opacity:1'], [b, 'opacity:0']]
      : [[0, 'opacity:0'], [a - 0.01, 'opacity:0'], [a, 'opacity:1'], ...(b < duree ? ([[b - 0.01, 'opacity:1'], [b, 'opacity:0']] as Cle[]) : [])], 'center', false);
  return { regles, an, pop, scene };
}

const Toile = ({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) => (
  <svg viewBox="0 0 390 844" width={390} height={844} style={{ position: 'absolute', left: 0, top: 0, ...style }}>{children}</svg>
);
const Titre = ({ x, y, t, c = ENCRE, ancre = 'middle', children }: { x: number; y: number; t: number; c?: string; ancre?: 'start' | 'middle'; children: React.ReactNode }) => (
  <text x={x} y={y} fontSize={t} fill={c} textAnchor={ancre} style={{ fontFamily: DELA }}>{children}</text>
);
const Bande = ({ l }: { l: number }) => (
  <g transform="rotate(-2 120 50)">
    <rect x={21} y={30} width={l} height={48} fill={ENCRE} />
    <rect x={15} y={24} width={l} height={48} fill="#FFE600" stroke={ENCRE} strokeWidth={4.5} />
  </g>
);
const etoile = (cx: number, cy: number, r: number) =>
  Array.from({ length: 36 }, (_, i) => {
    const a = (i * Math.PI) / 18 - Math.PI / 2, q = i % 2 ? r * 0.76 : r;
    return `${cx + q * Math.cos(a)},${cy + q * Math.sin(a)}`;
  }).join(' ');

/** Une image d'un moment dans un rectangle, ou sa phrase quand il n'y a pas d'image. */
function Image({ depot, m, x, y, l, h, rang }: { depot: Depot; m: Moment; x: number; y: number; l: number; h: number; rang: number }) {
  if (m.imageType === 'aucune') return <PhraseSeule phrase={m.phrase} b={{ x, y, l, h }} decor={rang % 3} />;
  return <Art depot={depot} type={m.imageType} nom={m.imageRef} colles={m.colles} x={x} y={y} l={l} h={h} />;
}

/** Un moment en grand : le cadre prend la forme de l'image, rien n'est coupé. */
function Grand({ depot, m, rang }: { depot: Depot; m: Moment; rang: number }) {
  const forme = useForme(depot, m);
  const l = m.imageType === 'aucune' ? 336 : Math.min(336, 440 * forme);
  const h = m.imageType === 'aucune' ? 336 : l / forme;
  const x = 195 - l / 2, y = 360 - h / 2;
  const phrase = lignes(m.phrase, 270, `400 22px ${DELA}`, 2).lignes;
  const yLegende = y + h + 40;
  return (
    <>
      <polygon points={`${x - 7},${y - 7} ${x + l + 23},${y - 7} ${x + l + 23},${y + h + 23} ${x - 7},${y + h + 39}`} fill={ENCRE} />
      <polygon points={`${x - 15},${y - 15} ${x + l + 15},${y - 15} ${x + l + 15},${y + h + 15} ${x - 15},${y + h + 31}`} fill="#fff" stroke={ENCRE} strokeWidth={5} strokeLinejoin="round" />
      <Image depot={depot} m={m} x={x} y={y} l={l} h={h} rang={rang} />
      <rect x={x} y={y} width={l} height={h} fill="none" stroke={ENCRE} strokeWidth={4.5} />
      {m.imageType !== 'aucune' && (
        <>
          <rect x={51} y={yLegende + 6} width={300} height={22 + phrase.length * 31} fill={ENCRE} />
          <rect x={45} y={yLegende} width={300} height={22 + phrase.length * 31} fill="#FFE600" stroke={ENCRE} strokeWidth={4.5} />
          {phrase.map((t, i) => <Titre key={i} x={195} y={yLegende + 36 + i * 31} t={22}>{t}</Titre>)}
        </>
      )}
    </>
  );
}

/** Trois moments répartis sur l'année, ceux qui ont une image d'abord. */
export function choisirMoments(moments: Moment[]) {
  const tri = [...moments].sort((a, b) => a.jour.localeCompare(b.jour));
  const avecImage = tri.filter((m) => m.imageType !== 'aucune');
  const source = avecImage.length >= 3 ? avecImage : tri;
  if (source.length <= 3) return source;
  return [0, 0.5, 1].map((p) => source[Math.round(p * (source.length - 1))]);
}

const spirale = (depart: number) => {
  const pts: string[] = [];
  for (const cote of [0, 1]) {
    for (let i = 0; i <= 60; i++) {
      const j = cote ? 60 - i : i, r = 6 * Math.pow(1.085, j), t = depart + j * 0.14 + (cote ? 0.56 : 0);
      pts.push(`${(r * Math.cos(t)).toFixed(0)} ${(r * Math.sin(t)).toFixed(0)}`);
    }
  }
  return `M${pts.join('L')}Z`;
};

type Props = { depot: Depot; annee: number; moments: Moment[]; goals: Goal[]; motScelle: boolean; onFini: () => void };

export default function Film({ depot, annee, moments, goals, motScelle, onFini }: Props) {
  const d = useManque();
  const choisis = useMemo(() => choisirMoments(moments), [moments]);
  const n = choisis.length;
  const BOUCLE = 6.7, MOMENTS = 12.1, BILAN = MOMENTS + n * 3, RANGE = BILAN + 6.9, MOT = RANGE + 4.8;
  const duree = motScelle ? MOT + 5.6 : MOT;

  const finir = useRef(onFini);
  finir.current = onFini;
  useEffect(() => {
    const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = setTimeout(() => finir.current(), (calme ? 0 : duree) * 1000);
    return () => clearTimeout(t);
  }, [duree]);

  const { regles, an, pop, scene } = fabrique(duree);
  const tombe = an([[0, 'transform:translateY(-800px) rotate(-14deg)'], [2.85, 'transform:translateY(-800px) rotate(-14deg)', VIF], [3.3, 'transform:translateY(0) rotate(3deg) scale(1.04,.94)', REBOND], [3.6, 'transform:none'], [4.2, 'transform:none'], [4.28, 'transform:rotate(-2.5deg)'], [4.36, 'transform:rotate(2.5deg)'], [4.44, 'transform:rotate(-2.5deg)'], [4.52, 'transform:rotate(2.5deg)'], [4.6, 'transform:none', VIF], [5.4, 'transform:translateX(26px) scale(1)'], [5.9, 'transform:translateX(24px) scale(1.03)', 'cubic-bezier(.5,0,.75,.6)'], [6.7, 'transform:translateX(0) scale(3.4)']], '50% 50%', false);
  const ouvre = an([[0, 'transform:rotateY(0)'], [4.6, 'transform:rotateY(0)', 'cubic-bezier(.5,0,.3,1)'], [5.4, 'transform:rotateY(-158deg)']], '0 50%', false);
  const T0 = BOUCLE, T1 = MOMENTS;
  const tourne = an([[0, 'transform:rotate(0deg) scale(.15)'], [T0, 'transform:rotate(0deg) scale(.15)', DOUX], [T0 + 0.6, 'transform:rotate(-200deg) scale(1)'], [T1 - 0.5, 'transform:rotate(-1200deg) scale(1.15)', VIF], [T1, 'transform:rotate(-1600deg) scale(3)']], '0 0', false);
  const nomsMois = ['DÉC', 'OCT', 'AOÛT', 'JUIN', 'AVR', 'FÉV', 'JANV'];
  const grands = goals.filter((g) => g.affiche === 'tomes').slice(0, 1);
  const petits = goals.filter((g) => g.affiche !== 'tomes').map((g) => ({ g, c: moments.filter((m) => m.goalId === g.id) })).sort((a, b) => b.c.length - a.c.length).slice(0, 4);
  const total = moments.length;
  const paliers = Array.from({ length: Math.min(13, total) }, (_, i) => Math.round(((i + 1) / Math.min(13, total)) * total));
  if (!paliers.length) paliers.push(0);

  const page = [[18, 18, 264, 200], [18, 236, 120, 180], [146, 230, 136, 186]];

  return (
    <div style={{ position: 'relative', height: 844 - d, overflow: 'hidden', background: ENCRE }}>
      <div role="img" aria-label="Le film de ton année" style={{ position: 'absolute', left: 0, top: -d / 2, width: 390, height: 844, overflow: 'hidden' }}>
        {/* la nuit du 31 */}
        <Toile style={scene(0, 2.8)}>
          <rect width={390} height={844} fill={ENCRE} />
          <g style={an([[0, 'opacity:0'], [0.35, 'opacity:0'], [0.4, 'opacity:1'], [0.5, 'opacity:.15'], [0.62, 'opacity:1'], [0.72, 'opacity:.3'], [0.85, 'opacity:1']], 'center', false)}>
            {[[90, 0.1], [54, 0.16], [28, 0.3], [12, 0.8]].map(([w, o]) => <path key={w} d="M-10 150L120 196 400 170" stroke="#FF3B5C" strokeWidth={w} opacity={o} fill="none" />)}
            <path d="M-10 150L120 196 400 170" stroke="#FFD5DC" strokeWidth={4} strokeDasharray="3 9" fill="none" />
          </g>
          <g style={pop(0.9, 'scale(2.6)', 0.35, DOUX)}><Titre x={195} y={410} t={110} c="#fff">31</Titre></g>
          <g style={pop(1.25, 'translateY(60px)', 0.35, DOUX)}><Titre x={195} y={466} t={36} c="#FFE600">décembre</Titre></g>
        </Toile>

        {/* le livre tombe, tremble, s'ouvre sur ses vraies cases */}
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#5B2BE0', ...scene(2.8, BOUCLE) }}>
          <Toile><Rayons h={844} cx={195} cy={422} /></Toile>
          <div style={{ position: 'absolute', left: 45, top: 202, width: 300, height: 440, perspective: 1400 }}>
            <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', ...tombe }}>
              <svg viewBox="0 0 300 440" width={300} height={440} style={{ position: 'absolute' }}>
                <rect width={300} height={440} fill="#fff" stroke={ENCRE} strokeWidth={6} />
                {choisis.map((m, i) => {
                  const [x, y, l, h] = page[i];
                  return (
                    <g key={m.id}>
                      <clipPath id={`fp${i}`}><rect x={x} y={y} width={l} height={h} /></clipPath>
                      <g clipPath={`url(#fp${i})`}><Art depot={depot} type={m.imageType === 'aucune' ? 'autocollant' : m.imageType} nom={m.imageType === 'aucune' ? 'etoile' : m.imageRef} colles={m.colles} x={x} y={y} l={l} h={h} /></g>
                      <rect x={x} y={y} width={l} height={h} fill="none" stroke={ENCRE} strokeWidth={5} />
                    </g>
                  );
                })}
              </svg>
              <div style={{ position: 'absolute', inset: 0, background: '#1CCBEF', border: `5px solid ${ENCRE}`, ...ouvre }} />
              <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', overflow: 'hidden', background: ENCRE, border: `5px solid ${ENCRE}`, ...ouvre }}>
                <svg viewBox="20 82 342 440" width={290} height={430} preserveAspectRatio="xMidYMid slice" dangerouslySetInnerHTML={{ __html: couverture(annee) }} />
              </div>
            </div>
          </div>
        </div>

        {/* la boucle temporelle */}
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', ...scene(BOUCLE, MOMENTS) }}>
          <Toile>
            <rect width={390} height={844} fill={ENCRE} />
            <g transform="translate(195 422)">
              <g style={tourne}>
                {['#5B2BE0', '#FF2E88', '#6B3DF0', '#1CCBEF', '#5B2BE0', '#FFE600'].map((c, i) => <path key={i} d={spirale((i * Math.PI) / 3)} fill={c} stroke={ENCRE} strokeWidth={4} strokeLinejoin="round" />)}
              </g>
              {nomsMois.map((m, i) => {
                const b = T0 + 0.35 + i * 0.5, angle = i * 2.2, X = 150 * Math.cos(angle), Y = 260 * Math.sin(angle);
                const vole = an([[0, 'transform:scale(1.5);opacity:0'], [b - 0.01, 'transform:scale(1.5);opacity:0'], [b, 'transform:scale(1.5);opacity:1', VIF], [b + 0.9, `transform:translate(${-X * 0.95}px,${-Y * 0.95}px) scale(.1) rotate(-200deg);opacity:1`], [b + 0.91, 'transform:scale(.1);opacity:0']]);
                return (
                  <g key={m} transform={`translate(${X * 0.8} ${Y * 0.9})`}>
                    <g style={vole}>
                      <rect x={-52} y={-22} width={104} height={44} fill={i % 2 ? '#FFE600' : '#fff'} stroke={ENCRE} strokeWidth={4.5} />
                      <Titre x={0} y={9} t={24}>{m}</Titre>
                    </g>
                  </g>
                );
              })}
            </g>
          </Toile>
        </div>

        {/* trois moments, chacun entier */}
        {choisis.map((m, i) => {
          const a = MOMENTS + i * 3;
          const entre = ['translateX(-420px)', 'translateX(420px)', 'translateY(-760px)'][i];
          return (
            <div key={m.id} style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#5B2BE0', ...scene(a, a + 3) }}>
              <Toile>
                <Rayons h={844} cx={195} cy={390} />
                <g style={an([[0, `transform:${entre}`], [a, `transform:${entre}`, DOUX], [a + 0.45, 'transform:none']], 'center', false)}>
                  <g style={an([[0, 'transform:scale(.94)'], [a, 'transform:scale(.94)', 'ease-out'], [a + 3, 'transform:none']], '195px 380px', false)}>
                    <Grand depot={depot} m={m} rang={i} />
                  </g>
                </g>
                <g style={pop(a + 0.3, 'translateX(-200px)', 0.3, DOUX)}><Bande l={190} /><Titre x={32} y={57} t={24} ancre="start">{MOIS[mois(m.jour)]}</Titre></g>
              </Toile>
            </div>
          );
        })}

        {/* le bilan */}
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#5B2BE0', ...scene(BILAN, RANGE) }}>
          <Toile>
            <Rayons h={844} cx={195} cy={230} />
            <path d="M0 742L390 712V844H0Z" fill="#fff" />
            <path d="M0 742L390 712" stroke={ENCRE} strokeWidth={5} />
            <Bande l={252} />
            <Titre x={32} y={59} t={25} ancre="start">Mon année</Titre>
            <g style={an([[0, 'transform:scale(0) rotate(-120deg)'], [BILAN + 0.1, 'transform:scale(0) rotate(-120deg)', REBOND], [BILAN + 0.7, 'transform:none'], [BILAN + 1.9, 'transform:none'], [BILAN + 2, 'transform:scale(1.1)', REBOND], [BILAN + 2.3, 'transform:none']])}>
              <polygon points={etoile(195, 236, 142)} fill={ENCRE} />
              <polygon points={etoile(195, 230, 138)} fill="#FFE600" stroke={ENCRE} strokeWidth={5} strokeLinejoin="round" />
            </g>
            {paliers.map((v, i) => {
              const t = BILAN + 0.6 + i * 0.105, dernier = i === paliers.length - 1;
              return (
                <g key={i} style={an([[0, 'opacity:0'], [t - 0.005, 'opacity:0'], [t, 'opacity:1'], ...(dernier ? [] : ([[t + 0.1, 'opacity:1'], [t + 0.105, 'opacity:0']] as Cle[]))], 'center', false)}>
                  <Titre x={195} y={244} t={72}>{v}</Titre>
                </g>
              );
            })}
            <g style={pop(BILAN + 0.6, 'translateY(20px)', 0.3, DOUX)}><Titre x={195} y={274} t={17}>{total > 1 ? 'moments à toi' : 'moment à toi'}</Titre></g>
            {grands.map((g) => {
              const c = moments.filter((m) => m.goalId === g.id);
              return (
                <g key={g.id} style={pop(BILAN + 2.3, 'translateY(500px) rotate(12deg)', 0.45, DOUX)}>
                  <rect x={20} y={380} width={360} height={200} fill={ENCRE} />
                  <rect x={14} y={374} width={360} height={200} fill="#fff" stroke={ENCRE} strokeWidth={4.5} />
                  <ArtGoal cle={cleAffiche(g)} goal={g} cases={c} x={22} y={382} l={344} h={150} />
                  <Titre x={28} y={563} t={19} ancre="start">{lignes(g.titre, 250, `400 19px ${DELA}`, 1).lignes[0]}</Titre>
                  {fini(g, c) && (
                    <g transform="translate(306 556) rotate(-10)">
                      <g style={pop(BILAN + 4.1, 'scale(4)', 0.22, VIF)}>
                        <rect x={-46} y={-19} width={92} height={38} fill="#FF2E88" stroke={ENCRE} strokeWidth={4.5} />
                        <Titre x={0} y={7} t={18}>FINI !</Titre>
                      </g>
                    </g>
                  )}
                </g>
              );
            })}
            {petits.map(({ g, c }, i) => (
              <g key={g.id} style={pop(BILAN + 4.6 + i * 0.15, 'translateY(300px) rotate(20deg)', 0.4)}>
                <rect x={18 + i * 92} y={608} width={84} height={104} fill={ENCRE} />
                <rect x={14 + i * 92} y={604} width={84} height={104} fill="#fff" stroke={ENCRE} strokeWidth={4} />
                <ArtGoal cle={cleAffiche(g)} goal={g} cases={c} x={20 + i * 92} y={610} l={72} h={66} />
                <text x={56 + i * 92} y={697} textAnchor="middle" fontSize={13} fill={ENCRE}>{c.length > 1 ? `${c.length} cases` : c.length ? '1 case' : ''}</text>
              </g>
            ))}
          </Toile>
        </div>

        {/* le tome est rangé */}
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#FF2E88', ...scene(RANGE, motScelle ? MOT : duree) }}>
          <Toile>
            <Rayons h={772} cx={195} cy={330} />
            <g style={an([[0, 'transform:scale(1.5)'], [RANGE, 'transform:scale(1.5)', DOUX], [RANGE + 0.9, 'transform:none']], '195px 320px', false)}>
              <g dangerouslySetInnerHTML={{ __html: couverture(annee) }} />
            </g>
            <path d="M0 772H390V844H0Z" fill="#fff" />
            <path d="M0 772H390" stroke={ENCRE} strokeWidth={5} />
            <g style={pop(RANGE + 0.9, 'translateY(70px)', 0.35, DOUX)}><Titre x={195} y={806} t={22}>À toi, {annee + 1}</Titre></g>
            <g style={pop(RANGE + 1.3, 'translateY(-60px) scale(.5)', 0.5)}>
              <rect x={68} y={619} width={43} height={134} fill={ENCRE} fillOpacity={0.35} stroke="#fff" strokeWidth={3.5} strokeDasharray="9 7" />
              <text transform="translate(95 686) rotate(-90)" textAnchor="middle" fontSize={16} fill="#fff">{annee + 1}, à suivre</text>
            </g>
            {Array.from({ length: 22 }, (_, i) => {
              const x = (i * 97) % 372 + 8, t = RANGE + ((i * 7) % 12) / 10, rot = 200 + ((i * 131) % 420);
              return (
                <g key={i} style={an([[0, 'transform:translateY(-60px);opacity:0'], [t, 'transform:translateY(-60px);opacity:1'], [t + 2.6, `transform:translateY(900px) rotate(${rot}deg);opacity:1`]])}>
                  <rect x={x} y={-20} width={i % 2 ? 10 : 14} height={i % 3 ? 18 : 10} fill={['#FFE600', '#FF2E88', '#1CCBEF', '#fff'][i % 4]} stroke={ENCRE} strokeWidth={2.5} />
                </g>
              );
            })}
          </Toile>
        </div>

        {/* le mot scellé */}
        {motScelle && (
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#5B2BE0', ...scene(MOT, duree) }}>
            <Toile>
              <Rayons h={844} cx={195} cy={400} />
              <g transform="translate(45 290)">
                <g style={pop(MOT + 0.15, 'translateY(-620px) rotate(-25deg)', 0.6)}>
                  <g style={an([[0, 'transform:none'], [MOT + 1.9, 'transform:none'], ...Array.from({ length: 6 }, (_, i) => [MOT + 2 + i * 0.09, `transform:rotate(${i % 2 ? -3 : 3}deg)`] as Cle), [MOT + 2.6, 'transform:none']])}>
                    <Enveloppe />
                  </g>
                </g>
              </g>
              <g style={pop(MOT + 0.9, 'translateY(-30px)', 0.35, DOUX)}><Titre x={195} y={214} t={29} c="#fff">Un mot pour toi</Titre></g>
              <g style={pop(MOT + 1.3, 'scale(.4) rotate(-8deg)', 0.4)}>
                <rect x={57} y={546} width={288} height={86} fill={ENCRE} />
                <rect x={51} y={540} width={288} height={86} fill="#FFE600" stroke={ENCRE} strokeWidth={4.5} />
                <Titre x={195} y={576} t={20}>À ouvrir</Titre>
                <Titre x={195} y={607} t={20}>le 31 décembre</Titre>
              </g>
            </Toile>
          </div>
        )}
        <div style={{ position: 'absolute', inset: 0, background: '#fff', pointerEvents: 'none', ...an([[0, 'opacity:0'], [MOMENTS - 0.35, 'opacity:0'], [MOMENTS - 0.05, 'opacity:1'], [MOMENTS + 0.3, 'opacity:0']], 'center', false) }} />
      </div>
      <style dangerouslySetInnerHTML={{ __html: regles.join('') }} />
      <button className="lien abs" onClick={onFini} style={{ right: 8, bottom: 6, color: '#fff', background: 'rgba(21,10,53,.55)', textDecoration: 'none', padding: '0 14px', height: 38 }}>Passer</button>
    </div>
  );
}

export function Enveloppe() {
  return (
    <>
      <path d="M0 0H300V196H0Z" fill={ENCRE} transform="translate(8 8)" />
      <path d="M0 0H300V196H0Z" fill="#fff" stroke={ENCRE} strokeWidth={5.5} strokeLinejoin="round" />
      <path d="M0 196L118 92M300 196L182 92" stroke={ENCRE} strokeWidth={4.5} />
      <path d="M0 0H300L150 122Z" fill="#FFE600" stroke={ENCRE} strokeWidth={5.5} strokeLinejoin="round" />
      <circle cx={153} cy={111} r={35} fill={ENCRE} />
      <circle cx={150} cy={107} r={35} fill="#FF3B5C" stroke={ENCRE} strokeWidth={5} />
      <path d="M150 87L155 101 170 101.800 158.500 111 162 126 150 118 138 126 141.500 111 130 101.800 145 101Z" fill="#fff" />
    </>
  );
}
