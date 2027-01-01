// Après la construction : écrit le fichier qui garde l'app sur le téléphone, pour qu'elle s'ouvre sans réseau.
// Les moments et les photos n'y passent jamais, seuls les fichiers de l'app sont gardés.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const racine = 'out';
const tous = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? tous(join(d, n)) : [join(d, n)]));
const fichiers = tous(racine).filter((f) => /\.(html|js|css|woff2|png|webmanifest)$/.test(f) && !f.endsWith('sw.js'));
const version = createHash('sha256').update(Buffer.concat(fichiers.sort().map((f) => readFileSync(f)))).digest('hex').slice(0, 12);
const liste = ['./', ...fichiers.map((f) => relative(racine, f).split('\\').join('/'))];

writeFileSync(join(racine, 'version.txt'), process.env.GITHUB_SHA || 'local');
writeFileSync(join(racine, 'sw.js'), `const C='my-years-${version}',F=${JSON.stringify(liste)};
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k.startsWith('my-years-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 e.respondWith(fetch(r,{cache:'no-cache'}).catch(async()=>await caches.match(r,{ignoreSearch:true})||(r.mode==='navigate'?caches.match('./'):Response.error())))});
`);
console.log(`Hors ligne : ${liste.length} fichiers, version ${version}`);
