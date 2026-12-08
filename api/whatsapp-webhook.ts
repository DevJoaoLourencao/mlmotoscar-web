import { createClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "node:crypto";

// Webhook do WhatsApp (Meta Cloud API).
//
// GET  -> verificação feita pela Meta ao cadastrar o webhook.
// POST -> mensagens dos clientes. Só grava no banco e responde 200 rápido;
//         quem responde o cliente é o robô no PC da loja (bot/worker.ts).
//         Se o robô estiver fora do ar, manda uma mensagem padrão.
//
// Variáveis de ambiente (Vercel): veja docs/robo-whatsapp.md.

const env = (name: string) => process.env[name]?.trim() || "";

const GRAPH_VERSION = env("WHATSAPP_API_VERSION") || "v23.0";

// Robô sem sinal de vida há mais que isso = considerado fora do ar.
const BOT_OFFLINE_AFTER_MS = 2 * 60 * 1000;
// Não repete a mensagem padrão para o mesmo cliente dentro desse intervalo.
const FALLBACK_COOLDOWN_MS = 6 * 60 * 60 * 1000;
const FALLBACK_TEXT =
  "Olá! Recebemos sua mensagem 🙌 Em instantes alguém da nossa equipe te responde por aqui.";

const getAdminClient = () =>
  createClient(env("VITE_SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false },
  });

const isValidSignature = (rawBody: string, header: string | null) => {
  const secret = env("META_APP_SECRET");
  if (!secret || !header?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const received = header.slice("sha256=".length);
  if (received.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(received), Buffer.from(expected));
};

const sendWhatsAppText = async (to: string, body: string) => {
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
        to,
        type: "text",
        text: { body },
      }),
    },
  );
  if (!res.ok) throw new Error(`WhatsApp ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { messages?: { id: string }[] };
  return json.messages?.[0]?.id ?? null;
};

// Texto que aparece no painel para cada tipo de mensagem recebida.
const describeMessage = (msg: any): string => {
  switch (msg.type) {
    case "text":
      return msg.text?.body ?? "";
    case "button":
      return msg.button?.text ?? "[botão]";
    case "interactive":
      return (
        msg.interactive?.button_reply?.title ??
        msg.interactive?.list_reply?.title ??
        "[resposta interativa]"
      );
    case "image":
      return msg.image?.caption ? `[foto] ${msg.image.caption}` : "[foto]";
    case "audio":
      return "[áudio]";
    case "video":
      return "[vídeo]";
    case "document":
      return "[documento]";
    case "location":
      return "[localização]";
    case "sticker":
      return "[figurinha]";
    default:
      return `[${msg.type ?? "mensagem"}]`;
  }
};

export function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  if (mode === "subscribe" && token && token === env("WHATSAPP_VERIFY_TOKEN")) {
    return new Response(challenge ?? "", { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

export async function POST(request: Request) {
  const rawBody = await request.text();

  if (!isValidSignature(rawBody, request.headers.get("x-hub-signature-256"))) {
    return new Response("Invalid signature", { status: 401 });
  }

  let payload: any;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  const supabase = getAdminClient();

  try {
    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const value = change.value ?? {};
        // Ignora mensagens de outros números do mesmo app.
        if (value.metadata?.phone_number_id !== env("WHATSAPP_PHONE_NUMBER_ID")) {
          continue;
        }
        for (const msg of value.messages ?? []) {
          await handleIncoming(supabase, msg, value.contacts ?? []);
        }
        // value.statuses (entregue/lido) é ignorado por enquanto.
      }
    }
  } catch (error) {
    console.error("Erro ao processar webhook do WhatsApp:", error);
    // 500 faz a Meta reenviar depois; duplicatas são barradas pelo
    // external_message_id único.
    return new Response("Error", { status: 500 });
  }

  return new Response("OK", { status: 200 });
}

async function handleIncoming(
  supabase: ReturnType<typeof getAdminClient>,
  msg: any,
  contacts: any[],
) {
  const waId: string = msg.from;
  const profileName: string | undefined = contacts.find(
    (c) => c.wa_id === waId,
  )?.profile?.name;

  // Cria o lead na primeira mensagem; depois só completa o nome se faltar.
  const { data: existing, error: findError } = await supabase
    .from("leads")
    .select("id, name, bot_active")
    .eq("channel", "whatsapp")
    .eq("external_id", waId)
    .maybeSingle();
  if (findError) throw findError;

  let lead = existing;
  if (!lead) {
    const { data, error } = await supabase
      .from("leads")
      .upsert(
        { channel: "whatsapp", external_id: waId, phone: waId, name: profileName ?? null },
        { onConflict: "channel,external_id" },
      )
      .select("id, name, bot_active")
      .single();
    if (error) throw error;
    lead = data;
  } else if (!lead.name && profileName) {
    await supabase.from("leads").update({ name: profileName }).eq("id", lead.id);
  }

  const { error: insertError } = await supabase.from("lead_messages").insert({
    lead_id: lead.id,
    direction: "in",
    sender: "customer",
    body: describeMessage(msg),
    external_message_id: msg.id,
    created_at: msg.timestamp
      ? new Date(Number(msg.timestamp) * 1000).toISOString()
      : undefined,
  });
  if (insertError) {
    if (insertError.code === "23505") return; // já recebida (reenvio da Meta)
    throw insertError;
  }

  if (lead.bot_active) {
    await sendFallbackIfBotOffline(supabase, lead.id, waId);
  }
}

async function sendFallbackIfBotOffline(
  supabase: ReturnType<typeof getAdminClient>,
  leadId: string,
  waId: string,
) {
  const { data: heartbeat } = await supabase
    .from("bot_heartbeat")
    .select("last_seen")
    .eq("id", "main")
    .maybeSingle();

  const lastSeen = heartbeat?.last_seen ? Date.parse(heartbeat.last_seen) : 0;
  if (Date.now() - lastSeen < BOT_OFFLINE_AFTER_MS) return;

  const since = new Date(Date.now() - FALLBACK_COOLDOWN_MS).toISOString();
  const { data: recent } = await supabase
    .from("lead_messages")
    .select("id")
    .eq("lead_id", leadId)
    .eq("sender", "system")
    .gte("created_at", since)
    .limit(1);
  if (recent && recent.length > 0) return;

  try {
    const externalId = await sendWhatsAppText(waId, FALLBACK_TEXT);
    await supabase.from("lead_messages").insert({
      lead_id: leadId,
      direction: "out",
      sender: "system",
      body: FALLBACK_TEXT,
      external_message_id: externalId,
    });
  } catch (error) {
    // Não derruba o webhook: a mensagem do cliente já está salva.
    console.error("Erro ao enviar mensagem padrão:", error);
  }
}
