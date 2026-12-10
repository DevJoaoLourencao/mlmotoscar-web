import { supabase } from "./supabase";
import {
  BUCKET_NAME,
  uploadImageVariants,
  storagePathFromUrl,
} from "./imageService";
import { getSettings } from "./settingsService";
import { getVehicles } from "./vehicleService";
import {
  VehicleImageVariant,
  vehicleImageOriginal,
  vehicleImageUrl,
} from "../utils/vehicleImages";

/**
 * Mutirão de otimização do acervo.
 *
 * As fotos cadastradas antes do redimensionamento automático só têm o arquivo
 * original no Storage. Aqui a gente percorre o estoque, descobre quais ainda
 * não têm as versões reduzidas e gera — sem tocar no original, que continua
 * guardado para o zoom do lightbox.
 *
 * Roda no navegador do painel de propósito: reaproveita o mesmo
 * redimensionamento do upload e não precisa da chave de service role.
 */

export type OptimizeProgress = {
  done: number;
  total: number;
  failed: number;
};

/**
 * Testa se a foto já tem todas as versões.
 *
 * Confere a `full` e a `social`: quem passou pelo mutirão antes da versão de
 * compartilhamento existir tem a primeira mas não a segunda, e precisa entrar
 * na fila de novo.
 */
async function hasVariants(imageUrl: string): Promise<boolean> {
  const exists = async (variant: VehicleImageVariant) => {
    try {
      const response = await fetch(vehicleImageUrl(imageUrl, variant), {
        method: "HEAD",
      });
      return response.ok;
    } catch {
      return false;
    }
  };

  const checks = await Promise.all([exists("full"), exists("social")]);
  return checks.every(Boolean);
}

/** URLs de original (sem repetir) de todos os veículos cadastrados. */
async function allVehicleImages(): Promise<string[]> {
  const vehicles = await getVehicles();
  const urls = vehicles.flatMap((vehicle) => vehicle.images || []);
  return [...new Set(urls.map(vehicleImageOriginal))].filter(Boolean);
}

/**
 * Tudo que está em uso no bucket, não só as fotos de veículo.
 *
 * O logo e o favicon moram no mesmo bucket, numa pasta `settings/`. Olhar só
 * para `vehicles.images` fazia a faxina classificar a identidade visual do
 * site como lixo.
 */
async function allReferencedImages(): Promise<string[]> {
  const [vehicleImages, settings] = await Promise.all([
    allVehicleImages(),
    getSettings(),
  ]);

  const fromSettings = [
    settings.logoLight,
    settings.logoDark,
    settings.favicon,
  ].filter((url): url is string => Boolean(url));

  return [...new Set([...vehicleImages, ...fromSettings.map(vehicleImageOriginal)])];
}

/** Lista as fotos que ainda não têm versão reduzida. */
export async function findPendingImages(): Promise<string[]> {
  const images = await allVehicleImages();
  const checks = await Promise.all(
    images.map(async (url) => ({ url, ok: await hasVariants(url) })),
  );
  return checks.filter((check) => !check.ok).map((check) => check.url);
}

/** Gera as versões reduzidas de uma foto já hospedada. */
async function optimizeImage(imageUrl: string): Promise<void> {
  const path = storagePathFromUrl(imageUrl);
  if (!path) throw new Error(`URL fora do bucket esperado: ${imageUrl}`);

  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error(`Não foi possível baixar a foto (${response.status})`);
  }

  await uploadImageVariants(await response.blob(), path);

  // uploadImageVariants engole falhas individuais para não derrubar um
  // upload; aqui a gente quer saber, senão o mutirão mente que deu certo.
  if (!(await hasVariants(imageUrl))) {
    throw new Error("As versões reduzidas não ficaram disponíveis");
  }
}

/**
 * Processa a fila uma foto por vez — são arquivos de vários MB e o navegador
 * precisa decodificar cada um; em paralelo trava a aba.
 */
