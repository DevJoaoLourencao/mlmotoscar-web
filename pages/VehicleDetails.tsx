import {
  ArrowRight,
  Calculator,
  FileText,
  Info,
  MessageCircle,
  Share2,
} from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FinancingSimulator } from "../components/FinancingSimulator";
import { useSettings } from "../components/SettingsProvider";
import { SimilarVehicles } from "../components/SimilarVehicles";
import { VehicleGallery } from "../components/VehicleGallery";
import {
  Button,
  Card,
  CardContent,
  Input,
  Label,
  Skeleton,
} from "../components/ui/core";
import { usePageTitle } from "../hooks/usePageTitle";
import { SEO } from "../hooks/useSEO";
import { getVehicleByParam } from "../services/vehicleService";
import { Vehicle } from "../types";
import {
  engineDisplacementLabel,
  formatCurrencyBRL,
  formatEngineDisplacement,
  formatMileage,
} from "../utils/formatters";
import { isFinanceable } from "../utils/financing";
import {
  hasActiveOffer,
  offerBadgeText,
  offerDiscountValue,
  offerPreviousPrice,
} from "../utils/offer";
import { getVehicleSlug } from "../utils/vehicleSlug";
import { CARD_TITLE, PAGE_TITLE } from "../constants/typography";

type ContactTab = "whatsapp" | "proposta" | "financiamento";

