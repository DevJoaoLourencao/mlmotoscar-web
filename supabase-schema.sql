-- ============================================
-- Schema do Banco de Dados MLMOTOSCAR
-- Para Supabase PostgreSQL
-- ============================================

-- Limite de upload por imagem no bucket usado para fotos: 50 MB.
UPDATE storage.buckets
SET file_size_limit = 50 * 1024 * 1024
WHERE id = 'vehicle-images';

-- Tabela de Marcas (Brands)
-- A unicidade é por nome + tipo, não por nome: Honda, Suzuki, BMW e Yamaha
-- fabricam carro e moto, e precisam existir dos dois lados.
CREATE TABLE IF NOT EXISTS brands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('carro', 'moto')),
  active BOOLEAN DEFAULT true,
  order_index INTEGER DEFAULT 0,
  CONSTRAINT brands_name_type_key UNIQUE (name, type)
);

-- Tabela de Modelos (Models)
CREATE TABLE IF NOT EXISTS models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  brand_id UUID NOT NULL REFERENCES brands(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('carro', 'moto')),
  active BOOLEAN DEFAULT true,
  order_index INTEGER DEFAULT 0,
  UNIQUE(brand_id, name)
);

-- Modelos KTM recorrentes no mercado brasileiro.
INSERT INTO brands (name, type, active)
SELECT 'KTM', 'moto', true
WHERE NOT EXISTS (
  SELECT 1 FROM brands WHERE LOWER(TRIM(name)) = 'ktm' AND type = 'moto'
)
ON CONFLICT (name, type) DO NOTHING;

INSERT INTO models (brand_id, name, type, active)
SELECT brand.id, seed.name, 'moto', true
FROM brands AS brand
CROSS JOIN (
  VALUES
    ('200 Duke'),
    ('250 Duke'),
    ('390 Duke'),
    ('990 Duke'),
    ('RC 200'),
    ('RC 390'),
    ('390 Adventure'),
    ('790 Duke'),
    ('790 Adventure'),
    ('890 Adventure'),
    ('1290 Super Adventure'),
    ('1290 Super Duke R'),
    ('690 Enduro R'),
    ('250 EXC-F'),
    ('300 EXC'),
    ('350 EXC-F'),
    ('450 EXC-F'),
    ('500 EXC-F')
) AS seed(name)
WHERE LOWER(TRIM(brand.name)) = 'ktm'
  AND brand.type = 'moto'
  AND NOT EXISTS (
    SELECT 1
    FROM models AS existing
    WHERE existing.brand_id = brand.id
      AND LOWER(existing.name) = LOWER(seed.name)
  );

-- Tabela de Veículos
CREATE TABLE IF NOT EXISTS vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('carro', 'moto')),
  brand_id UUID NOT NULL REFERENCES brands(id) ON DELETE RESTRICT,
  model_id UUID NOT NULL REFERENCES models(id) ON DELETE RESTRICT,
  brand TEXT NOT NULL, -- Mantido para compatibilidade e busca
  model TEXT NOT NULL, -- Mantido para compatibilidade e busca
  price NUMERIC(12, 2) NOT NULL,
  purchase_price NUMERIC(12, 2), -- Custo de aquisição (uso interno)
  year INTEGER NOT NULL,
  mileage INTEGER NOT NULL DEFAULT 0,
  engine_displacement INTEGER,
  is_electric BOOLEAN NOT NULL DEFAULT FALSE, -- sem cilindrada e, em geral, sem placa
  color TEXT,
  description TEXT,
  images TEXT[] DEFAULT '{}',
  plate_end TEXT,
  status TEXT DEFAULT 'available' CHECK (status IN ('available', 'sold', 'reserved')),
  offer_active BOOLEAN NOT NULL DEFAULT FALSE, -- oferta em destaque na vitrine
  offer_previous_price NUMERIC(12, 2), -- valor "de", apenas para riscar no card
  offer_badge_text TEXT -- texto do selo; vazio cai no padrão "OFERTA"
);

ALTER TABLE vehicles
  ADD COLUMN IF NOT EXISTS engine_displacement INTEGER;

ALTER TABLE vehicles
  ADD COLUMN IF NOT EXISTS is_electric BOOLEAN NOT NULL DEFAULT FALSE;

-- Oferta: `price` segue sendo o valor que o cliente paga; o valor antigo mora
-- em offer_previous_price só para ser riscado na vitrine.
ALTER TABLE vehicles
  ADD COLUMN IF NOT EXISTS offer_active BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE vehicles
  ADD COLUMN IF NOT EXISTS offer_previous_price NUMERIC(12, 2);

