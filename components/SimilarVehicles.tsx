import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { SECTION_TITLE } from "../constants/typography";
import { getAvailableVehiclesByType } from "../services/vehicleService";
import { Vehicle } from "../types";
import { rankSimilarVehicles } from "../utils/similarVehicles";
import VehicleCard from "./VehicleCard";

interface SimilarVehiclesProps {
  vehicle: Vehicle;
}

const ARROW_CLASS =
  "flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:border-primary hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-40";

export function SimilarVehicles({ vehicle }: SimilarVehiclesProps) {
  const [similar, setSimilar] = useState<Vehicle[]>([]);
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);
  const trackRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    let cancelled = false;
    setSimilar([]);

    getAvailableVehiclesByType(vehicle.type)
      .then((candidates) => {
        if (!cancelled) setSimilar(rankSimilarVehicles(vehicle, candidates));
      })
      // A seção é um complemento: se a busca falhar ela só não aparece, sem
      // atrapalhar a página do veículo.
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [vehicle]);

  const updateArrows = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    // Folga de 1px: com zoom o scrollLeft vem fracionado e nunca bate exato.
    setCanGoBack(track.scrollLeft > 1);
    setCanGoForward(
      track.scrollLeft + track.clientWidth < track.scrollWidth - 1,
    );
  }, []);

  useEffect(() => {
    updateArrows();
    window.addEventListener("resize", updateArrows);
    return () => window.removeEventListener("resize", updateArrows);
  }, [similar, updateArrows]);

  if (similar.length === 0) return null;

  const scrollByPage = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    track.scrollBy({
      left: direction * track.clientWidth,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return (
    <section
      aria-labelledby="similar-vehicles-title"
      className="max-w-7xl mx-auto mt-12 md:mt-16"
    >
      <div className="mb-4 md:mb-6 flex items-center justify-between gap-4">
        <h2
          id="similar-vehicles-title"
          className={`${SECTION_TITLE} text-foreground`}
        >
          Você também pode gostar
        </h2>
        {(canGoBack || canGoForward) && (
          <div className="hidden md:flex gap-2">
            <button
              type="button"
              aria-label="Ver veículos anteriores"
              className={ARROW_CLASS}
              disabled={!canGoBack}
              onClick={() => scrollByPage(-1)}
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Ver próximos veículos"
              className={ARROW_CLASS}
              disabled={!canGoForward}
              onClick={() => scrollByPage(1)}
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* O respiro (com margem negativa igual) evita que o overflow corte a
          sombra, o glow da oferta, o anel de foco e o card que sobe no hover. */}
      <ul
        ref={trackRef}
        onScroll={updateArrows}
        className="-mx-4 -my-6 flex snap-x snap-mandatory scroll-px-4 gap-4 md:gap-6 overflow-x-auto px-4 py-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {similar.map((item) => (
          <li
            key={item.id}
            className="w-[80%] shrink-0 snap-start sm:w-[calc((100%-1rem)/2)] md:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-4.5rem)/4)]"
          >
            <VehicleCard vehicle={item} loading="lazy" />
          </li>
        ))}
      </ul>

      <div className="mt-6 flex justify-center">
        <Link
          to="/estoque"
          className="flex items-center py-2 text-sm md:text-base font-medium text-primary hover:underline"
        >
          Ver todo o estoque
          <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
