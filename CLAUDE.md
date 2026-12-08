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

No test framework configured. There is a Supabase connection test: `npm run test:supabase`.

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

### Robô de WhatsApp e leads

Setup completo em `docs/robo-whatsapp.md`.

- `api/whatsapp-webhook.ts` — webhook da Meta (Vercel). Valida a assinatura, grava em `leads`/`lead_messages` com a service role e responde 200. Se o robô estiver offline (`bot_heartbeat` velho), envia a mensagem padrão.
- `api/whatsapp-send.ts` — envio do vendedor pelo painel; exige o token de sessão do admin e pausa o robô do lead.
- `bot/worker.ts` — roda no PC da loja (`npm run bot`, Node com TS nativo; só sintaxe TS apagável e imports com extensão). Busca mensagens pendentes, responde com Ollama local usando o estoque `available`. Nunca selecionar `purchase_price` aqui.
- `pages/admin/Leads.tsx` + `services/leadService.ts` — painel em tempo real (Supabase Realtime).
- Os arquivos em `api/` são autossuficientes de propósito (sem imports relativos), pra não depender de resolução de módulos ESM na Vercel.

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

- `public/robots.txt` blocks `/admin` from indexing; `public/sitemap.xml` lists public routes.
- `vercel.json` sets security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Strict-Transport-Security`, etc.) for production.
- `index.html` contains Open Graph tags, Twitter Card, and a JSON-LD `AutoDealer` schema for the business.
- The production domain is `mlmotoscarmarilia.com.br` — update it in `index.html`, `robots.txt`, and `sitemap.xml` if it changes.

## Language Convention

Code variables and file names: English. UI text and comments: Portuguese (PT-BR). Respond to the user in PT-BR.
