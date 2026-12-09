import { Vehicle } from "../types";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Normaliza texto para uso em URL: minúsculo, sem acentos, só letras/números/hífen */
const slugify = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Gera um slug amigável para a URL (ex: "31a1-yamaha-mt-03-2020") */
export const getVehicleSlug = (vehicle: Vehicle): string => {
  const shortId = vehicle.id.slice(0, 4);
  const name = slugify(`${vehicle.brand} ${vehicle.model} ${vehicle.year}`);
  return `${shortId}-${name}`;
};

/** Extrai o prefixo do id (4 primeiros caracteres) a partir de um slug ou id completo */
export const getIdPrefixFromParam = (param: string): string => {
  if (UUID_REGEX.test(param)) return param.slice(0, 4);
  return param.split("-")[0];
};

export const isFullUuid = (param: string): boolean => UUID_REGEX.test(param);

/** URL base padrão, usada quando as configurações ainda não carregaram. */
export const DEFAULT_BASE_URL = "https://mlmotoscar-web.vercel.app";

/**
 * Monta o link público do veículo a partir da URL base configurada no painel.
 * Tolera o que a pessoa digitar no campo: espaços, barra no fim e ausência de
 * protocolo — sem isso sai "https://site.com//estoque/..." ou um link relativo.
 */
export const buildVehicleUrl = (
  vehicle: Vehicle,
  baseUrl?: string | null,
): string => {
  const raw = (baseUrl || "").trim() || DEFAULT_BASE_URL;
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  const base = withProtocol.replace(/\/+$/, "");
  return `${base}/estoque/${getVehicleSlug(vehicle)}`;
};
