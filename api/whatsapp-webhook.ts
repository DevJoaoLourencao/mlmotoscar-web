import { createClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "node:crypto";

// Webhook das conversas da Meta: WhatsApp, Messenger e Instagram.
//
// GET  -> verificação feita pela Meta ao cadastrar o webhook.
// POST -> mensagens dos clientes. Só grava no banco e responde 200 rápido.
//
// Nada daqui responde ao cliente. Quem responde é uma pessoa, pelo painel
// (/admin/leads). Resposta automática foi uma decisão explícita de não ter:
// se algum dia voltar, o lugar é aqui, depois de gravar a mensagem.
//
// O arquivo ainda se chama "whatsapp-webhook" de propósito: a URL de callback
// está cadastrada assim nos produtos do app da Meta, e renomear aqui
// obrigaria a mexer lá — com mensagem de cliente caindo no vão enquanto isso.
//
// Os três produtos mandam para esta mesma URL, com a mesma assinatura e o
// mesmo app secret, mas em formatos diferentes:
//
//   whatsapp_business_account -> entry[].changes[].value.messages[]
//   page (Messenger)          -> entry[].messaging[]
//   instagram                 -> entry[].messaging[]
//
// Variáveis de ambiente (Vercel): veja docs/caixa-de-entrada.md.

const env = (name: string) => process.env[name]?.trim() || "";

const GRAPH_VERSION = env("WHATSAPP_API_VERSION") || "v23.0";
const GRAPH = `https://graph.facebook.com/${GRAPH_VERSION}`;

type Channel = "whatsapp" | "messenger" | "instagram";

/** Uma mensagem recebida, já no formato do banco, venha de onde vier. */
interface Incoming {
  channel: Channel;
  externalId: string;
  messageId: string | null;
  body: string;
  createdAt?: string;
  profileName?: string;
  /** Eco de mensagem enviada pela loja (Messenger/Instagram). */
  outbound?: boolean;
}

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

/** Texto que aparece no painel para cada tipo de mensagem do WhatsApp. */
const describeWhatsApp = (msg: any): string => {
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

/** Mesmo papel, para o formato do Messenger e do Instagram. */
const describeMessaging = (message: any): string => {
  const text = (message?.text ?? "").trim();
  if (text) return text;

  const kinds = (message?.attachments ?? []).map((a: any) => {
    switch (a?.type) {
      case "image":
        return a.payload?.sticker_id ? "[figurinha]" : "[foto]";
      case "video":
        return "[vídeo]";
      case "audio":
        return "[áudio]";
      case "file":
        return "[arquivo]";
      case "share":
        return "[link]";
      case "story_mention":
        return "[menção no story]";
      default:
        return "[anexo]";
    }
  });
  if (kinds.length > 0) return kinds.join(" ");

  // Resposta a um story vem como reply_to sem texto próprio.
  if (message?.reply_to?.story) return "[resposta ao story]";
  return "[mensagem]";
};

/** Traduz o corpo do webhook, seja qual for o produto, para `Incoming[]`. */
function normalize(payload: any): Incoming[] {
  const out: Incoming[] = [];

  if (payload.object === "whatsapp_business_account") {
    const ourPhoneId = env("WHATSAPP_PHONE_NUMBER_ID");
    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const value = change.value ?? {};
        // Ignora mensagens de outros números do mesmo app.
        if (value.metadata?.phone_number_id !== ourPhoneId) continue;
        for (const msg of value.messages ?? []) {
          const profileName = (value.contacts ?? []).find(
            (c: any) => c.wa_id === msg.from,
          )?.profile?.name;
          out.push({
            channel: "whatsapp",
            externalId: msg.from,
            messageId: msg.id ?? null,
            body: describeWhatsApp(msg),
            createdAt: msg.timestamp
              ? new Date(Number(msg.timestamp) * 1000).toISOString()
              : undefined,
            profileName,
          });
        }
        // value.statuses (entregue/lido) é ignorado por enquanto.
      }
    }
    return out;
  }

  if (payload.object === "page" || payload.object === "instagram") {
    const channel: Channel =
      payload.object === "page" ? "messenger" : "instagram";
    const ourId =
      payload.object === "page" ? env("META_PAGE_ID") : env("META_INSTAGRAM_ID");

    for (const entry of payload.entry ?? []) {
      // entry.id é a Página (ou a conta do Instagram) que recebeu.
      if (ourId && String(entry.id) !== ourId) continue;

      for (const event of entry.messaging ?? []) {
        const message = event.message;
        if (!message) continue; // leitura, entrega, postback: não é conversa

        // Mensagem que a loja mandou — inclusive pelo app da Meta. Entra como
        // enviada, para a caixa não acusar pendência do que já foi respondido.
        const isEcho = Boolean(message.is_echo);
        const person = isEcho ? event.recipient?.id : event.sender?.id;
        if (!person) continue;

        out.push({
          channel,
          externalId: String(person),
          messageId: message.mid ?? null,
          body: describeMessaging(message),
          createdAt: event.timestamp
            ? new Date(Number(event.timestamp)).toISOString()
            : undefined,
          outbound: isEcho,
        });
      }
    }
  }

  return out;
}

