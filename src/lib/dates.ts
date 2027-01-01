export const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

/** « 2027-03-13 » à l'heure du téléphone (pas en UTC, sinon la date glisse le soir). */
export function aujourdhui(d = new Date()): string {
  // En mode d'essai, « ?jour=2027-12-31 » dans l'adresse permet de voir un autre jour.
  if (process.env.NEXT_PUBLIC_ESSAI === '1' && typeof location !== 'undefined') {
    const essai = new URLSearchParams(location.search).get('jour');
    if (essai && /^\d{4}-\d{2}-\d{2}$/.test(essai)) return essai;
  }
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export const annee = (jour: string) => Number(jour.slice(0, 4));
export const mois = (jour: string) => Number(jour.slice(5, 7)) - 1;

export function jourEnClair(jour: string): string {
  const [a, m, j] = jour.split('-').map(Number);
  const d = new Date(a, m - 1, j);
  return `${JOURS[d.getDay()]} ${j === 1 ? '1er' : j} ${MOIS[m - 1].toLowerCase()}`;
}
