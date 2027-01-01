// Les mises à jour arrivent toutes seules. À l'ouverture et à chaque retour dans l'app,
// on compare la version en ligne avec celle qui tourne, et on recharge si elle a changé.
const base = process.env.NEXT_PUBLIC_BASE ?? '';
const ici = process.env.NEXT_PUBLIC_VERSION ?? '';

async function verifier() {
  // Jamais pendant qu'on écrit une case : rien de ce qui est en cours ne doit se perdre.
  if (document.querySelector('[data-brouillon]')) return;
  try {
    const r = await fetch(`${base}/version.txt`, { cache: 'no-store' });
    if (!r.ok) return;
    const enLigne = (await r.text()).trim();
    // Une seule tentative par version, pour ne jamais recharger en boucle.
    if (!enLigne || enLigne === ici || sessionStorage.getItem('my-years-maj') === enLigne) return;
    sessionStorage.setItem('my-years-maj', enLigne);
    await (await navigator.serviceWorker?.getRegistration())?.update();
    location.reload();
  } catch { /* hors ligne */ }
}

export function surveiller() {
  if (process.env.NODE_ENV !== 'production' || !ici) return;
  navigator.serviceWorker?.register(`${base}/sw.js`, { updateViaCache: 'none' }).catch(() => {});
  const retour = () => { if (!document.hidden) verifier(); };
  retour();
  document.addEventListener('visibilitychange', retour);
  return () => document.removeEventListener('visibilitychange', retour);
}
