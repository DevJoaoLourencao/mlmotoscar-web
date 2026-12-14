# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**MLMOTOSCAR** — sistema de gestão para uma concessionária de veículos (carros e motos). Inclui site público e painel administrativo.

## Commands

```bash
npm run dev       # Start dev server (Vite)
npm run build     # Build for production
npm run preview   # Preview production build
```

No test framework configured.

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **React Router v7** with `BrowserRouter` (clean URLs, no `#` prefix). Requires the SPA rewrite rule in `vercel.json` (`"/(.*)" → "/index.html"`) to work for deep links.
- **Supabase** for database + auth + storage
- **Tailwind CSS** via CDN (`index.html`). `tailwind.config.js` exists only for IDE IntelliSense — it mirrors the inline config in `index.html`. Keep both in sync when extending the theme.
- shadcn/ui component patterns (components built manually in `components/ui/`)
- **Yup** for form validation schemas (`validations/`)
- **jsPDF** for contract/PDF generation
- **Deployed on Vercel** — `vercel.json` configures security headers and SPA rewrite rules

## Architecture

### Routing (App.tsx)

Two layouts:
- `PublicLayout` — wraps public pages with `Navbar`, `Footer`, `FloatingChat`
- `AdminLayout` (pages/admin/AdminLayout.tsx) — protected sidebar layout for admin pages

Admin is protected by Supabase auth (`services/authService.ts`). Login at `/admin/login`. `AdminLayout` shows a loading spinner while the auth check is in progress to prevent content flash for unauthenticated users.

A catch-all `<Route path="*">` inside `PublicLayout` renders `pages/NotFound.tsx`.

### State Management

No global state library. Two React Contexts at the root (`index.tsx`):
- `SettingsProvider` — loads store settings from Supabase `settings` table on mount; applies CSS custom properties (`--primary`, `--navbar-bg`, etc.) dynamically from the DB. Access via `useSettings()`.
- `ThemeProvider` — dark/light theme via `localStorage`. Access via `useTheme()`.

### Services Layer (`services/`)

All Supabase queries are isolated here. Services return typed data from `types.ts`.

- `vehicleService.ts` — CRUD + paginated listing with filters
- `salesService.ts` — sales with payment details (stored as JSONB)
- `customerService.ts` — customer management
- `brandService.ts` — brands and models (hierarchical: brand → model)
- `imageService.ts` — Supabase Storage operations for vehicle images
- `settingsService.ts` — store configuration (single row in `settings` table, id = `'main'`)
- `authService.ts` — Supabase auth (sign in/out, session check)
- `reviewsService.ts` — Google-style reviews for the public home page

### Caixa de entrada (WhatsApp, Instagram e Messenger)

Setup completo em `docs/caixa-de-entrada.md`.

Todas as conversas dos três canais caem em `/admin/leads`. **Nada responde
sozinho** — não existe robô nem resposta automática; toda resposta sai de uma
pessoa pelo painel. Se alguém pedir "o robô", é uma decisão revertida, não um
esquecimento.

- `api/whatsapp-webhook.ts` — webhook único dos três produtos da Meta. Valida a
  assinatura, normaliza os formatos (WhatsApp vem em `entry[].changes[]`;
  Messenger e Instagram em `entry[].messaging[]`), grava com a service role e
  responde 200. O nome é histórico: a URL está cadastrada assim nos três.
- `api/whatsapp-send.ts` — resposta pelo painel; exige o token de sessão do
  admin e envia pelo canal da conversa. Os três têm janela de 24h.
- `pages/admin/Leads.tsx` + `services/leadService.ts` — a caixa de entrada, em
  tempo real (Supabase Realtime sobre `leads` e `lead_messages`).
- As colunas de CRM de `leads` (`status`, `interest`, `vehicle_id`,
  `customer_id`, `notes`) continuam no banco mas **não são usadas** — o pedido
  foi caixa de entrada, não funil. Não as reintroduza na tela sem pedir.
- Os arquivos em `api/` são autossuficientes de propósito (sem imports
  relativos), pra não depender de resolução de módulos ESM na Vercel.

