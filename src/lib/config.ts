// Adresse et clé publique de la base Supabase (la même que Mon budget, pour l'instant).
// La clé « publishable » peut être publique : sans connexion elle ne donne accès à rien (voir base/schema.sql).
// Ne jamais mettre ici une clé « secret » ou « service_role ».
// Pour déménager dans une autre base, il suffit de changer ces deux lignes.
export const URL_BASE = 'https://fobfvfnfdyfgolowpwej.supabase.co';
export const CLE_PUBLIQUE = 'sb_publishable_v0fE2D3ijDUY6zgn2Ij0vA_DO78Us6J';

/** Mode d'essai : rien ne part sur internet, tout reste dans ce navigateur. */
export const ESSAI = process.env.NEXT_PUBLIC_ESSAI === '1';
