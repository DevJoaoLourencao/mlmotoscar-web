import { useCallback, useState } from "react";

import { vehicleImageOriginal } from "../../utils/vehicleImages";
import { VehicleCarousel } from "./VehicleCarousel";
import { VehicleLightbox } from "./VehicleLightbox";
import type { ImageDimensions, VehicleGalleryProps } from "./types";

export function VehicleGallery({
  images,
  vehicleTitle,
  showThumbnails = true,
  showPagination = false,
}: VehicleGalleryProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  // Medidas vindas do carrossel: é o que permite ao lightbox saber quando
  // vale a pena trocar pela foto original no zoom.
  const [dimensions, setDimensions] = useState<Record<string, ImageDimensions>>(
    {},
  );

  const handleImageClick = (index: number) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  const handleImageMeasured = useCallback(
    (image: string, size: ImageDimensions) => {
      const key = vehicleImageOriginal(image);
      setDimensions((current) =>
        current[key] ? current : { ...current, [key]: size },
      );
    },
    [],
  );

  const handleCloseLightbox = () => {
    setLightboxOpen(false);
  };

  return (
    <>
      <VehicleCarousel
        images={images}
        onImageClick={handleImageClick}
        onImageMeasured={handleImageMeasured}
        vehicleTitle={vehicleTitle}
        showThumbnails={showThumbnails}
        showPagination={showPagination}
      />
      <VehicleLightbox
        images={images}
        isOpen={lightboxOpen}
        initialIndex={lightboxIndex}
        onClose={handleCloseLightbox}
        vehicleTitle={vehicleTitle}
        dimensions={dimensions}
      />
    </>
  );
}
