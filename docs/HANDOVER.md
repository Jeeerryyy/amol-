# Technical Handover Guide: Amol Veg Resto Platform

This document is the primary architectural and operational handover reference for engineering teams, system administrators, and agencies maintaining or deploying the **Amol Veg Resto** unified hospitality codebase.

---

## 1. Project Directory Structure

```
amol-veg-resto/
├── public/                       # Static public assets served verbatim
│   ├── hero-video.mp4           # Looping background video for landing hero
│   ├── logo.png                 # Primary brand emblem
│   ├── images/                  # Botanical leaf art, sketch, and footer illustrations
│   └── menu/                    # Standalone high-speed digital menu application
│       ├── index.html           # Pure vanilla JS + semantic HTML view-only menu
│       ├── hero-video.mp4       # Video asset for menu banner
│       └── restaurant_menu_data.json # Bundled zero-network fallback dataset
├── src/                          # Main React 18 + TypeScript application
│   ├── admin/                   # Owner-only Admin Panel CMS
│   │   ├── adminApi.ts          # Authenticated fetch client with CSRF token handling
│   │   ├── adminCache.ts        # Memory-only admin cache backed by lib/resourceCache.ts
│   │   ├── AdminApp.tsx         # Root admin application router & session gate
│   │   ├── AdminDashboard.tsx   # Analytics, scan KPIs, peak hours & review stats
│   │   ├── AdminLayout.tsx      # Responsive desktop sidebar / mobile dock & Ctrl+K jump
│   │   ├── AdminLogin.tsx       # Rate-limited authentication screen with Remember Me
│   │   ├── AdminMenus.tsx       # Menu shell delegating sub-panels to src/admin/menus/*
│   │   ├── menus/               # Modular Dishes, Categories, Trash, Video, Buttons & Modals
│   │   ├── AdminQRCodes.tsx     # Dynamic QR management & PDF generator
│   │   ├── AdminReviews.tsx     # Review options chips & Google URL settings
│   │   ├── AdminSettings.tsx    # Owner credentials, pricing & full/content JSON exports
│   │   ├── AdminWebsite.tsx     # Website CMS shell delegating tabs to src/admin/website/*
│   │   └── website/             # Modular Popular Dishes, Contact/Footer & Legal/SEO tabs
│   ├── components/              # Public reusable UI components (Hero, Navbar, ErrorBoundary, CookieBanner)
│   ├── lib/                     # consent, resourceCache, swrCache, structuredData, publicSite, hooks
│   ├── pages/                   # Public sub-pages (About, Gallery, Contact, FAQ, Legal, Review)
│   ├── styles/tokens.css        # Shared brand design tokens and typography
│   ├── siteConfig.ts            # Bundled fallback site configuration
│   ├── App.tsx                  # Public application router, SpeedInsights gate & RouteErrorBoundary
│   └── main.tsx                 # React DOM entry point + stale chunk reload guard
├── server/                       # Unified Express 5 backend server
│   ├── assets/qr-templates/     # Custom printable Menu & Review QR stand SVG/PNG templates
│   ├── config/                  # Env loader, constants & route-scoped CSP config
│   ├── controllers/             # Gemini AI review streaming controller
│   ├── db/
│   │   ├── connection.js        # Dual-engine PostgreSQL/SQLite query & fallback wrapper
│   │   ├── migrations.js        # Schema migrations (22 tables, SCHEMA_VERSION '2026-12-06-v1')
│   │   ├── integrity.js         # Non-blocking orphan row diagnostic audit
│   │   └── seed.js              # Idempotent seed script for initial owner & data
│   ├── lib/                     # Public SWR cache helpers & safe JSON parsing
│   ├── index.js                 # Express server bootstrap, keepalive prune hook & SPA fallback
│   ├── middleware/              # Auth/CSRF, shared DB rate limiters, route CSP headers, errors
│   ├── services/                # Analytics SQL agg/retention, media refcounting, pricing, QR/PDF, exports, AI
│   ├── validation/              # Zod request validation schemas
│   └── routes/
│       ├── index.js             # Unified router mounting public & /api/admin pipelines
│       ├── adminRoutes.js       # Require-auth gate + post-auth 2xx public cache invalidation
│       ├── admin/               # Modular catalog, dashboard, QR, website, review, system routes
│       ├── authRoutes.js        # Login (with 30d Remember Me), logout, session check, credentials
│       └── publicRoutes.js      # Public cached endpoints, /contact, beacons & /qr/:code redirects
├── tests/                        # Automated Node & Playwright test suites
│   ├── helpers/credentials.mjs  # Explicit test credential helper for local/CI Playwright runs
│   ├── security-and-integrity.test.mjs # Unit, security & API integration suite (test:unit)
│   ├── audit-runner.js          # Full E2E audit suite
│   └── smoke.js                 # Rapid Playwright smoke test runner (supports SMOKE_SKIP_ADMIN)
├── scripts/                      # Operational CLI utilities
│   ├── reset-password.js        # CLI owner password reset tool
│   ├── static-checks.js         # Security, asset, and syntax auditor
│   ├── prerender-menu.mjs       # Static menu HTML & JSON-LD prerenderer
│   └── validate-schema.mjs      # Schema.org JSON-LD validator
├── docs/                         # Handover, guides, and architectural documentation
│   ├── HANDOVER.md              # This technical guide
│   ├── ADMIN_GUIDE.md           # Non-technical restaurant owner operations guide
│   ├── AUDIT_REPORT.md          # Complete test evidence and defect log
│   ├── INVENTORY.md             # Complete routes, endpoints, and schema inventory
│   ├── design-reference/        # Original Figma/spec design mockups
│   └── screenshots/             # Showcase screenshot assets
├── .github/workflows/ci.yml      # GitHub Actions verification workflow
├── .env.example                 # Environment configuration template
├── package.json                 # Project dependencies & operational scripts
├── tsconfig.json                # TypeScript project configuration
└── vite.config.ts               # Vite bundler, proxy & dev server settings
```

