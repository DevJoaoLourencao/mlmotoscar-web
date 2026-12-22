import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  Tag,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import VehicleCard from "../components/VehicleCard";
import { Button, Input, Skeleton } from "../components/ui/core";
import { usePageTitle } from "../hooks/usePageTitle";
import { SEO } from "../hooks/useSEO";
import { getVehiclesPaginated } from "../services/vehicleService";
import { Vehicle } from "../types";
import { PAGE_SUBTITLE, PAGE_TITLE, SECTION_PADDING } from "../constants/typography";

const ITEMS_PER_PAGE = 12;

export default function Catalog() {
  usePageTitle("Motos Usadas e Seminovas em Marília");
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Filters
  const [filterType, setFilterType] = useState<"all" | "carro" | "moto">("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [priceFilter, setPriceFilter] = useState<"all" | "10k" | "15k" | "25k">(
    "all",
  );
  const [engineDisplacementFilter, setEngineDisplacementFilter] = useState<
    "all" | "up-to-160" | "up-to-300" | "up-to-500" | "over-500"
  >("all");

  const [onlyOffers, setOnlyOffers] = useState(false);

  const [minPrice, setMinPrice] = useState<string>("");
  const [maxPrice, setMaxPrice] = useState<string>("");

  // Evita uma consulta por tecla digitada na busca
  useEffect(() => {
    const timeout = setTimeout(() => setSearch(searchInput), 350);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  // Update Min/Max price when Quick Filter changes
  useEffect(() => {
    if (priceFilter === "all") {
      setMinPrice("");
      setMaxPrice("");
    } else if (priceFilter === "10k") {
      setMinPrice("");
      setMaxPrice("10000");
    } else if (priceFilter === "15k") {
      setMinPrice("");
      setMaxPrice("15000");
    } else if (priceFilter === "25k") {
      setMinPrice("");
      setMaxPrice("25000");
    }
  }, [priceFilter]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [filterType, search, minPrice, maxPrice, engineDisplacementFilter, onlyOffers]);

  // Load vehicles with pagination and filters
  useEffect(() => {
    setLoading(true);
    let minEngineDisplacement: number | undefined;
    let maxEngineDisplacement: number | undefined;

    switch (engineDisplacementFilter) {
      case "up-to-160":
        maxEngineDisplacement = 160;
        break;
      case "up-to-300":
        maxEngineDisplacement = 300;
        break;
      case "up-to-500":
        maxEngineDisplacement = 500;
        break;
      case "over-500":
        minEngineDisplacement = 501;
        break;
    }

    const filters = {
      type:
        filterType !== "all"
          ? filterType
          : engineDisplacementFilter !== "all"
            ? "moto"
            : undefined,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      minEngineDisplacement,
      maxEngineDisplacement,
      search: search || undefined,
      onlyOffers: onlyOffers || undefined,
    };

    getVehiclesPaginated(currentPage, ITEMS_PER_PAGE, filters).then(
      (result) => {
        setVehicles(result.data);
        setTotal(result.total);
        setTotalPages(result.totalPages);
        setLoading(false);
      },
    );
  }, [
    currentPage,
    filterType,
    search,
    minPrice,
    maxPrice,
    engineDisplacementFilter,
    onlyOffers,
  ]);

  const clearFilters = () => {
    setFilterType("all");
    setPriceFilter("all");
    setEngineDisplacementFilter("all");
    setSearchInput("");
    setSearch("");
    setOnlyOffers(false);
    setMinPrice("");
    setMaxPrice("");
    setCurrentPage(1);
  };

  const activeFilterCount =
    (priceFilter !== "all" ? 1 : 0) +
    (engineDisplacementFilter !== "all" ? 1 : 0) +
    (onlyOffers ? 1 : 0);
  const hasActiveFilters =
    activeFilterCount > 0 || filterType !== "all" || search !== "";

  const filterButtonClass = (isSelected: boolean) =>
    `min-h-9 rounded-full border px-3 text-xs font-medium transition-colors ${
      isSelected
        ? "border-primary bg-primary text-primary-foreground"
        : "border-border bg-background text-foreground hover:bg-muted"
    }`;

  return (
    <div className={`container mx-auto px-4 ${SECTION_PADDING} animate-fade-in-up`}>
      <SEO
        title="Motos Usadas e Seminovas em Marília"
        description="Estoque de motos usadas e seminovas em Marília, SP. Filtre por tipo, preço e cilindrada, com financiamento e avaliação da sua moto na troca."
        url="/estoque"
        breadcrumb={[
          { name: "Início", url: "/" },
          { name: "Estoque", url: "/estoque" },
        ]}
      />
      <div className="mb-10">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6 md:mb-8">
          <div>
            <h1 className={`${PAGE_TITLE} mb-3 text-foreground`}>
              Nosso Estoque
            </h1>
            <p className={`${PAGE_SUBTITLE} text-muted-foreground`}>
              Encontre o veículo dos seus sonhos.
            </p>
          </div>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            type="search"
            placeholder="Buscar por modelo, marca..."
            className="pl-10 pr-11 h-11 bg-background border-input"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              aria-label="Limpar busca"
              className="absolute right-1 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Tipo de veiculo, faixa de preco e cilindrada */}
      <div className="mb-6 lg:mb-10 flex flex-col gap-3 lg:flex-row-reverse lg:items-start lg:justify-between lg:gap-4">
        <div className="flex bg-muted rounded-lg p-1 border border-border w-full lg:w-auto h-11 flex-shrink-0">
          <Button
            variant={filterType === "all" ? "default" : "ghost"}
            size="sm"
            aria-pressed={filterType === "all"}
            onClick={() => setFilterType("all")}
            className="flex-1 lg:flex-initial rounded-md px-6"
          >
            Todos
          </Button>
          <Button
            variant={filterType === "carro" ? "default" : "ghost"}
            size="sm"
            aria-pressed={filterType === "carro"}
            onClick={() => {
              setFilterType("carro");
              setEngineDisplacementFilter("all");
            }}
            className="flex-1 lg:flex-initial rounded-md px-6"
          >
            Carros
          </Button>
          <Button
            variant={filterType === "moto" ? "default" : "ghost"}
            size="sm"
            aria-pressed={filterType === "moto"}
            onClick={() => setFilterType("moto")}
            className="flex-1 lg:flex-initial rounded-md px-6"
          >
            Motos
          </Button>
        </div>

        <div className="flex flex-col gap-3 lg:flex-1">
          {/* No mobile os filtros detalhados ficam recolhidos para nao empurrar
              os veiculos para fora da primeira tela */}
          <button
            type="button"
            onClick={() => setShowFilters((previous) => !previous)}
            aria-expanded={showFilters}
            aria-controls="catalog-filters"
            className="lg:hidden flex min-h-11 w-full items-center justify-between rounded-lg border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
          >
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4" />
              Preço e cilindrada
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
                  {activeFilterCount}
                </span>
              )}
            </span>
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                showFilters ? "rotate-180" : ""
              }`}
            />
          </button>

          <div
            id="catalog-filters"
            className={`${showFilters ? "flex" : "hidden"} flex-col gap-3 lg:flex`}
          >
            <div className="flex flex-wrap items-center gap-2 lg:gap-3">
              <button
                type="button"
                aria-pressed={onlyOffers}
                className={`${filterButtonClass(onlyOffers)} inline-flex items-center gap-1.5`}
                onClick={() => setOnlyOffers((previous) => !previous)}
              >
                <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                Só ofertas
              </button>
            </div>

            <div
              role="group"
              aria-label="Filtrar por faixa de preço"
              className="flex flex-wrap items-center gap-2 lg:gap-3"
            >
              <span className="text-sm font-semibold text-foreground mr-2 w-full md:w-auto mb-1 md:mb-0">
                Faixa de Preço:
              </span>
              <button
                type="button"
                aria-pressed={priceFilter === "all"}
                className={filterButtonClass(priceFilter === "all")}
                onClick={() => setPriceFilter("all")}
              >
                Todos
              </button>
              <button
                type="button"
                aria-pressed={priceFilter === "10k"}
                className={filterButtonClass(priceFilter === "10k")}
                onClick={() => setPriceFilter("10k")}
              >
                Até 10 mil
              </button>
              <button
                type="button"
                aria-pressed={priceFilter === "15k"}
                className={filterButtonClass(priceFilter === "15k")}
                onClick={() => setPriceFilter("15k")}
              >
                Até 15 mil
              </button>
              <button
                type="button"
                aria-pressed={priceFilter === "25k"}
                className={filterButtonClass(priceFilter === "25k")}
                onClick={() => setPriceFilter("25k")}
              >
                Até 25 mil
              </button>
            </div>

            {filterType !== "carro" && (
              <div
                role="group"
                aria-label="Filtrar por cilindrada"
                className="flex flex-wrap items-center gap-2 lg:gap-3"
              >
                <span className="text-sm font-semibold text-foreground mr-2 w-full md:w-auto mb-1 md:mb-0">
                  Cilindrada:
                </span>
                <button
                  type="button"
                  aria-pressed={engineDisplacementFilter === "all"}
                  className={filterButtonClass(
                    engineDisplacementFilter === "all",
                  )}
                  onClick={() => setEngineDisplacementFilter("all")}
                >
                  Todas
                </button>
                <button
                  type="button"
                  aria-pressed={engineDisplacementFilter === "up-to-160"}
                  className={filterButtonClass(
                    engineDisplacementFilter === "up-to-160",
                  )}
                  onClick={() => setEngineDisplacementFilter("up-to-160")}
                >
                  Até 160 cc
                </button>
                <button
                  type="button"
                  aria-pressed={engineDisplacementFilter === "up-to-300"}
                  className={filterButtonClass(
                    engineDisplacementFilter === "up-to-300",
                  )}
                  onClick={() => setEngineDisplacementFilter("up-to-300")}
                >
                  Até 300 cc
                </button>
                <button
                  type="button"
                  aria-pressed={engineDisplacementFilter === "up-to-500"}
                  className={filterButtonClass(
                    engineDisplacementFilter === "up-to-500",
                  )}
                  onClick={() => setEngineDisplacementFilter("up-to-500")}
                >
                  Até 500 cc
                </button>
                <button
                  type="button"
                  aria-pressed={engineDisplacementFilter === "over-500"}
                  className={filterButtonClass(
                    engineDisplacementFilter === "over-500",
                  )}
                  onClick={() => setEngineDisplacementFilter("over-500")}
                >
                  Acima de 500 cc
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Resumo do resultado */}
      {!loading && (
        <div className="mb-4 flex items-center justify-between gap-3 lg:mb-6">
          <p className="text-sm text-muted-foreground">
            {total}{" "}
            {total === 1 ? "veículo encontrado" : "veículos encontrados"}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-sm font-medium text-primary hover:underline"
            >
              Limpar filtros
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
          {Array.from({ length: ITEMS_PER_PAGE }, (_, i) => i).map((i) => (
            <div key={i} className="flex flex-col gap-3 md:gap-4">
              <Skeleton className="aspect-[4/3] w-full rounded-xl" />
              <div className="space-y-2">
                <Skeleton className="h-5 md:h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <div className="flex justify-between pt-2">
                  <Skeleton className="h-7 md:h-8 w-20 md:w-24" />
                  <Skeleton className="h-7 md:h-8 w-14 md:w-16" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
            {vehicles.length > 0 ? (
              vehicles.map((vehicle) => (
                <VehicleCard key={vehicle.id} vehicle={vehicle} />
              ))
            ) : (
              <div className="col-span-full py-16 md:py-32 text-center flex flex-col items-center justify-center text-muted-foreground px-4">
                <div className="h-16 w-16 md:h-20 md:w-20 bg-muted rounded-full flex items-center justify-center mb-4 md:mb-6">
                  <Search className="h-8 w-8 md:h-10 md:w-10 opacity-50" />
                </div>
                <p className="text-lg md:text-xl font-medium text-foreground mb-2">
                  Nenhum veículo encontrado
                </p>
                <p className="text-sm md:text-base text-muted-foreground mb-4 md:mb-6">
                  Tente ajustar seus filtros de busca para encontrar o que
                  procura.
                </p>
                <Button
                  variant="link"
                  onClick={clearFilters}
                  className="text-primary text-sm md:text-lg"
                >
                  Limpar todos os filtros
                </Button>
              </div>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex flex-col items-center justify-center gap-4 mt-8 md:mt-12 pt-6 md:pt-8 border-t border-border">
              <div className="text-xs md:text-sm text-muted-foreground text-center">
                Mostrando {(currentPage - 1) * ITEMS_PER_PAGE + 1} a{" "}
                {Math.min(currentPage * ITEMS_PER_PAGE, total)} de {total}{" "}
                veículos
              </div>
              <div className="flex items-center gap-1 md:gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(1, prev - 1))
                  }
                  disabled={currentPage === 1}
                  className="h-10 px-3 text-sm"
                >
                  <ChevronLeft className="h-3 w-3 md:h-4 md:w-4" />
                  <span className="hidden md:inline">Anterior</span>
                </Button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter((page) => {
                      // Mostrar primeira, última, atual e adjacentes
                      return (
                        page === 1 ||
                        page === totalPages ||
                        (page >= currentPage - 1 && page <= currentPage + 1)
                      );
                    })
                    .map((page, index, array) => {
                      // Adicionar "..." quando necessário
                      const showEllipsis =
                        index > 0 && array[index] - array[index - 1] > 1;
                      return (
                        <div key={page} className="flex items-center gap-1">
                          {showEllipsis && (
                            <span className="px-1 md:px-2 text-muted-foreground text-xs md:text-sm">
                              ...
                            </span>
                          )}
                          <Button
                            variant={
                              currentPage === page ? "default" : "outline"
                            }
                            size="sm"
                            onClick={() => setCurrentPage(page)}
                            className="min-w-[40px] h-10 text-sm"
                          >
                            {page}
                          </Button>
                        </div>
                      );
                    })}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="h-10 px-3 text-sm"
                >
                  <span className="hidden md:inline">Próxima</span>
                  <ChevronRight className="h-3 w-3 md:h-4 md:w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
