import { AppSettings } from "../types";
import { supabase } from "./supabase";

const DEFAULT_SETTINGS: AppSettings = {
  storeName: "ML Motos Car",
  logoLight: undefined,
  logoDark: undefined,
  favicon: undefined,
  primaryColor: "#ff0000",
  secondaryColor: "#1f2937",
  whatsappColor: "#25D366",
  navbarColor: "",
  sidebarColor: "",
  phonePrimary: "(14) 99156-9560",
  phonePrimaryName: "João Lourenção",
  phoneSecondary: "(14) 99703-6375",
  phoneSecondaryName: "Wagner Lourenção",
  emailContact: "vendas@mlmotoscar.com.br",
  address: "Av. Brasil, 1500 - Jardins, São Paulo - SP",
  city: "",
  state: "",
  openingHoursWeekdays: "Seg - Sex: 09h às 18h",
  openingHoursWeekend: "Sáb: 09h às 13h",
  socialInstagram: "https://instagram.com",
  socialFacebook: "https://facebook.com",
  googleMapsUrl: "",
  googleReviewsUrl: "",
  googleWriteReviewUrl: "",
  sellerName: "",
  sellerRg: "",
  sellerCpf: "",
  sellerAddress: "",
  sellerCity: "",
  sellerState: "",
  sellerCep: "",
  sellerPhone: "",
  baseUrl: "https://mlmotoscar-web.vercel.app",
  defaultTheme: "dark",
};

// Função auxiliar para converter snake_case para camelCase
const snakeToCamel = (str: string): string => {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
};

// Função auxiliar para converter camelCase para snake_case
const camelToSnake = (str: string): string => {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
};

// Mapear objeto de snake_case para camelCase
const mapDbToApp = (dbData: any): AppSettings => {
  const mapped: any = {};
  Object.keys(dbData).forEach((key) => {
    if (key !== "id" && key !== "updated_at") {
      const camelKey = snakeToCamel(key);
      mapped[camelKey] = dbData[key];
    }
  });
  return { ...DEFAULT_SETTINGS, ...mapped };
};

// Mapear objeto de camelCase para snake_case
const mapAppToDb = (appData: AppSettings): any => {
  const mapped: any = {};
  Object.keys(appData).forEach((key) => {
    const snakeKey = camelToSnake(key);
    mapped[snakeKey] = appData[key as keyof AppSettings];
  });
  return mapped;
};

/**
 * Colunas de `settings` liberadas para visitantes (role `anon`).
 *
 * Os dados do vendedor (`seller_*`: CPF, RG, endereço) só podem ser lidos por
 * usuários autenticados — o banco nega `select("*")` para visitantes. Esta
 * lista precisa bater com o GRANT de colunas em `supabase-schema.sql`.
 */
const SETTINGS_PUBLIC_COLUMNS =
  "id, store_name, logo_light, logo_dark, favicon, primary_color, secondary_color, whatsapp_color, navbar_color, sidebar_color, phone_primary, phone_primary_name, phone_secondary, phone_secondary_name, email_contact, address, city, state, opening_hours_weekdays, opening_hours_weekend, google_maps_url, google_reviews_url, google_write_review_url, social_instagram, social_facebook, default_theme, updated_at";

export const getSettings = async (): Promise<AppSettings> => {
  try {
    // Admin logado lê tudo (inclusive dados do vendedor); visitante só o público.
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const columns = session ? "*" : SETTINGS_PUBLIC_COLUMNS;

    const { data, error } = await supabase
      .from("settings")
      .select(columns)
      .eq("id", "main")
      .single();

    if (error) {
      // Se não existir configuração, retorna as padrões
      if (error.code === "PGRST116") {
        return DEFAULT_SETTINGS;
      }
      console.error("Erro ao buscar configurações:", error);
      return DEFAULT_SETTINGS;
    }

    return mapDbToApp(data);
  } catch (error) {
    console.error("Erro ao buscar configurações:", error);
    return DEFAULT_SETTINGS;
  }
};

export const saveSettings = async (settings: AppSettings): Promise<void> => {
  try {
    const dbData = mapAppToDb(settings);
    const { error } = await supabase
      .from("settings")
      .upsert({ id: "main", ...dbData }, { onConflict: "id" });

    if (error) {
      console.error("Erro ao salvar configurações:", error);
      throw error;
    }
  } catch (error) {
    console.error("Erro ao salvar configurações:", error);
    throw error;
  }
};
