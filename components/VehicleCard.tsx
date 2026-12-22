import {
  ArrowRight,
  Calendar,
  Cog,
  Gauge,
  ImageOff,
  Palette,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Vehicle } from "../types";
import {
  formatEngineDisplacement,
  formatMileage,
  formatPriceShort,
} from "../utils/formatters";
import { hasActiveOffer, offerBadgeText, offerPreviousPrice } from "../utils/offer";
import { getVehicleSlug } from "../utils/vehicleSlug";
import { Card, CardContent } from "./ui/core";
import { VehicleImage } from "./VehicleImage";

interface VehicleCardProps {
  vehicle: Vehicle;
  index?: number;
  /** Sem valor, os três primeiros cards da lista carregam a foto de imediato. */
  loading?: "eager" | "lazy";
}

export default function VehicleCard({
  vehicle,
  index = 0,
  loading = index < 3 ? "eager" : "lazy",
}: VehicleCardProps) {
  const name = `${vehicle.brand} ${vehicle.model}`.trim();
  const image = vehicle.images?.[0];
  const isOffer = hasActiveOffer(vehicle);
  const previousPrice = offerPreviousPrice(vehicle);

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
  const engineDisplacement = formatEngineDisplacement(
    vehicle.type,
    vehicle.engine_displacement,
    vehicle.is_electric,
  );
  const mileage = formatMileage(vehicle.mileage, vehicle.year);
  const specs = [
    { icon: Calendar, label: String(vehicle.year) },
    mileage && { icon: Gauge, label: mileage },
    engineDisplacement && { icon: Cog, label: engineDisplacement },
    vehicle.color && { icon: Palette, label: vehicle.color },
  ].filter(
    (spec): spec is { icon: LucideIcon; label: string } => Boolean(spec),
  );

  return (
    <Link
      to={`/estoque/${getVehicleSlug(vehicle)}`}
      className="group block h-full rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      style={index ? { animationDelay: `${index * 100}ms` } : undefined}
      aria-label={`Ver detalhes de ${name} ${vehicle.year}, ${
        mileage ? `${mileage}, ` : ""
      }${formatPriceShort(vehicle.price)}${
        previousPrice
          ? `, em oferta, de ${formatPriceShort(previousPrice)}`
          : isOffer
            ? ", em oferta"
            : ""
      }`}
    >
      {/* Borda do veículo em oferta na cor principal. O realce vem de `ring`,
          não de uma borda mais grossa: mudar a espessura deslocaria o conteúdo
          em 1px e desalinharia o card dos vizinhos na grade.
          O glow precisa do `!` para vencer a sombra (e a cor dela no hover)
          que o Card base já define. */}
      <Card
        className={`h-full flex flex-col overflow-hidden bg-card ${
          isOffer
            ? "border-primary ring-1 ring-primary/50 hover:border-primary !shadow-[0_0_20px_hsl(var(--primary)/0.35)] hover:!shadow-[0_0_28px_hsl(var(--primary)/0.5)]"
            : "border-border hover:border-primary/50"
        }`}
      >
        {/* Imagem */}
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          {image ? (
            <VehicleImage
              src={image}
              variant="card"
              alt={`${name} ${vehicle.year}`}
              loading={loading}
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

          {/* Selo de oferta. `max-w` + quebra: o texto é livre no cadastro e
              não pode atravessar a foto nem cobrir o ano à esquerda. */}
          {isOffer && (
            <span className="absolute top-3 right-3 max-w-[55%] rounded-full bg-primary px-2.5 py-1 text-center text-xs font-bold uppercase tracking-wide text-primary-foreground shadow-lg break-words">
              {offerBadgeText(vehicle)}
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
          <div className="mt-auto pt-4">
            <span className="block text-[11px] uppercase tracking-wide text-muted-foreground">
              {previousPrice ? "Preço de oferta" : "Preço"}
            </span>
            {previousPrice && (
              <span className="block text-xs md:text-sm text-muted-foreground line-through leading-tight">
                {formatPriceShort(previousPrice)}
              </span>
            )}
            <span
              className={`block text-lg md:text-xl xl:text-2xl font-bold leading-tight ${
                previousPrice ? "text-primary" : "text-foreground"
              }`}
            >
              {formatPriceShort(vehicle.price)}
            </span>

            {/* Afordância visual, não um <button> — o card inteiro já é o link.
                Largura cheia: não depende do espaço que sobra ao lado do preço,
                então o rodapé fica igual em qualquer largura de card. */}
            <span className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2.5 text-xs md:text-sm font-semibold text-primary-foreground transition-colors group-hover:bg-primary/90">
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
