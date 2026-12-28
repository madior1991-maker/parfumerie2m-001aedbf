// Promo Takeoff du 28 au 31 décembre 2026 : 20 000 F l'unité, 40 000 F le duo, livraison gratuite.
// Elle s'arrête toute seule le 1er janvier 2027 à 0h (heure de Dakar = UTC) : le site revient alors à 25 000 F.
const PROMO_END = Date.UTC(2027, 0, 1);
const PROMO_PRICE = 20000;
export const TAKEOFF_REGULAR_PRICE = 25000;

export function takeoffPromoActive(now = Date.now()) {
  return now < PROMO_END;
}

export function isTakeoff(collection?: string | null) {
  return /takeoff/i.test(collection ?? "");
}

export function withTakeoffPromo<T extends { collection: string; price: number }>(product: T): T {
  if (!isTakeoff(product.collection) || !takeoffPromoActive()) return product;
  return { ...product, price: PROMO_PRICE };
}

// Textes : remplace les prix Takeoff seulement dans les phrases qui parlent de Takeoff.
export function takeoffText(text: string, aboutTakeoff = /takeoff/i.test(text)) {
  if (!aboutTakeoff || !takeoffPromoActive()) return text;  return text
    .replace(/La livraison est aussi offerte pour 2 parfums Takeoff[^.]*\./, "Jusqu'au 31 décembre, la livraison est gratuite sur tous les Takeoff.")
    .replace(/(les 2 à|parfums Takeoff \()\s*50(\s)000/gi, "$1 40$2000")
    .replace(/\(\s40/g, "(40")
    .replace(/(Takeoff[^.·\n]*?|flacon[^.·\n]*?|villes du monde[^.·\n]*?)25(\s)000/gi, "$120$2000");
}