---

## 2. Environment Variables Reference

Copy `.env.example` to `.env` in the project root. Secrets must never be committed to source control.

| Variable | Scope | Required | Default | Description |
|---|---|---|---|---|
| `PORT` | Server | Optional | `3001` | Port on which the unified Express server listens. |
| `ALLOWED_ORIGIN` | Server | Optional | `http://localhost:5173` | Allowed CORS origins (comma-separated) for browser API requests. |
| `DATABASE_URL` | Server | Optional | *(empty)* | PostgreSQL connection URI (`postgres://user:pass@host:5432/dbname`). If omitted, server automatically falls back to local SQLite at `data/restaurant.db`. |
| `ADMIN_EMAIL` | Server | Required | `owner@amolvegresto.in` | Initial owner account email seeded on the first boot. |
| `ADMIN_INITIAL_PASSWORD` | Server | Required (first seed) | *(none — required)* | Initial owner password for first-time seeding (`seed.js` rejects empty values; ignored once owner exists). |
| `IP_HASH_SALT` | Server | Required in prod | *(required)* | Cryptographic salt used for anonymized scan hashes and shared DB AI quota keys (`ai_usage`). |
| `CLOUDINARY_CLOUD_NAME` | Server | Optional | *(empty)* | Cloudinary cloud identifier for media uploads. |
| `CLOUDINARY_API_KEY` | Server | Optional | *(empty)* | Cloudinary API Key. |
| `CLOUDINARY_API_SECRET` | Server | Optional | *(empty)* | Cloudinary API Secret (server-side only, never expose to client). |
| `AI_API_KEY` | Server | Optional | *(empty)* | Google Gemini API Key for AI review enhancement (falls back gracefully to templates if unset). |
| `AI_MODEL` | Server | Optional | `gemini-2.5-flash` | Gemini model ID used by the review polish pipeline. |
| `RATE_LIMIT_PER_MIN` | Server | Optional | `12` | Maximum AI review generation requests allowed per minute per hashed client IP. |
| `RATE_LIMIT_PER_DAY` | Server | Optional | `300` | Maximum daily AI review generation requests allowed per hashed client IP. |
| `ANALYTICS_RETENTION_DAYS` | Server | Optional | `400` | Days to retain `scans` and `review_events` before automatic keepalive pruning. |
| `ALLOW_EPHEMERAL_SQLITE` | Server | Optional | `false` | Opt-in flag allowing SQLite fallback when `DATABASE_URL` is omitted in production/preview. |
| `SITE_URL` | Server | Optional | `https://amolvegresto.in` | Canonical site URL for QR code URLs and CORS allowlist. |
| `GOOGLE_SITE_VERIFICATION` | Build | Optional | *(empty)* | Optional Google Search Console verification meta tag injected during build. |
| `BING_SITE_VERIFICATION` | Build | Optional | *(empty)* | Optional Bing Webmaster verification meta tag injected during build. |

---

## 3. Database Operations & Dual-Engine Architecture

