import { ArrowRight, Calendar, Gauge, ImageOff, Palette } from "lucide-react";
import { Link } from "react-router-dom";
import { Vehicle } from "../types";
import { formatMileage, formatPriceShort } from "../utils/formatters";
import { getVehicleSlug } from "../utils/vehicleSlug";
import { Card, CardContent } from "./ui/core";

interface VehicleCardProps {
  vehicle: Vehicle;
  index?: number;
}

const STATUS_LABEL: Record<string, string> = {
  reserved: "Reservado",
  sold: "Vendido",
};

export default function VehicleCard({ vehicle, index = 0 }: VehicleCardProps) {
  const name = `${vehicle.brand} ${vehicle.model}`.trim();
  const image = vehicle.images?.[0];
  const statusLabel = vehicle.status ? STATUS_LABEL[vehicle.status] : undefined;

  // O título do cadastro geralmente já é "marca modelo ano" — só vale mostrar
  // quando traz informação extra (versão, pacote), senão repete o cabeçalho.
  const normalize = (value: string) =>
    value
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]/g, "");
  const titleIsRedundant =
    !vehicle.title ||
    normalize(`${name} ${vehicle.year}`) === normalize(vehicle.title) ||
    normalize(name) === normalize(vehicle.title);

  // Especificações: só entram as que existem, para não deixar campo vazio.
  const specs = [
    { icon: Calendar, label: String(vehicle.year) },
    { icon: Gauge, label: formatMileage(vehicle.mileage) },
    vehicle.color && { icon: Palette, label: vehicle.color },
  ].filter((spec): spec is { icon: typeof Calendar; label: string } =>
    Boolean(spec),
  );

  return (
    <Link
      to={`/estoque/${getVehicleSlug(vehicle)}`}
      className="group block h-full rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      style={index ? { animationDelay: `${index * 100}ms` } : undefined}
      aria-label={`Ver detalhes de ${name} ${vehicle.year}, ${formatMileage(
        vehicle.mileage,
      )}, ${formatPriceShort(vehicle.price)}`}
    >
      <Card className="h-full flex flex-col overflow-hidden border-border bg-card hover:border-primary/50">
        {/* Imagem */}
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          {image ? (
            <img
              src={image}
              alt={`${name} ${vehicle.year}`}
              loading={index < 3 ? "eager" : "lazy"}
              className="object-cover w-full h-full transition-transform duration-500 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
              <ImageOff className="h-8 w-8" aria-hidden="true" />
            </div>
          )}

          {/* Ano sobre a imagem, liberando espaço no corpo do card */}
          <span className="absolute top-3 left-3 rounded-full bg-black/70 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
            {vehicle.year}
          </span>

          {statusLabel && (
            <span className="absolute top-3 right-3 rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground shadow-sm">
              {statusLabel}
            </span>
          )}
        </div>

        {/* Conteúdo */}
        <CardContent className="flex flex-1 flex-col p-4 md:p-5">
          <h3 className="font-bold text-base md:text-lg leading-snug text-foreground group-hover:text-primary transition-colors line-clamp-1">
            {name}
          </h3>

          {!titleIsRedundant && (
            <p className="mt-1 text-xs md:text-sm text-muted-foreground line-clamp-1">
              {vehicle.title}
            </p>
          )}

          {/* Especificações */}
          <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs md:text-sm text-muted-foreground">
            {specs.map((spec) => {
              const Icon = spec.icon;
              return (
                <div key={spec.label} className="flex items-center gap-1.5">
                  <Icon className="h-4 w-4 text-primary/70" aria-hidden="true" />
                  <dd>{spec.label}</dd>
                </div>
              );
            })}
          </dl>

          {/* Preço + ação */}
          <div className="mt-auto pt-4 flex items-end justify-between gap-3">
            <div>
              <span className="block text-[11px] uppercase tracking-wide text-muted-foreground">
                Preço
              </span>
              <span className="block text-xl md:text-2xl font-bold text-foreground leading-tight">
                {formatPriceShort(vehicle.price)}
              </span>
            </div>

            {/* Afordância visual, não um <button> — o card inteiro já é o link */}
            <span className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs md:text-sm font-semibold text-foreground transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground">
              Ver detalhes
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
