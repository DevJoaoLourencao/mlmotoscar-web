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

/** Formata quilometragem (ex: 8500 → "8.500 km") */
export const formatMileage = (value: number): string =>
  `${new Intl.NumberFormat("pt-BR").format(value)} km`;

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
