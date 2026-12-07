import { Calculator, MessageCircle, ShieldCheck } from "lucide-react";
import React, { useEffect, useState } from "react";
import { useSettings } from "./SettingsProvider";
import { Combobox } from "./ui/combobox";
import { Button, Card, CardContent, Input, Label } from "./ui/core";
import { getVehicles } from "../services/vehicleService";
import { Vehicle } from "../types";
import {
  formatCPF,
  formatCurrencyInput,
  formatPhone,
  parseCurrencyInput,
} from "../utils/formatters";

const INSTALLMENT_OPTIONS = [12, 24, 36, 48, 60];
const OTHER_VALUE_OPTION = "outro";

interface FinancingSimulatorProps {
  /** Pré-seleciona um veículo específico (ex: ao simular a partir do detalhe do veículo) */
  initialVehicleId?: string;
  /** "split" = calculadora e formulário lado a lado (lg); "stack" = sempre empilhado */
  layout?: "split" | "stack";
  /** Trava a seleção no `initialVehicleId`, ocultando o combobox de busca de veículo */
  lockVehicle?: boolean;
}

export function FinancingSimulator({
  initialVehicleId,
  layout = "split",
  lockVehicle = false,
}: FinancingSimulatorProps) {
  const { settings } = useSettings();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);

  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(
    initialVehicleId || "",
  );
  const [manualValue, setManualValue] = useState<string>("");
  const [downPayment, setDownPayment] = useState<number>(0);
  const [installments, setInstallments] = useState<number>(48);

  const [leadForm, setLeadForm] = useState({
    name: "",
    phone: "",
    birthDate: "",
    cpf: "",
    hasCNH: true,
    observation: "",
  });

  useEffect(() => {
    getVehicles().then((data) =>
      setVehicles(data.filter((v) => v.status === "available")),
    );
  }, []);

  const vehicleOptions = [
    ...vehicles.map((v) => ({
      value: v.id,
      label: `${v.title} - ${new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
      }).format(v.price)}`,
    })),
    { value: OTHER_VALUE_OPTION, label: "Outro valor" },
  ];

  const isManualValue = selectedVehicleId === OTHER_VALUE_OPTION;
  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId);

  const vehiclePrice = isManualValue
    ? parseCurrencyInput(manualValue)
    : selectedVehicle?.price || 0;

  const minimumEntry = Math.round(vehiclePrice * 0.2);

  // Sempre que o veículo/valor mudar, a entrada volta para o mínimo (20%)
  useEffect(() => {
    setDownPayment(minimumEntry);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehiclePrice]);

  const entry = downPayment;
  const financed = Math.max(vehiclePrice - entry, 0);

  // Mesma fórmula usada no simulador interno (admin): total = financiado * 2
  const total = financed * 2;
  const monthly = installments > 0 ? total / installments : 0;

  const isEntryValid = vehiclePrice > 0 && entry >= minimumEntry;
  const hasValidSimulation = vehiclePrice > 0 && isEntryValid;

  const getVehicleLabel = () => {
    if (isManualValue) return "Veículo personalizado";
    return selectedVehicle?.title || "";
  };

  const handleLeadChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    if (name === "phone") {
      setLeadForm((prev) => ({ ...prev, phone: formatPhone(value) }));
    } else if (name === "cpf") {
      setLeadForm((prev) => ({ ...prev, cpf: formatCPF(value) }));
    } else {
      setLeadForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const isLeadFormValid =
    hasValidSimulation &&
    leadForm.name.trim().length >= 3 &&
    leadForm.phone.replace(/\D/g, "").length >= 10 &&
    leadForm.birthDate !== "" &&
    leadForm.cpf.replace(/\D/g, "").length === 11;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLeadFormValid) return;

    const cleanPhone =
      settings.phoneSecondary?.replace(/\D/g, "") ||
      settings.phonePrimary.replace(/\D/g, "");

    const message =
      `*SIMULAÇÃO DE FINANCIAMENTO*\n\n` +
      `*Veículo:* ${getVehicleLabel()}\n` +
      `*Valor do veículo:* ${new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
      }).format(vehiclePrice)}\n` +
      (entry > 0
        ? `*Entrada:* ${new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL",
          }).format(entry)}\n`
        : "") +
      `*Prazo:* ${installments}x de ${new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
      }).format(monthly)}\n\n` +
      `*DADOS DO CLIENTE*\n` +
      `Nome: ${leadForm.name}\n` +
      `WhatsApp: ${leadForm.phone}\n` +
      (leadForm.birthDate
        ? `Data Nasc.: ${new Date(leadForm.birthDate).toLocaleDateString("pt-BR")}\n`
        : "") +
      (leadForm.cpf ? `CPF: ${leadForm.cpf}\n` : "") +
      `Possui CNH: ${leadForm.hasCNH ? "Sim" : "Não"}\n` +
      (leadForm.observation ? `\nObservação: ${leadForm.observation}\n` : "") +
      `\n_Gostaria de saber as condições reais de financiamento._`;

    window.open(
      `https://wa.me/55${cleanPhone}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const gridClass =
    layout === "split"
      ? "grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8 items-start"
      : "grid grid-cols-1 gap-6 md:gap-8 items-start";

  return (
    <div className={gridClass}>
      {/* Calculator */}
      <Card className="bg-card border-border">
        <CardContent className="p-5 md:p-6 space-y-5">
          <h2 className="text-lg md:text-xl font-bold text-foreground flex items-center gap-2">
            <Calculator className="h-5 w-5 text-primary" /> Calculadora
          </h2>

          <div className="space-y-2">
            <Label>Veículo</Label>
            {lockVehicle ? (
              <div className="flex h-11 w-full items-center rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground">
                {selectedVehicle?.title || "Veículo selecionado"}
              </div>
            ) : (
              <Combobox
                options={vehicleOptions}
                value={selectedVehicleId}
                onValueChange={setSelectedVehicleId}
                placeholder="Selecione ou busque um veículo..."
                searchPlaceholder="Buscar veículo..."
                emptyText="Nenhum veículo encontrado."
              />
            )}
          </div>

          {!lockVehicle && isManualValue && (
            <div className="space-y-2 animate-in fade-in">
              <Label>Valor do veículo</Label>
              <Input
                value={manualValue}
                onChange={(e) =>
                  setManualValue(formatCurrencyInput(e.target.value))
                }
                placeholder="R$ 0,00"
                className="bg-background border-input"
              />
            </div>
          )}

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Entrada*</Label>
              <span className="text-sm font-bold text-primary">
                {vehiclePrice > 0
                  ? new Intl.NumberFormat("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    }).format(downPayment)
                  : "R$ 0,00"}
              </span>
            </div>
            <input
              type="range"
              min={minimumEntry}
              max={vehiclePrice || 0}
              step={Math.max(Math.round(vehiclePrice * 0.01), 1)}
              value={vehiclePrice > 0 ? downPayment : 0}
              disabled={vehiclePrice <= 0}
              onChange={(e) => setDownPayment(Number(e.target.value))}
              className="w-full accent-primary disabled:opacity-40"
            />
            {vehiclePrice > 0 ? (
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  Mínimo:{" "}
                  {new Intl.NumberFormat("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  }).format(minimumEntry)}{" "}
                  (20%)
                </span>
                <span>
                  {vehiclePrice > 0
                    ? Math.round((downPayment / vehiclePrice) * 100)
                    : 0}
                  % do valor
                </span>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Selecione um veículo para ajustar a entrada.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Prazo</Label>
            <div className="grid grid-cols-5 gap-2">
              {INSTALLMENT_OPTIONS.map((n) => (
                <button
                  type="button"
                  key={n}
                  onClick={() => setInstallments(n)}
                  className={`rounded-lg border-2 py-2 text-center text-sm font-semibold transition-all ${
                    installments === n
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-foreground hover:border-primary/50"
                  }`}
                >
                  {n}x
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-border text-center space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">
              Parcela aproximada
            </p>
            <p className="text-3xl md:text-4xl font-black text-primary">
              {hasValidSimulation
                ? new Intl.NumberFormat("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  }).format(monthly)
                : "R$ 0,00"}
            </p>
            <p className="text-xs text-muted-foreground">em {installments}x</p>
          </div>

          {/* Resumo Detalhado */}
          <div className="bg-muted/50 rounded-lg border border-border p-4 space-y-2.5">
            <p className="text-xs font-semibold text-foreground uppercase tracking-wider mb-1">
              Resumo do financiamento
            </p>
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">
                {getVehicleLabel() || "Veículo"}
              </span>
              <span className="font-medium text-foreground">
                {new Intl.NumberFormat("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                }).format(vehiclePrice)}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">
                Entrada (
                {vehiclePrice > 0
                  ? Math.round((downPayment / vehiclePrice) * 100)
                  : 0}
                %)
              </span>
              <span className="font-medium text-green-600 dark:text-green-500">
                -{" "}
                {new Intl.NumberFormat("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                }).format(entry)}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm pt-2.5 border-t border-border/50">
              <span className="text-muted-foreground">Valor a financiar</span>
              <span className="font-semibold text-foreground">
                {new Intl.NumberFormat("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                }).format(financed)}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">
                Juros estimados (tabela Price)
              </span>
              <span className="font-medium text-foreground">
                {new Intl.NumberFormat("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                }).format(Math.max(total - financed, 0))}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm pt-2.5 border-t border-border/50">
              <span className="text-muted-foreground">
                Total a pagar (c/ juros)
              </span>
              <span className="font-bold text-foreground">
                {new Intl.NumberFormat("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                }).format(total)}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">Número de parcelas</span>
              <span className="font-medium text-foreground">
                {installments}x de{" "}
                {new Intl.NumberFormat("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                }).format(monthly)}
              </span>
            </div>
          </div>

          <p className="text-xs text-muted-foreground text-center">
            Simulação com taxa aproximada de 1,8% ao mês (tabela Price).
            Condições finais sujeitas à análise de crédito.
          </p>
        </CardContent>
      </Card>

      {/* Lead Form */}
      <Card className="bg-card border-border">
        <CardContent className="p-5 md:p-6 space-y-4">
          <h2 className="text-lg md:text-xl font-bold text-foreground">
            Gostou da parcela? Envie para análise
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Nome*</Label>
                <Input
                  name="name"
                  required
                  value={leadForm.name}
                  onChange={handleLeadChange}
                  placeholder="Seu nome completo"
                  className="bg-background border-input"
                />
              </div>
              <div className="space-y-2">
                <Label>WhatsApp*</Label>
                <Input
                  name="phone"
                  required
                  value={leadForm.phone}
                  onChange={handleLeadChange}
                  placeholder="(00) 00000-0000"
                  className="bg-background border-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Data de nascimento*</Label>
                <Input
                  name="birthDate"
                  type="date"
                  required
                  value={leadForm.birthDate}
                  onChange={handleLeadChange}
                  className="bg-background border-input"
                  max={new Date().toISOString().split("T")[0]}
                />
              </div>
              <div className="space-y-2">
                <Label>CPF*</Label>
                <Input
                  name="cpf"
                  required
                  value={leadForm.cpf}
                  onChange={handleLeadChange}
                  placeholder="000.000.000-00"
                  maxLength={14}
                  className="bg-background border-input"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="hasCNH"
                checked={leadForm.hasCNH}
                onChange={(e) =>
                  setLeadForm((prev) => ({
                    ...prev,
                    hasCNH: e.target.checked,
                  }))
                }
                className="rounded border-input text-primary focus:ring-primary"
              />
              <Label htmlFor="hasCNH" className="font-normal cursor-pointer">
                Possuo Carteira de Habilitação (CNH)
              </Label>
            </div>

            <div className="space-y-2">
              <Label>Observação (opcional)</Label>
              <textarea
                name="observation"
                value={leadForm.observation}
                onChange={handleLeadChange}
                rows={3}
                placeholder="Alguma observação sobre a simulação..."
                className="flex min-h-[70px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus:border-primary transition-colors"
              />
            </div>

            <div className="flex items-start gap-2 bg-muted/50 border border-border rounded-lg p-3">
              <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground">
                Seus dados são usados apenas para esta simulação e envio da
                proposta via WhatsApp. Não compartilhamos suas informações com
                terceiros.
              </p>
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full gap-2 font-bold"
              disabled={!isLeadFormValid}
            >
              <MessageCircle className="h-5 w-5" />
              {!vehiclePrice
                ? "Selecione um veículo para simular"
                : !isEntryValid
                  ? "Informe uma entrada de pelo menos 20%"
                  : "Enviar para análise"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
