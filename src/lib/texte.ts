let toile: CanvasRenderingContext2D | null = null;

/** Coupe un texte en lignes qui tiennent dans la largeur donnée (le SVG ne le fait pas seul). */
export function lignes(texte: string, largeur: number, police: string, max: number): { lignes: string[]; largeur: number } {
  toile ??= document.createElement('canvas').getContext('2d')!;
  toile.font = police;
  const w = (t: string) => toile!.measureText(t).width;
  const out: string[] = [];
  let cours = '';
  let coupe = false;
  const mots = texte.trim().split(/\s+/);
  for (let i = 0; i < mots.length; i++) {
    let mot = mots[i];
    const essai = cours ? `${cours} ${mot}` : mot;
    if (w(essai) <= largeur) { cours = essai; continue; }
    if (cours) { out.push(cours); cours = ''; }
    while (w(mot) > largeur && mot.length > 1) {
      let n = mot.length - 1;
      while (n > 1 && w(mot.slice(0, n)) > largeur) n--;
      out.push(mot.slice(0, n));
      mot = mot.slice(n);
    }
    cours = mot;
    if (out.length >= max) break;
  }
  if (cours) out.push(cours);
  if (out.length > max) { out.length = max; coupe = true; }
  if (coupe) {
    let d = out[max - 1];
    while (d && w(`${d}…`) > largeur) d = d.slice(0, -1);
    out[max - 1] = `${d.trimEnd()}…`;
  }
  return { lignes: out, largeur: Math.max(...out.map(w), 0) };
}
