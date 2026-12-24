import {
  AlertTriangle,
  Car,
  CheckCircle,
  Copy,
  CreditCard,
  Edit,
  Eye,
  FileText,
  Filter,
  Megaphone,
  MoreVertical,
  Package,
  Plus,
  Search,
  Share2,
  Trash2,
  TrendingUp,
  User,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AdCopy, AdCopyFields } from "../../components/AdCopyFields";
import {
  AdminPageContainer,
  AdminPageHeader,
} from "../../components/AdminPageComponents";
import PaymentMethodBadge from "../../components/PaymentMethodBadge";
import { useSettings } from "../../components/SettingsProvider";
import { VehicleImage } from "../../components/VehicleImage";
import { VehicleLightbox } from "../../components/VehicleGallery/VehicleLightbox";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Skeleton,
} from "../../components/ui/core";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import { getSaleByVehicleId } from "../../services/salesService";
import {
  deleteVehicle,
  getVehicles,
  updateVehicle,
} from "../../services/vehicleService";
import { PaymentDetails, Sale, Vehicle } from "../../types";
import { buildAdCopy } from "../../utils/adCopy";
import {
  engineDisplacementLabel,
  formatCurrencyBRL,
  formatEngineDisplacement,
  formatMileage,
} from "../../utils/formatters";
import { hasActiveOffer, offerPreviousPrice } from "../../utils/offer";
import { buildVehicleUrl } from "../../utils/vehicleSlug";

type EngineFilter =
  | "all"
  | "up-to-160"
  | "up-to-300"
  | "up-to-500"
  | "over-500";

const ENGINE_FILTERS: { value: EngineFilter; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "up-to-160", label: "Até 160 cc" },
  { value: "up-to-300", label: "Até 300 cc" },
  { value: "up-to-500", label: "Até 500 cc" },
  { value: "over-500", label: "Acima de 500 cc" },
];

/**
 * Preço na listagem do painel, com o valor antigo riscado quando há oferta.
 *
 * Existe para a tabela e os cards mostrarem a mesma coisa: antes cada layout
 * repetia a chamada ao util e a formatação, e já tinham começado a divergir.
 */
const InventoryPrice = ({ vehicle }: { vehicle: Vehicle }) => {
  const previousPrice = offerPreviousPrice(vehicle);

  return (
    <>
      {previousPrice !== null && (
        <s className="mr-1.5 text-xs font-normal text-muted-foreground">
          {/* `line-through` é só visual: sem isto o leitor de tela anuncia dois
              preços seguidos sem dizer qual deles caiu. */}
          <span className="sr-only">De: </span>
          {formatCurrencyBRL(previousPrice)}
        </s>
      )}
      {formatCurrencyBRL(vehicle.price)}
    </>
  );
};

