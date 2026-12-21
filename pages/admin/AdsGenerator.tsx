import {
  CheckCircle,
  Copy,
  Download,
  ImageDown,
  MessageCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  AdminPageContainer,
  AdminPageHeader,
} from "../../components/AdminPageComponents";
import { useSettings } from "../../components/SettingsProvider";
import { Combobox } from "../../components/ui/combobox";
import { VehicleImage } from "../../components/VehicleImage";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Label,
} from "../../components/ui/core";
import { getVehicles } from "../../services/vehicleService";
import { Vehicle } from "../../types";
import { formatMileage } from "../../utils/formatters";

export default function AdsGenerator() {
  const { settings } = useSettings();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>("");
  const [fbText, setFbText] = useState("");
  const [igText, setIgText] = useState("");
  const [copied, setCopied] = useState<"facebook" | "instagram" | null>(null);

  useEffect(() => {
    getVehicles().then((data) => {
      // Filtrar apenas veículos disponíveis
      const availableVehicles = data.filter(
        (v) => !v.status || v.status === "available",
      );
      setVehicles(availableVehicles);
    });
  }, []);

  const handleVehicleSelect = (id: string) => {
    setSelectedVehicleId(id);
    const vehicle = vehicles.find((v) => v.id === id);
    if (vehicle) {
      generateCopy(vehicle);
    }
  };

  // Remove acentos e simbolos para montar a hashtag (ex: "MT-07" -> "mt07")
  const toHashtag = (value: string) =>
    value
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "");

  const generateCopy = (v: Vehicle) => {
    const priceFormatted = new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(v.price);

    const veiculo = v.type === "moto" ? "sua moto" : "seu carro";
    const mileage = formatMileage(v.mileage, v.year);

    const corpo = [
      v.title.toUpperCase(),
      `📅 Ano: ${v.year}`,
      // Veículo sem km confiável não leva a linha: o anúncio vai pro cliente.
      mileage && `🏁 Quilometragem: ${mileage}`,
      v.color ? `📍 Cor: ${v.color}` : null,
      "",
      `💰 VALOR: ${priceFormatted}`,
      "",
      "✅ Financiamos em até 48x",
      "✅ Parcelamos em até 21x no cartão",
      `✅ Pegamos ${veiculo} na troca`,
      "✅ Parcelamos entrada no cartão",
      "✅ Aceitamos consórcio",
      "",
      `📍 ${settings.address}`,
      `📲 WhatsApp: ${settings.phonePrimary}`,
    ]
      .filter((linha) => linha !== null)
      .join("\n");

    // So o Instagram leva hashtags; no Facebook elas poluem o texto
    const hashtags = [
      "#fy",
      settings.city ? `#${toHashtag(settings.city)}` : null,
      `#${toHashtag(v.brand)}`,
      `#${toHashtag(v.model)}`,
      v.type === "moto" ? "#grau" : "#carros",
    ]
      .filter((tag): tag is string => Boolean(tag))
      .join(" ");

    setFbText(corpo);
    setIgText(`${corpo}\n\n\n\n${hashtags}`);
  };

  const handleCopy = (rede: "facebook" | "instagram") => {
    navigator.clipboard.writeText(rede === "facebook" ? fbText : igText);
    setCopied(rede);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleWhatsAppShare = () => {
    if (!fbText) return;
    const phone = settings.phonePrimary?.replace(/\D/g, "");
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(fbText)}`;
    window.open(url, "_blank");
  };

  const downloadImage = async (
    url: string,
    index: number,
    vehicleTitle: string,
  ) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const ext = blob.type.split("/")[1] || "jpg";
      const fileName = `${vehicleTitle.replace(/\s+/g, "_")}_foto${index + 1}.${ext}`;
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = fileName;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch {
      // Fallback: abrir em nova aba se CORS bloquear o fetch
      window.open(url, "_blank");
    }
  };

  const downloadAllImages = async (images: string[], vehicleTitle: string) => {
    for (let i = 0; i < images.length; i++) {
      await downloadImage(images[i], i, vehicleTitle);
      // Pequeno delay para não disparar múltiplos downloads simultâneos
      if (i < images.length - 1) await new Promise((r) => setTimeout(r, 400));
    }
  };

  return (
    <AdminPageContainer>
      <AdminPageHeader
        title="Automação de Anúncios"
        description="Gere descrições automáticas e publique em suas redes sociais com um clique."
      />

      {/* Stacked Layout */}
      <div className="flex flex-col space-y-8">
        {/* Step 1: Selection */}
        <Card className="bg-card border-border shadow-sm">
          <CardHeader>
            <CardTitle className="text-foreground">
              1. Selecione o Veículo
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label className="text-foreground">Veículo do Estoque</Label>
              <Combobox
                options={vehicles.map((v) => ({
                  value: v.id,
                  label: `${v.title} - ${v.year}`,
                }))}
                value={selectedVehicleId}
                onValueChange={handleVehicleSelect}
                placeholder="Selecione um veículo..."
                searchPlaceholder="Buscar veículo..."
                emptyText="Nenhum veículo encontrado."
              />
            </div>

            {selectedVehicleId && (
              <div className="rounded-lg border border-border p-4 bg-muted/30 flex flex-col sm:flex-row gap-4 items-center sm:items-start">
                {(() => {
                  const v = vehicles.find((x) => x.id === selectedVehicleId);
                  if (!v) return null;
                  return (
                    <>
                      <VehicleImage
                        src={v.images?.[0]}
                        variant="thumb"
                        alt={v.title}
                        className="h-32 w-full sm:w-48 object-cover rounded-md border border-border shadow-sm"
                      />
                      <div className="flex-1 space-y-1 text-center sm:text-left">
                        <h3 className="font-bold text-lg text-foreground">
                          {v.title}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {v.year}
                          {formatMileage(v.mileage, v.year)
                            ? ` • ${formatMileage(v.mileage, v.year)}`
                            : ""}
                        </p>
                        <p className="text-primary font-bold text-xl mt-2">
                          {new Intl.NumberFormat("pt-BR", {
                            style: "currency",
                            currency: "BRL",
                          }).format(v.price)}
                        </p>
                      </div>
                    </>
                  );
                })()}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Step 2: Images */}
        {selectedVehicleId &&
          (() => {
            const v = vehicles.find((x) => x.id === selectedVehicleId);
            if (!v || !v.images?.length) return null;
            return (
              <Card className="bg-card border-border shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-foreground">
                    2. Fotos do Veículo
                    <span className="ml-2 text-sm font-normal text-muted-foreground">
                      ({v.images.length}{" "}
                      {v.images.length === 1 ? "foto" : "fotos"})
                    </span>
                  </CardTitle>
                  <Button
                    size="sm"
                    className="gap-2 shrink-0"
                    onClick={() => downloadAllImages(v.images, v.title)}
                  >
                    <ImageDown className="h-4 w-4" /> Baixar Todas
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                    {v.images.map((url, idx) => (
                      <div
                        key={idx}
                        className="relative group rounded-lg overflow-hidden border border-border bg-muted aspect-square"
                      >
                        {/* Prévia leve; o download abaixo continua levando
                            a foto original, que é o que vai pro anúncio. */}
                        <VehicleImage
                          src={url}
                          variant="thumb"
                          alt={`Foto ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <Button
                            size="sm"
                            variant="secondary"
                            className="gap-1.5 text-xs font-medium"
                            onClick={() => downloadImage(url, idx, v.title)}
                          >
                            <Download className="h-3.5 w-3.5" /> Baixar
                          </Button>
                        </div>
                        <span className="absolute bottom-1 left-1 bg-black/60 text-white text-xs px-1.5 py-0.5 rounded">
                          {idx + 1}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })()}

        {/* Step 3: Copy Editor */}
        <Card className="bg-card border-border shadow-sm">
          <CardHeader>
            <CardTitle className="text-foreground">3. Revisar Copy</CardTitle>
            <p className="text-sm text-muted-foreground">
              Dois textos: o do Facebook sai sem hashtags, o do Instagram vai
              com elas no final. Você pode editar antes de copiar.
            </p>
          </CardHeader>
          <CardContent className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {(
              [
                {
                  rede: "facebook" as const,
                  titulo: "Facebook",
                  nota: "Sem hashtags",
                  valor: fbText,
                  setValor: setFbText,
                },
                {
                  rede: "instagram" as const,
                  titulo: "Instagram",
                  nota: "Com hashtags",
                  valor: igText,
                  setValor: setIgText,
                },
              ]
            ).map(({ rede, titulo, nota, valor, setValor }) => (
              <div key={rede} className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Label className="text-foreground font-semibold">
                    {titulo}
                  </Label>
                  <span className="text-xs text-muted-foreground">{nota}</span>
                </div>
                <textarea
                  className="flex min-h-[380px] w-full rounded-md border border-input bg-background px-4 py-4 text-sm font-mono leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring text-foreground shadow-sm resize-y"
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                  placeholder="Selecione um veículo acima para gerar o texto automático..."
                  aria-label={`Texto do anúncio para ${titulo}`}
                />
                <Button
                  variant="outline"
                  onClick={() => handleCopy(rede)}
                  className="w-full gap-2 border-input text-foreground hover:bg-muted"
                  disabled={!valor}
                >
                  {copied === rede ? (
                    <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  {copied === rede ? "Copiado!" : `Copiar para ${titulo}`}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Step 4: Actions */}
        <Card className="bg-card border-border shadow-sm">
          <CardHeader>
            <CardTitle className="text-foreground">4. Compartilhar</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={handleWhatsAppShare}
              disabled={!fbText}
              className="h-14 w-full bg-[#25D366] hover:bg-[#20bd5a] text-black font-bold gap-3 text-base shadow-md"
            >
              <MessageCircle className="h-5 w-5" /> Enviar via WhatsApp
            </Button>
            <p className="text-xs text-muted-foreground text-center">
              O envio por WhatsApp usa a versão sem hashtags. Para Instagram e
              Facebook, copie o texto correspondente acima e cole na rede.
            </p>
          </CardContent>
        </Card>
      </div>
    </AdminPageContainer>
  );
}
