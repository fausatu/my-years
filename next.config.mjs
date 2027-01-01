// Export statique : le résultat est un dossier « out » de fichiers simples, qu'on peut héberger partout.
const base = process.env.BASE_PATH || '';
// Le numéro de version sert à repérer les mises à jour (voir src/lib/maj.ts).
const version = process.env.GITHUB_SHA || 'local';
export default { output: 'export', basePath: base, env: { NEXT_PUBLIC_BASE: base, NEXT_PUBLIC_VERSION: version } };
