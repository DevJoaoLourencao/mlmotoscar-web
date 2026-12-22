export interface Brand {
  id: string;
  created_at: string;
  name: string;
  type: "carro" | "moto";
  active: boolean;
  order_index: number;
}

export interface Model {
  id: string;
  created_at: string;
  brand_id: string;
  name: string;
  type: "carro" | "moto";
  active: boolean;
  order_index: number;
}

export interface Vehicle {
  id: string;
  created_at: string;
  title: string;
  type: "carro" | "moto";
  brand_id?: string; // ID da marca (opcional para compatibilidade)
  model_id?: string; // ID do modelo (opcional para compatibilidade)
  brand: string; // Marca/Fabricante (ex: Chevrolet, Honda)
  model: string; // Modelo (ex: Onix, Civic)
  price: number;
  year: number;
  mileage: number;
  engine_displacement?: number | null;
  /** Elétrico: sem cilindrada e, em geral, sem placa. */
  is_electric?: boolean;
  color?: string; // Cor do veículo
  description: string;
  images: string[]; // Changed from single image_url to array
  plate_end?: string;
  purchase_price?: number; // Custo de aquisição (uso interno)
  status?: "available" | "sold" | "reserved";
  /**
   * Oferta: `price` continua sendo o valor que o cliente paga. O valor antigo
   * mora em `offer_previous_price` e só serve para ser riscado na vitrine, de
   * modo que financiamento, anúncios, JSON-LD e venda seguem lendo `price`.
   */
  offer_active?: boolean;
  /** Valor "de" riscado no card. Só faz sentido com `offer_active`. */
  offer_previous_price?: number | null;
  /** Texto do selo de oferta. Vazio cai no padrão "OFERTA". */
  offer_badge_text?: string | null;
}

export interface AppSettings {
  storeName: string;
  logoLight?: string; // URL da logo para tema claro
  logoDark?: string; // URL da logo para tema escuro
  favicon?: string; // URL do favicon
  primaryColor: string; // Hex
  secondaryColor: string; // Hex (used for secondary buttons/accents)
  whatsappColor?: string; // Hex for WhatsApp buttons
  navbarColor?: string; // Hex for Navbar background
  sidebarColor?: string; // Hex for Admin Sidebar background
  phonePrimary: string;
  phonePrimaryName: string;
  phoneSecondary: string;
  phoneSecondaryName: string;
  emailContact: string;
  address: string;
  city?: string;
  state?: string;
  openingHoursWeekdays: string; // New: Horário de semana
  openingHoursWeekend: string; // New: Horário de fim de semana
  googleMapsUrl?: string;
  googleReviewsUrl?: string;
  googleWriteReviewUrl?: string;
  sellerName?: string;
  sellerRg?: string;
  sellerCpf?: string;
  sellerAddress?: string;
  sellerCity?: string;
  sellerState?: string;
  sellerCep?: string;
  sellerPhone?: string;
  socialInstagram?: string;
  socialFacebook?: string;
  /** Domínio usado para montar os links públicos compartilhados pelo painel. */
  baseUrl?: string;
  defaultTheme: "dark" | "light";
}

export interface Customer {
  id: string;
  name: string;
  email?: string;
  phone: string;
  cpf?: string;
  birth_date?: string;
  description?: string;
  created_at: string;
}

export type PaymentMethodType =
  | "cash"
  | "financing"
  | "trade_in"
  | "promissory";

export interface PaymentDetails {
  method: PaymentMethodType;
  total_value: number;
  // For Financing
  down_payment?: number;
  financed_amount?: number;
  bank_name?: string;
  // For Trade-in
  trade_in_vehicle?: string;
  trade_in_value?: number;
  // For Promissory
  entry_value?: number; // Promissory down payment
  installment_count?: number;
  installment_value?: number;
}

export interface Sale {
  id: string;
  created_at: string;
  vehicle_id: string;
  vehicle_title: string;
  customer_id?: string | null; // Opcional - pode ser null para vendas sem cliente
  customer_name?: string | null; // Opcional - pode ser null para vendas sem cliente
  payment: PaymentDetails;
  status: "pending" | "completed" | "canceled";
  notes?: string;
}

export interface Review {
  id: string;
  name: string;
  rating: number; // 1-5
  text: string;
  active: boolean;
  created_at: string;
}

export type LeadChannel = "whatsapp" | "instagram" | "messenger" | "lead_ad";

export type LeadStatus = "new" | "in_progress" | "proposal" | "won" | "lost";

export interface Lead {
  id: string;
  created_at: string;
  updated_at: string;
  channel: LeadChannel;
  external_id: string;
  name?: string | null;
  phone?: string | null;
  vehicle_id?: string | null;
  interest?: string | null;
  status: LeadStatus;
  bot_active: boolean;
  notes?: string | null;
  customer_id?: string | null;
  last_message_at?: string | null;
  last_inbound_at?: string | null;
  unread_count: number;
}

export interface LeadMessage {
  id: string;
  created_at: string;
  lead_id: string;
  direction: "in" | "out";
  sender: "customer" | "bot" | "human" | "system";
  body: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: { email: string } | null;
}
