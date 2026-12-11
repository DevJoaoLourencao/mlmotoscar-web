import { Loader2, Upload, X } from "lucide-react";
import React, { useRef, useState } from "react";
import {
  deleteImage,
  MAX_VEHICLE_IMAGE_SIZE_MB,
  uploadMultipleImages,
  validateImageFile,
} from "../services/imageService";
import { VehicleImage } from "./VehicleImage";

interface ImageUploadProps {
  images: string[];
  onChange: (images: string[]) => void;
  onBusyChange?: (busy: boolean) => void;
  disabled?: boolean;
  maxImages?: number;
  vehicleId?: string;
}

export default function ImageUpload({
  images,
  onChange,
  onBusyChange,
  disabled = false,
  maxImages = 10,
  vehicleId,
}: ImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const busyRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removingImageIndex, setRemovingImageIndex] = useState<number | null>(
    null,
  );
  const [uploadProgress, setUploadProgress] = useState({
    current: 0,
    total: 0,
  });
  const [error, setError] = useState<string | null>(null);

  // Upload real para Supabase
  const handleBatchFiles = async (files: File[]) => {
    if (disabled || busyRef.current) return;
    setError(null);
    const remainingSlots = maxImages - images.length;
    if (remainingSlots <= 0) {
      setError(`O limite de ${maxImages} imagens já foi atingido.`);
      return;
    }

    const filesToUpload = files.slice(0, remainingSlots);
    if (filesToUpload.length === 0) return;

    // Validar todos os arquivos
    const validationResults = filesToUpload.map((file) =>
      validateImageFile(file)
    );
    const invalidFile = validationResults.find((r) => !r.valid);

    if (invalidFile) {
      setError(invalidFile.error || "Arquivo inválido");
      return;
    }

    try {
      busyRef.current = true;
      onBusyChange?.(true);
      setUploading(true);
      setUploadProgress({ current: 0, total: filesToUpload.length });

      const urls = await uploadMultipleImages(
        filesToUpload,
        vehicleId,
        (current, total) => {
          setUploadProgress({ current, total });
        }
      );

      onChange([...images, ...urls]);

      // Limpar input file
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao fazer upload das imagens. Tente novamente.",
      );
    } finally {
      setUploading(false);
      setUploadProgress({ current: 0, total: 0 });
      busyRef.current = false;
      onBusyChange?.(false);
    }
  };

  const removeImage = async (index: number) => {
    if (busyRef.current) return;
    const imageToRemove = images[index];

    setError(null);
    busyRef.current = true;
    setRemovingImageIndex(index);
    onBusyChange?.(true);
    try {
      if (imageToRemove.includes("supabase.co/storage")) {
        await deleteImage(imageToRemove);
      }

      const newImages = [...images];
      newImages.splice(index, 1);
      onChange(newImages);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao remover a imagem. Tente novamente.",
      );
    } finally {
      setRemovingImageIndex(null);
      busyRef.current = false;
      onBusyChange?.(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (disabled || busyRef.current) return;
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    if (disabled || busyRef.current) return;
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (!disabled && !busyRef.current && e.dataTransfer.files) {
      handleBatchFiles(Array.from(e.dataTransfer.files));
    }
  };

  const dropzoneStateClass = uploading
    ? "border-primary bg-primary/10 cursor-wait"
    : disabled
      ? "border-border bg-muted/20 cursor-not-allowed opacity-60"
      : isDragging
        ? "border-primary bg-primary/10 cursor-pointer"
        : "border-border hover:border-primary/50 bg-muted/20 cursor-pointer";

  return (
    <div className="space-y-4">
      {/* Erro de upload */}
      {error && (
        <div className="p-3 rounded-md bg-red-500/10 dark:bg-red-500/20 border border-red-500/30 dark:border-red-500/40">
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        </div>
      )}

      {/* Dropzone */}
      <div
        className={`border-2 border-dashed rounded-lg p-8 flex flex-col items-center justify-center transition-colors ${dropzoneStateClass}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() =>
          !disabled && !busyRef.current && fileInputRef.current?.click()
        }
      >
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          multiple
          accept="image/jpeg,image/jpg,image/png,image/webp"
          onChange={(e) => {
            if (e.target.files) handleBatchFiles(Array.from(e.target.files));
          }}
          disabled={disabled || uploading || removingImageIndex !== null}
        />

        {uploading ? (
          <>
            <Loader2 className="h-10 w-10 mb-4 text-primary animate-spin" />
            <p className="text-sm font-medium text-foreground">
              Fazendo upload... {uploadProgress.current}/{uploadProgress.total}
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              Aguarde, não feche esta página
            </p>
          </>
        ) : (
          <>
            <Upload
              className={`h-10 w-10 mb-4 ${
                isDragging ? "text-primary" : "text-muted-foreground"
              }`}
            />
            <p className="text-sm font-medium text-foreground">
              Clique para fazer upload ou arraste e solte
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              PNG, JPG ou WEBP (Max {maxImages} imagens,{" "}
              {MAX_VEHICLE_IMAGE_SIZE_MB}MB cada)
            </p>
          </>
        )}
      </div>

      {/* Preview Grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {images.map((img, index) => (
            <div
              key={index}
              className="relative aspect-square group rounded-lg overflow-hidden border border-border"
            >
              <VehicleImage
                src={img}
                variant="thumb"
                alt={`Preview ${index}`}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => removeImage(index)}
                disabled={disabled || uploading || removingImageIndex !== null}
                className="absolute top-2 right-2 p-1.5 bg-red-600 hover:bg-red-700 text-white rounded-full shadow-lg hover:shadow-xl opacity-70 group-hover:opacity-100 transition-all hover:scale-110"
                title={
                  removingImageIndex === index
                    ? "Removendo imagem..."
                    : "Remover imagem (será excluída do storage)"
                }
              >
                {removingImageIndex === index ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <X className="h-4 w-4" />
                )}
              </button>
              {index === 0 && (
                <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-[10px] text-center py-1">
                  Capa Principal
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
