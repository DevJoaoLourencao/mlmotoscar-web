import { createClient } from "@supabase/supabase-js";

// Envio de mensagem pelo vendedor, a partir do painel /admin/leads.
// Exige o token de sessão do admin logado (Authorization: Bearer <token>).
// Ao responder, o vendedor assume a conversa: o robô é pausado para esse lead.

const env = (name: string) => process.env[name]?.trim() || "";

const GRAPH_VERSION = env("WHATSAPP_API_VERSION") || "v23.0";
const WINDOW_MS = 24 * 60 * 60 * 1000;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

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
  if (leadError || !lead) return json(404, { error: "Lead não encontrado." });

  if (lead.channel !== "whatsapp") {
    return json(400, { error: "Por enquanto só dá pra responder pelo WhatsApp." });
  }

  // Regra do WhatsApp: mensagem livre só até 24h depois da última mensagem
  // do cliente. Depois disso, só com modelo aprovado (pago).
  const lastInbound = lead.last_inbound_at ? Date.parse(lead.last_inbound_at) : 0;
  if (Date.now() - lastInbound > WINDOW_MS) {
    return json(409, {
      error:
        "Já passaram 24h desde a última mensagem do cliente. O WhatsApp só permite responder com um modelo aprovado.",
    });
  }

  const res = await fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${env("WHATSAPP_PHONE_NUMBER_ID")}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env("WHATSAPP_TOKEN")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: lead.external_id,
        type: "text",
        text: { body: text },
      }),
    },
  );
  if (!res.ok) {
    console.error("Erro do WhatsApp:", res.status, await res.text());
    return json(502, { error: "O WhatsApp recusou a mensagem. Tente de novo." });
  }
  const sent = (await res.json()) as { messages?: { id: string }[] };

  const { data: message, error: insertError } = await supabase
    .from("lead_messages")
    .insert({
      lead_id: lead.id,
      direction: "out",
      sender: "human",
      body: text,
      external_message_id: sent.messages?.[0]?.id ?? null,
    })
    .select("id, created_at, lead_id, direction, sender, body")
    .single();
  if (insertError) console.error("Erro ao salvar mensagem enviada:", insertError);

  await supabase
    .from("leads")
    .update({ bot_active: false, unread_count: 0 })
    .eq("id", lead.id);
  await supabase
    .from("leads")
    .update({ status: "in_progress" })
    .eq("id", lead.id)
    .eq("status", "new");

  return json(200, { message });
}
