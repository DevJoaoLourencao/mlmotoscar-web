import { createClient } from "@supabase/supabase-js";

// Função serverless (Vercel) que redireciona as URLs de veículo do site
// antigo para o endereço atual.
//
// O site em ASP usava "/veiculo/11-honda-falcon-400-2013" — id numérico do
// sistema antigo mais marca, modelo e ano. O site novo usa
// "/estoque/<4 primeiros do uuid>-marca-modelo-ano". Os ids não têm relação,
// então a ligação é feita pelo resto do slug, que é igual nos dois formatos.
//
// Sem isso essas URLs respondiam 200 com a tela de "página não encontrada", e
// o Google manteve doze delas indexadas no lugar das páginas reais.
//
// Como os outros arquivos de api/, este é autossuficiente de propósito: sem
// imports relativos, para não depender de resolução de módulos na Vercel.

interface ApiRequest {
  query: Record<string, string | string[] | undefined>;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  setHeader: (name: string, value: string) => ApiResponse;
  send: (body: string) => void;
}

/** Mesma regra de utils/vehicleSlug.ts — se mudar lá, muda aqui. */
function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const slugParam = req.query.slug;
  const slug = Array.isArray(slugParam) ? slugParam[0] : slugParam || "";

  // Tira o id numérico do sistema antigo e fica com "marca-modelo-ano".
  const legacyName = slugify(slug).replace(/^\d+-/, "");

  // Quando não dá para identificar o veículo, o estoque é o destino honesto:
  // é a mesma categoria de conteúdo, e quem clicou no resultado antigo
  // encontra o que está à venda hoje.
  let destination = "/estoque";

  try {
    const supabaseUrl = process.env.VITE_SUPABASE_URL?.trim();
    const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY?.trim();

    if (supabaseUrl && supabaseAnonKey && legacyName) {
      const supabase = createClient(supabaseUrl, supabaseAnonKey);
      const { data, error } = await supabase
        .from("vehicles")
        .select("id,brand,model,year")
        .eq("status", "available");

      if (error) throw new Error(error.message);

      const match = (data || []).find(
        (vehicle: { brand: string; model: string; year: number }) =>
          slugify(`${vehicle.brand} ${vehicle.model} ${vehicle.year}`) ===
          legacyName,
      );

      if (match) {
        const shortId = String(match.id).slice(0, 4);
        destination = `/estoque/${shortId}-${legacyName}`;
      }
    }
  } catch (error) {
    // Falhar a consulta não pode virar erro 500 na cara do visitante: o
    // destino continua sendo o estoque. Em silêncio ninguém descobriria que
    // os redirecionamentos pararam de achar o veículo certo.
    console.error("Redirecionamento legado: falha ao consultar veículos", error);
  }

  res.setHeader("Location", destination);
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=3600");
  res.status(301).send("");
}
