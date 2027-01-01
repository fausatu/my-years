export type TypeImage = 'aucune' | 'photo' | 'dessin' | 'autocollant';

export type Moment = {
  id: string;
  jour: string; // AAAA-MM-JJ
  phrase: string;
  imageType: TypeImage;
  imageRef: string | null; // nom du dessin, de l'autocollant, ou chemin de la photo
  goalId: string | null;
  creeLe: string;
};

export type Goal = { id: string; annee: number; titre: string };

export type Saisie = {
  jour: string;
  phrase: string;
  imageType: TypeImage;
  imageRef: string | null;
  goalId: string | null;
  photo?: Blob; // photo nouvellement choisie, pas encore enregistrée
};

export interface Depot {
  moments(annee: number): Promise<Moment[]>;
  goals(annee: number): Promise<Goal[]>;
  enregistrer(saisie: Saisie, avant?: Moment): Promise<Moment>;
  supprimer(moment: Moment): Promise<void>;
  /** Adresse affichable d'une photo. */
  photo(ref: string): Promise<string>;
}
