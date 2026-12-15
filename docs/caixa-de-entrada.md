# Caixa de entrada (WhatsApp, Messenger e Instagram)

Todas as conversas dos três canais caem numa tela só: **/admin/leads**.

```
Cliente no WhatsApp / Messenger / Instagram
      │
      ▼
Meta ──► api/whatsapp-webhook.ts (Vercel) ──► Supabase (leads, lead_messages)
                                                      │
                                     /admin/leads ◄───┘  (Supabase Realtime)
                                     você responde ──► api/whatsapp-send.ts ──► Meta
```

- **Nada responde sozinho.** Não existe robô nem mensagem automática: toda
  resposta sai de uma pessoa, pelo painel.
- A mensagem é gravada assim que chega, com o painel aberto ou fechado. Com o
  painel aberto ela aparece na hora, por websocket; fechado, está lá quando
  você abrir, com o contador de não respondidas.
- Se o webhook falhar, a Vercel devolve 500 e a Meta reenvia depois. A coluna
  `external_message_id` é única, então reenvio não duplica.
- Os três canais só permitem resposta livre **até 24h** depois da última
  mensagem do cliente. Passou disso, o campo de resposta some e só volta
  quando o cliente escrever de novo.
- Mensagem respondida pelo app do **Messenger** também entra no histórico,
  pelo eco que a Meta manda. **Instagram e WhatsApp não têm eco**: o Instagram
  não oferece `message_echoes` na lista de assinaturas da conta, e o WhatsApp
  não tem o campo. Nos dois, o que for respondido pelo celular não aparece
  aqui — e a conversa segue marcada como não respondida.

## 1. Banco de dados (Supabase)

Rode em **SQL Editor** o trecho de `supabase-schema.sql` que vai de
`-- Colunas internas escondidas de visitantes` até o fim do arquivo. Ele
esconde `purchase_price` e os dados do vendedor de visitantes do site, e cria
`leads` e `lead_messages`.

Em **Database → Replication**, confirme que `leads` e `lead_messages` estão na
publicação `supabase_realtime` — é o que faz o painel atualizar sozinho.

**Confira também:** em **Authentication → Sign In / Providers**, deixe
**"Allow new users to sign up"** desligado. Todas as tabelas internas liberam
acesso para qualquer usuário logado; com cadastro aberto, qualquer pessoa cria
conta e lê clientes, vendas e conversas.

## 2. App na Meta

Um app só atende os três canais, com o mesmo app secret e a mesma URL de
webhook. Em <https://developers.facebook.com/apps>, no app de tipo **Empresa**
ligado ao Gerenciador de Negócios da loja:

### WhatsApp

1. Adicione o produto **WhatsApp** e cadastre o número da loja (dá para manter
   o número no WhatsApp Business do celular ao mesmo tempo).
2. Anote o **Phone number ID** em WhatsApp → Configuração da API.
3. Em Configurações do negócio → Usuários do sistema, crie um usuário admin e
   gere um **token permanente** com `whatsapp_business_messaging` e
   `whatsapp_business_management`. O token da tela de testes vence em 24h.

### Messenger e Instagram

1. Adicione os produtos **Messenger** e **Instagram**.
2. Vincule a **Página** do Facebook da loja e a conta do **Instagram**. A conta
   do Instagram precisa ser **Profissional** e estar ligada a essa Página.
3. No app do Instagram, em Configurações → Privacidade → Mensagens, ligue
   **"Permitir acesso a mensagens"**. Sem isso o webhook não dispara, e não há
   aviso de erro em lugar nenhum.
4. Gere um **token da Página** com `pages_messaging`, `pages_manage_metadata`,
   `instagram_basic` e `instagram_manage_messages`.
5. Anote o **ID da Página** e o **ID da conta do Instagram**.

> **App Review.** Enquanto o app não passar pela revisão da Meta e a empresa
> não estiver verificada, Messenger e Instagram só funcionam com contas
> cadastradas como testadoras do app. O WhatsApp não depende disso.

## 3. Variáveis na Vercel

Project → Settings → Environment Variables (Production):

| Variável | Valor | Canal |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → `service_role` (secreta) | todos |
| `META_APP_SECRET` | Configurações do app → Básico → Chave secreta | todos |
| `WHATSAPP_VERIFY_TOKEN` | uma senha inventada por você (usada só no passo 4) | todos |
| `WHATSAPP_TOKEN` | token permanente do usuário do sistema | WhatsApp |
| `WHATSAPP_PHONE_NUMBER_ID` | Phone number ID | WhatsApp |
| `META_PAGE_TOKEN` | token da Página | Messenger e Instagram |
| `META_PAGE_ID` | ID da Página do Facebook | Messenger |
| `META_INSTAGRAM_ID` | ID da conta do Instagram | Instagram |

`VITE_SUPABASE_URL` já existe. **Nunca** crie a service role key com prefixo
`VITE_`: tudo com `VITE_` vai parar no site público.

`WHATSAPP_API_VERSION` é opcional e vale para os três (padrão: `v23.0`).

`META_PAGE_ID` e `META_INSTAGRAM_ID` servem para ignorar eventos de outras
contas do mesmo app. Se ficarem vazias nada é filtrado — funciona, mas é
melhor preencher.

Faça um novo deploy depois de salvar as variáveis.

## 4. Ligar o webhook

A URL é a mesma nos três produtos:

- **URL de callback:** `https://www.mlmotoscar.com.br/api/whatsapp-webhook`
- **Token de verificação:** o mesmo `WHATSAPP_VERIFY_TOKEN`

Em cada produto, clique em **Verificar e salvar** e assine o campo de
mensagens:

| Produto | Campo a assinar |
|---|---|
| WhatsApp | `messages` |
| Messenger | `messages`, `message_echoes` |
| Instagram | `messages` (não existe `message_echoes` aqui) |

O nome do arquivo é `whatsapp-webhook` por motivo histórico — hoje ele atende
os três. Renomear obrigaria a reconfigurar a URL nos três produtos, com
mensagem de cliente caindo no vão enquanto isso.

## 5. Conferir

1. Mande uma mensagem para o número/perfil da loja.
2. Ela deve aparecer em **/admin/leads** em poucos segundos, com o selo do
   canal certo.
3. Responda pelo painel e confirme que chegou do outro lado.

Se não aparecer: na Vercel, Project → Logs, filtre por `whatsapp-webhook`. Erro
de assinatura é `META_APP_SECRET` trocado; silêncio total costuma ser campo não
assinado no passo 4, ou (no Instagram) o acesso a mensagens desligado no app.

## Limites conhecidos

- **A mesma pessoa em dois canais são duas conversas.** Não existe identidade
  comum entre WhatsApp, Instagram e Messenger — quem te chama nos dois aparece
  duas vezes, e não há como juntar automaticamente.
- **Só texto.** Foto, áudio e anexo aparecem como `[foto]`, `[áudio]`,
  `[anexo]` no histórico; para ver o conteúdo é preciso abrir o app do canal. O
  envio pelo painel também é só texto.
- **Não avisa ninguém.** Sem o painel aberto não toca som nem chega
  notificação. A conversa espera com o contador de não respondidas.
