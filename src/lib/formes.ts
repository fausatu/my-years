'use client';
// La forme (largeur / hauteur) des photos d'une page, pour que les cases la prennent.
import { useEffect, useState } from 'react';
import { dessinDe } from '../components/Art';
import type { Depot, Moment } from './types';

const connues = new Map<string, number>();

export function useFormes(depot: Depot, moments: Moment[]): (number | null)[] {
  const refs = moments.map((m) => (m.imageType === 'photo' ? m.imageRef : null));
  const [, setVu] = useState(0);
  useEffect(() => {
    let vivant = true;
    for (const ref of refs) {
      if (!ref || connues.has(ref)) continue;
      depot.photo(ref).then((url) => {
        const i = new Image();
        i.onload = () => { connues.set(ref, i.naturalWidth / i.naturalHeight); if (vivant) setVu((n) => n + 1); };
        i.src = url;
      }).catch(() => {});
    }
    return () => { vivant = false; };
  }, [depot, refs.join('|')]);
  return moments.map((m, i) => {
    const d = dessinDe(m.imageType, m.imageRef);
    return d ? d.vue[2] / d.vue[3] : refs[i] ? connues.get(refs[i]) ?? null : null;
  });
}
