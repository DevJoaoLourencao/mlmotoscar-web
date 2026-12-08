import {
  ArrowLeft,
  Bot,
  ExternalLink,
  MessageCircle,
  Search,
  Send,
  UserRound,
} from "lucide-react";
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AdminPageContainer,
  AdminPageHeader,
} from "../../components/AdminPageComponents";
import { Button, Card, Input, cn } from "../../components/ui/core";
import {
  LEAD_STATUS_LABELS,
  getBotLastSeen,
  getLeadMessages,
  getLeads,
  sendLeadMessage,
  subscribeToLeadChanges,
  updateLead,
} from "../../services/leadService";
import { getVehicles } from "../../services/vehicleService";
import { Lead, LeadMessage, LeadStatus, Vehicle } from "../../types";
import { getVehicleSlug } from "../../utils/vehicleSlug";

const WINDOW_MS = 24 * 60 * 60 * 1000;
const BOT_OFFLINE_AFTER_MS = 2 * 60 * 1000;

const CHANNEL_LABELS: Record<Lead["channel"], string> = {
  whatsapp: "WhatsApp",
  instagram: "Instagram",
  messenger: "Messenger",
  lead_ad: "Formulário",
};

const STATUS_STYLES: Record<LeadStatus, string> = {
  new: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
  in_progress: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  proposal: "bg-purple-500/15 text-purple-700 dark:text-purple-400",
  won: "bg-green-500/15 text-green-700 dark:text-green-400",
  lost: "bg-muted text-muted-foreground",
};

const SENDER_LABELS: Record<LeadMessage["sender"], string> = {
  customer: "",
  bot: "Robô",
  human: "Vendedor",
  system: "Automática",
};

const formatPhone = (raw?: string | null) => {
  if (!raw) return "";
  const d = raw.replace(/\D/g, "");
  // 55 + DDD + número
  if (d.length === 13) return `(${d.slice(2, 4)}) ${d.slice(4, 9)}-${d.slice(9)}`;
  if (d.length === 12) return `(${d.slice(2, 4)}) ${d.slice(4, 8)}-${d.slice(8)}`;
  return raw;
};

const formatTime = (iso?: string | null) => {
  if (!iso) return "";
  const date = new Date(iso);
  const today = new Date();
  return date.toDateString() === today.toDateString()
    ? date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
};

const leadDisplayName = (lead: Lead) =>
  lead.name || formatPhone(lead.phone) || lead.external_id;

