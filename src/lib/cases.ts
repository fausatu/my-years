// La mise en page d'une page du livre. Trois moments au plus, dans l'ordre de lecture.
// Parmi quelques découpages, on garde celui où les photos remplissent le mieux leur case.
export type Pt = [number, number][]; // haut gauche, haut droit, bas droit, bas gauche

const G = 14, D = 348, H = 14, B = 608, W = D - G;
const PHRASE = 44; // place prise par une phrase courte
const borne = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/** Part de la case couverte par la photo quand on la montre en entier. */
function remplit(q: Pt, forme: number, PHRASE: number) {
  const l = Math.min(q[1][0], q[2][0]) - Math.max(q[0][0], q[3][0]) - 12;
  const h = Math.min(q[2][1], q[3][1]) - Math.max(q[0][1], q[1][1]) - PHRASE - 12;
  if (l <= 0 || h <= 0) return 0;
  const a = Math.min(l, h * forme), b = a / forme;
  return (a * b) / ((l + 12) * (h + PHRASE + 12));
}

// Deux rangées : le trait entre elles penche un peu. Deux colonnes : pareil.
const rangHaut = (x0: number, x1: number, y: number): Pt => [[x0, H], [x1, H], [x1, y - 11], [x0, y + 11]];
const rangBas = (x0: number, x1: number, y: number): Pt => [[x0, y + 27], [x1, y + 5], [x1, B], [x0, B]];
const colonne = (x0: number, x1: number, y0: number, y1: number, penche: [number, number]): Pt =>
  [[x0 + penche[0], y0], [x1 + penche[1], y0], [x1 - penche[1], y1], [x0 - penche[0], y1]];

const largeurPour = (forme: number | null, h: number, defaut: number, min: number, max: number) =>
  forme ? borne(forme * (h - 14) + 14, min, max) : defaut;

/** « formes » : la forme de chaque photo, ou null quand la case s'adapte à tout (dessin, autocollant, phrase, « À suivre »). */
export function disposer(formes: (number | null)[], phrase: (i: number, q: Pt) => number = () => PHRASE): Pt[] {
  const n = formes.length;
  if (n <= 1) return [[[G, H], [D, H], [D, B], [G, B]]];
  const choix: Pt[][] = [];
  const pas = (min: number, max: number, saut: number) => Array.from({ length: Math.floor((max - min) / saut) + 1 }, (_, i) => min + i * saut);
  if (n === 2) {
    const [a, b] = formes;
    // l'une sur l'autre, ou côte à côte
    for (const y of [360, 420, ...pas(220, 440, 20)]) choix.push([rangHaut(G, D, y), rangBas(G, D, y)]);
    const la = a ? largeurPour(a, B - H, W / 2, 140, W - 152) : b ? W - 12 - largeurPour(b, B - H, W / 2, 140, W - 152) : W / 2 - 6;
    for (const x of [G + la, ...pas(160, 208, 16)]) choix.push([[[G, H], [x + 6, H], [x - 6, B], [G, B]], [[x + 18, H], [D, H], [D, B], [x + 6, B]]]);
  } else {
    const [a, b, c] = formes;
    // le découpage de la planche : une grande en haut, deux en bas
    choix.push([rangHaut(G, D, 349), [[G, 376], [176, 365], [164, B], [G, B]], [[192, 364], [D, 354], [D, B], [180, B]]]);
    // deux en haut, une en bas
    for (const y of pas(240, 430, 19)) choix.push([rangHaut(G, D, y), [[G, y + 27], [176, y + 16], [164, B], [G, B]], [[192, y + 15], [D, y + 5], [D, B], [180, B]]]);
    for (const y of [360, 420, ...pas(240, 400, 20)]) {
      const la = largeurPour(a, y - H, b ? W - 12 - largeurPour(b, y - H, W / 2, 140, W - 152) : W / 2 - 6, 140, W - 152);
      const x = G + la;
      choix.push([
        [[G, H], [x + 5, H], [x - 5, y - 11 * (x - G) / W], [G, y + 11]],
        [[x + 17, H], [D, H], [D, y - 11], [x + 7, y + 11 - 22 * (x + 7 - G) / W]],
        rangBas(G, D, y),
      ]);
    }
    // une grande colonne à gauche ou à droite, deux l'une sur l'autre à côté
    const lg = largeurPour(a, B - H, 176, 160, 182);
    choix.push([colonne(G, G + lg, H, B, [0, 0]), colonne(G + lg + 12, D, H, 303, [0, 0]), colonne(G + lg + 12, D, 315, B, [0, 0])]);
    const ld = largeurPour(c, B - H, 176, 160, 182);
    choix.push([colonne(G, D - ld - 12, H, 303, [0, 0]), colonne(G, D - ld - 12, 315, B, [0, 0]), colonne(D - ld, D, H, B, [0, 0])]);
  }
  // Sans photo, le premier découpage (celui de la planche) l'emporte.
  const note = (qs: Pt[]) => {
    const notes = formes.flatMap((f, i) => (f ? [remplit(qs[i], f, phrase(i, qs[i]))] : []));
    // Une phrase qui mange plus du tiers de sa case compte contre ce découpage.
    const serre = qs.reduce((s, q, i) => s + Math.max(0, phrase(i, q) / (Math.min(q[2][1], q[3][1]) - Math.max(q[0][1], q[1][1])) - 0.33), 0);
    return (notes.length ? notes.reduce((s, x) => s + x, 0) / notes.length + Math.min(...notes) : 0) - 2 * serre;
  };
  return choix.reduce((m, q) => (note(q) > note(m) + 0.02 ? q : m), choix[0]);
}

