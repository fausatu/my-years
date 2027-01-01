// Le rappel doux de la semaine. Trois appels possibles :
// - le minuteur de la base (en-tête x-minuteur) : envoie le rappel à qui n'a rien ajouté ;
// - la personne connectée, { action: 'cle' } : la clé publique pour abonner son téléphone ;
// - la personne connectée, { action: 'essai' } : un essai sur ses propres appareils.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { Buffer } from "node:buffer";
import { timingSafeEqual } from "node:crypto";

const ORIGINE = "https://fausatu.github.io";
const entetes = {
  "Access-Control-Allow-Origin": ORIGINE,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const rep = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: entetes });
const SERVICES = [/^web\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const ok = <T>({ data, error }: { data: T; error: unknown }) => { if (error) throw error; return data; };

async function cles() {
  const lit = async () => ok(await sb.from("myyears_cles").select("publique,privee,minuteur").eq("id", 1).single())!;
  let c = await lit();
  if (!c.publique) {
    const n = webpush.generateVAPIDKeys();
    ok(await sb.from("myyears_cles").update({ publique: n.publicKey, privee: n.privateKey }).eq("id", 1).is("publique", null));
    c = await lit();
  }
  return c;
}

async function envoie(personne: string, titre: string, texte: string, c: { publique: string; privee: string }) {
  let recus = 0;
  const abos = ok(await sb.from("myyears_abonnements").select("endpoint,p256dh,auth").eq("personne", personne))!;
  for (const a of abos) {
    try {
      if (!SERVICES.some((s) => s.test(new URL(a.endpoint).hostname))) continue;
      const d = webpush.generateRequestDetails({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } }, JSON.stringify({ titre, texte }), {
        vapidDetails: { subject: "mailto:rappels@example.com", publicKey: c.publique, privateKey: c.privee }, TTL: 43200, contentEncoding: "aes128gcm",
      });
      const r = await fetch(d.endpoint, { method: "POST", headers: d.headers as Record<string, string>, body: new Uint8Array(d.body as Buffer) });
      await r.body?.cancel();
      if (r.ok) recus++;
      else if (r.status === 404 || r.status === 410) await sb.from("myyears_abonnements").delete().eq("endpoint", a.endpoint);
    } catch (e) { console.error("envoi", (e as Error).message); }
  }
  return recus;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: entetes });
  if (req.method !== "POST") return rep({ erreur: "refusé" }, 405);
  try {
    const secret = req.headers.get("x-minuteur");
    if (secret) {
      const c = await cles(), a = Buffer.from(secret), b = Buffer.from(c.minuteur);
      if (a.length !== b.length || !timingSafeEqual(a, b)) return rep({ erreur: "refusé" }, 401);
      const jour = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
      let envois = 0;
      for (const personne of ok(await sb.rpc("myyears_rappels_dus"))! as string[]) {
        if (await envoie(personne, "My Years", "Une petite case de ta semaine ?", c)) {
          envois++;
          ok(await sb.from("myyears_rappels").update({ dernier: jour }).eq("personne", personne));
        }
      }
      return rep({ envois });
    }
    const jeton = (req.headers.get("authorization") || "").replace(/^Bearer /i, "");
    const { data } = await sb.auth.getUser(jeton);
    if (!data?.user) return rep({ erreur: "refusé" }, 401);
    if (!ok(await sb.from("acces").select("personne").eq("personne", data.user.id))!.length) return rep({ erreur: "refusé" }, 403);
    const c = await cles();
    const { action } = await req.json().catch(() => ({}));
    if (action === "cle") return rep({ cle: c.publique });
    if (action === "essai") return rep({ recus: await envoie(data.user.id, "Ça marche", "Ton rappel arrivera ici.", c) });
    return rep({ erreur: "demande inconnue" }, 400);
  } catch (e) {
    console.error((e as Error).message);
    return rep({ erreur: "raté" }, 500);
  }
});
