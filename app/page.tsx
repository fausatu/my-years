'use client';
import dynamic from 'next/dynamic';

// Tout se passe sur le téléphone : l'app n'est pas pré-rendue côté serveur.
const App = dynamic(() => import('../src/components/App'), { ssr: false });
export default function Page() { return <App />; }
