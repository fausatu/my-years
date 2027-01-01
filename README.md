# My Years

Mon année racontée comme une BD. L'app est privée.

## Ce qui marche

Le livre de l'année dont les pages tournent, l'ajout d'un moment, l'ouverture d'une case (modifier, supprimer), un code ou l'empreinte pour entrer.
Les pages Goals et Mes années viennent ensuite.

## Lancer l'app sur l'ordinateur

1. Installer [Node.js](https://nodejs.org) (version 22 ou plus).
2. Dans le dossier du projet, `npm install` une seule fois.
3. `npm run essai` puis ouvrir http://localhost:3000. En mode essai rien ne part sur internet, les moments restent dans le navigateur. Sous Windows PowerShell, taper `$env:NEXT_PUBLIC_ESSAI=1; npm run dev`.
4. `npm run dev` pour la vraie version, avec le compte de Mon budget.

## Où est quoi

| Dossier | Contenu |
| --- | --- |
| `src/components` | Les écrans. `Book.tsx` est le livre, `AddCase.tsx` l'ajout, `OpenCase.tsx` la case ouverte, `Porte.tsx` la connexion et le code |
| `src/art` | Les dessins de la planche |
| `src/lib` | Les dates, la base de données, le verrou |
| `base/schema.sql` | Les tables et les règles de sécurité |

## Un petit bout à faire

Ouvre `src/lib/dates.ts` et regarde la liste `MOIS`. Change un nom de mois, lance `npm run essai`, regarde l'en-tête du livre, puis remets-le.

Ensuite ouvre `src/components/Art.tsx`, trouve `AUTOCOLLANTS` et change la couleur `fond` d'un autocollant. C'est la même idée, un objet avec un nom et des réglages.
