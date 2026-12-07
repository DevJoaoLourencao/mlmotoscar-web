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
