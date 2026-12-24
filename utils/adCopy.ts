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

/**
 * Uma especificação do anúncio. O ícone só aparece no Instagram, e só nos dados
 * principais; o resto leva bolinha para a legenda não ficar poluída.
 */
type AdItem = { icon?: string; text: string };

const BULLET = "•";

const specItems = (v: Vehicle): AdItem[] => {
  // "NC 750X" já diz a cilindrada; repetir só arrisca contradizer o nome
  // quando o cadastro foi arredondado (CG 160 cadastrada como 150 cc).
  const modelHasEngine = v.type === "moto" && /\d{3,}/.test(v.model);
  // Sem quilometragem confiável o dado sai: o anúncio vai para o cliente.
  const mileage = formatMileage(v.mileage, v.year);
  const engine = modelHasEngine
    ? null
    : formatEngineDisplacement(v.type, v.engine_displacement, v.is_electric);

  const items: AdItem[] = [{ icon: "📅", text: `Ano ${v.year}` }];
  if (mileage) items.push({ icon: "🏁", text: mileage });
  if (engine) items.push({ text: engine });
  if (v.color) items.push({ icon: "🎨", text: `Cor: ${v.color}` });
  return items;
};

const paymentTexts = (v: Vehicle): string[] => {
  const trade = v.type === "moto" ? "sua moto" : "seu carro";
  const texts = [`Aceitamos ${trade} na troca e consórcio.`];
  // Abaixo do ano mínimo a financeira recusa; prometer aqui gera lead perdido.
  if (isFinanceable(v)) {
    texts.push("Financiamos em até 48x, sujeito a aprovação.");
  }
  texts.push("Cartão em até 21x.");
  return texts;
};

/** Linhas da descrição que merecem ícone: manual e documentação. */
const detailIcon = (line: string): string => {
  if (/manual/i.test(line)) return "📘";
  if (/document|ipva|licenciad/i.test(line)) return "📄";
  return BULLET;
};

/**
 * Monta os textos do anúncio.
 *
 * O do Facebook segue o que o Marketplace pede: começa pelo veículo, sem
 * telefone nem endereço (a conversa fica no chat) e sem blocos de emoji. O do
 * Instagram leva ícones nos dados principais, uma informação por linha, contato
 * e hashtags, porque lá
 * a legenda é o único lugar.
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
    .filter(Boolean);

  const title = v.title.trim();
  const opening = OPENINGS[seed % OPENINGS.length](kind, place);
  const price = previousPrice
    ? `De ${formatPriceShort(previousPrice)} por ${formatPriceShort(v.price)}`
    : `Valor: ${formatPriceShort(v.price)}`;
  const specs = specItems(v);
  const payment = paymentTexts(v);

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
      [title, specs.map((item) => item.text).join(" | ")],
      [opening],
      details.map((line) => `- ${line}`),
      [price, payment.join(" ")],
      [CLOSINGS[Math.floor(seed / OPENINGS.length) % CLOSINGS.length]],
    ]),
    instagram: join([
      [title],
      specs.map(({ icon, text }) => `${icon ?? BULLET} ${text}`),
      [opening],
      details.map((line) => `${detailIcon(line)} ${line}`),
      [price, ...payment.map((text) => `${BULLET} ${text}`)],
      [
        `${BULLET} ${settings.address}`,
        `${BULLET} WhatsApp: ${settings.phonePrimary}`,
      ],
      [hashtags],
    ]),
  };
};
