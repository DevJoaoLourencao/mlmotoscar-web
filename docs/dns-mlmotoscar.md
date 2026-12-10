# DNS de mlmotoscar.com.br

Mapa dos registros como estavam na Locaweb em **10/12/2026**, lidos direto do
servidor autoritativo (`ns1.locaweb.com.br`) antes da troca dos servidores de
nome. Serve de referência para recriar a zona e para voltar atrás se preciso.

## Como estava (Locaweb)

| Tipo | Nome | Valor | Para que serve |
|---|---|---|---|
| A | `@` | `179.188.42.7` | site antigo |
| A | `www` | `179.188.42.7` | site antigo |
| A | `ftp` | `179.188.42.7` | FTP do site antigo |
| MX 10 | `@` | `mx.core.locaweb.com.br` | **e-mail** |
| MX 20 | `@` | `mx.a.locaweb.com.br` | **e-mail** |
| MX 20 | `@` | `mx.b.locaweb.com.br` | **e-mail** |
| MX 20 | `@` | `mx.jk.locaweb.com.br` | **e-mail** |
| TXT | `@` | `v=spf1 include:_spf.locaweb.com.br -all` | **e-mail** (SPF) |
| TXT | `_dmarc` | `v=DMARC1; p=none;` | **e-mail** (DMARC) |
| A | `mail` | `191.252.112.194` | **e-mail** (servidor de saída/entrada) |
| A | `smtp` | `191.252.112.194` | **e-mail** |
| A | `pop` | `191.252.112.194` | **e-mail** |
| A | `imap` | `191.252.112.194` | **e-mail** |
| CNAME | `webmail` | `webmail-seguro.com.br` | **e-mail** (webmail) |
| CNAME | `autodiscover` | `autodiscover.email.locaweb.com.br` | **e-mail** (Outlook) |

Servidores de nome: `ns1`, `ns2`, `ns3.locaweb.com.br`. TTL padrão: 3600s.
Não foi encontrado DKIM nos seletores comuns (`locaweb`, `default`, `s1`,
`selector1`, etc.) — se o e-mail começar a cair em spam depois da troca, é o
primeiro lugar para olhar.

## Como fica (DNS na Vercel)

Só as duas primeiras linhas mudam. Todo o resto é recriado igual.

| Tipo | Nome | Valor |
|---|---|---|
| A | `@` | `216.198.79.1` |
| CNAME | `www` | `3e89a603e35b1e45.vercel-dns-017.com.` |

O `ftp` não é recriado: aponta para o servidor do site antigo.

## Atenção

As caixas de e-mail ficam na conta da Locaweb de terceiro. Recriar os
registros mantém o e-mail funcionando enquanto **aquela conta existir** — se
ela for cancelada, o e-mail para, e aí a saída é migrar as caixas para outro
provedor (Google Workspace, Zoho, etc.).
