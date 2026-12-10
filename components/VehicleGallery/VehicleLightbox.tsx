import React from "react";
import Lightbox from "yet-another-react-lightbox";
import Counter from "yet-another-react-lightbox/plugins/counter";
import Thumbnails from "yet-another-react-lightbox/plugins/thumbnails";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/counter.css";
import "yet-another-react-lightbox/plugins/thumbnails.css";

import {
  vehicleImageOriginal,
  vehicleImageUrl,
} from "../../utils/vehicleImages";
import type { VehicleLightboxProps } from "./types";

/** Quanto o original é maior que a versão `full`, para efeito de `srcSet`.
 *  Não precisa ser exato: serve só para o lightbox saber que existe uma fonte
 *  mais detalhada e trocar quando o zoom passar do que a `full` entrega. */
const ORIGINAL_SCALE_HINT = 4;

export function VehicleLightbox({
  images,
  isOpen,
  initialIndex,
  onClose,
  vehicleTitle = "Veículo",
  dimensions,
}: VehicleLightboxProps) {
  if (!images || images.length === 0) {
    return null;
  }

  const hasMultiple = images.length > 1;

  const slides = images.map((image, index) => {
    const alt = `${vehicleTitle} - Imagem ${index + 1}`;
    const full = vehicleImageUrl(image, "full");
    const original = vehicleImageOriginal(image);
    const size = dimensions?.[original];

    const slide = {
      src: full,
      alt,
      // A tira de baixo usa a versão de 480px: são 26 KB contra 274 KB da
      // versão exibida, e elas carregam todas de uma vez.
      thumbnail: vehicleImageUrl(image, "thumb"),
    };

    // Sem as dimensões o lightbox não tem como escolher entre as fontes, então
    // fica só na versão leve. Com elas, o original entra via srcSet e só é
    // baixado se a pessoa ampliar além do que a `full` cobre.
    if (!size) {
      return slide;
    }

    return {
      ...slide,
      srcSet: [
        { src: full, width: size.width, height: size.height },
        {
          src: original,
          width: size.width * ORIGINAL_SCALE_HINT,
          height: size.height * ORIGINAL_SCALE_HINT,
        },
      ],
    };
  });

  return (
    <Lightbox
      open={isOpen}
      close={onClose}
      index={initialIndex}
      slides={slides}
      plugins={hasMultiple ? [Zoom, Thumbnails, Counter] : [Zoom]}
      // Tooltip e leitor de tela em português; o padrão da biblioteca é inglês.
      labels={{
        Previous: "Foto anterior",
        Next: "Próxima foto",
        Close: "Fechar",
        "Zoom in": "Ampliar",
        "Zoom out": "Reduzir",
        "Show thumbnails": "Mostrar miniaturas",
        "Hide thumbnails": "Esconder miniaturas",
      }}
      zoom={{
        maxZoomPixelRatio: 3,
        zoomInMultiplier: 2,
        doubleTapDelay: 300,
        doubleClickDelay: 300,
        doubleClickMaxStops: 2,
        keyboardMoveDistance: 50,
        wheelZoomDistanceFactor: 100,
        pinchZoomDistanceFactor: 100,
        scrollToZoom: true,
      }}
      thumbnails={{
        position: "bottom",
        width: 96,
        height: 72,
        // A borda existe para marcar a foto atual; sem ela a tira vira um
        // amontoado em que ninguém acha onde está.
        border: 2,
        borderColor: "transparent",
        borderRadius: 8,
        padding: 0,
        gap: 10,
        imageFit: "cover",
        vignette: true,
        showToggle: true,
      }}
      counter={{ container: { style: { top: 0, left: 0 } } }}
      styles={{
        // Cor da marca na miniatura ativa e nos focos de teclado.
        root: {
          "--yarl__thumbnails_thumbnail_active_border_color":
            "hsl(var(--primary))",
          "--yarl__color_button": "rgba(255, 255, 255, .85)",
          "--yarl__color_button_active": "#fff",
        } as React.CSSProperties & Record<`--yarl__${string}`, string>,
      }}
      carousel={{
        finite: false,
        preload: 2,
      }}
      controller={{
        closeOnPullDown: true,
        closeOnBackdropClick: true,
      }}
    />
  );
}
