export interface VehicleGalleryProps {
  images: string[];
  vehicleTitle?: string;
  showThumbnails?: boolean;
  showPagination?: boolean;
}

/** Dimensões reais da versão exibida, medidas quando a foto carrega. */
export interface ImageDimensions {
  width: number;
  height: number;
}

export interface VehicleCarouselProps {
  images: string[];
  onImageClick: (index: number) => void;
  /** Avisa as dimensões da versão `full` assim que o navegador a decodifica. */
  onImageMeasured?: (image: string, dimensions: ImageDimensions) => void;
  vehicleTitle?: string;
  showThumbnails?: boolean;
  showPagination?: boolean;
}

export interface VehicleLightboxProps {
  images: string[];
  isOpen: boolean;
  initialIndex: number;
  onClose: () => void;
  vehicleTitle?: string;
  /** Dimensões conhecidas, por URL de original. */
  dimensions?: Record<string, ImageDimensions>;
}
