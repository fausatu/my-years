// Export statique : le résultat est un dossier « out » de fichiers simples, qu'on peut héberger partout.
const base = process.env.BASE_PATH || '';
export default { output: 'export', basePath: base, env: { NEXT_PUBLIC_BASE: base } };
