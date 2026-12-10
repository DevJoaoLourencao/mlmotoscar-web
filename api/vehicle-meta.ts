import { createClient } from "@supabase/supabase-js";

// Função serverless (Vercel) que serve meta tags Open Graph corretas (com a
// foto real do veículo) para robôs de prévia de link (WhatsApp, Facebook,
// Telegram, etc). Só é chamada para esses user-agents — veja a regra `has`
// em vercel.json. Usuários normais nunca passam por aqui.

interface ApiRequest {
  query: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  setHeader: (name: string, value: string) => ApiResponse;
  send: (body: string) => void;
}

const BASE_URL = "https://mlmotoscarmarilia.com.br";
const BASE_TITLE = "ML MOTOSCAR";
const DEFAULT_IMAGE = `${BASE_URL}/logo.png`;
const DEFAULT_DESCRIPTION =
  "ML MOTOSCAR — concessionária de motos e carros em Marília, SP. Amplo estoque de seminovos com qualidade, segurança e preço justo. Financiamento disponível.";

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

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
 * link sai sem foto. Usamos a versão reduzida gerada no upload (o sufixo é o
 * mesmo de utils/vehicleImages.ts; este arquivo é autossuficiente de
 * propósito, sem imports relativos). Foto antiga que ainda não passou pela
 * otimização não tem essa versão, então conferimos antes de apontar pra ela.
 */
async function previewImage(original?: string): Promise<string> {
  if (!original) return DEFAULT_IMAGE;

  const card = `${original}__card.jpg`;
  try {
    const response = await fetch(card, { method: "HEAD" });
    return response.ok ? card : original;
  } catch {
    return original;
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const slugParam = req.query.slug;
  const slug = Array.isArray(slugParam) ? slugParam[0] : slugParam || "";
  const idPrefix = slug.split("-")[0]?.toLowerCase() || "";
  const url = `${BASE_URL}/estoque/${slug}`;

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

    const title = `${vehicle.brand} ${vehicle.model} ${vehicle.year} | ${BASE_TITLE}`;
    const description = `${priceLabel} • ${vehicle.mileage?.toLocaleString("pt-BR") ?? 0} km. ${
      vehicle.description?.trim() ||
      "Seminovo com qualidade na ML MOTOSCAR, Marília SP."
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
