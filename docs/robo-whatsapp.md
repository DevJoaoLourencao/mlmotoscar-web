# Robô de WhatsApp e painel de leads

## Como funciona

```
Cliente no WhatsApp
      │
      ▼
Meta (WhatsApp Cloud API) ──► api/whatsapp-webhook.ts (Vercel) ──► Supabase (leads, lead_messages)
                                                                        │
                       PC da loja: bot/worker.ts + Ollama ◄─────────────┘
                       (lê a mensagem, consulta o estoque, responde pelo WhatsApp)

Painel /admin/leads ──► vê tudo em tempo real; vendedor assume e responde (api/whatsapp-send.ts)
```

- O robô roda no PC da loja com um modelo local (Ollama). O Ollama não fica exposto na internet: o PC só busca mensagens no Supabase.
- Se o PC estiver desligado, o webhook manda uma mensagem padrão ("em instantes alguém te responde") e o lead fica esperando no painel.
- O robô passa a conversa pro vendedor quando o cliente pede uma pessoa, quer negociar, financiar, dar moto na troca, visitar ou fechar negócio. No painel isso aparece como "Assumir conversa / Devolver ao robô".
- O robô só fala de veículos com status `available` e nunca recebe o `purchase_price`.

## 1. Banco de dados (Supabase)

No Supabase, abra o **SQL Editor** e rode o trecho de `supabase-schema.sql` que vai de
`-- Colunas internas escondidas de visitantes` até o fim do arquivo.

Esse trecho:
- esconde `purchase_price` e os dados do vendedor (`seller_*`) de visitantes do site;
- cria as tabelas `leads`, `lead_messages` e `bot_heartbeat`.

**Confira também:** em **Authentication → Sign In / Providers**, deixe **"Allow new users to sign up"** desligado.
Todas as tabelas internas liberam acesso para qualquer usuário logado. Se o cadastro estiver aberto, qualquer pessoa pode criar uma conta e ler clientes, vendas e leads.

## 2. App na Meta (WhatsApp Cloud API)

1. Em <https://developers.facebook.com/apps>, crie um app do tipo **Empresa** ligado ao Gerenciador de Negócios da loja.
2. Adicione o produto **WhatsApp** e cadastre o número da loja. É possível manter o número no app WhatsApp Business do celular ao mesmo tempo (coexistência).
3. Anote:
   - **Phone number ID**: WhatsApp → Configuração da API.
   - **Chave secreta do app**: Configurações do app → Básico.
4. Gere um **token permanente**: Configurações do negócio → Usuários do sistema → crie um usuário admin → *Gerar token* para o app, com as permissões `whatsapp_business_messaging` e `whatsapp_business_management`. O token temporário da tela de testes vence em 24h.

## 3. Variáveis na Vercel

Em Project → Settings → Environment Variables (Production):

| Variável | Valor |
|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → `service_role` (secreta) |
| `WHATSAPP_TOKEN` | token permanente do passo 2 |
| `WHATSAPP_PHONE_NUMBER_ID` | Phone number ID |
| `META_APP_SECRET` | chave secreta do app |
| `WHATSAPP_VERIFY_TOKEN` | uma senha qualquer inventada por você (usada só no passo 4) |

`VITE_SUPABASE_URL` já existe. **Nunca** crie a service role key com prefixo `VITE_`: tudo com `VITE_` vai parar no site público.

Faça um novo deploy depois de salvar as variáveis.

## 4. Ligar o webhook

No app da Meta → WhatsApp → Configuração → Webhook:

- **URL de callback:** `https://mlmotoscarmarilia.com.br/api/whatsapp-webhook`
- **Token de verificação:** o mesmo `WHATSAPP_VERIFY_TOKEN`
- Clique em **Verificar e salvar** e assine o campo **messages**.

## 5. Robô no PC da loja

1. Instale o **Node.js 24 ou mais novo** (<https://nodejs.org>) e o **Ollama** (<https://ollama.com>).
2. Baixe o modelo (≈ 4,7 GB, cabe na RTX 3050):
   ```powershell
   ollama pull qwen2.5:7b
   ```
   Se a placa tiver só 4 GB de memória de vídeo, use `qwen2.5:3b` e ajuste `OLLAMA_MODEL`.
3. Copie o projeto pro PC e instale as dependências:
   ```powershell
   npm install
   ```
4. Copie `bot/.env.example` para `bot/.env` e preencha.
5. Rode:
   ```powershell
   npm run bot
   ```
   No painel `/admin/leads`, o selo no topo deve mudar para **Robô ligado**.

### Ligar sozinho com o Windows

- **Agendador de Tarefas → Criar tarefa básica**, com disparo **Ao fazer logon** e ação **Iniciar um programa**:
  - Programa: `C:\Program Files\nodejs\node.exe`
  - Argumentos: `bot\worker.ts`
  - Iniciar em: a pasta do projeto
- **Energia:** em Configurações → Sistema → Energia, coloque *Suspender* em **Nunca**.

## 6. Testar

Mande uma mensagem pro número da loja de outro celular. Ela deve aparecer em `/admin/leads` e ser respondida em alguns segundos.

Enquanto o app da Meta está em modo de desenvolvimento, só números cadastrados como teste recebem resposta. Publique o app quando estiver tudo certo.

## Custos

- Responder um cliente que mandou mensagem: grátis dentro de 24h.
- Depois de 24h sem mensagem do cliente, o WhatsApp só aceita modelos aprovados, que são pagos. O painel bloqueia o envio nesse caso.
- Supabase, Vercel e Ollama: planos gratuitos. O único gasto é a luz do PC.
