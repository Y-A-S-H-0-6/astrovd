---
description: AstroVD project architecture, conventions, pagination invariants, and test commands
---

# AstroVD Project Rules

## Repository Layout
- **Root**: `AstroVD/` (runs both apps via `npm run dev` using `concurrently`)
- **Backend**: `AstroVD/backend/` — NestJS + Prisma + JSON data stores (`backend/data/*.json`), default port `5001` (`/api/...`)
- **Frontend**: `AstroVD/frontend/` — Next.js App Router + React 19 + Tailwind CSS + Lenis smooth scroll

## Verification Commands
- **Backend unit/integration tests**: `cd backend && npx vitest run`
- **Frontend tests**: `cd frontend && npm test`
- **Frontend typecheck**: `cd frontend && npx tsc --noEmit`

## Key Conventions & Invariants
1. **Bilingual Support**: Public pages and components support English (`en`) and Hindi (`hi`) using `useLanguage()` (`t(en, hi)` and `*Hi` fields).
2. **Pagination & Batch Sizes**:
   - **Gallery** (`frontend/src/app/gallery/page.tsx`): `BATCH_SIZE = 9`, loading-pattern infinite scroll with deduplication (`existingIds.has`), published items only. Do not include `galleryItems.length` in `fetchGalleryPage` `useCallback` dependencies.
   - **Services** (`frontend/src/app/services/page.tsx`): `SERVICES_BATCH_SIZE = 9`, infinite scroll with deduplication.
   - **Products** (`frontend/src/components/ProductsSection.tsx`): `PRODUCTS_BATCH_SIZE = 8`.
   - **Blogs** (`frontend/src/app/blog/page.tsx`): `BLOGS_PER_PAGE = 6`, loading-pattern pagination (`loadMoreArticles` + `IntersectionObserver` + deduplication).
3. **Auth & Notifications**:
   - Navbar notifications (`frontend/src/components/Navbar.tsx`) are strictly hidden when signed out (`!token || !user`), and scoped to the signed-in user's role (`USER` sees only their own bookings/orders; `ADMIN`/`SUPERADMIN` see admin bookings/orders).
   - `JwtPayload` (`backend/src/auth/decorators/current-user.decorator.ts`) requires `sub`, `email`, and `name`.
4. **Data Integrity in Tests**:
   - Any backend test that reads/writes `backend/data/*.json` (e.g., `products.json`, `blog.json`, `gallery.json`, `activity.json`) must back up and restore those files in `beforeAll` / `afterAll` so test fixtures never pollute live data files.

