const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const BRL_FRAC = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
});

/** Formata número para R$ (ex: 1500 → "R$ 1.500,00") */
export const formatCurrencyBRL = (value: number): string => BRL.format(value);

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
