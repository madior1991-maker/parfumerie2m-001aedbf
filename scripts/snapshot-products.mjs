// Avant le build : copie de secours de la table « products ».
// Si la base Lovable Cloud est en pause, le site lit cette copie au lieu d'afficher une boutique vide.
// Si la base ne répond pas pendant le build, on garde la copie précédente (rien n'est cassé).
import fs from "node:fs";
import path from "node:path";

const out = path.join(process.cwd(), "public", "products-snapshot.json");

function readEnv() {
  const env = { ...process.env };
  try {
    for (const line of fs.readFileSync(path.join(process.cwd(), ".env"), "utf8").split("\n")) {
      const m = line.match(/^([A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/);
      if (m && !env[m[1]]) env[m[1]] = m[2];
    }
  } catch {}
  return env;
}

const env = readEnv();
const url = env.VITE_SUPABASE_URL || env.SUPABASE_URL;
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_PUBLISHABLE_KEY;

try {
  if (!url || !key) throw new Error("variables Supabase absentes");
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  const res = await fetch(`${url}/rest/v1/products?select=*`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    signal: ctrl.signal,
  });
  clearTimeout(timer);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const rows = await res.json();
  if (!Array.isArray(rows) || rows.length === 0) throw new Error("aucun produit reçu");
  fs.writeFileSync(out, JSON.stringify({ savedAt: new Date().toISOString(), rows }));
  console.log(`[snapshot-products] ${rows.length} produits sauvegardés`);
} catch (error) {
  console.warn(`[snapshot-products] base injoignable (${error.message})`);
  // Pas de base : on reprend la copie de secours actuellement en ligne.
  try {
    const res = await fetch("https://www.2mparfumeriedk.com/products-snapshot.json");
    const json = res.ok ? await res.json() : null;
    if (json?.rows?.length) {
      fs.writeFileSync(out, JSON.stringify(json));
      console.log(`[snapshot-products] copie en ligne reprise (${json.rows.length} produits, du ${json.savedAt})`);
    } else if (!fs.existsSync(out)) console.warn("[snapshot-products] aucune copie disponible : le catalogue local servira de secours");
  } catch {
    console.warn("[snapshot-products] copie en ligne introuvable : copie locale conservée si elle existe");
  }
}
