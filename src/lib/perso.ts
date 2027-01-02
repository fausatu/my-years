import type { Perso } from './types';

const INTERDIT = /<script|<foreignObject|<image|<use|\son[a-z]+\s*=|href\s*=|javascript:|url\(/i;

/** Lit le fichier d'autocollants personnels. Tout ce qui n'est pas un simple dessin est refusé. */
export function lirePerso(texte: string): Perso[] {
  const liste = (JSON.parse(texte) as { autocollants?: Perso[] }).autocollants;
  if (!Array.isArray(liste) || !liste.length || liste.length > 200) throw new Error('Fichier non reconnu');
  return liste.map(({ cle, nom, art, groupe, scene }) => {
    if (typeof cle !== 'string' || !/^moi\/[a-z0-9-]+$/.test(cle) || typeof nom !== 'string' || typeof art !== 'string' || INTERDIT.test(art)) {
      throw new Error('Fichier non reconnu');
    }
    return { cle, nom: nom.slice(0, 40), art, groupe: typeof groupe === 'string' ? groupe.slice(0, 30) : undefined, scene: scene === true };
  });
}
