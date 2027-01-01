import type { Metadata, Viewport } from 'next';
import './globals.css';

const base = process.env.NEXT_PUBLIC_BASE ?? '';

export const metadata: Metadata = {
  title: 'My Years',
  manifest: `${base}/manifest.webmanifest`,
  robots: { index: false, follow: false },
  icons: { icon: `${base}/icones/icone-192.png`, apple: `${base}/icones/icone-180.png` },
  appleWebApp: { capable: true, title: 'My Years' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#5B2BE0' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <head>
        <style>{`@font-face{font-family:'Dela Gothic One';src:url(${base}/fonts/dela.woff2) format('woff2');font-display:swap}
@font-face{font-family:'Lexend';font-weight:400 600;src:url(${base}/fonts/lexend.woff2) format('woff2');font-display:swap}`}</style>
      </head>
      <body>{children}</body>
    </html>
  );
}
