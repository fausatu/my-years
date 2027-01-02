export type TypeImage = 'aucune' | 'photo' | 'dessin' | 'autocollant';

export type Forme = 'bulle' | 'eclat' | 'bandeau';
export type Couleur = 'blanc' | 'jaune' | 'rose' | 'bleu' | 'violet';

/** Un autocollant collé sur une photo : place, taille (t) et angle, relatifs à la photo. */
export type Colle = { nom: string; x: number; y: number; t: number; a: number };

export type Moment = {
  id: string;
  jour: string; // AAAA-MM-JJ
  phrase: string;
  imageType: TypeImage;
  imageRef: string | null; // nom du dessin, de l'autocollant, ou chemin de la photo
  goalId: string | null;
  creeLe: string;
  forme: Forme | null; // forme et couleur du texte, vides pour « Surprise »
  couleur: Couleur | null;
  colles: Colle[];
};

export type Rythme = 'une_fois' | 'plusieurs_fois' | 'regulierement';

export type Goal = {
  id: string;
  annee: number;
  titre: string;
  rythme: Rythme;
  discret: boolean;
  affiche: string | null; // 'tomes', 'parler', 'code', 'sortir', 'nous', 'mer', 'film' ou un autocollant
  etapes: number | null; // nombre de tomes à lire, par exemple
  deja: number; // étapes déjà faites avant l'app
};

export type SaisieGoal = Omit<Goal, 'id'>;

/** Ce qui accompagne une année : le fil rouge et l'enveloppe du 31 décembre. */
export type Annee = { filRouge: string | null; enveloppe: string | null };

export type Saisie = {
  jour: string;
  phrase: string;
  imageType: TypeImage;
  imageRef: string | null;
  goalId: string | null;
  colles: Colle[];
  photo?: Blob; // photo nouvellement choisie, pas encore enregistrée
};

export type Perso = { cle: string; nom: string; art: string; groupe?: string; scene?: boolean };

export interface Depot {
  moments(annee: number): Promise<Moment[]>;
  goals(annee: number): Promise<Goal[]>;
  enregistrer(saisie: Saisie, avant?: Moment): Promise<Moment>;
  supprimer(moment: Moment): Promise<void>;
  /** Les autocollants personnels, gardés en base privée et jamais dans le code. */
  perso(): Promise<Perso[]>;
  importerPerso(liste: Perso[]): Promise<void>;
  habiller(moment: Moment, forme: Forme | null, couleur: Couleur | null): Promise<Moment>;
  enregistrerGoal(goal: SaisieGoal, avant?: Goal): Promise<Goal>;
  /** « Je n'en ai plus envie » : le goal quitte le mur, ses cases restent dans le livre. */
  retirerGoal(goal: Goal): Promise<void>;
  infos(annee: number): Promise<Annee>;
  /** Les années qui ont déjà quelque chose. */
  annees(): Promise<number[]>;
  /** Adresse affichable d'une photo. */
  photo(ref: string): Promise<string>;
}