ALTER TABLE vehicles
  ADD COLUMN IF NOT EXISTS offer_badge_text TEXT;

-- Índices para marcas
CREATE INDEX IF NOT EXISTS idx_brands_type ON brands(type);
CREATE INDEX IF NOT EXISTS idx_brands_active ON brands(active);
CREATE INDEX IF NOT EXISTS idx_brands_order ON brands(order_index);

-- Índices para modelos
CREATE INDEX IF NOT EXISTS idx_models_brand_id ON models(brand_id);
CREATE INDEX IF NOT EXISTS idx_models_type ON models(type);
CREATE INDEX IF NOT EXISTS idx_models_active ON models(active);
CREATE INDEX IF NOT EXISTS idx_models_order ON models(order_index);

-- Índices para veículos
CREATE INDEX IF NOT EXISTS idx_vehicles_type ON vehicles(type);
CREATE INDEX IF NOT EXISTS idx_vehicles_status ON vehicles(status);
CREATE INDEX IF NOT EXISTS idx_vehicles_brand_id ON vehicles(brand_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_model_id ON vehicles(model_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_created_at ON vehicles(created_at DESC);
-- A vitrine ordena por oferta primeiro e data depois; o índice composto cobre
-- essa ordenação com a paginação feita no banco.
CREATE INDEX IF NOT EXISTS idx_vehicles_offer_created_at
  ON vehicles(offer_active DESC, created_at DESC);

-- Tabela de Clientes (alinhada ao projeto Supabase via MCP)
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT NOT NULL,
  cpf TEXT,
  birth_date TEXT,
  description TEXT
);

-- Índices para clientes
CREATE UNIQUE INDEX IF NOT EXISTS customers_cpf_unique ON customers(cpf);
CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);
CREATE INDEX IF NOT EXISTS idx_customers_created_at ON customers(created_at DESC);

-- Tabela de Vendas
CREATE TABLE IF NOT EXISTS sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE SET NULL,
  vehicle_title TEXT NOT NULL,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL, -- Opcional: venda sem cliente cadastrado
  customer_name TEXT, -- Opcional: venda sem cliente cadastrado
  payment JSONB NOT NULL, -- Armazena PaymentDetails como JSON
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'canceled')),
  notes TEXT
);

