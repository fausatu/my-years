/** Réduit la photo avant l'envoi. La redessiner enlève aussi les infos cachées (dont le lieu). */
export async function preparerPhoto(fichier: File, cote = 1600): Promise<Blob> {
  const img = await createImageBitmap(fichier, { imageOrientation: 'from-image' });
  const k = Math.min(1, cote / Math.max(img.width, img.height));
  const toile = document.createElement('canvas');
  toile.width = Math.round(img.width * k);
  toile.height = Math.round(img.height * k);
  toile.getContext('2d')!.drawImage(img, 0, 0, toile.width, toile.height);
  img.close();
  return new Promise((ok, non) => toile.toBlob((b) => (b ? ok(b) : non(new Error('Photo illisible'))), 'image/jpeg', 0.85));
}