export default function Leads() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<LeadMessage[]>([]);
  const [statusFilter, setStatusFilter] = useState<LeadStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [botLastSeen, setBotLastSeen] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const selectedIdRef = useRef<string | null>(null);
  selectedIdRef.current = selectedId;

  const selectedLead = leads.find((l) => l.id === selectedId) || null;

  const loadLeads = useCallback(async () => {
    setLeads(await getLeads());
  }, []);

  const loadMessages = useCallback(async (leadId: string) => {
    const data = await getLeadMessages(leadId);
    if (selectedIdRef.current === leadId) setMessages(data);
  }, []);

  useEffect(() => {
    Promise.all([loadLeads(), getVehicles().then(setVehicles)]).finally(() =>
      setLoading(false)
    );
  }, [loadLeads]);

  // Atualiza sozinho quando chega mensagem (Supabase Realtime).
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = subscribeToLeadChanges(() => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        loadLeads();
        if (selectedIdRef.current) loadMessages(selectedIdRef.current);
      }, 300);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [loadLeads, loadMessages]);

  // Status do robô no PC da loja.
  useEffect(() => {
    const check = () => {
      getBotLastSeen().then(setBotLastSeen);
      setNow(Date.now());
    };
    check();
    const interval = setInterval(check, 30_000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    setMessages([]);
    setSendError("");
    loadMessages(selectedId);
  }, [selectedId, loadMessages]);

  // Abriu a conversa = leu.
  useEffect(() => {
    if (selectedLead && selectedLead.unread_count > 0) {
      updateLead(selectedLead.id, { unread_count: 0 }).catch(() => {});
      setLeads((prev) =>
        prev.map((l) => (l.id === selectedLead.id ? { ...l, unread_count: 0 } : l))
      );
    }
  }, [selectedLead?.id, selectedLead?.unread_count]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  const vehicleById = useMemo(
    () => new Map(vehicles.map((v) => [v.id, v])),
    [vehicles]
  );

  const filteredLeads = useMemo(() => {
    const term = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (statusFilter !== "all" && lead.status !== statusFilter) return false;
      if (!term) return true;
      return [lead.name, lead.phone, lead.interest]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(term));
    });
  }, [leads, statusFilter, search]);

  const botOnline =
    !!botLastSeen && now - Date.parse(botLastSeen) < BOT_OFFLINE_AFTER_MS;

  const windowOpen =
    !!selectedLead?.last_inbound_at &&
    now - Date.parse(selectedLead.last_inbound_at) < WINDOW_MS;

  const changeLead = async (changes: Parameters<typeof updateLead>[1]) => {
    if (!selectedLead) return;
    const previous = leads;
    setLeads((prev) =>
      prev.map((l) => (l.id === selectedLead.id ? { ...l, ...changes } : l))
    );
    try {
      await updateLead(selectedLead.id, changes);
    } catch {
      setLeads(previous);
      alert("Não foi possível salvar. Tente de novo.");
    }
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !draft.trim() || sending) return;
    setSending(true);
    setSendError("");
    try {
      const message = await sendLeadMessage(selectedLead.id, draft);
      if (message) setMessages((prev) => [...prev, message]);
      setDraft("");
      setLeads((prev) =>
        prev.map((l) =>
          l.id === selectedLead.id
            ? {
                ...l,
                bot_active: false,
                status: l.status === "new" ? "in_progress" : l.status,
              }
            : l
        )
      );
    } catch (error) {
      setSendError((error as Error).message);
    } finally {
      setSending(false);
    }
  };

  const interestVehicle = selectedLead?.vehicle_id
    ? vehicleById.get(selectedLead.vehicle_id)
    : undefined;

  return (
    <AdminPageContainer>
      <AdminPageHeader
        title="Leads"
        description="Conversas do WhatsApp atendidas pelo robô e pelos vendedores."
        actions={
          <span
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium",
              botOnline
                ? "bg-green-500/15 text-green-700 dark:text-green-400"
                : "bg-destructive/15 text-destructive"
            )}
            title={
              botLastSeen
                ? `Último sinal: ${new Date(botLastSeen).toLocaleString("pt-BR")}`
                : "O robô ainda não rodou"
            }
          >
            <Bot className="h-4 w-4" />
            {botOnline ? "Robô ligado" : "Robô desligado"}
          </span>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[360px_1fr] lg:h-[calc(100vh-220px)] lg:min-h-[520px]">
        {/* Lista */}
        <Card
          className={cn(
            "flex flex-col overflow-hidden",
            selectedLead && "hidden lg:flex"
          )}
        >
          <div className="space-y-3 border-b border-border p-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar nome, telefone ou interesse"
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(["all", ...Object.keys(LEAD_STATUS_LABELS)] as const).map(
                (status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status as LeadStatus | "all")}
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                      statusFilter === status
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {status === "all"
                      ? "Todos"
                      : LEAD_STATUS_LABELS[status as LeadStatus]}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <p className="p-6 text-center text-sm text-muted-foreground">
                Carregando...
              </p>
            ) : filteredLeads.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                <MessageCircle className="mx-auto mb-2 h-8 w-8 opacity-40" />
                {leads.length === 0
                  ? "Nenhum lead ainda. Eles aparecem aqui quando um cliente mandar mensagem no WhatsApp."
                  : "Nenhum lead com esse filtro."}
              </div>
            ) : (
              filteredLeads.map((lead) => (
                <button
                  key={lead.id}
                  type="button"
                  onClick={() => setSelectedId(lead.id)}
                  className={cn(
                    "flex w-full items-start gap-3 border-b border-border px-3 py-3 text-left transition-colors hover:bg-muted/60",
                    lead.id === selectedId && "bg-muted"
                  )}
                >
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <UserRound className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "truncate text-sm",
                          lead.unread_count > 0 ? "font-bold" : "font-medium"
                        )}
                      >
                        {leadDisplayName(lead)}
                      </span>
                      <span className="flex-shrink-0 text-xs text-muted-foreground">
                        {formatTime(lead.last_message_at)}
                      </span>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {lead.interest ||
                        (lead.vehicle_id && vehicleById.get(lead.vehicle_id)?.title) ||
                        CHANNEL_LABELS[lead.channel]}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-medium",
                          STATUS_STYLES[lead.status]
                        )}
                      >
                        {LEAD_STATUS_LABELS[lead.status]}
                      </span>
                      {lead.bot_active && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                          <Bot className="h-3 w-3" /> Robô
                        </span>
                      )}
                      {lead.unread_count > 0 && (
                        <span className="ml-auto rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground">
                          {lead.unread_count}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </Card>

        {/* Conversa */}
        <Card
          className={cn(
            "flex min-h-[70vh] flex-col overflow-hidden lg:min-h-0",
            !selectedLead && "hidden lg:flex"
          )}
        >
          {!selectedLead ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted-foreground">
              <MessageCircle className="h-10 w-10 opacity-40" />
              Escolha uma conversa na lista.
            </div>
          ) : (
            <>
              <div className="space-y-3 border-b border-border p-3">
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="lg:hidden"
                    onClick={() => setSelectedId(null)}
                    aria-label="Voltar para a lista"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </Button>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">
                      {leadDisplayName(selectedLead)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {CHANNEL_LABELS[selectedLead.channel]}
                      {selectedLead.phone && ` · ${formatPhone(selectedLead.phone)}`}
                    </p>
                  </div>
                  <select
                    value={selectedLead.status}
                    onChange={(e) =>
                      changeLead({ status: e.target.value as LeadStatus })
                    }
                    className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                    aria-label="Etapa do lead"
                  >
                    {Object.entries(LEAD_STATUS_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Button
                    variant={selectedLead.bot_active ? "outline" : "secondary"}
                    size="sm"
                    onClick={() =>
                      changeLead({ bot_active: !selectedLead.bot_active })
                    }
                  >
                    <Bot className="mr-1.5 h-4 w-4" />
                    {selectedLead.bot_active
                      ? "Assumir conversa"
                      : "Devolver ao robô"}
                  </Button>
                  {interestVehicle && (
                    <Link
                      to={`/estoque/${getVehicleSlug(interestVehicle)}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded-md bg-muted px-2.5 py-1.5 font-medium hover:text-primary"
                    >
                      {interestVehicle.title}
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                  {selectedLead.interest && (
                    <span className="rounded-md bg-muted px-2.5 py-1.5 text-muted-foreground">
                      Procura: {selectedLead.interest}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto bg-muted/30 p-3">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={cn(
                      "flex",
                      m.direction === "out" ? "justify-end" : "justify-start"
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[80%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm shadow-sm",
                        m.direction === "out"
                          ? m.sender === "human"
                            ? "rounded-br-sm bg-primary text-primary-foreground"
                            : "rounded-br-sm bg-secondary text-secondary-foreground"
                          : "rounded-bl-sm bg-card text-card-foreground"
                      )}
                    >
                      {SENDER_LABELS[m.sender] && (
                        <p className="mb-0.5 text-[11px] font-semibold opacity-75">
                          {SENDER_LABELS[m.sender]}
                        </p>
                      )}
                      {m.body}
                      <p className="mt-1 text-right text-[10px] opacity-60">
                        {new Date(m.created_at).toLocaleString("pt-BR", {
                          day: "2-digit",
                          month: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              <form
                onSubmit={handleSend}
                className="space-y-2 border-t border-border p-3"
              >
                {sendError && (
                  <p className="text-xs text-destructive">{sendError}</p>
                )}
                {selectedLead.channel !== "whatsapp" ? (
                  <p className="text-xs text-muted-foreground">
                    Responder por este canal ainda não está disponível.
                  </p>
                ) : !windowOpen ? (
                  <p className="text-xs text-muted-foreground">
                    Passaram 24h desde a última mensagem do cliente. Pelas
                    regras do WhatsApp, só dá pra responder quando ele escrever
                    de novo (ou com um modelo aprovado).
                  </p>
                ) : (
                  <div className="flex gap-2">
                    <Input
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={
                        selectedLead.bot_active
                          ? "Escreva para assumir a conversa..."
                          : "Escreva uma mensagem..."
                      }
                      disabled={sending}
                      maxLength={4096}
                    />
                    <Button
                      type="submit"
                      disabled={sending || !draft.trim()}
                      aria-label="Enviar"
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </form>
            </>
          )}
        </Card>
      </div>
    </AdminPageContainer>
  );
}