-- Índices para vendas
CREATE INDEX IF NOT EXISTS idx_sales_vehicle_id ON sales(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_sales_customer_id ON sales(customer_id);
CREATE INDEX IF NOT EXISTS idx_sales_status ON sales(status);
CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales(created_at DESC);

-- Tabela de Configurações (apenas uma linha)
CREATE TABLE IF NOT EXISTS settings (
  id TEXT PRIMARY KEY DEFAULT 'main',
  store_name TEXT NOT NULL DEFAULT 'MLMOTOSCAR',
  logo_light TEXT, -- URL da logo para tema claro
  logo_dark TEXT,  -- URL da logo para tema escuro
  favicon TEXT,    -- URL do favicon dinâmico
  primary_color TEXT NOT NULL DEFAULT '#ff0000',
  secondary_color TEXT NOT NULL DEFAULT '#1f2937',
  whatsapp_color TEXT DEFAULT '#25D366',
  navbar_color TEXT,
  sidebar_color TEXT,
  phone_primary TEXT NOT NULL DEFAULT '',
  phone_primary_name TEXT,
  phone_secondary TEXT NOT NULL DEFAULT '',
  phone_secondary_name TEXT,
  email_contact TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  city TEXT,
  state TEXT,
  opening_hours_weekdays TEXT NOT NULL DEFAULT '',
  opening_hours_weekend TEXT NOT NULL DEFAULT '',
  google_maps_url TEXT,
  google_reviews_url TEXT,
  google_write_review_url TEXT,
  social_instagram TEXT,
  social_facebook TEXT,
  -- URL base dos links de veiculo compartilhados pelo painel.
  -- Fora do GRANT de `anon` de proposito: so o admin monta esses links.
  base_url TEXT,
  -- Dados do vendedor para contratos PDF
  seller_name TEXT,
  seller_rg TEXT,
  seller_cpf TEXT,
  seller_address TEXT,
  seller_city TEXT,
  seller_state TEXT,
  seller_cep TEXT,
  seller_phone TEXT,
  default_theme TEXT DEFAULT 'dark' CHECK (default_theme IN ('dark', 'light')),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para atualizar updated_at na tabela settings
CREATE TRIGGER update_settings_updated_at
  BEFORE UPDATE ON settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Inserir configurações padrão se não existirem
INSERT INTO settings (id)
VALUES ('main')
ON CONFLICT (id) DO NOTHING;

-- Tabela de Avaliações (Reviews)
CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  name TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  text TEXT NOT NULL,
  active BOOLEAN DEFAULT true
);

-- ============================================
-- RLS (Row Level Security) Policies
-- ============================================

-- Habilitar RLS em todas as tabelas
ALTER TABLE brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE models ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- Políticas para vehicles (público pode ler, apenas autenticados podem escrever)
CREATE POLICY "Vehicles são públicos para leitura"
  ON vehicles FOR SELECT
  USING (true);

CREATE POLICY "Apenas usuários autenticados podem inserir veículos"
  ON vehicles FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Apenas usuários autenticados podem atualizar veículos"
  ON vehicles FOR UPDATE
  USING (auth.role() = 'authenticated');

CREATE POLICY "Apenas usuários autenticados podem deletar veículos"
  ON vehicles FOR DELETE
  USING (auth.role() = 'authenticated');

-- Políticas para customers (apenas autenticados)
CREATE POLICY "Apenas usuários autenticados podem ver clientes"
  ON customers FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Apenas usuários autenticados podem inserir clientes"
  ON customers FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Apenas usuários autenticados podem atualizar clientes"
  ON customers FOR UPDATE
  USING (auth.role() = 'authenticated');

CREATE POLICY "Apenas usuários autenticados podem deletar clientes"
  ON customers FOR DELETE
  USING (auth.role() = 'authenticated');

-- Políticas para sales (apenas autenticados)
CREATE POLICY "Apenas usuários autenticados podem ver vendas"
  ON sales FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Apenas usuários autenticados podem inserir vendas"
  ON sales FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Apenas usuários autenticados podem atualizar vendas"
  ON sales FOR UPDATE
  USING (auth.role() = 'authenticated');

CREATE POLICY "Apenas usuários autenticados podem deletar vendas"
  ON sales FOR DELETE
  USING (auth.role() = 'authenticated');

-- Políticas para settings (público pode ler, apenas autenticados podem escrever)
CREATE POLICY "Settings são públicos para leitura"
  ON settings FOR SELECT
  USING (true);

CREATE POLICY "Apenas usuários autenticados podem atualizar configurações"
  ON settings FOR UPDATE
  USING (auth.role() = 'authenticated');

CREATE POLICY "Apenas usuários autenticados podem inserir configurações"
  ON settings FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- Políticas para brands (público pode ler, apenas autenticados podem escrever)
CREATE POLICY "Brands são públicos para leitura"
  ON brands FOR SELECT
  USING (true);

CREATE POLICY "Apenas usuários autenticados podem inserir marcas"
  ON brands FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Apenas usuários autenticados podem atualizar marcas"
  ON brands FOR UPDATE
  USING (auth.role() = 'authenticated');

CREATE POLICY "Apenas usuários autenticados podem deletar marcas"
  ON brands FOR DELETE
  USING (auth.role() = 'authenticated');

-- Políticas para models (público pode ler, apenas autenticados podem escrever)
CREATE POLICY "Models são públicos para leitura"
  ON models FOR SELECT
  USING (true);

CREATE POLICY "Apenas usuários autenticados podem inserir modelos"
  ON models FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Apenas usuários autenticados podem atualizar modelos"
  ON models FOR UPDATE
  USING (auth.role() = 'authenticated');

CREATE POLICY "Apenas usuários autenticados podem deletar modelos"
  ON models FOR DELETE
  USING (auth.role() = 'authenticated');

-- Políticas para reviews (público pode ler ativas, apenas autenticados gerenciam)
CREATE POLICY "Reviews ativas são públicas para leitura"
  ON reviews FOR SELECT
  USING (true);

CREATE POLICY "Apenas usuários autenticados podem inserir reviews"
  ON reviews FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Apenas usuários autenticados podem atualizar reviews"
  ON reviews FOR UPDATE
  USING (auth.role() = 'authenticated');

CREATE POLICY "Apenas usuários autenticados podem deletar reviews"
  ON reviews FOR DELETE
  USING (auth.role() = 'authenticated');

-- ============================================
-- Colunas internas escondidas de visitantes
-- ============================================
-- A RLS libera vehicles e settings para leitura pública, mas a chave anon
-- fica exposta no site. Sem estes GRANTs, qualquer pessoa leria o custo de
-- compra (purchase_price) e o CPF/RG/endereço do vendedor (seller_*).
-- Visitantes (anon) leem só as colunas abaixo; admin logado lê tudo.
-- As listas precisam bater com VEHICLE_PUBLIC_COLUMNS (vehicleService.ts) e
-- SETTINGS_PUBLIC_COLUMNS (settingsService.ts).

REVOKE SELECT ON vehicles FROM anon;
GRANT SELECT (
  id, created_at, title, type, brand_id, model_id, brand, model, price, year,
  mileage, engine_displacement, is_electric, color, description, images,
  plate_end, status, offer_active, offer_previous_price, offer_badge_text
) ON vehicles TO anon;

REVOKE SELECT ON settings FROM anon;
GRANT SELECT (
  id, store_name, logo_light, logo_dark, favicon, primary_color,
  secondary_color, whatsapp_color, navbar_color, sidebar_color, phone_primary,
  phone_primary_name, phone_secondary, phone_secondary_name, email_contact,
  address, city, state, opening_hours_weekdays, opening_hours_weekend,
  google_maps_url, google_reviews_url, google_write_review_url,
  social_instagram, social_facebook, default_theme, updated_at
) ON settings TO anon;

-- ============================================
-- Leads e atendimento (robô de WhatsApp)
-- ============================================
-- Gravados pelo webhook (api/whatsapp-webhook.ts) e pelo robô (bot/worker.ts)
-- com a service_role key, que ignora a RLS. No painel, só admin logado.

CREATE TABLE IF NOT EXISTS leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'instagram', 'messenger', 'lead_ad')),
  external_id TEXT NOT NULL, -- WhatsApp: número do cliente (wa_id)
  name TEXT,
  phone TEXT,
  vehicle_id UUID REFERENCES vehicles(id) ON DELETE SET NULL, -- veículo de interesse
  interest TEXT, -- resumo do que o cliente procura (preenchido pelo robô)
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'proposal', 'won', 'lost')),
  bot_active BOOLEAN NOT NULL DEFAULT true, -- false = vendedor assumiu a conversa
  notes TEXT,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  last_message_at TIMESTAMPTZ,
  last_inbound_at TIMESTAMPTZ, -- abre a janela de 24h do WhatsApp
  unread_count INTEGER NOT NULL DEFAULT 0,
  UNIQUE (channel, external_id)
);

