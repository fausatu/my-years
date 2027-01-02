// Les autocollants personnels sont rangés avec les photos, dans le dossier privé du compte.
// Cet espace n'accepte que des images : les dessins voyagent donc dans une vraie image PNG
// d'un pixel, dans un bloc à part que les lecteurs d'images ignorent.
const PIXEL = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGBgAAAABQABpfZFQAAAAABJRU5ErkJggg==';
const BLOC = 'myAc';

const TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (o: Uint8Array) => {
  let c = 0xffffffff;
  for (const b of o) c = TABLE[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

export function emballer(texte: string): Uint8Array<ArrayBuffer> {
  const pixel = Uint8Array.from(atob(PIXEL), (c) => c.charCodeAt(0));
  const contenu = new TextEncoder().encode(texte);
  const bloc = new Uint8Array(12 + contenu.length);
  const vue = new DataView(bloc.buffer);
  vue.setUint32(0, contenu.length);
  bloc.set(new TextEncoder().encode(BLOC), 4);
  bloc.set(contenu, 8);
  vue.setUint32(8 + contenu.length, crc(bloc.subarray(4, 8 + contenu.length)));
  const fin = pixel.length - 12; // le bloc se glisse avant la marque de fin
  const png = new Uint8Array(pixel.length + bloc.length);
  png.set(pixel.subarray(0, fin));
  png.set(bloc, fin);
  png.set(pixel.subarray(fin), fin + bloc.length);
  return png;
}

export function deballer(png: Uint8Array): string {
  const vue = new DataView(png.buffer, png.byteOffset, png.byteLength);
  for (let i = 8; i + 12 <= png.length; i += 12 + vue.getUint32(i)) {
    if (String.fromCharCode(...png.subarray(i + 4, i + 8)) === BLOC) {
      return new TextDecoder().decode(png.subarray(i + 8, i + 8 + vue.getUint32(i)));
    }
  }
  throw new Error('Fichier non reconnu');
}
