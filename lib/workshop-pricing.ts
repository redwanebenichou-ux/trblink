export interface WorkshopPricing {
  isFree: boolean;
  freeUntil: string | null;
  isOffer: boolean;
  offerEndsAt: string | null;
  price: number;
  normalPrice: number | null;
}

export interface WorkshopPricingSource {
  price?: number | null;
  normal_price?: number | null;
  offer_ends_at?: string | null;
  free_until?: string | null;
}

export function getWorkshopPricing(w: WorkshopPricingSource): WorkshopPricing {
  const now = Date.now();

  const freeUntil = w.free_until ? new Date(w.free_until).getTime() : null;
  const isFree = freeUntil != null && freeUntil > now;

  const normal = w.normal_price ?? w.price ?? 0;
  const current = w.price ?? 0;

  const offerEndsAt = w.offer_ends_at ? new Date(w.offer_ends_at).getTime() : null;
  const isOffer =
    !isFree &&
    offerEndsAt != null &&
    offerEndsAt > now &&
    w.offer_ends_at != null &&
    normal > current;

  return {
    isFree,
    freeUntil: isFree ? (w.free_until ?? null) : null,
    isOffer,
    offerEndsAt: isOffer ? (w.offer_ends_at ?? null) : null,
    price: isOffer ? current : normal,
    normalPrice: isOffer ? normal : null,
  };
}