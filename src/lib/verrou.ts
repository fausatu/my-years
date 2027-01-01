// Verrou de l'app : un code à 4 chiffres, et l'empreinte ou le visage si le téléphone le propose.
// Il empêche quelqu'un qui tient ton téléphone d'ouvrir l'app. Les données, elles, sont protégées par ton compte.
const CLE = 'my-years-verrou';
type Verrou = { sel: string; hache: string; empreinte?: string };

const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer)));
const octets = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const lire = (): Verrou | null => { try { return JSON.parse(localStorage.getItem(CLE) ?? 'null'); } catch { return null; } };

async function hacher(code: string, sel: Uint8Array<ArrayBuffer>) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sel, iterations: 200_000 }, k, 256));
}

export const aUnCode = () => lire() !== null;
export const aEmpreinte = () => !!lire()?.empreinte;
export const oublier = () => localStorage.removeItem(CLE);

export async function choisirCode(code: string) {
  const sel = crypto.getRandomValues(new Uint8Array(16));
  localStorage.setItem(CLE, JSON.stringify({ sel: b64(sel), hache: await hacher(code, sel) }));
}
export async function bonCode(code: string) {
  const v = lire();
  return !!v && (await hacher(code, octets(v.sel))) === v.hache;
}

export async function empreintePossible() {
  return !!window.PublicKeyCredential && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
}
export async function activerEmpreinte() {
  const v = lire();
  if (!v) return;
  const c = (await navigator.credentials.create({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: 'My Years' },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'moi', displayName: 'Moi' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
    },
  })) as PublicKeyCredential;
  localStorage.setItem(CLE, JSON.stringify({ ...v, empreinte: b64(c.rawId) }));
}
export async function ouvrirParEmpreinte() {
  const v = lire();
  if (!v?.empreinte) return false;
  await navigator.credentials.get({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      allowCredentials: [{ type: 'public-key', id: octets(v.empreinte) }],
      userVerification: 'required',
    },
  });
  return true;
}
