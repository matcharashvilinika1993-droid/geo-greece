# GEO GREECE

A premium luxury marketplace and community platform connecting Georgian and Greek communities in Greece for buying, selling, renting, finding jobs, and exchanging services.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/geo-greece run dev` — run the frontend (port 24764)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 (port 8080, path `/api`)
- Frontend: React + Vite (port 24764, path `/`)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- API spec: `lib/api-spec/openapi.yaml`
- DB schema: `lib/db/src/schema/` (users, listings, conversations/messages)
- API routes: `artifacts/api-server/src/routes/` (listings, users, messages, stats, categories)
- Frontend: `artifacts/geo-greece/src/` (pages: home, listings, listing-detail, profile, messages, post)
- Shared hooks: `lib/api-client-react/src/generated/api.ts`
- Shared Zod schemas: `lib/api-zod/src/generated/api.ts`

## Architecture decisions

- Luxury dark-blue and gold color theme enforced via CSS variables — forced dark mode by default
- Bilingual Georgian/Greek support via `LanguageContext` with a toggle in the header
- Listings are typed as `vip` (gold glow), `top` (pinned), or `regular`
- All routes use `serializeDates()` helper to convert Drizzle `Date` objects to ISO strings before Zod parsing
- Categories are static (hardcoded in the categories route) — no DB table needed for the 12 fixed categories
- Phone verification is DISABLED for launch (no SMS provider configured): `/auth/register` creates already-verified accounts and the frontend auto-logs-in (register→login); the `/auth/login` phone-verified gate is removed. Password reset still needs a real SMS provider. Re-enable by restoring code/SMS generation + the login gate + the frontend verify flow (see `.agents/memory/phone-verification-disabled.md`)

## Product

- **Home**: Hero search, VIP slider with gold glow, categories grid, recent listings, cities panel, payment methods
- **Browse**: Filter by category, subcategory, city, price range, listing type
- **Listings**: VIP/TOP/Regular cards with Georgian and Greek details
- **Profile**: User rating, verified badge, followers, active listings, reviews
- **Chat**: Messenger-style interface with conversations list and message thread
- **Post**: Create listings with bilingual content, photos, and VIP promotion options

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after changing `openapi.yaml`
- Always run `pnpm --filter @workspace/db run push` after changing schema files
- Use `serializeDates()` in all route handlers before passing DB results to Zod `.parse()`
- Google Fonts `@import url(...)` must be first line in `index.css` before all other imports
- VIP listings route `/listings/vip` and `/listings/recent` must be registered BEFORE `/listings/:id` in the router

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
