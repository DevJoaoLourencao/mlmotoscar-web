import type { Vehicle } from "../types";
import { hasActiveOffer } from "./offer";

/** Quantos veículos o carrossel mostra no máximo. */
export const SIMILAR_VEHICLES_LIMIT = 6;

/**
 * Peso de cada critério na nota de semelhança (soma 100).
 *
 * Marca pesa pouco de propósito: quase todo o estoque é Honda, então ela mal
 * distingue um veículo do outro.
 */
const WEIGHTS = { price: 45, engine: 35, brand: 10, year: 10 };

/** Diferença de anos a partir da qual o critério deixa de pontuar. */
const YEAR_SPAN = 10;

/**
 * Proximidade proporcional, de 1 (iguais) a 0 (um é o dobro do outro ou mais).
 *
 * É proporção e não diferença absoluta porque R$ 5 mil separam muito duas motos
 * de R$ 10 mil e quase nada duas de R$ 50 mil.
 */
const ratioCloseness = (a?: number | null, b?: number | null): number => {
  if (!a || !b || a <= 0 || b <= 0) return 0;
  return Math.max(0, 1 - Math.abs(Math.log2(a / b)));
};

const engineCloseness = (a: Vehicle, b: Vehicle): number => {
  // Elétrico não tem cilindrada: só se parece, neste critério, com outro elétrico.
  if (a.is_electric || b.is_electric) {
    return a.is_electric && b.is_electric ? 1 : 0;
  }
  return ratioCloseness(a.engine_displacement, b.engine_displacement);
};

const similarityScore = (a: Vehicle, b: Vehicle): number =>
  // Arredondado para que diferenças irrelevantes contem como empate e a oferta
  // possa desempatar.
  Math.round(
    WEIGHTS.price * ratioCloseness(a.price, b.price) +
      WEIGHTS.engine * engineCloseness(a, b) +
      WEIGHTS.brand * (a.brand === b.brand ? 1 : 0) +
      WEIGHTS.year * Math.max(0, 1 - Math.abs(a.year - b.year) / YEAR_SPAN),
  );

/**
 * Os veículos à venda mais parecidos com `vehicle`, do mais para o menos.
 * Nunca mistura carro com moto; no empate, quem está em oferta vem primeiro.
 */
export const rankSimilarVehicles = (
  vehicle: Vehicle,
  candidates: Vehicle[],
  limit = SIMILAR_VEHICLES_LIMIT,
): Vehicle[] =>
  candidates
    .filter(
      (candidate) =>
        candidate.id !== vehicle.id &&
        candidate.type === vehicle.type &&
        candidate.status === "available",
    )
    .map((candidate) => ({
      candidate,
      score: similarityScore(vehicle, candidate),
    }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        Number(hasActiveOffer(b.candidate)) -
          Number(hasActiveOffer(a.candidate)),
    )
    .slice(0, limit)
    .map(({ candidate }) => candidate);
