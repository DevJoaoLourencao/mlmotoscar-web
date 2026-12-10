import { createClient } from "@supabase/supabase-js";

// Função serverless (Vercel) que monta o sitemap.xml.
//
// Antes era um arquivo estático com as 7 páginas fixas. As páginas que de fato
// atraem busca são as dos veículos ("KTM 390 Duke Marília"), e um arquivo
// estático não tem como saber o que está no estoque hoje. Aqui a lista sai do
// banco a cada leitura.
//
// Como os outros arquivos de api/, este é autossuficiente de propósito: sem
// imports relativos, para não depender de resolução de módulos na Vercel.

interface ApiRequest {
  headers: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  setHeader: (name: string, value: string) => ApiResponse;
  send: (body: string) => void;
}

const BASE_URL = "https://www.mlmotoscar.com.br";

/** Páginas que existem independente do estoque. */
const STATIC_PAGES: { path: string; changefreq: string; priority: string }[] = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/estoque", changefreq: "daily", priority: "0.9" },
  { path: "/sobre", changefreq: "monthly", priority: "0.6" },
  { path: "/financiamento", changefreq: "monthly", priority: "0.6" },
  { path: "/contato", changefreq: "monthly", priority: "0.6" },
  { path: "/termos", changefreq: "yearly", priority: "0.3" },
  { path: "/privacidade", changefreq: "yearly", priority: "0.3" },
];

/** Mesma regra de utils/vehicleSlug.ts — se mudar lá, muda aqui. */
function vehicleSlug(vehicle: {
  id: string;
  brand: string;
  model: string;
  year: number;
}): string {
  const name = `${vehicle.brand} ${vehicle.model} ${vehicle.year}`
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${vehicle.id.slice(0, 4)}-${name}`;
}

const escapeXml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

function urlEntry(params: {
  loc: string;
  changefreq: string;
  priority: string;
  lastmod?: string;
}) {
  const { loc, changefreq, priority, lastmod } = params;
  return [
    "  <url>",
    `    <loc>${escapeXml(loc)}</loc>`,
    lastmod ? `    <lastmod>${lastmod}</lastmod>` : null,
    `    <changefreq>${changefreq}</changefreq>`,
    `    <priority>${priority}</priority>`,
    "  </url>",
  ]
    .filter(Boolean)
    .join("\n");
}

/** Endereço real desta requisição, para o sitemap valer em qualquer domínio. */
function requestOrigin(req: ApiRequest): string {
  const pick = (value: string | string[] | undefined) =>
    (Array.isArray(value) ? value[0] : value)?.split(",")[0]?.trim();

  const host = pick(req.headers["x-forwarded-host"]) ?? pick(req.headers.host);
  if (!host) return BASE_URL;

  const proto = pick(req.headers["x-forwarded-proto"]) ?? "https";
  return `${proto}://${host}`;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const origin = requestOrigin(req);

  const entries = STATIC_PAGES.map((page) =>
    urlEntry({
      loc: `${origin}${page.path}`,
      changefreq: page.changefreq,
      priority: page.priority,
    }),
  );

  // Veículo é conteúdo volátil: entra e sai do estoque. Falhar a consulta não
  // pode derrubar o sitemap inteiro — sem ela, as páginas fixas ainda saem.
  try {
    const supabaseUrl = process.env.VITE_SUPABASE_URL?.trim();
    const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY?.trim();

    if (supabaseUrl && supabaseAnonKey) {
      const supabase = createClient(supabaseUrl, supabaseAnonKey);
      const { data, error } = await supabase
        .from("vehicles")
        .select("id,brand,model,year,created_at")
        .eq("status", "available");

      if (error) throw new Error(error.message);

      for (const vehicle of data || []) {
        const changed = vehicle.created_at;
        entries.push(
          urlEntry({
            loc: `${origin}/estoque/${vehicleSlug(vehicle as any)}`,
            changefreq: "weekly",
            priority: "0.8",
            lastmod: changed
              ? new Date(changed).toISOString().slice(0, 10)
              : undefined,
          }),
        );
      }
    }
  } catch (error) {
    // Degradar para as páginas fixas é melhor que não ter sitemap, mas em
    // silêncio o erro passa despercebido — foi assim que uma coluna
    // inexistente no select derrubou os veículos sem ninguém notar.
    console.error("Sitemap: falha ao listar veículos", error);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join("\n")}
</urlset>`;

  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  // O estoque muda algumas vezes por dia; uma hora de cache é suficiente e
  // evita consultar o banco a cada passada de robô.
  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=3600");
  res.status(200).send(xml);
}