The database client (`server/db/connection.js`) features a resilient dual-engine design:
1. **PostgreSQL**: Activated automatically when `DATABASE_URL` is configured in `.env`. Utilizes `pg.Pool` with connection pooling and parameterized queries (`$1, $2`).
2. **SQLite**: Activated automatically when `DATABASE_URL` is absent (or unreachable on startup). Uses Node's built-in `node:sqlite` (`DatabaseSync`) stored at `data/restaurant.db` (overrideable via `SQLITE_DB_PATH` for isolated test runs) and safely expands positional `$N` placeholders.

### Key Operations:
- **Run Migrations**: `npm run migrate` executes `server/db/migrations.js` to establish all 22 tables and indexes (`SCHEMA_VERSION = '2026-12-06-v1'`) cleanly with additive `IF NOT EXISTS` DDL.
- **Retention & SQL Analytics**: Dashboard scan metrics use dialect-explicit SQL `GROUP BY` aggregation (`server/services/analyticsService.js`) capped at 150 recent rows; `/api/keepalive` runs `pruneAnalyticsIfDue()` at most every 23 hours to prune analytics older than `ANALYTICS_RETENTION_DAYS` (400d) plus expired sessions/lockouts/quotas.
- **Seed Baseline Data**: `npm run seed` executes `server/db/seed.js` idempotently (will not overwrite existing records).
- **SQLite Database Backup**: Back up the single file `data/restaurant.db`.
- **Switching from SQLite to PostgreSQL**: Provide a valid `DATABASE_URL` in `.env` and execute `npm run migrate && npm run seed`. All query wrappers adapt parameterized syntaxes safely across both engines.

---

## 4. Authentication, Sessions & Security Model

- **Password Hashing**: Uses `bcryptjs` with salt rounds = 12.
- **Session Tokens**: Cryptographically random 64-character hexadecimal tokens stored in the `sessions` table as `<token>:<csrf>` and validated via strict hex format checks + exact prefix matching (zero `LIKE` wildcard surface). Memory fallback checks expiration and activates only when DB is offline.
- **Session Cookie**: Cookie name `amol_admin_session`. Properties: `httpOnly: true`, `Secure: true` in production/HTTPS, `SameSite: Lax` (switching automatically to `SameSite: None; Secure` on cross-site HTTPS origin requests), default 1-day session or persistent 30-day expiry with **Remember Me**.
- **CSRF & Cache Integrity**: All non-GET admin mutations require an active session plus a matching `x-csrf-token` header generated on login. Password updates revoke all other active sessions. Public cache invalidation runs strictly after authentication succeeds and only on `2xx` mutations (`adminRoutes.js`).
- **CORS & Proxy**: Trust proxy enabled (`app.set('trust proxy', 1)`). CORS restricts origins to `ALLOWED_ORIGIN`, `SITE_URL`, Vercel deployment URLs (`VERCEL_URL` / `VERCEL_BRANCH_URL`), and localhost dev origins in non-production.
- **Rate Limiting**:
  - Admin login: 5 failed attempts per 15 minutes per IP+email, resulting in a temporary HTTP 429 lockout.
  - Review AI generation: `RATE_LIMIT_PER_MIN` (12/min) & `RATE_LIMIT_PER_DAY` (300/day) persisted across serverless instances via hashed IP keys in `ai_usage` (in-memory fallback if DB offline).
  - QR scan telemetry: 30 scan inserts/minute per IP (`/q/:code` and `/qr/:code` redirects **never** return HTTP 429 on bursts).
  - Review funnel events: 30 requests/minute per IP via bounded `boundedSet` limiter, accepting both JSON and URL-encoded `sendBeacon` payloads (`URLSearchParams`).
  - QR asset downloads: 40 requests/minute per IP (authentication required).
  - Contact inquiries: 5 requests per 10 minutes per IP.
- **Security Headers**: Enforced across both Express (`securityHeaders.js`) and `vercel.json`:
  - `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload` (production).
  - Route-scoped enforced CSPs: `CSP_PUBLIC` (`script-src 'self' https://va.vercel-scripts.com`), `CSP_ADMIN` (strict `script-src 'self'`), and `CSP_MENU` (allows menu template inline handlers). Trusted Types `Content-Security-Policy-Report-Only` is emitted only on non-API HTML routes.

---

## 5. Media Pipeline: Cloudinary Direct Uploads & Reference Counting

