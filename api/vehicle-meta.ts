import { createClient } from "@supabase/supabase-js";

// Função serverless (Vercel) que serve meta tags Open Graph corretas (com a
// foto real do veículo) para robôs de prévia de link (WhatsApp, Facebook,
// Telegram, etc). Só é chamada para esses user-agents — veja a regra `has`
// em vercel.json. Usuários normais nunca passam por aqui.

interface ApiRequest {
  query: Record<string, string | string[] | undefined>;
  headers: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  setHeader: (name: string, value: string) => ApiResponse;
  send: (body: string) => void;
}

const BASE_URL = "https://www.mlmotoscar.com.br";
const BASE_TITLE = "ML Motos Car";
// Veiculo sem foto cai na arte de compartilhamento, nao no /logo.png: aquele
// e o logo solto em fundo transparente, que some no card claro do WhatsApp.
const DEFAULT_IMAGE = `${BASE_URL}/og-image.png`;
const DEFAULT_DESCRIPTION =
  "ML Motos Car — loja de motos usadas e seminovas em Marília, SP. Procedência verificada, baixa quilometragem, garantia de motor e câmbio e financiamento facilitado.";

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * Medidas da imagem de compartilhamento.
 *
 * A versão `__social` é sempre recortada nesse tamanho no upload, então dá
 * para declarar as medidas sem baixar o arquivo. Sem `og:image:width` e
 * `og:image:height` o WhatsApp costuma montar o card sem a foto — ele usa as
 * medidas para reservar o espaço antes de buscar a imagem.
 */
const SOCIAL_IMAGE_WIDTH = 1200;
const SOCIAL_IMAGE_HEIGHT = 630;

const renderHtml = (params: {
  title: string;
  description: string;
  image: string;
  url: string;
}) => {
  const { title, description, image, url } = params;
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}" />
<link rel="canonical" href="${escapeHtml(url)}" />

<meta property="og:type" content="product" />
<meta property="og:title" content="${escapeHtml(title)}" />
<meta property="og:description" content="${escapeHtml(description)}" />
<meta property="og:image" content="${escapeHtml(image)}" />
<meta property="og:image:secure_url" content="${escapeHtml(image)}" />
<meta property="og:image:type" content="image/jpeg" />
<meta property="og:image:width" content="${SOCIAL_IMAGE_WIDTH}" />
<meta property="og:image:height" content="${SOCIAL_IMAGE_HEIGHT}" />
<meta property="og:image:alt" content="${escapeHtml(title)}" />
<meta property="og:url" content="${escapeHtml(url)}" />
<meta property="og:locale" content="pt_BR" />
<meta property="og:site_name" content="${BASE_TITLE}" />

<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtml(title)}" />
<meta name="twitter:description" content="${escapeHtml(description)}" />
<meta name="twitter:image" content="${escapeHtml(image)}" />

<meta http-equiv="refresh" content="0; url=${escapeHtml(url)}" />
</head>
<body>
<p>Ver <a href="${escapeHtml(url)}">${escapeHtml(title)}</a> na ${BASE_TITLE}.</p>
</body>
</html>`;
};

/**
 * Imagem da prévia de compartilhamento.
 *
 * O original tem 30+ megapixels e vários MB — o WhatsApp desiste de baixar e o
 * link sai sem foto. A versão `__social` é recortada em 1200x630 no upload,
 * que é a medida declarada nas meta tags acima (os sufixos são os mesmos de
 * utils/vehicleImages.ts; este arquivo é autossuficiente de propósito, sem
 * imports relativos).
 */
async function previewImage(original?: string): Promise<string> {
  if (!original) return DEFAULT_IMAGE;

  // Ordem de preferencia: a recortada pra prévia, depois a do card, e por
  // último o original. Foto antiga que ainda não passou pela otimização não
  // tem as reduzidas, então conferimos antes de apontar pra elas.
  const candidates = [`${original}__social.jpg`, `${original}__card.jpg`];

  for (const candidate of candidates) {
    try {
      const response = await fetch(candidate, { method: "HEAD" });
      if (response.ok) return candidate;
    } catch {
      // tenta a proxima
    }
  }

  return original;
}

/**
 * Endereço real desta requisição.
 *
 * Usar o domínio fixo aqui quebrava a prévia: o `og:url` e o redirecionamento
 * apontavam para um endereço que nem existe, então o robô do WhatsApp seguia
 * o canônico, não resolvia o DNS e desistia da imagem — e quem clicava no
 * link caía numa página morta. Pegando o host da própria requisição, a prévia
 * funciona em qualquer domínio que o site atenda, inclusive quando o
 * definitivo entrar no ar.
 */
function requestOrigin(req: ApiRequest): string {
  const pick = (value: string | string[] | undefined) =>
    (Array.isArray(value) ? value[0] : value)?.split(",")[0]?.trim();

  const host = pick(req.headers["x-forwarded-host"]) ?? pick(req.headers.host);
  if (!host) return BASE_URL;

  const proto = pick(req.headers["x-forwarded-proto"]) ?? "https";
  return `${proto}://${host}`;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const slugParam = req.query.slug;
  const slug = Array.isArray(slugParam) ? slugParam[0] : slugParam || "";
  const idPrefix = slug.split("-")[0]?.toLowerCase() || "";
  const url = `${requestOrigin(req)}/estoque/${slug}`;

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=300, s-maxage=300");

  const supabaseUrl = process.env.VITE_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY?.trim();

  if (!supabaseUrl || !supabaseAnonKey || !idPrefix) {
    res.status(200).send(
      renderHtml({
        title: BASE_TITLE,
        description: DEFAULT_DESCRIPTION,
        image: DEFAULT_IMAGE,
        url,
      }),
    );
    return;
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    const { data } = await supabase
      .from("vehicles")
      .select("id,title,brand,model,year,price,mileage,description,images")
      .eq("status", "available");

    const vehicle = (data || []).find((v: any) =>
      String(v.id).toLowerCase().startsWith(idPrefix),
    );

    if (!vehicle) {
      res.status(200).send(
        renderHtml({
          title: BASE_TITLE,
          description: DEFAULT_DESCRIPTION,
          image: DEFAULT_IMAGE,
          url,
        }),
      );
      return;
    }

    const priceLabel = new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(vehicle.price);

    // Zero só é quilometragem de verdade em veículo do ano; num usado é
    // cadastro em branco, e o preview não anuncia "0 km" por conta disso.
    // (regra duplicada de utils/formatters.ts — este arquivo não importa nada)
    const mileageLabel =
      vehicle.mileage > 0
        ? `${vehicle.mileage.toLocaleString("pt-BR")} km`
        : vehicle.year >= new Date().getFullYear()
          ? "0 km"
          : null;

    const title = `${vehicle.brand} ${vehicle.model} ${vehicle.year} | ${BASE_TITLE}`;
    const description = `${priceLabel}${mileageLabel ? ` • ${mileageLabel}` : ""}. ${
      vehicle.description?.trim() ||
      "Procedência verificada e garantia na ML Motos Car, Marília SP."
    }`;
    const image = await previewImage(vehicle.images?.[0]);

    res.status(200).send(renderHtml({ title, description, image, url }));
  } catch {
    res.status(200).send(
      renderHtml({
        title: BASE_TITLE,
        description: DEFAULT_DESCRIPTION,
        image: DEFAULT_IMAGE,
        url,
      }),
    );
  }
}