export async function optimizePendingImages(
  images: string[],
  onProgress?: (progress: OptimizeProgress) => void,
): Promise<OptimizeProgress> {
  const progress: OptimizeProgress = {
    done: 0,
    total: images.length,
    failed: 0,
  };

  for (const image of images) {
    try {
      await optimizeImage(image);
    } catch (error) {
      progress.failed += 1;
      console.error(`Falha ao otimizar ${image}:`, error);
    }
    progress.done += 1;
    onProgress?.({ ...progress });
  }

  return progress;
}


/**
 * Faxina das fotos que ninguém referencia.
 *
 * O upload acontece antes de o veículo ter ID, então as fotos nascem em
 * `temp/` e ficam lá. Quando um cadastro é abandonado ou um veículo é
 * excluído por fora, os arquivos continuam ocupando o Storage para sempre —
 * mais da metade do bucket já era isso.
 */

export type OrphanSummary = {
  files: string[];
  bytes: number;
};

/**
 * Carência antes de considerar um arquivo abandonado.
 *
 * As fotos sobem enquanto o formulário do veículo está aberto, antes de
 * salvar. Uma foto enviada agora quase sempre pertence a um cadastro em
 * andamento — sem essa carência, rodar a faxina no meio do trabalho apagaria
 * as fotos que acabaram de ser enviadas.
 */
const ORPHAN_GRACE_HOURS = 48;

/** Lista tudo que está no bucket, página por página. */
async function listAllObjects(prefix = ""): Promise<
  { path: string; bytes: number; createdAt: number }[]
> {
  const found: { path: string; bytes: number; createdAt: number }[] = [];
  const pageSize = 100;

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .list(prefix, { limit: pageSize, offset });

    if (error) throw new Error(error.message);
    if (!data?.length) break;

    for (const item of data) {
      const path = prefix ? `${prefix}/${item.name}` : item.name;
      // Sem `id` é pasta, e pasta precisa ser aberta.
      if (!item.id) {
        found.push(...(await listAllObjects(path)));
      } else {
        found.push({
          path,
          bytes: Number(item.metadata?.size) || 0,
          createdAt: new Date(item.created_at ?? 0).getTime(),
        });
      }
    }

    if (data.length < pageSize) break;
  }

  return found;
}

/** Arquivos que nada no sistema referencia e já passaram da carência. */
export async function findOrphanImages(): Promise<OrphanSummary> {
  const [objects, images] = await Promise.all([
    listAllObjects(),
    allReferencedImages(),
  ]);

  // Guarda só o path do original: a variante é o mesmo nome com sufixo, então
  // ela vive ou morre junto com ele.
  const used = new Set(
    images.map(storagePathFromUrl).filter(Boolean) as string[],
  );

  const cutoff = Date.now() - ORPHAN_GRACE_HOURS * 60 * 60 * 1000;

  // `vehicleImageOriginal` conhece todos os sufixos — repetir a expressão aqui
  // já fez a `social` passar por órfã na primeira versão.
  const orphans = objects.filter(
    (object) =>
      !used.has(vehicleImageOriginal(object.path)) &&
      object.createdAt < cutoff,
  );

  return {
    files: orphans.map((o) => o.path),
    bytes: orphans.reduce((total, o) => total + o.bytes, 0),
  };
}

/** Apaga as órfãs. Em lotes, porque a API tem limite por chamada. */
export async function deleteOrphanImages(
  files: string[],
  onProgress?: (done: number, total: number) => void,
): Promise<number> {
  const batchSize = 50;
  let removed = 0;

  for (let i = 0; i < files.length; i += batchSize) {
    const batch = files.slice(i, i + batchSize);
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .remove(batch);

    if (error) throw new Error(error.message);
    removed += data?.length ?? 0;
    onProgress?.(Math.min(i + batchSize, files.length), files.length);
  }

  return removed;
}