// Un dessin ou un autocollant prend une rangée entière, presque à sa forme : c'est la case qui s'adapte,
// pas l'image qu'on coupe. Les autres moments se partagent une rangée à deux. Deux rangées par page.

/** Les moments d'une page, rangée par rangée (leurs places dans la liste). */
function rangees(pleines: boolean[]): number[][] {
  const out: number[][] = [];
  pleines.forEach((p, i) => {
    const derniere = out[out.length - 1];
    if (!p && derniere && derniere.length === 1 && !pleines[derniere[0]]) derniere.push(i);
    else out.push([i]);
  });
  return out;
}

/** Est-ce que ces cases tiennent sur une page ? */
export const tient = (pleines: boolean[]) => pleines.length <= 3 && (!pleines.includes(true) || rangees(pleines).length <= 2);

const HAUT: Pt = [[G, H], [D, H], [D, 304], [G, 316]];
const BAS: Pt = [[G, 336], [D, 324], [D, B], [G, B]];
const MILIEU: Pt = [[G, 163], [D, 163], [D, 459], [G, 459]];

/** La page quand au moins une case est pleine. */
export function enRangees(pleines: boolean[], formes: (number | null)[] = []): Pt[] {
  const r = rangees(pleines);
  const out: Pt[] = [];
  r.forEach((cases, k) => {
    const q = r.length === 1 ? MILIEU : k === 0 ? HAUT : BAS;
    if (cases.length === 1) { out[cases[0]] = q; return; }
    const [hg, hd, bd, bg] = q;
    const y = (a: number[], b: number[], x: number) => a[1] + ((b[1] - a[1]) * (x - G)) / W;
    // Chaque photo a la largeur de sa forme ; sa voisine (ou « À suivre ») prend le reste.
    const [a, b] = [formes[cases[0]] ?? null, formes[cases[1]] ?? null];
    const h = B - q[1][1] > 0 ? q[2][1] - q[1][1] : 280;
    const large = (f: number | null, autre: number) => largeurPour(f, h, autre, 140, W - 152);
    const x = G + (a ? large(a, W / 2) : b ? W - 14 - large(b, W / 2) : W / 2 - 7);
    out[cases[0]] = [hg, [x + 6, y(hg, hd, x + 6)], [x - 6, y(bg, bd, x - 6)], bg];
    out[cases[1]] = [[x + 20, y(hg, hd, x + 20)], hd, bd, [x + 8, y(bg, bd, x + 8)]];
  });
  return out;
}
