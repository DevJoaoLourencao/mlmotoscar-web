import React, { useEffect } from "react";
import { Helmet } from "react-helmet-async";

interface SEOProps {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
  type?: string;
  noindex?: boolean;
  jsonLd?: Record<string, unknown>;
  /** Caminho até a página, do início ao atual. Vira o "› Estoque" do Google. */
  breadcrumb?: { name: string; url: string }[];
}

const BASE_TITLE = "ML Motos Car";
const BASE_URL = "https://www.mlmotoscar.com.br";
const DEFAULT_DESCRIPTION =
  "ML Motos Car — loja de motos usadas e seminovas em Marília, SP. Procedência verificada, baixa quilometragem, garantia de motor e câmbio e financiamento facilitado.";
// Arte 1200x630 com o logo em fundo preto. O /logo.png e o logo solto em fundo
// transparente: parte dele e branca, entao sumia no card claro do WhatsApp.
const DEFAULT_IMAGE = `${BASE_URL}/og-image.png`;

// O react-helmet-async injeta o conteudo de <script> via dangerouslySetInnerHTML,
// e JSON.stringify nao escapa "<". Escapamos os caracteres que poderiam fechar a
// tag e executar script arbitrario a partir de um valor vindo do banco.
function serializeJsonLd(data: Record<string, unknown>) {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

/**
 * Rastro de navegação em dados estruturados.
 *
 * É o que faz o Google trocar o caminho cru da URL por "site.com.br › Estoque"
 * no resultado da busca. Sem isso ele mostra a URL inteira.
 */
function breadcrumbJsonLd(trilha: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trilha.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${BASE_URL}${item.url}`,
    })),
  };
}

/**
 * Apaga as meta tags de reserva do index.html.
 *
 * O React 19 iça <title>/<meta>/<link> do componente para o <head>, mas não
 * substitui o que já estava escrito no index.html — o resultado eram dois
 * <title> e duas descrições por página, a segunda sempre a genérica da home.
 * Como este componente cobre todas as rotas, as tags de reserva só precisam
 * sobreviver até o React montar; daí em diante são ruído para o rastreador.
 */
function useDropFallbackTags() {
  useEffect(() => {
    document
      .querySelectorAll("[data-seo-fallback]")
      .forEach((tag) => tag.remove());
  }, []);
}

export function SEO({
  title,
  description = DEFAULT_DESCRIPTION,
  image = DEFAULT_IMAGE,
  url,
  type = "website",
  noindex = false,
  jsonLd,
  breadcrumb,
}: SEOProps) {
  useDropFallbackTags();

  const fullTitle = title ? `${title} | ${BASE_TITLE}` : `${BASE_TITLE} | Motos Usadas e Seminovas em Marília - SP`;
  const canonicalUrl = url ? `${BASE_URL}${url}` : undefined;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {noindex && <meta name="robots" content="noindex, nofollow" />}
      {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}

      <meta property="og:type" content={type} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />
      {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}
      <meta property="og:locale" content="pt_BR" />
      <meta property="og:site_name" content={BASE_TITLE} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />

      {jsonLd && (
        <script type="application/ld+json">{serializeJsonLd(jsonLd)}</script>
      )}

      {breadcrumb && breadcrumb.length > 0 && (
        <script type="application/ld+json">
          {serializeJsonLd(breadcrumbJsonLd(breadcrumb))}
        </script>
      )}
    </Helmet>
  );
}
