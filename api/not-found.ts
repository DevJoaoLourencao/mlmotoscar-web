// Função serverless (Vercel) que devolve 404 de verdade para rota que não
// existe.
//
// O SPA responde 200 em qualquer endereço: a regra de reescrita manda tudo
// para o index.html e o React decide o que mostrar. Para quem navega tanto
// faz, mas para o Google cada URL morta virava uma página válida com o título
// da home — daí os ".asp" do site antigo em "Rastreada, mas não indexada" e o
// zero em "Não encontrado (404)" na Search Console.
//
// As rotas reais estão listadas em vercel.json antes do curinga que cai aqui.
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

/** Página mínima, para o caso de não conseguirmos buscar o index.html. */
const FALLBACK_HTML = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Página não encontrada | ML Motos Car</title>
<meta name="robots" content="noindex, follow" />
</head>
<body>
<h1>Página não encontrada</h1>
<p>O endereço não existe. Veja o <a href="/estoque">estoque</a> ou volte para
a <a href="/">página inicial</a>.</p>
</body>
</html>`;

/** Endereço real desta requisição, para o sitemap valer em qualquer domínio. */
function requestOrigin(req: ApiRequest): string | null {
  const pick = (value: string | string[] | undefined) =>
    (Array.isArray(value) ? value[0] : value)?.split(",")[0]?.trim();

  const host = pick(req.headers["x-forwarded-host"]) ?? pick(req.headers.host);
  if (!host) return null;

  const proto = pick(req.headers["x-forwarded-proto"]) ?? "https";
  return `${proto}://${host}`;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  // Reforça o noindex já no cabeçalho: vale mesmo para o robô que desiste
  // antes de executar o JavaScript que monta a página de 404 do React.
  res.setHeader("X-Robots-Tag", "noindex");
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=600");

  // Servimos o próprio shell do SPA com status 404: o visitante continua vendo
  // a página de 404 do site, com menu e rodapé, e o robô recebe o código
  // certo. O index.html é arquivo estático, então esta busca não volta para cá.
  const origin = requestOrigin(req);
  if (origin) {
    try {
      const response = await fetch(`${origin}/index.html`);
      if (response.ok) {
        res.status(404).send(await response.text());
        return;
      }
    } catch {
      // cai no fallback abaixo
    }
  }

  res.status(404).send(FALLBACK_HTML);
}