export default function VehicleDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { settings } = useSettings();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loading, setLoading] = useState(true);
  // Separado de `vehicle === null` de propósito: "não consegui carregar" não é
  // "não existe", e só o segundo pode virar noindex.
  const [loadFailed, setLoadFailed] = useState(false);
  const [activeTab, setActiveTab] = useState<ContactTab>("whatsapp");
  const contactCardRef = useRef<HTMLDivElement>(null);

  usePageTitle(
    vehicle
      ? `${vehicle.brand} ${vehicle.model} ${vehicle.year} em Marília`
      : undefined,
  );

  const [contactForm, setContactForm] = useState({
    name: "",
    message: "Olá, tenho interesse no veículo. Por favor entre em contato.",
  });

  useEffect(() => {
    // O carrossel de semelhantes troca de veículo sem desmontar a página: a
    // resposta atrasada do anterior não pode sobrescrever o atual.
    let cancelled = false;

    if (id) {
      setLoading(true);
      setLoadFailed(false);
      // Nem todo veículo tem a aba de financiamento; mantê-la aberta na troca
      // deixaria o card de contato sem aba correspondente.
      setActiveTab("whatsapp");

      getVehicleByParam(id)
        .then((data) => {
          if (cancelled) return;
          setVehicle(data || null);

          // Redireciona links antigos (UUID completo) para a URL com slug amigável
          if (data) {
            const canonicalSlug = getVehicleSlug(data);
            if (id !== canonicalSlug) {
              navigate(`/estoque/${canonicalSlug}`, { replace: true });
            }
          }
        })
        .catch((error) => {
          if (cancelled) return;
          console.error("Erro ao carregar o veículo:", error);
          setLoadFailed(true);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="container mx-auto px-4 md:px-6 pt-6 pb-16 animate-pulse">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8 items-start">
          {/* Left: Gallery + Procedência skeleton */}
          <div className="space-y-4 md:space-y-6">
            <Skeleton className="aspect-[4/3] w-full rounded-xl" />

            <Card className="bg-card border-border !shadow-sm">
              <CardContent className="p-5 md:p-6 space-y-3">
                <Skeleton className="h-5 w-40" />
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-4 w-full" />
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Right: Details + Tabs skeleton */}
          <div className="space-y-4 md:space-y-6">
            <Card className="bg-card border-border !shadow-sm">
              <CardContent className="p-5 md:p-6">
                <div className="mb-5 md:mb-6 border-b border-border pb-4 space-y-2">
                  <Skeleton className="h-8 md:h-10 w-3/4" />
                  <Skeleton className="h-7 md:h-8 w-1/3" />
                  <Skeleton className="h-4 w-40" />
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4 mb-5 md:mb-6">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="space-y-1.5">
                      <Skeleton className="h-3 w-16" />
                      <Skeleton className="h-4 w-20" />
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                </div>

                <div className="mt-5 md:mt-6 pt-4 border-t border-border flex justify-center">
                  <Skeleton className="h-4 w-48" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card border-border !shadow-sm">
              <CardContent className="p-5 md:p-6">
                <div className="flex gap-4 mb-5 md:mb-6 border-b border-border pb-3">
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-5 w-20" />
                  <Skeleton className="h-5 w-28" />
                </div>
                <div className="space-y-3">
                  <Skeleton className="h-16 w-full rounded-xl" />
                  <Skeleton className="h-16 w-full rounded-xl" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // O banco não respondeu. Sem noindex: a página pode estar perfeitamente viva,
  // e marcá-la aqui tirava da busca veículos que estavam à venda — bastava a
  // requisição falhar enquanto o Googlebot renderizava.
  if (loadFailed)
    return (
      <div className="h-screen flex flex-col items-center justify-center gap-4 px-6 text-center text-foreground">
        <SEO title="Não foi possível carregar o veículo" />
        <h1 className="text-xl font-semibold">
          Não foi possível carregar este veículo
        </h1>
        <p className="text-muted-foreground">
          A conexão falhou. Tente de novo em instantes.
        </p>
        <div className="flex gap-3">
          <Button onClick={() => window.location.reload()}>
            Tentar de novo
          </Button>
          <Link to="/estoque">
            <Button variant="outline">Ver o estoque</Button>
          </Link>
        </div>
      </div>
    );

  if (!vehicle)
    return (
      <div className="h-screen flex flex-col items-center justify-center gap-4 text-foreground">
        {/* Veículo vendido ou slug inválido — aqui o banco respondeu e disse
            que não existe. Sem o noindex o Google guardava a URL como página
            boa: foi assim que o estoque antigo continuou aparecendo na busca
            depois de sair da loja. */}
        <SEO title="Veículo não encontrado" noindex />
        <h1>Veículo não encontrado</h1>
        <Link to="/estoque">
          <Button>Voltar</Button>
        </Link>
      </div>
    );

  const images =
    vehicle.images || (vehicle as any).image_url
      ? vehicle.images || [(vehicle as any).image_url]
      : [];

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const message = `Olá, vi o anúncio ${vehicle.title} no site da ${settings.storeName}.\n\n *Nome*: ${contactForm.name}.\n\n *Mensagem*: ${contactForm.message}\n\n`;
    const cleanPhone =
      settings.phoneSecondary?.replace(/\D/g, "") || "14991569560";
    const url = `https://wa.me/55${cleanPhone}?text=${encodeURIComponent(
      message,
    )}`;
    window.open(url, "_blank");
    setContactForm({
      name: "",
      message: "Tenho interesse no veículo. Por favor entre em contato.",
    });
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setContactForm((prev) => ({ ...prev, [name]: value }));
  };

  const buildWhatsAppLink = (phone?: string) => {
    const cleanPhone = (phone || "").replace(/\D/g, "");
    if (!cleanPhone) return undefined;
    const message = `Olá, vi o anúncio ${vehicle.title} no site da ${settings.storeName} e tenho interesse. Pode me ajudar?`;
    return `https://wa.me/55${cleanPhone}?text=${encodeURIComponent(message)}`;
  };

  const primaryWhatsAppLink = buildWhatsAppLink(settings.phonePrimary);
  const secondaryWhatsAppLink = buildWhatsAppLink(settings.phoneSecondary);

  const handleShare = async () => {
    const shareData = {
      title: vehicle.title,
      text: `Confira ${vehicle.title} na ${settings.storeName}`,
      url: window.location.href,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // usuário cancelou o compartilhamento, nada a fazer
      }
    } else {
      await navigator.clipboard.writeText(shareData.url);
      alert("Link copiado para a área de transferência!");
    }
  };

  // Estimativa com entrada mínima de 20% em 48x (mesma fórmula do simulador: total = financiado * 2)
  const isOffer = hasActiveOffer(vehicle);
  const previousPrice = offerPreviousPrice(vehicle);
  const discountValue = offerDiscountValue(vehicle);

  const minimumEntry = vehicle.price * 0.2;
  const estimatedFinanced = vehicle.price - minimumEntry;
  const estimatedInstallment = (estimatedFinanced * 2) / 48;

  const financeable = isFinanceable(vehicle);
  const mileage = formatMileage(vehicle.mileage, vehicle.year);

  const tabs: { id: ContactTab; label: string; icon: typeof MessageCircle }[] =
    [
      { id: "whatsapp", label: "Fale Conosco", icon: MessageCircle },
      { id: "proposta", label: "Proposta", icon: FileText },
      ...(financeable
        ? [
            {
              id: "financiamento" as const,
              label: "Financiamento",
              icon: Calculator,
            },
          ]
        : []),
    ];

  const vehicleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Vehicle",
    name: `${vehicle.brand} ${vehicle.model} ${vehicle.year}`,
    brand: { "@type": "Brand", name: vehicle.brand },
    model: vehicle.model,
    modelDate: String(vehicle.year),
    image: images[0] || undefined,
    // Sem quilometragem confiável o campo sai do schema: declarar 0 km a um
    // buscador é a mesma promessa falsa que mostrá-lo na tela.
    ...(mileage
      ? {
          mileageFromOdometer: {
            "@type": "QuantitativeValue",
            value: vehicle.mileage,
            unitCode: "KMT",
          },
        }
      : {}),
    color: vehicle.color || undefined,
    offers: {
      "@type": "Offer",
      price: vehicle.price,
      priceCurrency: "BRL",
      availability: "https://schema.org/InStock",
      seller: { "@type": "AutoDealer", name: "ML Motos Car" },
    },
  };

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <SEO
        title={`${vehicle.brand} ${vehicle.model} ${vehicle.year} em Marília`}
        description={`${vehicle.brand} ${vehicle.model} ${vehicle.year}${
          mileage ? ` - ${mileage}` : ""
        } - ${new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(vehicle.price)}. Procedência verificada e garantia na ML Motos Car, Marília SP.`}
        image={images[0]}
        url={`/estoque/${getVehicleSlug(vehicle)}`}
        jsonLd={vehicleJsonLd}
        breadcrumb={[
          { name: "Início", url: "/" },
          { name: "Estoque", url: "/estoque" },
          {
            name: `${vehicle.brand} ${vehicle.model} ${vehicle.year}`,
            url: `/estoque/${getVehicleSlug(vehicle)}`,
          },
        ]}
      />
      {/* Gallery + Details Layout */}
      <div className="container mx-auto px-4 md:px-6 pt-6 pb-16">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8 items-start">
          {/* Left: Vehicle Gallery */}
          {images.length > 0 && (
            <div className="lg:sticky lg:top-24 space-y-4 md:space-y-6">
              <VehicleGallery images={images} vehicleTitle={vehicle.title} />

              {/* Procedência e Garantia */}
              <Card className="bg-card border-border !shadow-sm hover:!shadow-sm hover:!translate-y-0 !transition-none">
                <CardContent className="p-5 md:p-6">
                  <h3 className={`${CARD_TITLE} mb-3 md:mb-4 text-foreground`}>
                    Procedência e garantia
                  </h3>
                  <ul className="space-y-2 md:space-y-3">
                    {[
                      "Documentação em dia",
                      "Procedência verificada",
                      "Sem restrições financeiras ou judiciais",
                      "Quilometragem conferida",
                      "Revisado pela loja",
                    ].map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-2 text-sm md:text-base text-foreground/80"
                      >
                        <Info className="h-4 w-4 text-primary shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Right: Details & Contact */}
          <div className="space-y-4 md:space-y-6">
            {/* Vehicle Details Card */}
            <Card className="bg-card border-border !shadow-sm hover:!shadow-sm hover:!translate-y-0 !transition-none">
              <CardContent className="p-5 md:p-6">
                <div className="mb-5 md:mb-6 border-b border-border pb-4">
                  {/* Selo acima do título: quem chega aqui pelo card em oferta
                      precisa reencontrar a promoção, senão o desconto some no
                      clique. */}
                  {isOffer && (
                    <span className="mb-2 inline-block rounded-full bg-primary px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary-foreground">
                      {offerBadgeText(vehicle)}
                    </span>
                  )}
                  <h1 className={`${PAGE_TITLE} mb-2 text-primary`}>
                    {vehicle.title}
                  </h1>
                  {previousPrice && (
                    /* `line-through` é só visual: sem o rótulo o leitor de tela
                       anuncia dois preços seguidos sem dizer qual deles caiu. */
                    <s className="block text-base md:text-lg text-muted-foreground">
                      <span className="sr-only">De: </span>
                      {formatCurrencyBRL(previousPrice)}
                    </s>
                  )}
                  <p
                    className={`text-2xl md:text-3xl font-bold ${
                      previousPrice ? "text-primary" : "text-foreground"
                    }`}
                  >
                    {new Intl.NumberFormat("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    }).format(vehicle.price)}
                  </p>
                  {/* `offerDiscountValue` já garante desconto positivo: só é
                      não-nulo quando o valor antigo supera o preço de venda. */}
                  {discountValue !== null && (
                    <p className="mt-1 text-xs md:text-sm font-semibold text-primary">
                      Economia de {formatCurrencyBRL(discountValue)}
                    </p>
                  )}
                  {financeable && (
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    <p className="text-xs md:text-sm text-muted-foreground">
                      Entrada + 48x de{" "}
                      <span className="font-semibold text-foreground">
                        {new Intl.NumberFormat("pt-BR", {
                          style: "currency",
                          currency: "BRL",
                        }).format(estimatedInstallment)}
                      </span>
                      *
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("financiamento");
                        contactCardRef.current?.scrollIntoView({
                          behavior: "smooth",
                          block: "start",
                        });
                      }}
                      className="text-xs md:text-sm font-semibold text-primary hover:underline"
                    >
                      Simular
                    </button>
                  </div>
                  )}
                </div>

                {/* Specifications Grid */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4 mb-5 md:mb-6">
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">
                      Ano
                    </p>
                    <p className="text-sm md:text-base font-medium text-foreground">
                      {vehicle.year}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">
                      Quilometragem
                    </p>
                    <p className="text-sm md:text-base font-medium text-foreground">
                      {mileage ?? "Não informada"}
                    </p>
                  </div>
                  {formatEngineDisplacement(
                    vehicle.type,
                    vehicle.engine_displacement,
                    vehicle.is_electric,
                  ) && (
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">
                        {engineDisplacementLabel(vehicle.type, vehicle.is_electric)}
                      </p>
                      <p className="text-sm md:text-base font-medium text-foreground">
                        {formatEngineDisplacement(
                          vehicle.type,
                          vehicle.engine_displacement,
                          vehicle.is_electric,
                        )}
                      </p>
                    </div>
                  )}
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">
                      Cor
                    </p>
                    <p className="text-sm md:text-base font-medium text-foreground">
                      {vehicle.color || "Não informado"}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">
                      Tipo
                    </p>
                    <p className="text-sm md:text-base font-medium text-foreground capitalize">
                      {vehicle.type}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">
                      Marca
                    </p>
                    <p className="text-sm md:text-base font-medium text-foreground">
                      {vehicle.brand}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">
                      Modelo
                    </p>
                    <p className="text-sm md:text-base font-medium text-foreground">
                      {vehicle.model}
                    </p>
                  </div>
                </div>

                {/* Description */}
                {vehicle.description && vehicle.description.trim() && (
                  <div className="mt-5 md:mt-6">
                    <h3 className="text-xs text-muted-foreground uppercase tracking-wider mb-2 md:mb-3">
                      Sobre o veículo
                    </h3>
                    <p className="text-sm md:text-base font-medium text-foreground leading-relaxed">
                      {vehicle.description}
                    </p>
                  </div>
                )}

                {/* Compartilhar */}
                <div className="mt-5 md:mt-6 pt-4 border-t border-border text-center">
                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center gap-1.5 text-xs md:text-sm font-medium text-primary underline underline-offset-2 hover:opacity-80 transition-opacity"
                  >
                    <Share2 className="h-3.5 w-3.5 md:h-4 md:w-4" />
                    Compartilhar este veículo
                  </button>
                </div>
              </CardContent>
            </Card>

            {/* Contact / Proposta / Financiamento Tabs */}
            <Card
              ref={contactCardRef}
              className="bg-card border-border !shadow-sm hover:!shadow-sm hover:!translate-y-0 !transition-none scroll-mt-24"
            >
              <CardContent className="p-5 md:p-6">
                {/* Tab Switcher */}
                <div
                  className={`grid ${
                    tabs.length === 3 ? "grid-cols-3" : "grid-cols-2"
                  } md:flex md:gap-1 mb-5 md:mb-6 border-b border-border`}
                >
                  {tabs.map((tab) => {
                    const TabIcon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center justify-center md:justify-start gap-1.5 px-1 md:px-4 py-3 md:py-2.5 text-xs md:text-base font-medium whitespace-nowrap border-b-2 transition-colors ${
                          isActive
                            ? "border-primary text-primary"
                            : "border-transparent text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <TabIcon className="hidden sm:block h-4 w-4 shrink-0" />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {/* Fale Conosco (WhatsApp CTAs) */}
                {activeTab === "whatsapp" && (
                  <div className="space-y-4">
                    <div>
                      <h3 className={`${CARD_TITLE} text-foreground`}>
                        Fale com a gente agora
                      </h3>
                      <p className="text-xs md:text-sm text-muted-foreground">
                        Resposta rápida direto no seu WhatsApp.
                      </p>
                    </div>

                    <div className="space-y-3">
                      {[
                        {
                          name: settings.phonePrimaryName || "Vendedor",
                          phone: settings.phonePrimary,
                          link: primaryWhatsAppLink,
                        },
                        {
                          name: settings.phoneSecondaryName || "Vendedor",
                          phone: settings.phoneSecondary,
                          link: secondaryWhatsAppLink,
                        },
                      ]
                        .filter((contact) => contact.link)
                        .map((contact) => (
                          <a
                            key={contact.link}
                            href={contact.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 p-3.5 md:p-4 transition-colors hover:border-[var(--whatsapp)] hover:bg-[var(--whatsapp)]/5"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className="flex h-11 w-11 md:h-12 md:w-12 shrink-0 items-center justify-center rounded-full"
                                style={{ backgroundColor: "var(--whatsapp)" }}
                              >
                                <MessageCircle className="h-5 w-5 md:h-6 md:w-6 text-white" />
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-foreground text-sm md:text-base truncate">
                                  {contact.name}
                                </p>
                                <p className="text-xs md:text-sm text-muted-foreground truncate">
                                  {contact.phone}
                                </p>
                              </div>
                            </div>
                            <ArrowRight
                              className="h-4 w-4 md:h-5 md:w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-[var(--whatsapp)]"
                            />
                          </a>
                        ))}

                      {!primaryWhatsAppLink && !secondaryWhatsAppLink && (
                        <p className="text-sm text-muted-foreground text-center py-6">
                          Nenhum WhatsApp configurado no momento.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Proposta (Formulário de contato) */}
                {activeTab === "proposta" && (
                  <div>
                    <h3 className={`${CARD_TITLE} mb-3 md:mb-4 text-foreground`}>
                      Envie uma mensagem ao vendedor
                    </h3>
                    <form
                      onSubmit={handleContactSubmit}
                      className="space-y-3 md:space-y-4"
                    >
                      <div>
                        <Label
                          htmlFor="contact-name"
                          className="text-xs md:text-sm"
                        >
                          Nome*
                        </Label>
                        <Input
                          id="contact-name"
                          name="name"
                          required
                          value={contactForm.name}
                          onChange={handleInputChange}
                          placeholder="Seu nome completo"
                          className="mt-1 h-10 md:h-11 text-sm"
                        />
                      </div>
                      <div>
                        <Label
                          htmlFor="contact-message"
                          className="text-xs md:text-sm"
                        >
                          Mensagem*
                        </Label>
                        <textarea
                          id="contact-message"
                          name="message"
                          required
                          value={contactForm.message}
                          onChange={handleInputChange}
                          placeholder="Digite sua mensagem aqui..."
                          rows={3}
                          className="mt-1 flex min-h-[60px] md:min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-xs md:text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        />
                      </div>
                      <Button
                        type="submit"
                        className="w-full bg-primary hover:bg-primary/90 h-10 md:h-11 text-sm md:text-base"
                        disabled={
                          !contactForm.name.trim() ||
                          !contactForm.message.trim()
                        }
                      >
                        <MessageCircle className="mr-2 h-4 w-4" />
                        Enviar mensagem
                      </Button>
                    </form>
                  </div>
                )}

                {/* Financiamento (Simulador completo) */}
                {activeTab === "financiamento" && (
                  <FinancingSimulator
                    initialVehicleId={vehicle.id}
                    layout="stack"
                    lockVehicle
                  />
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        <SimilarVehicles vehicle={vehicle} />
      </div>
    </div>
  );
}
