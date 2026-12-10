/**
 * Redimensionamento no navegador, usado no upload e no mutirão de otimização
 * do acervo antigo. Sai sempre JPEG: é o que comprime melhor foto e evita que
 * um PNG de câmera continue pesando megabytes depois de reduzido.
 */

type Decoded = { width: number; height: number; draw: CanvasImageSource };

/**
 * `imageOrientation: "from-image"` é obrigatório: foto de celular costuma vir
 * com a rotação na EXIF em vez de nos pixels, e sem isso a imagem salva
 * deitada. Navegador antigo cai no <img>, que aplica a EXIF por conta própria.
 */
async function decode(blob: Blob): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(blob, {
        imageOrientation: "from-image",
      });
      return { width: bitmap.width, height: bitmap.height, draw: bitmap };
    } catch {
      // cai no caminho do <img>
    }
  }

  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = "sync";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Não foi possível ler a imagem"));
      img.src = url;
    });
    return { width: img.naturalWidth, height: img.naturalHeight, draw: img };
  } finally {
    // O objectURL só pode sair depois do draw; quem chama usa o retorno na
    // sequência, então revogamos no próximo tick.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

export type ResizedImage = {
  blob: Blob;
  width: number;
  height: number;
};

/**
 * Reduz a imagem para que o maior lado caiba em `longEdge`. Imagem menor que
 * isso é reencodada mesmo assim — PNG de 4 MB vira JPEG de 200 KB.
 */
export async function resizeImage(
  file: Blob,
  longEdge: number,
  quality: number,
): Promise<ResizedImage> {
  const source = await decode(file);
  const scale = Math.min(1, longEdge / Math.max(source.width, source.height));
  const width = Math.max(1, Math.round(source.width * scale));
  const height = Math.max(1, Math.round(source.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponível neste navegador");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source.draw, 0, 0, width, height);

  if ("close" in source.draw && typeof source.draw.close === "function") {
    source.draw.close();
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", quality),
  );
  if (!blob) throw new Error("Falha ao gerar a imagem redimensionada");

  return { blob, width, height };
}

/**
 * Recorta pelo centro até preencher exatamente `width` x `height`.
 *
 * É o que a prévia de link precisa: medida fixa e deitada. Foto de veículo
 * costuma ser em pé, então sobra em cima e embaixo — o centro é onde o carro
 * está na prática.
 */
export async function cropImage(
  file: Blob,
  width: number,
  height: number,
  quality: number,
): Promise<ResizedImage> {
  const source = await decode(file);

  // Escala pelo lado que "falta" para cobrir o quadro inteiro.
  const scale = Math.max(width / source.width, height / source.height);
  const drawWidth = source.width * scale;
  const drawHeight = source.height * scale;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponível neste navegador");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    source.draw,
    (width - drawWidth) / 2,
    (height - drawHeight) / 2,
    drawWidth,
    drawHeight,
  );

  if ("close" in source.draw && typeof source.draw.close === "function") {
    source.draw.close();
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", quality),
  );
  if (!blob) throw new Error("Falha ao gerar a imagem de compartilhamento");

  return { blob, width, height };
}
