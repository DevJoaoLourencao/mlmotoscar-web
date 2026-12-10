import React, { useEffect, useState } from "react";
import {
  VehicleImageVariant,
  vehicleImageOriginal,
  vehicleImageUrl,
} from "../utils/vehicleImages";

type VehicleImageProps = Omit<
  React.ImgHTMLAttributes<HTMLImageElement>,
  "src"
> & {
  /** URL do original, como está guardado em `vehicles.images`. */
  src: string;
  variant: VehicleImageVariant;
};

/**
 * <img> que aponta para a versão reduzida da foto.
 *
 * Foto cadastrada antes do redimensionamento automático não tem as variantes
 * geradas, então o `onError` cai no original: fica pesado, mas aparece. O
 * mutirão de otimização do painel existe para zerar esses casos.
 */
export function VehicleImage({ src, variant, ...props }: VehicleImageProps) {
  const [source, setSource] = useState(() => vehicleImageUrl(src, variant));

  useEffect(() => {
    setSource(vehicleImageUrl(src, variant));
  }, [src, variant]);

  return (
    <img
      {...props}
      src={source}
      decoding="async"
      onError={(event) => {
        const original = vehicleImageOriginal(src);
        if (source !== original) {
          setSource(original);
          return;
        }
        props.onError?.(event);
      }}
    />
  );
}
