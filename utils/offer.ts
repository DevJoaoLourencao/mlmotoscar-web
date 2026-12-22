import type { Vehicle } from "../types";

/** Texto exibido no selo quando a loja não personaliza o seu. */
export const DEFAULT_OFFER_BADGE_TEXT = "OFERTA";

/** Limite do selo: acima disso o texto quebra em cima da foto no card. */
export const OFFER_BADGE_MAX_LENGTH = 24;

/**
 * Há oferta a anunciar neste veículo?
 *
 * Veículo vendido ou reservado não entra: o selo e a borda existem para puxar
 * o olho de quem ainda pode comprar.
 */
export const hasActiveOffer = (vehicle: Vehicle): boolean =>
  Boolean(vehicle.offer_active) &&
  (vehicle.status === undefined || vehicle.status === "available");

/**
 * O valor antigo só pode ser riscado quando é maior que o preço atual.
 *
 * O cadastro é manual, então nada impede a loja de digitar um "de" menor que o
 * "por". Riscar esse número anunciaria um aumento como desconto — melhor
 * mostrar só o preço real do que uma promoção que não existe.
 */
export const offerPreviousPrice = (vehicle: Vehicle): number | null => {
  if (!hasActiveOffer(vehicle)) return null;
  const previous = vehicle.offer_previous_price;
  if (typeof previous !== "number" || !Number.isFinite(previous)) return null;
  return previous > vehicle.price ? previous : null;
};

/** Texto do selo, já com o padrão aplicado. */
export const offerBadgeText = (vehicle: Vehicle): string =>
  vehicle.offer_badge_text?.trim() || DEFAULT_OFFER_BADGE_TEXT;

/** Desconto em reais, ou `null` quando não há valor antigo válido. */
export const offerDiscountValue = (vehicle: Vehicle): number | null => {
  const previous = offerPreviousPrice(vehicle);
  return previous === null ? null : previous - vehicle.price;
};
