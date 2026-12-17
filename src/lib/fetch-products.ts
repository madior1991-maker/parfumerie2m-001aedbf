import type { Database } from "@/integrations/supabase/types";

type ProductRow = Database["public"]["Tables"]["products"]["Row"];

// Délai maximum avant de passer à la copie de secours (base en pause, réseau lent…).
const TIMEOUT_MS = 6000;

let snapshotPromise: Promise<ProductRow[]> | null = null;

function loadSnapshot() {
  snapshotPromise ??= fetch("/products-snapshot.json", { cache: "no-cache" })
    .then((res) => (res.ok ? res.json() : { rows: [] }))
    .then((json) => (Array.isArray(json?.rows) ? (json.rows as ProductRow[]) : []))
    .catch(() => []);
  return snapshotPromise;
}

let livePromise: Promise<ProductRow[]> | null = null;

/**
 * Produits de la base, avec filet de sécurité : si la base ne répond pas en 6 secondes,
 * renvoie une erreur ou une liste vide, on lit la copie de secours enregistrée à la mise en ligne.
 * Une seule requête par visite, partagée par toutes les pages.
 */
export function fetchProductRows(): Promise<ProductRow[]> {
  livePromise ??= (async () => {
    try {
      const { supabase } = await import("@/integrations/supabase/client");
      const query = supabase.from("products").select("*").then(({ data, error }) => {
        if (error) throw error;
        return data ?? [];
      });
      const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), TIMEOUT_MS));
      const rows = await Promise.race([query, timeout]);
      if (rows.length) return rows;
    } catch {
      // base en pause ou injoignable : on passe à la copie de secours
    }
    livePromise = null; // on retentera la base à la prochaine page
    return loadSnapshot();
  })();
  return livePromise;
}
