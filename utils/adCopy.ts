import type { AppSettings, Vehicle } from "../types";
import { isFinanceable } from "./financing";
import {
  formatEngineDisplacement,
  formatMileage,
  formatPriceShort,
} from "./formatters";
import { offerPreviousPrice } from "./offer";

type AdSettings = Pick<AppSettings, "address" | "city" | "phonePrimary">;

/**
 * Frases que se alternam entre os veículos. Anúncios com o mesmo texto podem
 * ser lidos como conteúdo repetido, então cada um leva uma combinação.
 */
const OPENINGS = [
  (kind: string, place: string) => `${kind} à venda em ${place}.`,
  (kind: string, place: string) => `${kind} disponível em ${place}.`,
  (kind: string, place: string) => `${kind} para venda ou troca em ${place}.`,
];

const CLOSINGS = [
  "Me chame por aqui para mais fotos ou para agendar uma visita.",
  "Ficou com alguma dúvida? Mande uma mensagem por aqui.",
  "Quer ver de perto? Chame por aqui e combine o melhor horário.",
  "Mande uma mensagem por aqui que passamos todos os detalhes.",
];

/** Número estável por veículo: gerar de novo devolve o mesmo texto. */
const seedFrom = (id: string): number =>
  [...id].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 7);

/** Remove acentos e símbolos para montar a hashtag (ex: "MT-07" → "mt07"). */
const toHashtag = (value: string): string =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");

const specsLine = (v: Vehicle): string => {
  // "NC 750X" já diz a cilindrada; repetir só arrisca contradizer o nome
  // quando o cadastro foi arredondado (CG 160 cadastrada como 150 cc).
  const modelHasEngine = v.type === "moto" && /\d{3,}/.test(v.model);
  return [
    `Ano ${v.year}`,
    // Sem quilometragem confiável o dado sai: o anúncio vai para o cliente.
    formatMileage(v.mileage, v.year),
    modelHasEngine
      ? null
      : formatEngineDisplacement(v.type, v.engine_displacement, v.is_electric),
    v.color ? `Cor: ${v.color}` : null,
  ]
    .filter(Boolean)
    .join(" | ");
};

const paymentLine = (v: Vehicle): string => {
  const trade = v.type === "moto" ? "sua moto" : "seu carro";
  return [
    `Aceitamos ${trade} na troca e consórcio.`,
    // Abaixo do ano mínimo a financeira recusa; prometer aqui gera lead perdido.
    isFinanceable(v)
      ? "Financiamos em até 48x, sujeito a aprovação."
      : null,
    "Cartão em até 21x.",
  ]
    .filter(Boolean)
    .join(" ");
};

/**
 * Monta os textos do anúncio.
 *
 * O do Facebook segue o que o Marketplace pede: começa pelo veículo, sem
 * telefone nem endereço (a conversa fica no chat) e sem blocos de emoji. O do
 * Instagram leva contato e hashtags, porque lá a legenda é o único lugar.
 */
export const buildAdCopy = (
  v: Vehicle,
  settings: AdSettings,
): { facebook: string; instagram: string } => {
  const seed = seedFrom(v.id);
  const kind = v.type === "moto" ? "Moto usada" : "Carro usado";
  const place = settings.city ? `${settings.city} e região` : "nossa loja";
  const previousPrice = offerPreviousPrice(v);

  const details = (v.description || "")
    .split(/\r?\n/)
    .map((line) => line.replace(/^[\s\-•*✅]+/u, "").trim())
    .filter(Boolean)
    .map((line) => `- ${line}`);

  const blocks = [
    [v.title.trim(), specsLine(v)],
    [OPENINGS[seed % OPENINGS.length](kind, place)],
    details,
    [
      previousPrice
        ? `De ${formatPriceShort(previousPrice)} por ${formatPriceShort(v.price)}`
        : `Valor: ${formatPriceShort(v.price)}`,
      paymentLine(v),
    ],
  ];

  const join = (parts: string[][]) =>
    parts
      .filter((part) => part.length > 0)
      .map((part) => part.join("\n"))
      .join("\n\n");

  const hashtags = [
    "#fy",
    settings.city ? `#${toHashtag(settings.city)}` : null,
    `#${toHashtag(v.brand)}`,
    `#${toHashtag(v.model)}`,
    v.type === "moto" ? "#grau" : "#carros",
  ]
    .filter(Boolean)
    .join(" ");

  return {
    facebook: join([
      ...blocks,
      [CLOSINGS[Math.floor(seed / OPENINGS.length) % CLOSINGS.length]],
    ]),
    instagram: join([
      ...blocks,
      [`📍 ${settings.address}`, `📲 WhatsApp: ${settings.phonePrimary}`],
      [hashtags],
    ]),
  };
};