To avoid server memory exhaustion and bypass proxy upload limits, media uploads follow a **direct browser-to-cloud signed architecture**:
1. Client requests a cryptographic upload signature from `POST /api/admin/cloudinary-sign` (session required).
2. Server validates folder whitelist (`amol-veg-resto/menu`, `amol-veg-resto/dishes`, `amol-veg-resto/gallery`, `amol-veg-resto/popular`, `amol-veg-resto/seo`, plus legacy `restaurant/*` compatibility) and returns a timestamped HMAC signature.
3. Client browser uploads directly to `https://api.cloudinary.com/v1_1/<cloud_name>/auto/upload` with live upload progress bar.
4. Server performs **reference-counted asset cleanup** (`server/services/mediaService.js`) after DB writes commit: shared `public_id`s referenced by duplicated dishes, popular items, gallery items, or menu videos are never deleted until zero database references remain.

---

## 6. AI Review Booster & Fallback Resilience

The AI review enhancement pipeline (`POST /api/generate-review` / `POST /api/public/generate-review`) utilizes Google Gemini (`gemini-2.5-flash` via REST endpoint):
- **Streaming Pipeline**: Uses Server-Sent Events (SSE) `text/event-stream` for instantaneous token streaming (<5s completion).
- **Strict Guardrails**: Disallows arbitrary user prompts; strictly constructs prompts based on verified database options (`review_options`) and chosen star counts.
- **Resilience Fallback**: If network fails, Gemini API returns an error, or the model times out, the client immediately falls back to the local template phrase engine (`reviewTemplates.js`) with zero user disruption.

---

## 7. Production Deployment Runbook

### Recommended Targets:
- **Vercel** (`vercel.json` + serverless entrypoint `api/index.js`) or **Render** (`render.yaml`).
- **Ubuntu VPS (Nginx + PM2)** running `node server/index.js`.

### Build and Start Commands:
- **Build Command**: `npm run build`
- **Start Command**: `npm run server`

### Standard Reverse Proxy Configuration (Nginx):
```nginx
server {
    listen 80;
    server_name amolvegresto.in;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_buffering off; # Required for SSE streaming
    }
}
```

---

## 8. Operational Troubleshooting & Secret Rotation

- **Lost Owner Password**: Run `npm run reset-password` via SSH/CLI (`RESET_PASSWORD="..." npm run reset-password`).
- **Rotating Credentials / Revoking Sessions**: Update email/password in **Admin > Settings > Account** (`PUT /api/admin/auth/credentials`); updating the password automatically revokes all other active sessions. Before final client handover, rotate `DATABASE_URL` password, `AI_API_KEY`, `IP_HASH_SALT`, and the owner login password.
- **Supabase + Vercel Serverless Note**: Vercel Serverless Functions require an IPv4-compatible PostgreSQL endpoint. Use your Supabase **Transaction/Session Pooler URI** (`*.pooler.supabase.com:6543` with `DATABASE_SSL=true`) rather than a direct IPv6-only `db.*.supabase.co` host.
- **Single-Source Legal & Consent-Gated Analytics**: Legal policies, FSSAI defaults, and optional telemetry toggle live in [`legal.config.js`](../legal.config.js). `CookieBanner` (`LEGAL_CONFIG.ANALYTICS.enabled = true`) manages user choice via `src/lib/consent.ts` and strictly gates `<SpeedInsights />` telemetry loading on opt-in (`consent === 'accepted'`).
- **Google Place ID & New Menu Admin Tools**: Default review redirect targets Place ID `ChIJs1lJkU3bxTsRjoXzzGtpTJw` (`https://search.google.com/local/writereview?placeid=ChIJs1lJkU3bxTsRjoXzzGtpTJw`) and can be managed live in **Admin > Reviews > Google Link**. **Admin > Menus** also includes **Import CSV** (`/api/admin/dishes/import`), **Trash** restore/purge (`/api/admin/dishes/trash`), and optional per-dish `order_url` & `video_url` overrides.
- **QR Stand Exports & Scan Integrity (`server/services/qrService.js`, `server/routes/publicRoutes.js`)**: Dynamic QR codes encode permanent `/qr/:slug` redirects, exclude admin `?test=1` links, `HEAD` probes, prefetches, `/admin` referers, and bots/link previewers from `scans`, and render custom orange leaf-squircle QR codes embedded onto `menu-stand.svg` and `review-stand.svg` for `Stand PDF` (300 DPI + vector QR), `Stand SVG`, `Stand PNG`, and standalone `QR PNG`/`QR SVG` downloads.
- **Verification**: Run unit/security tests with `npm run test:unit`, typechecking with `npm run lint`, production build with `npm run build`, static checks with `node scripts/static-checks.js`, schema checks with `npm run seo:validate`, and Playwright smoke tests with `npm test`.