export default function Inventory() {
  const navigate = useNavigate();
  const { settings } = useSettings();

  /** Link público do veículo, montado com a URL base das configurações. */
  const vehicleUrl = (vehicle: Vehicle) =>
    buildVehicleUrl(vehicle, settings.baseUrl);

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Filters
  const [priceFilter, setPriceFilter] = useState<
    "all" | "10k" | "15k" | "25k"
  >("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "carro" | "moto">("all");
  const [engineFilter, setEngineFilter] = useState<EngineFilter>("all");

  // Delete Modal State
  const [vehicleToDelete, setVehicleToDelete] = useState<string | null>(null);

  // Sale Details Modal State
  const [isSaleDetailsModalOpen, setIsSaleDetailsModalOpen] = useState(false);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [loadingSaleDetails, setLoadingSaleDetails] = useState(false);

  // Vehicle Details Modal State
  const [isVehicleDetailsModalOpen, setIsVehicleDetailsModalOpen] =
    useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

  const [adCopy, setAdCopy] = useState<AdCopy>({
    facebook: "",
    instagram: "",
  });

  // Lightbox State
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const loadData = () => {
    setLoading(true);
    getVehicles().then((data) => {
      setVehicles(data);
      setLoading(false);
    });
  };

  useEffect(() => {
    loadData();
  }, []);

  // Gerar título automaticamente
  const generateTitle = (
    brand: string,
    model: string,
    year: number,
  ): string => {
    return `${brand} ${model} ${year}`.trim();
  };

  const handleSellVehicle = (vehicleId: string) => {
    navigate("/admin/vendas", { state: { preSelectedVehicleId: vehicleId } });
  };

  const handleMarkAvailable = async (vehicleId: string) => {
    try {
      await updateVehicle(vehicleId, { status: "available" });
      loadData();
    } catch (error) {
      console.error("Erro ao marcar veículo como disponível:", error);
      alert("Erro ao marcar veículo como disponível.");
    }
  };

  const handleViewSaleDetails = async (vehicleId: string) => {
    setLoadingSaleDetails(true);
    setIsSaleDetailsModalOpen(true);
    try {
      const sale = await getSaleByVehicleId(vehicleId);
      setSelectedSale(sale);
    } catch (error) {
      console.error("Erro ao buscar detalhes da venda:", error);
      alert("Erro ao buscar detalhes da venda.");
    } finally {
      setLoadingSaleDetails(false);
    }
  };

  const handleViewVehicleDetails = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    setAdCopy(buildAdCopy(vehicle, settings));
    setIsVehicleDetailsModalOpen(true);
  };

  const renderPaymentDetails = (payment: PaymentDetails) => {
    switch (payment.method) {
      case "cash":
        return (
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Valor Total:</span>
              <span className="font-bold">
                {formatCurrencyBRL(payment.total_value)}
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              Pagamento integral via Dinheiro, PIX ou Transferência.
            </p>
          </div>
        );
      case "financing":
        return (
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Valor Total:</span>
              <span className="font-bold">
                {formatCurrencyBRL(payment.total_value)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Entrada:</span>
              <span>{formatCurrencyBRL(payment.down_payment || 0)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Valor Financiado:</span>
              <span>{formatCurrencyBRL(payment.financed_amount || 0)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Banco:</span>
              <span>{payment.bank_name || "N/A"}</span>
            </div>
          </div>
        );
      case "trade_in":
        return (
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Valor Total:</span>
              <span className="font-bold">
                {formatCurrencyBRL(payment.total_value)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Veículo na Troca:</span>
              <span>{payment.trade_in_vehicle || "N/A"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Valor da Troca:</span>
              <span>{formatCurrencyBRL(payment.trade_in_value || 0)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Saldo a Pagar:</span>
              <span className="font-bold">
                {formatCurrencyBRL(
                  payment.total_value - (payment.trade_in_value || 0),
                )}
              </span>
            </div>
          </div>
        );
      case "promissory":
        return (
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Valor Total:</span>
              <span className="font-bold">
                {formatCurrencyBRL(payment.total_value)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Entrada:</span>
              <span>{formatCurrencyBRL(payment.entry_value || 0)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Valor a Parcelar:</span>
              <span>
                {formatCurrencyBRL(
                  payment.total_value - (payment.entry_value || 0),
                )}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Qtd. Parcelas:</span>
              <span>{payment.installment_count || 0}x</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Valor da Parcela:</span>
              <span className="font-bold">
                {formatCurrencyBRL(payment.installment_value || 0)}
              </span>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  const confirmDelete = async () => {
    if (vehicleToDelete) {
      await deleteVehicle(vehicleToDelete);
      setVehicleToDelete(null);
      loadData();
    }
  };

  const handleSellAndClose = () => {
    if (vehicleToDelete) {
      handleSellVehicle(vehicleToDelete);
      setVehicleToDelete(null);
    }
  };

  // Filter Logic
  const filteredVehicles = vehicles.filter((v) => {
    const matchesSearch = v.title.toLowerCase().includes(search.toLowerCase());

    let matchesPrice = true;
    if (priceFilter === "10k") matchesPrice = v.price <= 10000;
    else if (priceFilter === "15k") matchesPrice = v.price <= 15000;
    else if (priceFilter === "25k") matchesPrice = v.price <= 25000;

    let matchesType = true;
    if (typeFilter !== "all") matchesType = v.type === typeFilter;

    // As faixas de cilindrada são exclusivas para motos.
    let matchesEngine = true;
    if (engineFilter !== "all") {
      const cc = v.engine_displacement;
      if (v.type !== "moto" || cc == null) {
        matchesEngine = false;
      } else if (engineFilter === "up-to-160") {
        matchesEngine = cc <= 160;
      } else if (engineFilter === "up-to-300") {
        matchesEngine = cc <= 300;
      } else if (engineFilter === "up-to-500") {
        matchesEngine = cc <= 500;
      } else {
        matchesEngine = cc > 500;
      }
    }

    const matchesStatus = (v.status || "available") === "available";

    return (
      matchesSearch &&
      matchesPrice &&
      matchesType &&
      matchesEngine &&
      matchesStatus
    );
  });

  const getDaysInStock = (vehicle: Vehicle): number => {
    const created = new Date(vehicle.created_at);
    const now = new Date();
    return Math.floor(
      (now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24),
    );
  };

  const getInventoryStats = () => {
    const available = vehicles.filter(
      (v) => (v.status || "available") === "available",
    );
    const totalValue = available.reduce((sum, v) => sum + v.price, 0);
    const maxDays =
      available.length > 0
        ? Math.max(...available.map((v) => getDaysInStock(v)))
        : 0;
    return { availableCount: available.length, totalValue, maxDays };
  };

  const inventoryStats = getInventoryStats();

  const handleShareList = () => {
    const header = `📋 *LISTA DE VEÍCULOS* 📋\n\n`;
    const body = filteredVehicles
      .map(
        (v) =>
          `🚗 *${v.title}* (${v.year})\n💰 ${new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL",
          }).format(v.price)}\n🔗 ${vehicleUrl(v)}\n`,
      )
      .join("\n------------------\n");

    const fullText =
      header + body + `\n\n📍 Toque no link do veículo para ver as fotos.`;
    navigator.clipboard.writeText(fullText);
    alert("Lista copiada!");
  };

  const handleShareVehicle = (vehicle: Vehicle) => {
    // Sem km confiável a linha sai do anúncio: melhor não falar do que mandar
    // "0 km" para um cliente numa moto que rodou.
    const mileage = formatMileage(vehicle.mileage, vehicle.year);
    const text = `🔥 *Oportunidade* 🔥\n\n🚗 ${vehicle.title}\n📅 Ano: ${
      vehicle.year
    }${mileage ? `\n🏁 Km: ${mileage}` : ""}\n\n💰 *${new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(vehicle.price)}*\n\n🔗 Fotos e detalhes: ${vehicleUrl(vehicle)}`;
    navigator.clipboard.writeText(text);
    alert(`Anúncio do ${vehicle.title} copiado!`);
  };

  return (
    <AdminPageContainer>
      <AdminPageHeader
        title="Gerenciar Estoque"
        description="Controle total sobre os veículos anunciados."
        actions={
          <>
            <Button
              variant="outline"
              onClick={handleShareList}
              className="flex-1 md:flex-initial gap-2 border-primary/20 hover:bg-primary/5"
            >
              <Share2 className="h-4 w-4" /> Compartilhar Lista
            </Button>
            <Button
              onClick={() => navigate("/admin/estoque/novo")}
              className="flex-1 md:flex-initial gap-2 shadow-md"
            >
              <Plus className="h-4 w-4" /> Novo Veículo
            </Button>
          </>
        }
      />

      {/* KPIs de Estoque */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-card border-border">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-full bg-blue-500/10 text-blue-500">
              <Package className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Disponíveis</p>
              <h3 className="text-2xl font-bold text-foreground">
                {loading ? "—" : inventoryStats.availableCount}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                veículos em estoque
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-full bg-green-500/10 text-green-500">
              <TrendingUp className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Valor do Estoque</p>
              <h3 className="text-2xl font-bold text-foreground">
                {loading
                  ? "—"
                  : new Intl.NumberFormat("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    }).format(inventoryStats.totalValue)}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                soma dos disponíveis
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <Card className="bg-card border-border shadow-sm">
        <CardHeader className="space-y-4">
          {/* Cabeçalho com busca */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CardTitle className="text-foreground">Veículos</CardTitle>
              <Badge variant="secondary" className="text-sm">
                {filteredVehicles.length}
              </Badge>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar veículo..."
                  className="pl-9 bg-background border-input text-foreground"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Filtros organizados */}
          <div className="grid grid-cols-1 gap-4 pt-4 border-t border-border/50 sm:grid-cols-2 lg:grid-cols-3">
            {/* Filtro de Preço */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Filter className="h-3.5 w-3.5" />
                <span>Preço</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge
                  variant={priceFilter === "all" ? "default" : "outline"}
                  className="cursor-pointer hover:scale-105 transition-transform"
                  onClick={() => setPriceFilter("all")}
                >
                  Todos
                </Badge>
                <Badge
                  variant={priceFilter === "10k" ? "default" : "outline"}
                  className="cursor-pointer hover:scale-105 transition-transform"
                  onClick={() => setPriceFilter("10k")}
                >
                  Até R$ 10k
                </Badge>
                <Badge
                  variant={priceFilter === "15k" ? "default" : "outline"}
                  className="cursor-pointer hover:scale-105 transition-transform"
                  onClick={() => setPriceFilter("15k")}
                >
                  Até R$ 15k
                </Badge>
                <Badge
                  variant={priceFilter === "25k" ? "default" : "outline"}
                  className="cursor-pointer hover:scale-105 transition-transform"
                  onClick={() => setPriceFilter("25k")}
                >
                  Até R$ 25k
                </Badge>
              </div>
            </div>

            {typeFilter !== "carro" && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <Filter className="h-3.5 w-3.5" />
                  <span>Cilindrada</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {ENGINE_FILTERS.map((option) => (
                    <Badge
                      key={option.value}
                      variant={
                        engineFilter === option.value ? "default" : "outline"
                      }
                      className="cursor-pointer hover:scale-105 transition-transform"
                      onClick={() => setEngineFilter(option.value)}
                    >
                      {option.label}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Filtro de Tipo */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Filter className="h-3.5 w-3.5" />
                <span>Categoria</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge
                  variant={typeFilter === "all" ? "default" : "outline"}
                  className="cursor-pointer hover:scale-105 transition-transform"
                  onClick={() => setTypeFilter("all")}
                >
                  Todos
                </Badge>
                <Badge
                  variant={typeFilter === "carro" ? "default" : "outline"}
                  className="cursor-pointer hover:scale-105 transition-transform"
                  onClick={() => {
                    setTypeFilter("carro");
                    setEngineFilter("all");
                  }}
                >
                  Carros
                </Badge>
                <Badge
                  variant={typeFilter === "moto" ? "default" : "outline"}
                  className="cursor-pointer hover:scale-105 transition-transform"
                  onClick={() => setTypeFilter("moto")}
                >
                  Motos
                </Badge>
              </div>
            </div>

          </div>
        </CardHeader>
        <CardContent>
          {/* Desktop Table View */}
          <div className="hidden lg:block relative w-full overflow-auto">
            <table className="w-full caption-bottom text-sm text-left">
              <thead className="[&_tr]:border-b">
                <tr className="border-b border-border transition-colors hover:bg-muted/50">
                  <th className="h-12 px-4 align-middle font-semibold text-foreground/80 w-16">
                    Detalhes
                  </th>
                  <th className="h-12 px-4 align-middle font-semibold text-foreground/80">
                    Imagem
                  </th>
                  <th className="h-12 px-4 align-middle font-semibold text-foreground/80">
                    Título
                  </th>
                  <th className="h-12 px-4 align-middle font-semibold text-foreground/80">
                    Tipo
                  </th>
                  <th className="h-12 px-4 align-middle font-semibold text-foreground/80">
                    Status
                  </th>
                  <th className="h-12 px-4 align-middle font-semibold text-foreground/80">
                    Preço
                  </th>
                  <th className="h-12 px-4 align-middle font-semibold text-foreground/80 text-right">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="[&_tr:last-child]:border-0">
                {loading ? (
                  [1, 2, 3, 4].map((i) => (
                    <tr key={i} className="border-b border-border">
                      <td className="p-4">
                        <Skeleton className="h-8 w-8" />
                      </td>
                      <td className="p-4">
                        <Skeleton className="h-10 w-16" />
                      </td>
                      <td className="p-4">
                        <Skeleton className="h-6 w-32" />
                      </td>
                      <td className="p-4">
                        <Skeleton className="h-6 w-16" />
                      </td>
                      <td className="p-4">
                        <Skeleton className="h-6 w-20" />
                      </td>
                      <td className="p-4">
                        <Skeleton className="h-6 w-24" />
                      </td>
                      <td className="p-4 text-right">
                        <Skeleton className="h-8 w-8 ml-auto" />
                      </td>
                    </tr>
                  ))
                ) : filteredVehicles.length > 0 ? (
                  filteredVehicles.map((vehicle) => (
                    <tr
                      key={vehicle.id}
                      onClick={() => handleViewVehicleDetails(vehicle)}
                      className="cursor-pointer border-b border-border transition-colors hover:bg-muted/20"
                    >
                      <td className="p-4 align-middle">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-primary"
                          title="Ver detalhes e anúncio"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </td>
                      <td className="p-4 align-middle">
                        <VehicleImage
                          src={vehicle.images?.[0]}
                          variant="thumb"
                          alt={`${vehicle.brand} ${vehicle.model}`}
                          className="h-10 w-16 md:h-12 md:w-20 object-cover rounded bg-muted border border-border"
                        />
                      </td>
                      <td className="p-4 align-middle font-medium text-foreground min-w-[150px]">
                        <div>{vehicle.title}</div>
                        {formatEngineDisplacement(
                          vehicle.type,
                          vehicle.engine_displacement,
                          vehicle.is_electric,
                        ) && (
                          <p className="text-xs mt-0.5 text-muted-foreground">
                            {engineDisplacementLabel(vehicle.type, vehicle.is_electric)}:{" "}
                            {formatEngineDisplacement(
                              vehicle.type,
                              vehicle.engine_displacement,
                              vehicle.is_electric,
                            )}
                          </p>
                        )}
                        {vehicle.status !== "sold" && (
                          <p
                            className={`text-xs mt-0.5 ${getDaysInStock(vehicle) > 60 ? "text-orange-500 font-medium" : "text-muted-foreground"}`}
                          >
                            {getDaysInStock(vehicle)} dias em estoque
                          </p>
                        )}
                      </td>
                      <td className="p-4 align-middle capitalize text-muted-foreground">
                        {vehicle.type}
                      </td>
                      <td className="p-4 align-middle">
                        <Badge
                          variant="secondary"
                          className={`capitalize ${
                            vehicle.status === "sold"
                              ? "bg-red-500/10 text-red-600"
                              : "bg-green-500/10 text-green-600"
                          }`}
                        >
                          {vehicle.status === "sold" ? "vendido" : "disponível"}
                        </Badge>
                        {hasActiveOffer(vehicle) && (
                          <Badge
                            variant="secondary"
                            className="ml-1.5 bg-primary/10 text-primary"
                          >
                            oferta
                          </Badge>
                        )}
                      </td>
                      <td className="p-4 align-middle font-semibold text-foreground whitespace-nowrap">
                        <InventoryPrice vehicle={vehicle} />
                      </td>
                      {/* O menu abre em portal, mas o clique ainda sobe até a
                          linha pela árvore do React. */}
                      <td
                        className="cursor-default p-4 text-right align-middle"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-foreground"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {vehicle.status === "sold" ? (
                              <>
                                <DropdownMenuItem
                                  onClick={() =>
                                    handleViewSaleDetails(vehicle.id)
                                  }
                                                                  >
                                  <Eye className="h-4 w-4" />
                                  Ver Detalhes da Venda
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() =>
                                    handleMarkAvailable(vehicle.id)
                                  }
                                  variant="success"
                                >
                                  <CheckCircle className="h-4 w-4" />
                                  Marcar como disponível
                                </DropdownMenuItem>
                              </>
                            ) : (
                              <DropdownMenuItem
                                onClick={() => handleSellVehicle(vehicle.id)}
                                variant="success"
                              >
                                <CheckCircle className="h-4 w-4" />
                                Registrar Venda
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              onClick={() => handleShareVehicle(vehicle)}
                            >
                              <Copy className="h-4 w-4" /> Compartilhar
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                navigate(`/admin/estoque/editar/${vehicle.id}`)
                              }
                            >
                              <Edit className="h-4 w-4" /> Editar
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setVehicleToDelete(vehicle.id)}
                              variant="danger"
                            >
                              <Trash2 className="h-4 w-4" /> Excluir
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className="p-8 text-center text-muted-foreground"
                    >
                      Nenhum veículo encontrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile/Tablet Card View */}
          <div className="lg:hidden space-y-4">
            {loading ? (
              [1, 2, 3, 4].map((i) => (
                <Card key={i} className="bg-card border-border">
                  <CardContent className="p-4">
                    <div className="flex gap-4">
                      <Skeleton className="h-20 w-28 rounded" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-5 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-4 w-1/3" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : filteredVehicles.length > 0 ? (
              filteredVehicles.map((vehicle) => (
                <Card
                  key={vehicle.id}
                  onClick={() => handleViewVehicleDetails(vehicle)}
                  className="cursor-pointer bg-card border-border hover:border-primary/50 transition-colors"
                >
                  <CardContent className="p-4">
                    <div className="flex gap-4">
                      <VehicleImage
                        src={vehicle.images?.[0]}
                        variant="thumb"
                        alt={vehicle.title}
                        className="h-16 w-20 sm:h-20 sm:w-28 object-cover rounded bg-muted border border-border flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h3 className="font-semibold text-foreground text-sm line-clamp-2 flex-1">
                            {vehicle.title}
                          </h3>
                          <div onClick={(e) => e.stopPropagation()}>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground hover:text-foreground flex-shrink-0"
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() =>
                                    handleViewVehicleDetails(vehicle)
                                  }
                                >
                                  <Eye className="h-4 w-4" /> Ver Detalhes
                                </DropdownMenuItem>
                                {vehicle.status === "sold" ? (
                                  <>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        handleViewSaleDetails(vehicle.id)
                                      }
                                                                        >
                                      <Eye className="h-4 w-4" />
                                      Ver Detalhes da Venda
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        handleMarkAvailable(vehicle.id)
                                      }
                                      variant="success"
                                    >
                                      <CheckCircle className="h-4 w-4" />
                                      Marcar como disponível
                                    </DropdownMenuItem>
                                  </>
                                ) : (
                                  <DropdownMenuItem
                                    onClick={() => handleSellVehicle(vehicle.id)}
                                    variant="success"
                                  >
                                    <CheckCircle className="h-4 w-4" />
                                    Registrar Venda
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem
                                  onClick={() => handleShareVehicle(vehicle)}
                                >
                                  <Copy className="h-4 w-4" /> Compartilhar
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() =>
                                    navigate(
                                      `/admin/estoque/editar/${vehicle.id}`,
                                    )
                                  }
                                >
                                  <Edit className="h-4 w-4" /> Editar
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => setVehicleToDelete(vehicle.id)}
                                  variant="danger"
                                >
                                  <Trash2 className="h-4 w-4" /> Excluir
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                        {formatEngineDisplacement(
                          vehicle.type,
                          vehicle.engine_displacement,
                          vehicle.is_electric,
                        ) && (
                          <p className="mb-2 text-xs text-muted-foreground">
                            {engineDisplacementLabel(vehicle.type, vehicle.is_electric)}:{" "}
                            {formatEngineDisplacement(
                              vehicle.type,
                              vehicle.engine_displacement,
                              vehicle.is_electric,
                            )}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <Badge
                            variant="outline"
                            className="capitalize text-xs"
                          >
                            {vehicle.type}
                          </Badge>
                          <Badge
                            variant="secondary"
                            className={`capitalize text-xs ${
                              vehicle.status === "sold"
                                ? "bg-red-500/10 text-red-600"
                                : "bg-green-500/10 text-green-600"
                            }`}
                          >
                            {vehicle.status === "sold"
                              ? "vendido"
                              : "disponível"}
                          </Badge>
                          {hasActiveOffer(vehicle) && (
                            <Badge
                              variant="secondary"
                              className="text-xs bg-primary/10 text-primary"
                            >
                              oferta
                            </Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                          <p className="font-semibold text-foreground text-base">
                            <InventoryPrice vehicle={vehicle} />
                          </p>
                          {vehicle.status !== "sold" && (
                            <p
                              className={`text-xs ${getDaysInStock(vehicle) > 60 ? "text-orange-500 font-medium" : "text-muted-foreground"}`}
                            >
                              {getDaysInStock(vehicle)}d em estoque
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="p-8 text-center text-muted-foreground">
                Nenhum veículo encontrado.
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={!!vehicleToDelete}
        onOpenChange={(open) => !open && setVehicleToDelete(null)}
      >
        <DialogContent
          className="sm:max-w-lg"
          onClose={() => setVehicleToDelete(null)}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 justify-center sm:justify-start">
              <AlertTriangle className="h-5 w-5 text-destructive" /> O que
              deseja fazer?
            </DialogTitle>
            <DialogDescription className="text-center sm:text-left">
              Você pode registrar a venda deste veículo ou excluí-lo
              permanentemente.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2 pt-4">
            <Button
              onClick={handleSellAndClose}
              className="w-full bg-green-600 hover:bg-green-700 text-white shadow-lg hover:shadow-xl transition-all"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Registrar Venda
            </Button>
            <Button
              onClick={confirmDelete}
              className="w-full bg-red-600 hover:bg-red-700 text-white shadow-lg hover:shadow-xl transition-all"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Excluir Permanentemente
            </Button>
            <Button
              variant="outline"
              onClick={() => setVehicleToDelete(null)}
              className="w-full"
            >
              Cancelar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Sale Details Dialog */}
      <Dialog
        open={isSaleDetailsModalOpen}
        onOpenChange={setIsSaleDetailsModalOpen}
      >
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detalhes da Venda</DialogTitle>
            <DialogDescription>
              Informações completas sobre esta transação
            </DialogDescription>
          </DialogHeader>

          {loadingSaleDetails ? (
            <div className="space-y-4 py-8">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : selectedSale ? (
            <div className="space-y-6 py-4">
              {/* Informações Gerais */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">
                  Informações Gerais
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Data da Venda:
                    </span>
                    <span className="font-medium">
                      {new Date(selectedSale.created_at).toLocaleString(
                        "pt-BR",
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Status:</span>
                    <Badge
                      variant={
                        selectedSale.status === "completed"
                          ? "default"
                          : selectedSale.status === "pending"
                            ? "secondary"
                            : "destructive"
                      }
                    >
                      {selectedSale.status === "completed"
                        ? "Concluída"
                        : selectedSale.status === "pending"
                          ? "Pendente"
                          : "Cancelada"}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Veículo */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2 flex items-center gap-2">
                  <Car className="h-4 w-4" /> Veículo
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Modelo:</span>
                    <span className="font-medium">
                      {selectedSale.vehicle_title}
                    </span>
                  </div>
                </div>
              </div>

              {/* Cliente */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2 flex items-center gap-2">
                  <User className="h-4 w-4" /> Cliente
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Nome:</span>
                    <span className="font-medium">
                      {selectedSale.customer_name || "Cliente não informado"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Pagamento */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2 flex items-center gap-2">
                  <CreditCard className="h-4 w-4" /> Pagamento
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">
                      Forma de Pagamento:
                    </span>
                    <PaymentMethodBadge method={selectedSale.payment.method} />
                  </div>
                </div>
                <div className="p-4 bg-muted/30 rounded-lg">
                  {renderPaymentDetails(selectedSale.payment)}
                </div>
              </div>

              {/* Observações */}
              {selectedSale.notes && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2 flex items-center gap-2">
                    <FileText className="h-4 w-4" /> Observações
                  </h3>
                  <p className="text-sm text-muted-foreground p-3 bg-muted/30 rounded-lg">
                    {selectedSale.notes}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="py-8 text-center text-muted-foreground">
              Nenhuma venda encontrada para este veículo.
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsSaleDetailsModalOpen(false)}
            >
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Vehicle Details Dialog */}
      <Dialog
        open={isVehicleDetailsModalOpen}
        onOpenChange={setIsVehicleDetailsModalOpen}
      >
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detalhes do Veículo</DialogTitle>
            <DialogDescription>
              Informações completas sobre este veículo
            </DialogDescription>
          </DialogHeader>

          {selectedVehicle && (
            <div className="space-y-6 py-4">
              {/* Anúncio */}
              {selectedVehicle.status !== "sold" && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2 flex items-center gap-2">
                    <Megaphone className="h-4 w-4" /> Texto do Anúncio
                  </h3>
                  <AdCopyFields
                    value={adCopy}
                    onChange={setAdCopy}
                    missingDescription={!selectedVehicle.description?.trim()}
                    textareaClassName="min-h-[260px]"
                  />
                </div>
              )}

              {/* Imagens */}
              {selectedVehicle.images && selectedVehicle.images.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">
                    Imagens
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {selectedVehicle.images.map((img: string, idx: number) => (
                      <VehicleImage
                        key={idx}
                        src={img}
                        variant="thumb"
                        alt={`${selectedVehicle.title} - ${idx + 1}`}
                        className="w-full h-32 object-cover rounded-lg border border-border hover:scale-105 transition-transform cursor-pointer"
                        onClick={() => {
                          setLightboxIndex(idx);
                          setLightboxOpen(true);
                        }}
                      />
                    ))}
                  </div>
                  <VehicleLightbox
                    images={selectedVehicle.images}
                    isOpen={lightboxOpen}
                    initialIndex={lightboxIndex}
                    onClose={() => setLightboxOpen(false)}
                    vehicleTitle={selectedVehicle.title}
                  />
                </div>
              )}

              {/* Informações Básicas */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2 flex items-center gap-2">
                  <Car className="h-4 w-4" /> Informações Básicas
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground">
                      Título:
                    </span>
                    <p className="text-sm font-medium">
                      {selectedVehicle.title}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground">Tipo:</span>
                    <p className="text-sm font-medium capitalize">
                      {selectedVehicle.type === "carro"
                        ? "🚗 Carro"
                        : "🏍️ Moto"}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground">
                      Marca:
                    </span>
                    <p className="text-sm font-medium">
                      {selectedVehicle.brand}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground">
                      Modelo:
                    </span>
                    <p className="text-sm font-medium">
                      {selectedVehicle.model}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground">Ano:</span>
                    <p className="text-sm font-medium">
                      {selectedVehicle.year}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground">
                      Quilometragem:
                    </span>
                    <p className="text-sm font-medium">
                      {formatMileage(
                        selectedVehicle.mileage,
                        selectedVehicle.year,
                      ) ?? "Não informada"}
                    </p>
                  </div>
                  {formatEngineDisplacement(
                    selectedVehicle.type,
                    selectedVehicle.engine_displacement,
                    selectedVehicle.is_electric,
                  ) && (
                    <div className="space-y-1">
                      <span className="text-xs text-muted-foreground">
                        {engineDisplacementLabel(
                          selectedVehicle.type,
                          selectedVehicle.is_electric,
                        )}
                        :
                      </span>
                      <p className="text-sm font-medium">
                        {formatEngineDisplacement(
                          selectedVehicle.type,
                          selectedVehicle.engine_displacement,
                          selectedVehicle.is_electric,
                        )}
                      </p>
                    </div>
                  )}
                  {selectedVehicle.color && (
                    <div className="space-y-1">
                      <span className="text-xs text-muted-foreground">
                        Cor:
                      </span>
                      <p className="text-sm font-medium">
                        {selectedVehicle.color}
                      </p>
                    </div>
                  )}
                  {selectedVehicle.plate_end && (
                    <div className="space-y-1">
                      <span className="text-xs text-muted-foreground">
                        Final da Placa:
                      </span>
                      <p className="text-sm font-medium">
                        {selectedVehicle.plate_end}
                      </p>
                    </div>
                  )}
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground">
                      Status:
                    </span>
                    <Badge
                      variant="secondary"
                      className={`capitalize ${
                        selectedVehicle.status === "sold"
                          ? "bg-red-500/10 text-red-600"
                          : "bg-green-500/10 text-green-600"
                      }`}
                    >
                      {selectedVehicle.status === "sold"
                        ? "Vendido"
                        : "Disponível"}
                    </Badge>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground">
                      Preço:
                    </span>
                    <p className="text-lg font-bold text-green-500">
                      {new Intl.NumberFormat("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      }).format(selectedVehicle.price)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Descrição */}
              {selectedVehicle.description && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2 flex items-center gap-2">
                    <FileText className="h-4 w-4" /> Descrição
                  </h3>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap p-3 bg-muted/30 rounded-lg">
                    {selectedVehicle.description}
                  </p>
                </div>
              )}

              {/* Data de Criação */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">
                  Informações do Sistema
                </h3>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Cadastrado em:</span>
                  <span className="font-medium">
                    {new Date(selectedVehicle.created_at).toLocaleString(
                      "pt-BR",
                    )}
                  </span>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsVehicleDetailsModalOpen(false)}
            >
              Fechar
            </Button>
            {selectedVehicle && selectedVehicle.status === "available" && (
              <Button
                onClick={() => {
                  setIsVehicleDetailsModalOpen(false);
                  navigate(`/admin/estoque/editar/${selectedVehicle.id}`);
                }}
              >
                <Edit className="h-4 w-4 mr-2" />
                Editar
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminPageContainer>
  );
}
