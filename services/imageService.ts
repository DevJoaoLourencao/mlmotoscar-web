import { supabase } from "./supabase";
import { cropImage, resizeImage } from "../utils/resizeImage";
import {
  SOCIAL_IMAGE,
  VEHICLE_IMAGE_VARIANTS,
  VehicleImageVariant,
  vehicleImageVariantPath,
} from "../utils/vehicleImages";

export const BUCKET_NAME = "vehicle-images"; // Nome do bucket que você criou
export const MAX_VEHICLE_IMAGE_SIZE_MB = 50;
const MAX_VEHICLE_IMAGE_SIZE_BYTES = MAX_VEHICLE_IMAGE_SIZE_MB * 1024 * 1024;

/**
 * Faz upload de uma imagem para o Supabase Storage
 * @param file Arquivo da imagem
 * @param vehicleId ID do veículo (opcional, para organizar por veículo)
 * @returns URL pública da imagem
 */
export async function uploadImage(
  file: File,
  vehicleId?: string
): Promise<string> {
  try {
    if (file.size > MAX_VEHICLE_IMAGE_SIZE_BYTES) {
      throw new Error(
        `Imagem muito grande (máximo ${MAX_VEHICLE_IMAGE_SIZE_MB}MB)`,
      );
    }

    // Gerar nome único para o arquivo
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 15);
    const fileExt = file.name.split(".").pop();
    const fileName = `${timestamp}-${randomString}.${fileExt}`;

    // Definir path do arquivo (organizado por veículo se fornecido)
    const filePath = vehicleId
      ? `${vehicleId}/${fileName}`
      : `temp/${fileName}`;

    // Upload do arquivo
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, file, {
        cacheControl: "31536000",
        upsert: false,
      });

    if (error) {
      throw new Error(`Erro ao fazer upload: ${error.message}`);
    }

    await uploadImageVariants(file, filePath);

    // Obter URL pública da imagem
    const {
      data: { publicUrl },
    } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);

    return publicUrl;
  } catch (error) {
    throw error;
  }
}

/**
 * Gera as versões reduzidas ao lado do original. O original fica guardado para
 * o zoom do lightbox, mas nenhuma tela o carrega de entrada.
 *
 * Falha aqui não derruba o upload: o original já subiu e as telas sabem cair
 * nele quando a variante não existe. O que se perde é só o ganho de peso, e o
 * mutirão de otimização recupera depois.
 */
export async function uploadImageVariants(
  file: Blob,
  originalPath: string,
): Promise<void> {
  const send = async (variant: VehicleImageVariant, blob: Blob) => {
    await supabase.storage
      .from(BUCKET_NAME)
      .upload(vehicleImageVariantPath(originalPath, variant), blob, {
        cacheControl: "31536000",
        contentType: "image/jpeg",
        upsert: true,
      });
  };

  const variants = Object.keys(
    VEHICLE_IMAGE_VARIANTS,
  ) as (keyof typeof VEHICLE_IMAGE_VARIANTS)[];

  for (const variant of variants) {
    const { longEdge, quality } = VEHICLE_IMAGE_VARIANTS[variant];
    try {
      const { blob } = await resizeImage(file, longEdge, quality);
      await send(variant, blob);
    } catch (error) {
      console.error(`Falha ao gerar a versão "${variant}":`, error);
    }
  }

  // A da prévia de link é recortada, não só reduzida: medida fixa e deitada.
  try {
    const { blob } = await cropImage(
      file,
      SOCIAL_IMAGE.width,
      SOCIAL_IMAGE.height,
      SOCIAL_IMAGE.quality,
    );
    await send(SOCIAL_IMAGE.suffix, blob);
  } catch (error) {
    console.error("Falha ao gerar a versão de compartilhamento:", error);
  }
}

/** Path dentro do bucket a partir da URL pública. */
export function storagePathFromUrl(imageUrl: string): string | null {
  const marker = `/storage/v1/object/public/${BUCKET_NAME}/`;
  const index = imageUrl.indexOf(marker);
  if (index === -1) return null;
  return decodeURIComponent(imageUrl.slice(index + marker.length));
}

/**
 * Faz upload de múltiplas imagens
 * @param files Array de arquivos
 * @param vehicleId ID do veículo (opcional)
 * @param onProgress Callback de progresso (opcional)
 * @returns Array de URLs públicas
 */
export async function uploadMultipleImages(
  files: File[],
  vehicleId?: string,
  onProgress?: (current: number, total: number) => void
): Promise<string[]> {
  const urls: string[] = [];

  try {
    for (let i = 0; i < files.length; i++) {
      const url = await uploadImage(files[i], vehicleId);
      urls.push(url);

      if (onProgress) {
        onProgress(i + 1, files.length);
      }
    }

    return urls;
  } catch (error) {
    await deleteMultipleImages(urls);
    throw error;
  }
}

/**
 * Deleta uma imagem do Supabase Storage
 * @param imageUrl URL pública da imagem
 */
export async function deleteImage(imageUrl: string): Promise<void> {
  try {
    // Extrair o path da imagem da URL
    const url = new URL(imageUrl);
    const pathParts = url.pathname.split(
      `/storage/v1/object/public/${BUCKET_NAME}/`
    );

    if (pathParts.length < 2) {
      return;
    }

    const filePath = pathParts[1];

    // As versões reduzidas moram ao lado do original e saem junto, senão
    // viram lixo permanente no bucket.
    const variants = [
      ...(Object.keys(VEHICLE_IMAGE_VARIANTS) as VehicleImageVariant[]),
      SOCIAL_IMAGE.suffix,
    ];
    const paths = [
      filePath,
      ...variants.map((variant) => vehicleImageVariantPath(filePath, variant)),
    ];

    const { error } = await supabase.storage.from(BUCKET_NAME).remove(paths);

    if (error) {
      throw new Error(`Erro ao deletar imagem: ${error.message}`);
    }
  } catch {
    // Não lançar erro para não bloquear a exclusão do veículo
  }
}

/**
 * Deleta múltiplas imagens
 * @param imageUrls Array de URLs públicas
 */
export async function deleteMultipleImages(imageUrls: string[]): Promise<void> {
  const deletePromises = imageUrls.map((url) => deleteImage(url));
  await Promise.allSettled(deletePromises);
}

/**
 * Valida se um arquivo é uma imagem válida
 * @param file Arquivo a ser validado
 * @returns true se válido, false caso contrário
 */
export function validateImageFile(file: File): {
  valid: boolean;
  error?: string;
} {
  // Validar tipo
  if (!file.type.startsWith("image/")) {
    return { valid: false, error: "Arquivo deve ser uma imagem" };
  }

  if (file.size > MAX_VEHICLE_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: `Imagem muito grande (máximo ${MAX_VEHICLE_IMAGE_SIZE_MB}MB)`,
    };
  }

  // Validar formatos aceitos
  const acceptedFormats = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
  ];
  if (!acceptedFormats.includes(file.type)) {
    return {
      valid: false,
      error: "Formato não suportado (use JPG, PNG ou WEBP)",
    };
  }

  return { valid: true };
}