/** Nome do contato no Messenger/Instagram. O webhook não manda, então buscamos. */
async function fetchProfileName(externalId: string): Promise<string | undefined> {
  const token = env("META_PAGE_TOKEN");
  if (!token) return undefined;
  try {
    const res = await fetch(
      `${GRAPH}/${externalId}?fields=name,username&access_token=${encodeURIComponent(token)}`,
    );
    if (!res.ok) return undefined;
    const json = (await res.json()) as { name?: string; username?: string };
    return json.name || json.username || undefined;
  } catch {
    // Nome é enfeite: a conversa aparece com o id se isto falhar.
    return undefined;
  }
}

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
    for (const incoming of normalize(payload)) {
      await handleIncoming(supabase, incoming);
    }
  } catch (error) {
    console.error("Erro ao processar webhook da Meta:", error);
    // 500 faz a Meta reenviar depois; duplicatas são barradas pelo
    // external_message_id único.
    return new Response("Error", { status: 500 });
  }

  return new Response("OK", { status: 200 });
}

async function handleIncoming(
  supabase: ReturnType<typeof getAdminClient>,
  incoming: Incoming,
) {
  const { channel, externalId } = incoming;

  const { data: existing, error: findError } = await supabase
    .from("leads")
    .select("id, name")
    .eq("channel", channel)
    .eq("external_id", externalId)
    .maybeSingle();
  if (findError) throw findError;

  // O nome do WhatsApp vem no próprio webhook; nos outros custa uma chamada,
  // então só buscamos quando a conversa ainda está sem nome.
  const profileName =
    incoming.profileName ??
    (channel === "whatsapp" || existing?.name
      ? undefined
      : await fetchProfileName(externalId));

  let lead = existing;
  if (!lead) {
    const { data, error } = await supabase
      .from("leads")
      .upsert(
        {
          channel,
          external_id: externalId,
          phone: channel === "whatsapp" ? externalId : null,
          name: profileName ?? null,
        },
        { onConflict: "channel,external_id" },
      )
      .select("id, name")
      .single();
    if (error) throw error;
    lead = data;
  } else if (!lead.name && profileName) {
    await supabase.from("leads").update({ name: profileName }).eq("id", lead.id);
  }

  const { error: insertError } = await supabase.from("lead_messages").insert({
    lead_id: lead.id,
    direction: incoming.outbound ? "out" : "in",
    sender: incoming.outbound ? "human" : "customer",
    body: incoming.body,
    external_message_id: incoming.messageId,
    created_at: incoming.createdAt,
  });
  if (insertError) {
    // 23505 = já gravada: reenvio da Meta, ou o eco de um envio nosso.
    if (insertError.code === "23505") return;
    throw insertError;
  }
}
