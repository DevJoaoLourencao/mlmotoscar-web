/**
 * Escala tipográfica do site público.
 *
 * Antes cada página escolhia o seu tamanho: o mesmo papel aparecia como
 * `text-sm md:text-base lg:text-lg` no estoque, `text-base md:text-xl` no
 * sobre e `text-sm md:text-lg` no financiamento. Pior, os títulos de seção
 * usavam o mesmo tamanho do título da página, então não havia hierarquia —
 * tudo gritava igual.
 *
 * São quatro níveis, e cada um tem um papel só:
 *
 *   PAGE_TITLE      30 → 36px   o nome da página, um por tela
 *   SECTION_TITLE   24 → 30px   as divisões dentro da página
 *   SUBSECTION_TITLE 18 → 20px  blocos dentro de uma seção
 *   CARD_TITLE      16 → 18px   o título de um card
 *
 * A cor fica de fora de propósito: o mesmo nível aparece sobre fundo claro,
 * escuro e sobre foto, e cada lugar resolve isso.
 */

export const PAGE_TITLE = "text-3xl md:text-4xl font-bold tracking-tight";
export const PAGE_SUBTITLE = "text-base md:text-lg";

export const SECTION_TITLE = "text-2xl md:text-3xl font-bold tracking-tight";
export const SECTION_SUBTITLE = "text-sm md:text-base";

export const SUBSECTION_TITLE = "text-lg md:text-xl font-bold";

export const CARD_TITLE = "text-base md:text-lg font-bold";
export const CARD_TEXT = "text-sm";

/** Respiro vertical padrão de uma seção do site público. */
export const SECTION_PADDING = "py-16 md:py-24";
