import { createClient } from "@supabase/supabase-js";

// Envio de mensagem pelo vendedor, a partir da caixa de entrada (/admin/leads).
// Exige o token de sessão do admin logado (Authorization: Bearer <token>).
//
// Atende os três canais da Meta. O WhatsApp fala com o número da loja; o
// Messenger e o Instagram falam com a Página, no mesmo endereço e com o mesmo
// token — a diferença entre eles está só em qual conta recebeu a conversa.
//
// O arquivo mantém o nome antigo porque o painel chama por esta rota; é
// endereço interno, mas renomear sem motivo só gera ruído.

const env = (name: string) => process.env[name]?.trim() || "";

const GRAPH_VERSION = env("WHATSAPP_API_VERSION") || "v23.0";
const GRAPH = `https://graph.facebook.com/${GRAPH_VERSION}`;
const WINDOW_MS = 24 * 60 * 60 * 1000;

type Channel = "whatsapp" | "messenger" | "instagram";

/** O que dizer quando a janela de 24h fechou. A regra é parecida nos três. */
const WINDOW_CLOSED: Record<Channel, string> = {
  whatsapp:
    "Já passaram 24h desde a última mensagem do cliente. O WhatsApp só permite responder com um modelo aprovado.",
  messenger:
    "Já passaram 24h desde a última mensagem do cliente. O Messenger não permite mais responder por aqui.",
  instagram:
    "Já passaram 24h desde a última mensagem do cliente. O Instagram não permite mais responder por aqui.",
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

/** Manda o texto pelo canal certo e devolve o id da mensagem na Meta. */
async function sendText(channel: Channel, to: string, body: string) {
  if (channel === "whatsapp") {
    const res = await fetch(
      `${GRAPH}/${env("WHATSAPP_PHONE_NUMBER_ID")}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env("WHATSAPP_TOKEN")}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to,
          type: "text",
          text: { body },
        }),
      },
    );
    if (!res.ok) {
      return { ok: false as const, detail: `${res.status} ${await res.text()}` };
    }
    const sent = (await res.json()) as { messages?: { id: string }[] };
    return { ok: true as const, externalId: sent.messages?.[0]?.id ?? null };
  }

  const res = await fetch(`${GRAPH}/me/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env("META_PAGE_TOKEN")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      recipient: { id: to },
      message: { text: body },
      messaging_type: "RESPONSE",
    }),
  });
  if (!res.ok) {
    return { ok: false as const, detail: `${res.status} ${await res.text()}` };
  }
  const sent = (await res.json()) as { message_id?: string };
  return { ok: true as const, externalId: sent.message_id ?? null };
}

const CHANNEL_NAMES: Record<Channel, string> = {
  whatsapp: "O WhatsApp",
  messenger: "O Messenger",
  instagram: "O Instagram",
};

export async function POST(request: Request) {
  const supabase = createClient(
    env("VITE_SUPABASE_URL"),
    env("SUPABASE_SERVICE_ROLE_KEY"),
    { auth: { persistSession: false } },
  );

  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return json(401, { error: "Não autenticado." });
  const { data: userData, error: authError } = await supabase.auth.getUser(token);
  if (authError || !userData.user) return json(401, { error: "Sessão inválida." });

  let leadId: string | undefined;
  let text: string | undefined;
  try {
    ({ leadId, text } = await request.json());
  } catch {
    return json(400, { error: "Requisição inválida." });
  }
  text = text?.trim();
  if (!leadId || !text) return json(400, { error: "Mensagem vazia." });
  if (text.length > 4096) return json(400, { error: "Mensagem muito longa." });

  const { data: lead, error: leadError } = await supabase
    .from("leads")
    .select("id, channel, external_id, last_inbound_at")
    .eq("id", leadId)
    .maybeSingle();
  if (leadError || !lead) return json(404, { error: "Conversa não encontrada." });

  const channel = lead.channel as Channel;
  if (!CHANNEL_NAMES[channel]) {
    return json(400, { error: "Não dá para responder por este canal." });
  }

  // Os três só permitem mensagem livre até 24h depois da última mensagem do
  // cliente. Depois disso cada um tem a sua exceção, nenhuma automática.
  const lastInbound = lead.last_inbound_at ? Date.parse(lead.last_inbound_at) : 0;
  if (Date.now() - lastInbound > WINDOW_MS) {
    return json(409, { error: WINDOW_CLOSED[channel] });
  }

  const sent = await sendText(channel, lead.external_id, text);
  if (!sent.ok) {
    console.error(`Erro do ${channel}:`, sent.detail);
    return json(502, {
      error: `${CHANNEL_NAMES[channel]} recusou a mensagem. Tente de novo.`,
    });
  }

  const { data: message, error: insertError } = await supabase
    .from("lead_messages")
    .insert({
      lead_id: lead.id,
      direction: "out",
      sender: "human",
      body: text,
      external_message_id: sent.externalId,
    })
    .select("id, created_at, lead_id, direction, sender, body")
    .single();
  if (insertError) console.error("Erro ao salvar mensagem enviada:", insertError);

  await supabase.from("leads").update({ unread_count: 0 }).eq("id", lead.id);

  return json(200, { message });
}
