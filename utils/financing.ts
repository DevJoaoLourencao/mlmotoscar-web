import { Vehicle } from "../types";

/**
 * Ano mais antigo que as financeiras aceitam.
 *
 * Vale para moto e carro. Veículo abaixo disso não mostra estimativa de
 * parcela nem simulador: a simulação sairia, mas o financiamento seria
 * recusado depois — e a loja ficaria com a promessa na mão.
 */
export const MIN_FINANCING_YEAR = 2008;

/** Se o veículo pode ser financiado, e portanto exibir parcela e simulador. */
export const isFinanceable = (vehicle: Pick<Vehicle, "year">): boolean =>
  vehicle.year >= MIN_FINANCING_YEAR;