CREATE TABLE IF NOT EXISTS lead_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  direction TEXT NOT NULL CHECK (direction IN ('in', 'out')),
  sender TEXT NOT NULL CHECK (sender IN ('customer', 'bot', 'human', 'system')),
  body TEXT NOT NULL,
  external_message_id TEXT UNIQUE, -- id da Meta; evita duplicar em reenvios
  bot_processed_at TIMESTAMPTZ -- mensagens do cliente ainda não tratadas pelo robô ficam NULL
);

-- Sinal de vida do robô no PC da loja. Se ficar velho, o webhook manda a
-- mensagem padrão no lugar do robô.
CREATE TABLE IF NOT EXISTS bot_heartbeat (
  id TEXT PRIMARY KEY DEFAULT 'main',
  last_seen TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_leads_last_message_at ON leads(last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
CREATE INDEX IF NOT EXISTS idx_lead_messages_lead_id ON lead_messages(lead_id, created_at);
CREATE INDEX IF NOT EXISTS idx_lead_messages_pending ON lead_messages(created_at)
  WHERE direction = 'in' AND bot_processed_at IS NULL;

-- Atualiza datas e contador de não lidas do lead a cada mensagem
CREATE OR REPLACE FUNCTION touch_lead_on_message()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE leads SET
    last_message_at = NEW.created_at,
    last_inbound_at = CASE WHEN NEW.direction = 'in' THEN NEW.created_at ELSE last_inbound_at END,
    unread_count = CASE WHEN NEW.direction = 'in' THEN unread_count + 1 ELSE unread_count END,
    updated_at = NOW()
  WHERE id = NEW.lead_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS lead_messages_touch_lead ON lead_messages;
CREATE TRIGGER lead_messages_touch_lead
  AFTER INSERT ON lead_messages
  FOR EACH ROW
  EXECUTE FUNCTION touch_lead_on_message();

ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE bot_heartbeat ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Apenas usuários autenticados podem ver leads"
  ON leads FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Apenas usuários autenticados podem atualizar leads"
  ON leads FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Apenas usuários autenticados podem deletar leads"
  ON leads FOR DELETE USING (auth.role() = 'authenticated');

CREATE POLICY "Apenas usuários autenticados podem ver mensagens"
  ON lead_messages FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Apenas usuários autenticados podem ver o status do robô"
  ON bot_heartbeat FOR SELECT USING (auth.role() = 'authenticated');

-- Painel de leads atualiza sozinho quando chega mensagem
ALTER PUBLICATION supabase_realtime ADD TABLE leads, lead_messages;

