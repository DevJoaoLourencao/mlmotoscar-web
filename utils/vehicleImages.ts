/**
 * Versões reduzidas das fotos de veículo.
 *
 * As fotos saem do celular com 30+ megapixels e 5 MB. A tela nunca usa isso:
 * o carrossel mostra num espaço de ~620px e o card do estoque em ~350px. Subir
 * o arquivo cru fazia a página de detalhe baixar 25 MB e gastar ~290ms de
 * decodificação por foto na thread principal — era isso que travava.
 *
 * No upload geramos três versões além do original. A URL de cada uma é a do
 * original com um sufixo, então nada precisa ser guardado no banco: a coluna
 * `vehicles.images` continua com a URL do original e o resto é derivado.
 */

export const VEHICLE_IMAGE_VARIANTS = {
  /** Miniaturas do carrossel e pré-visualizações do painel. */
  thumb: { longEdge: 480, quality: 0.8 },
  /** Card do estoque e da home. */
  card: { longEdge: 1200, quality: 0.82 },
  /** Carrossel principal e lightbox ajustado à tela. */
  full: { longEdge: 2000, quality: 0.82 },
} as const;

/**
 * Imagem da prévia de link (WhatsApp, Facebook, Telegram).
 *
 * Tamanho fixo e deitado de propósito: é o formato que esses aplicativos
 * esperam, e com medida constante o servidor declara `og:image:width` e
 * `og:image:height` sem precisar abrir o arquivo. As fotos de veículo são
 * quase sempre em pé, então a imagem é recortada pelo centro.
 */
export const SOCIAL_IMAGE = {
  suffix: "social",
  width: 1200,
  height: 630,
  quality: 0.82,
} as const;

export type VehicleImageVariant =
  | keyof typeof VEHICLE_IMAGE_VARIANTS
  | typeof SOCIAL_IMAGE.suffix;

const VARIANT_SUFFIX = /__(thumb|card|full|social)\.jpg$/;

/**
 * Só as fotos enviadas pelo painel têm versões: elas passam pelo
 * redimensionamento no upload e moram neste bucket. A galeria também é usada
 * com imagens soltas de `public/` (as fotos da loja na página Sobre), e para
 * essas não existe variante nenhuma — pedir uma dá 404.
 */
const hasVariants = (url: string): boolean =>
  url.includes("/storage/v1/object/public/vehicle-images/");

/**
 * URL da versão pedida, ou a própria URL quando a imagem não tem versões.
 *
 * O sufixo vai no fim do nome inteiro (inclusive da extensão original) para
 * que remover seja só apagar o sufixo — não importa se o original era .jpeg,
 * .png ou .webp.
 */
export const vehicleImageUrl = (
  url: string,
  variant: VehicleImageVariant,
): string =>
  hasVariants(url) ? `${vehicleImageOriginal(url)}__${variant}.jpg` : url;

/** URL do original, aceitando tanto o original quanto qualquer variante. */
export const vehicleImageOriginal = (url: string): string =>
  url.replace(VARIANT_SUFFIX, "");

/** Nome do arquivo da variante, para montar o path no Storage. */
export const vehicleImageVariantPath = (
  originalPath: string,
  variant: VehicleImageVariant,
): string => `${originalPath}__${variant}.jpg`;
