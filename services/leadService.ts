import { Lead, LeadMessage, LeadStatus } from "../types";
import { supabase } from "./supabase";

export const getLeads = async (): Promise<Lead[]> => {
  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .order("last_message_at", { ascending: false, nullsFirst: false })
    .limit(500);

  if (error) {
    console.error("Erro ao buscar leads:", error);
    return [];
  }
  return data || [];
};

export const getLeadMessages = async (leadId: string): Promise<LeadMessage[]> => {
  const { data, error } = await supabase
    .from("lead_messages")
    .select("id, created_at, lead_id, direction, sender, body")
    .eq("lead_id", leadId)
    .order("created_at", { ascending: true })
    .limit(500);

  if (error) {
    console.error("Erro ao buscar mensagens:", error);
    return [];
  }
  return data || [];
};

export const updateLead = async (
  id: string,
  changes: Partial<Pick<Lead, "status" | "bot_active" | "notes" | "name" | "unread_count">>
): Promise<void> => {
  const { error } = await supabase.from("leads").update(changes).eq("id", id);
  if (error) {
    console.error("Erro ao atualizar lead:", error);
    throw error;
  }
};

/** Envia mensagem do vendedor pelo WhatsApp (via api/whatsapp-send). */
export const sendLeadMessage = async (
  leadId: string,
  text: string
): Promise<LeadMessage | null> => {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw new Error("Sessão expirada. Entre de novo.");

  const res = await fetch("/api/whatsapp-send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({ leadId, text }),
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || "Não foi possível enviar.");
  return body.message ?? null;
};

/** Último sinal de vida do robô no PC da loja (null = nunca rodou). */
export const getBotLastSeen = async (): Promise<string | null> => {
  const { data } = await supabase
    .from("bot_heartbeat")
    .select("last_seen")
    .eq("id", "main")
    .maybeSingle();
  return data?.last_seen ?? null;
};

/** Avisa quando leads ou mensagens mudam. Retorna a função para parar. */
export const subscribeToLeadChanges = (onChange: () => void): (() => void) => {
  const channel = supabase
    .channel("leads-panel")
    .on("postgres_changes", { event: "*", schema: "public", table: "leads" }, onChange)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "lead_messages" },
      onChange
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
};

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: "Novo",
  in_progress: "Em atendimento",
  proposal: "Proposta",
  won: "Vendido",
  lost: "Perdido",
};
