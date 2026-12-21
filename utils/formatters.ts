import type { Vehicle } from "../types";

const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const BRL_NO_FRAC = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const BRL_FRAC = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
});

/** Formata número para R$ (ex: 1500 → "R$ 1.500,00") */
export const formatCurrencyBRL = (value: number): string => BRL.format(value);

/** Formata preço sem centavos, para cards e listagens (ex: 52900 → "R$ 52.900") */
export const formatPriceShort = (value: number): string =>
  BRL_NO_FRAC.format(value);

/**
 * Zero só é quilometragem de verdade em veículo do ano. Num usado, zero é
 * cadastro em branco, e anunciar "0 km" numa moto de 1995 é promessa que o
 * pátio não cumpre.
 */
export const isZeroKmPlausible = (year: number): boolean =>
  year >= new Date().getFullYear();

/**
 * Formata quilometragem (ex: 8500 → "8.500 km"). Devolve `null` quando o
 * número não diz nada — zero num veículo que não é do ano —, para quem chama
 * omitir a informação em vez de inventar um valor.
 */
export const formatMileage = (value: number, year?: number): string | null => {
  if (value > 0) return `${new Intl.NumberFormat("pt-BR").format(value)} km`;
  if (year === undefined || isZeroKmPlausible(year)) return "0 km";
  return null;
};

/** Exibe a motorização no formato adequado para carros ou motos. */
export const formatEngineDisplacement = (
  type: Vehicle["type"],
  displacement?: number | null,
  isElectric?: boolean | null,
): string | null => {
  // Elétrico não tem cilindrada para formatar, mas tem o que dizer: sem isto
  // a linha some da ficha e o veículo parece estar com cadastro incompleto.
  if (isElectric) return "Elétrica";
  if (displacement == null || displacement <= 0) return null;
  if (type === "moto") {
    return `${new Intl.NumberFormat("pt-BR").format(displacement)} cc`;
  }
  return `${(displacement / 1000).toFixed(1)} L`;
};

/** Rótulo que acompanha o valor acima na ficha do veículo. */
export const engineDisplacementLabel = (
  type: Vehicle["type"],
  isElectric?: boolean | null,
): string => {
  if (isElectric) return "Motorização";
  return type === "moto" ? "Cilindrada" : "Motor";
};

/** Formata número para exibição em campo de preço; retorna "" quando valor é 0 ou undefined */
export const formatCurrencyDisplay = (value: number | undefined): string => {
  if (!value || value === 0) return "";
  return BRL_FRAC.format(value);
};

/** Máscara de input monetário — recebe string bruta do campo, retorna formatada (ex: "15000" → "R$ 150,00") */
export const formatCurrencyInput = (value: string): string => {
  const numbers = value.replace(/\D/g, "");
  const amount = Number(numbers) / 100;
  return BRL_FRAC.format(amount);
};

/** Converte string formatada ou mascarada de volta para número (ex: "R$ 1.500,00" → 1500) */
export const parseCurrencyInput = (value: string): number => {
  const numbers = value.replace(/\D/g, "");
  if (!numbers) return 0;
  return Number(numbers) / 100;
};

/**
 * Exibe inteiro com separador de milhar (ex: 44000 → "44.000").
 *
 * Zero aparece como "0": em veículo do ano é quilometragem de verdade, não
 * campo vazio.
 */
export const formatIntegerDisplay = (value: number | undefined): string =>
  value === undefined || Number.isNaN(value)
    ? ""
    : new Intl.NumberFormat("pt-BR").format(value);

/**
 * Lê inteiro de campo mascarado, ignorando o ponto de milhar (ex: "44.000" →
 * 44000).
 *
 * Existe porque `<input type="number">` entregava "44.000" e `Number()` lia
 * 44 — o ponto vira separador decimal ali. Quem digitava a quilometragem como
 * se escreve em português perdia três dígitos, sem erro nenhum na tela.
 */
export const parseIntegerInput = (value: string): number | undefined => {
  const digits = value.replace(/\D/g, "");
  return digits === "" ? undefined : Number(digits);
};

/** Máscara de telefone/WhatsApp — (00) 00000-0000 ou (00) 0000-0000 */
export const formatPhone = (value: string): string => {
  const numbers = value.replace(/\D/g, "");
  if (numbers.length <= 10) {
    return numbers
      .replace(/(\d{2})(\d)/, "($1) $2")
      .replace(/(\d{4})(\d)/, "$1-$2");
  }
  return numbers
    .replace(/(\d{2})(\d)/, "($1) $2")
    .replace(/(\d{5})(\d)/, "$1-$2")
    .replace(/(-\d{4})\d+?$/, "$1");
};

/** Máscara de CPF — 000.000.000-00 */
export const formatCPF = (value: string): string => {
  const numbers = value.replace(/\D/g, "");
  return numbers
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2")
    .slice(0, 14);
};