### Hooks (`hooks/`)

- `usePageTitle(title?)` — sets `document.title` to `"<title> | ML MOTOSCAR"`. Call at the top of every public page.
- `useFavicon(url?)` — dynamically swaps the favicon from a URL stored in settings.

### Database

Full schema is in `supabase-schema.sql`. This is the single source of truth — there are no `migration-*.sql` files. When changing the schema, write and apply the SQL directly in the Supabase dashboard, then update `supabase-schema.sql`.

Key tables: `vehicles`, `brands`, `models`, `customers`, `sales`, `payment_history`, `settings`, (reviews).

RLS is enabled: `vehicles`, `brands`, `models`, `settings` are publicly readable; all writes and other tables require `auth.role() = 'authenticated'`.

Column grants hide internal columns from `anon`: `vehicles.purchase_price` and `settings.seller_*`. Public reads must list columns explicitly (`VEHICLE_PUBLIC_COLUMNS`, `SETTINGS_PUBLIC_COLUMNS`) — `select("*")` as a visitor fails. Adding a public column means updating the GRANT in `supabase-schema.sql` and those constants.

### Types (`types.ts`)

Central type definitions. Key types: `Vehicle`, `Brand`, `Model`, `Customer`, `Sale`, `PaymentDetails`, `AppSettings`, `Review`.

Vehicle images are stored as `string[]` (Supabase Storage URLs) in the `images` column.

`PaymentDetails` is stored as JSONB in the `sales.payment` column and supports: `cash`, `financing`, `trade_in`, `promissory`.

### UI Components

- `components/ui/` — shadcn-style primitives (Button, Card, Input, etc.)
- `components/ui/core.tsx` — barrel export for common UI primitives
- Custom components: `ImageUpload`, `SingleImageUpload`, `AdminPageComponents`, `FloatingChat`, `Navbar`, `Footer`
- `FloatingChat` uses `useSettings()` for the WhatsApp phone number — do not hardcode it

### Dynamic Theming

`SettingsProvider` converts hex colors from the DB to HSL and injects them as CSS variables on `document.documentElement`. This makes the store's branding fully configurable from the admin panel without a deploy.

## Environment Variables

Required in `.env`:
```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

## SEO & Security

- `public/robots.txt` blocks `/admin` from indexing; the sitemap is generated on each request by `api/sitemap.ts`.
- `vercel.json` sets security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Strict-Transport-Security`, etc.) for production.
- `index.html` contains Open Graph tags, Twitter Card, and a JSON-LD `AutoDealer` schema for the business.
- The production domain is `www.mlmotoscar.com.br` — update it in `index.html`, `robots.txt`, `api/sitemap.ts` and `hooks/useSEO.tsx` if it changes.

### Per-page meta tags

`hooks/useSEO.tsx` (`<SEO>`) owns title, description, canonical, Open Graph,
Twitter Card and JSON-LD. Every public page renders it. React 19 hoists those
tags into `<head>` but does **not** replace the ones written in `index.html`,
so the static ones there are marked `data-seo-fallback` and `<SEO>` deletes
them on mount. A new static SEO tag in `index.html` needs that attribute, or
every page ends up with two.

### Routing for crawlers (`vercel.json`)

Rewrites are ordered, and the last one sends anything unmatched to
`api/not-found.ts`, which answers **404** with the SPA shell. Adding a public
route means listing it in `rewrites` above that catch-all — otherwise it 404s.

- `/veiculo/:slug` → `api/legacy-vehicle.ts`, a 301 to the current
  `/estoque/:slug` (matched by brand+model+year), or to `/estoque`.
- `.asp` paths from the previous site are 301s in `redirects`.
- `/estoque/:slug` goes to `api/vehicle-meta.ts` only for social preview bots.
  Do not add Googlebot there: that handler returns a stub body with a meta
  refresh, so serving it to a search engine would be cloaking. Google renders
  the SPA's JavaScript and gets the real page.

## Language Convention

Code variables and file names: English. UI text and comments: Portuguese (PT-BR). Respond to the user in PT-BR.
