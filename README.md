# GovCon360 Web Platform

GovCon360 is a government contracting research and customer-management web app. Its React frontend brings account management, customer requests, market intelligence and lead-prospecting screens into one browser application.

> **Repository scope:** This workspace contains the React/Vite frontend, a Spring Cloud API gateway, and two Nginx proxy configurations. The Keycloak server, Liferay DXP server, Spring Boot business APIs and their databases are external services; their application implementations and database schemas are not included here.

**Live demo:** Not configured in this repository. The sample local domains are `app.react.local.com` and `liferay.react.local.com`.

## Features

- B2B/B2C client list, create/edit forms, pagination, delete and activate/deactivate actions.
- Customer content and market-intelligence lists for awards, solicitations, contracts, vehicles, vendors, agencies, offices and people.
- Lead discovery pages for SAM.gov leads, procurement notices and recompetes, plus a lead workspace and find-and-nurture view.
- Administration pages for affiliate, demo, collaboration, contact and user-feedback requests.
- Blogs and downloads pages. Downloads currently use local mock handlers; administration request actions also use in-memory state.
- Keycloak OIDC login for the app and a separate Liferay PKCE flow for Liferay content calls.

## Technology

| Layer | Technology | Role |
|---|---|---|
| Frontend | React 19, React Router 8, Vite 8 | SPA and route-based screens |
| UI / forms | Tailwind CSS 4, Formik, Yup | Styling and form validation |
| Browser API state | TanStack Query 5 is installed; usage is limited to configured feature providers | Request/query state |
| Frontend identity | `react-oidc-context`, `oidc-client-ts` | Keycloak OIDC and Liferay OAuth helper flows |
| Edge | Nginx 1.27 Alpine | HTTPS termination, reverse proxy, headers and request limits |
| API perimeter | Java 21, Spring Boot 3.4.3, Spring Cloud Gateway 2024.0.0 | JWT validation, routing, rate limiting and resilience |
| Gateway state | Redis 7 Alpine | Distributed gateway rate-limit buckets |
| Content / business services | Liferay DXP and Spring Boot APIs | External upstreams, not included here |

## Architecture

```mermaid
flowchart LR
  Browser[Browser] --> Edge[Nginx edge / Vite host]
  Edge --> SPA[React + Vite SPA]
  SPA --> KC[Keycloak OIDC]
  SPA --> LProxy[Nginx Liferay proxy]
  LProxy --> Liferay[External Liferay DXP]
  SPA --> GW[Spring Cloud API Gateway]
  GW --> Redis[(Redis rate-limit state)]
  GW --> Spring[External Spring Boot APIs]
  SPA --> Lead[/lead-api route/]
  Lead --> Liferay
```

The browser app has three frontend API paths: Liferay Object/content requests, `/api/**` business requests through the Spring gateway, and `/lead-api/leadworkspaceitems` which the Vite proxy rewrites to Liferay Objects in configured Vite development/preview mode. Deployment must route these paths to their intended upstreams.

## Quick Start

Run the frontend alone (requires external identity/API services for authenticated features):

```powershell
cd govcon360-web
npm ci
Copy-Item .env.example .env.local
# Configure the required Vite proxy upstreams in .env.local.
npm run dev
```

Open `http://localhost:5173` or use the documented HTTPS Nginx domain after configuring its certificate, host mapping and upstream. The Vite config requires `API_GATEWAY_BASE_URL` to be set when it starts.

Start the API gateway separately after creating `api-gateway/.env` from `.env.example` and setting upstream/key values:

```powershell
cd api-gateway
Copy-Item .env.example .env
docker compose up -d --build
```

See [Setup](#local-setup) for prerequisites and the complete order. Never commit `.env` files, passwords, private keys or real tokens.

## Documentation

The complete guides are included below in this README, so GitHub displays the project documentation directly on the repository page.

| Read order | Section | What it covers |
|---:|---|---|
| 1 | [Setup](#local-setup) | Local prerequisites and startup |
| 2 | [Architecture](#system-architecture) | Components, boundaries and request flows |
| 3 | [Frontend](#frontend-guide) | App bootstrap, routing and frontend patterns |
| 4 | [Features](#features-and-current-behavior) | Screens and current behavior |
| 5 | [API](#api-and-integration-reference) | API clients, paths and ownership |
| 6 | [Authentication](#authentication-and-tokens) | Keycloak, Liferay and gateway tokens |
| 7 | [Infrastructure](#infrastructure-guide) | Nginx, gateway, Redis and dependencies |
| 8 | [Configuration](#configuration-reference) | Environment variables and proxy map |
| 9 | [Deployment](#deployment-guide) | Deployment topology and checks |
| 10 | [Folder structure](#folder-structure) | Repository contents |
| 11 | [Troubleshooting](#troubleshooting) | Common login, proxy and API issues |
| 12 | [Code guide](#code-guide) | Main files and common changes |
| 13 | [Implementation status](#implementation-status) | Implemented, mock-backed and external areas |

## Scripts

From `govcon360-web/`:

```bash
npm run dev      # Vite development server (port 5173)
npm run build    # Production static bundle in dist/
npm run preview  # Preview built bundle with Vite
npm run lint     # ESLint
```

Gateway container commands are described in [Deployment](#deployment-guide). Nginx Compose projects must be considered together because both sample proxy Compose files publish host ports 80 and 443.

## Out of scope / not provided

- No production API endpoint inventory or business-service controller source is included; frontend paths document the client contract only.
- No PostgreSQL, MySQL or other application database schema is present in this workspace.
- No Keycloak realm export, Liferay DXP installation/configuration bundle or full Spring Boot business API source is included.
- A number of pages are mock-backed or client-memory-backed. Do not treat those as durable production storage.

---

# Complete project guides

---

## Local setup

## What is needed

- Node.js compatible with the installed Vite 8 toolchain and npm.
- Docker Desktop / Docker Compose for `api-gateway`, Redis and either Nginx proxy.
- Reachable Keycloak, Liferay DXP and Spring Boot business API services. These are external to this workspace.
- For local HTTPS hostnames, `mkcert`, a trusted local certificate and host-file/DNS entries.

## 1. Frontend

```powershell
cd govcon360-web
npm ci
Copy-Item .env.example .env.local
```

Edit `.env.local` using [Configuration](CONFIGURATION.md). The current Vite config calls `apiGatewayProxy(env)` while loading, so `API_GATEWAY_BASE_URL` is required even when you only want to work on screens. Configure `KEYCLOAK_PROXY_TARGET`, Liferay URLs and lead proxy settings if those routes are needed. The current example file is incomplete for lead proxy configuration; see the variable list in Configuration.

Start and open:

```powershell
npm run dev
```

Vite listens on port 5173. `http://localhost:5173` is allowed by the gateway CORS configuration. For `https://app.react.local.com`, configure the Nginx edge host mapping, certificate, and real frontend upstream. The checked-in `nginx-edge/docker-compose.yml` currently starts dummy SPA containers for proxy tests; its `.env.example` points to those dummy containers.

## 2. API gateway and Redis

In a separate terminal:

```powershell
cd api-gateway
Copy-Item .env.example .env
```

Edit `.env` and supply valid `KEYCLOAK_JWK_SET_URI`, issuer/client, `SPRING_BOOT_BASE_URL`, Spring token JWKS URL (or explicitly selected HS256 secret) and a strong shared secret. Then:

```powershell
docker compose up -d --build
docker compose ps
Invoke-RestMethod http://localhost:8090/actuator/health
```

Expected health response is `status: UP`. Gateway does not provide the Spring Boot API itself; configure a separately running backend reachable from the gateway container.

## 3. Liferay HTTPS proxy (optional)

`nginx-liferay` is an independent proxy to a Liferay DXP server. Configure its `.env` with the Liferay host and port, create the certificate files expected by `LIFERAY_DOMAIN`, and start it with Docker Compose. The proxy only serves Liferay; it does not start Liferay.

**Port conflict:** `nginx-liferay` and `nginx-edge` each publish `80:80` and `443:443`. They cannot both bind the same host ports on one machine simultaneously. Use separate hosts, different host ports/domains with an intentional front proxy, or change the Compose bindings and routing.

## 4. Start order

1. Start/reach external Keycloak, Liferay and Spring Boot API services.
2. Start gateway + Redis if using `/api/**`.
3. Start Liferay proxy if using its HTTPS domain.
4. Start Vite frontend.
5. Start the edge proxy only after its upstreams and port ownership are configured.

## 5. Common commands

```bash
# frontend, inside govcon360-web
npm run dev
npm run build
npm run preview
npm run lint

# gateway, inside api-gateway
docker compose up -d --build
docker compose logs -f api-gateway
docker compose ps
```

Never put private credentials in `VITE_*` variables: Vite embeds `VITE_*` values in browser code. Server-side Vite proxy variables without the prefix remain server-side, but still use local ignored env files and avoid committing secrets.

---

## System architecture

## Scope and deployable pieces

This workspace contains four source/deployment areas:

1. `govcon360-web`: React/Vite single-page application.
2. `api-gateway`: Spring Cloud Gateway and its Redis companion service.
3. `nginx-edge`: HTTPS edge proxy for the React app and optional Keycloak path.
4. `nginx-liferay/nginx-liferay`: separate HTTPS proxy for an external Liferay DXP server.

Keycloak, Liferay DXP, Spring Boot business APIs and their databases are not implemented here. They must be provisioned independently.

## Component diagram

```mermaid
flowchart TB
  U[Browser] -->|HTTPS app.react.local.com| E[Nginx edge]
  E --> SPA[React 19 / Vite SPA]
  E -. optional /keycloak proxy .-> KC[External Keycloak]
  SPA -->|OIDC Authorization Code + PKCE| KC
  SPA -->|PKCE token + /o/c/*| LP[Nginx Liferay HTTPS proxy]
  LP -->|HTTP upstream| LF[External Liferay DXP]
  SPA -->|/api/**; Keycloak exchange then Spring token| GW[Spring Cloud Gateway :8090]
  GW --> R[(Redis 7)]
  GW -->|forward /api/**| SB[External Spring Boot APIs]
  SPA -->|/lead-api/leadworkspaceitems| VP[Vite dev/preview proxy]
  VP -->|rewrite /o/c/leadworkspaceitems| LF
```

## Browser flow

1. Browser downloads the SPA, normally through the edge proxy.
2. `AuthProvider` initializes the OIDC client. `AuthGuard` sends an unauthenticated user to Keycloak and keeps the requested return path in OIDC state.
3. After Keycloak login, the app returns to the local React origin and renders the route under `AppLayout`.
4. A Liferay request uses the separate Liferay PKCE flow/token. A `/api/**` business request uses the gateway client, which exchanges the Keycloak token for a Spring API token. Lead Prospector uses the same-origin `/lead-api/...` route, which the configured Vite proxy maps to Liferay Objects.
5. Feature API modules map backend responses to frontend-friendly models; components render or update UI state.

## API boundaries

| Browser path / target | Frontend caller | Intended service |
|---|---|---|
| `https://liferay.react.local.com/o/c/clients`, `/o/c/blogs` | `accountsApi`, Blogs page via `liferayFetch` | Liferay DXP Objects |
| `/api/spend-insights/...`, `/api/entities/...` | `marketIntelApi` via `gatewayClient` | Gateway then external Spring Boot APIs |
| `/lead-api/leadworkspaceitems...` | `leadProspectorApi` using `fetch` | Vite proxy rewrites to Liferay Objects when Vite proxy is active |
| Downloads module functions | downloads API wrapper | Local mock handlers today |
| Administration request actions | request store/hooks | Local in-memory module state today |

An API path used in frontend code does not prove the corresponding external service exists or is deployed. Configure matching upstreams at the hosting edge in production.

## Gateway security and resilience

- Gateway checks `OPTIONS` and actuator/fallback routes under configured rules; it authenticates `/api/**` calls.
- Token exchange path uses a Keycloak JWT decoder with issuer/time and configured `azp` client checks (optional audience check).
- Other `/api/**` routes use Spring token validation: JWKS if `SPRING_JWT_MODE=JWKS` and URI configured, otherwise HS256.
- Gateway rate limits via Redis: general API 20 requests/sec with burst 40; refresh 2/sec with burst 5.
- A global filter removes incoming `X-Gateway-Secret` and `X-User-Id`, injects trusted values and a correlation ID, and logs path/status/latency.
- Circuit breaker has an 8-second timeout for the general Spring API route and a structured fallback.

The sample README describes upstream token issuance/refresh behavior; token semantics and the actual business endpoint response bodies are implemented in the external Spring Boot backend, not in this repository.

## Persistence / state

No application database service or schema is in this workspace. Redis stores gateway rate-limit state. The browser uses `localStorage` for OIDC state and the Liferay access token module keeps its access token in memory. Saved lead filters and administration changes use JavaScript module-level `Map` state in the current source and are not durable across reloads.

---

## Frontend guide

## Stack

- React 19 + React DOM 19
- React Router 8 (`createBrowserRouter`)
- Vite 8 + React plugin
- Tailwind CSS 4 via `@tailwindcss/vite`
- TanStack Query 5 (provider currently used in AccountsRoot)
- Formik + Yup for account forms and validation
- `react-oidc-context` and `oidc-client-ts` for OIDC
- Inter font package

## Startup path

`src/main.jsx` mounts React, wraps the app in `AuthProvider`, and loads global CSS. It skips Keycloak sign-in callback handling on `/liferay/callback` so Liferay's OAuth code is not processed as a Keycloak code. `src/app/App.jsx` places `AuthGuard` around `RouterProvider`.

`AuthGuard` checks the Keycloak authentication/token state, starts an OIDC redirect when needed, handles access-token expiry, and coordinates a one-time Liferay portal sign-in hop. It shows loading/error states before route content.

## Router and layout

`src/app/router.jsx` defines `/liferay/callback`, the root `AppLayout`, feature route arrays, placeholder routes and a not-found route. The root path redirects to `/accounts`. `AppLayout` supplies common header/navigation/footer around its child route.

## Feature pattern

Feature code is grouped under `src/features/<feature>/` with route registration, pages, components, API functions, hooks, config, utilities and mock handlers as needed. Pages compose feature components and call API modules. Shared auth/API helpers are in `src/auth` and `src/shared/api`.

## Frontend API helpers

- `gatewayClient.js`: requires paths starting `/api/`; exchanges Keycloak token for a Spring API token, sends authenticated JSON requests, retries a 401 once, and maps 429/503 failures to readable errors. Empty `VITE_API_GATEWAY_URL` means same-origin.
- `liferayAuth.js`: Liferay public client PKCE login, callback token exchange, bearer requests to the configured Liferay origin, and one 401 re-login attempt.
- `liferayApi.js`: constructs Liferay Object paths such as `/o/c/clients`.
- `leadProspectorApi.js`: direct same-origin `fetch()` to `/lead-api/leadworkspaceitems`; the Vite dev/preview server rewrites it to Liferay Objects.
- `downloadsApi.js`: wrapper around mocks; replace when a real download service contract is available.

## Forms and data handling

Accounts form uses Formik/Yup schemas and wizard components. `accountsApi` maps Liferay fields to row/form models and converts values back to Liferay payload fields. Market-intelligence mapping unwraps common backend envelopes and passes through abort signals. Lead mapping/filter/date utilities are in the customer-content `utils` directory.

Do not assume all forms use a server API. Administration request data and saved lead filters include in-memory stores and need durable backend integrations if persistence is required.

## Development workflow

```bash
npm ci
npm run dev
npm run lint
npm run build
npm run preview
```

`vite.config.js` exposes the server on port 5173, permits `app.react.local.com`, and proxies selected Liferay, gateway, lead and Keycloak paths. See [Configuration](CONFIGURATION.md) because some proxy settings are server-only.

---

## Features and current behavior

Routes below are relative to the app origin and usually render inside the shared `AppLayout`.

## Accounts

| Route | Use |
|---|---|
| `/accounts` | Account list with B2B/B2C selection, pagination, edit/delete/status actions |
| `/accounts/new` | Create client form |
| `/accounts/:id/edit` | Edit client form |

Data calls use Liferay Objects collection `clients`. `accountsApi` fetches pages, normalizes account fields, and sends create/edit/delete/status updates. The current status toggle sends only `clientStatus` as a partial PATCH. Account status updates are persisted by Liferay if the upstream accepts the contract.

## Customer content and market intelligence

| Route | Use |
|---|---|
| `/customer-content` | Customer-content feature landing page |
| `/data/:type` | Configured dataset list / filters |
| `/data/awards/:awardId` | Award details |
| `/data/solicitations/:solicitationNumber` | Solicitation details |
| `/data/vehicles/:contractKey` | Vehicle details |
| `/data/contracts/:contractNumber` | Contract details |

Configured market-intelligence endpoints include `/api/spend-insights/awards`, `/solicitations`, `/contracts`, `/vehicles` and `/api/entities/vendors`, `/agencies`, `/offices`, `/people`. Requests use `gatewayClient` and therefore require gateway token exchange and matching external Spring API routes.

## Lead Prospector

| Route | Use |
|---|---|
| `/lead-workspace` | Leads marked for workspace and status groups |
| `/find-and-nurture` | Lead discovery / nurture workflow |
| `/procurement-notices` | Procurement-notice leads |
| `/sam.gov-leads` | SAM.gov lead category |
| `/recompetes` | Recompete lead category |

The lead client fetches paginated `/lead-api/leadworkspaceitems` records and maps them into frontend lead models. Workspace operations patch `isWorkspaceItem` and `leadWorkspaceStatus`. Category pages filter the returned leads in the frontend. This route is rewritten by Vite's dev/preview proxy; production Nginx needs an equivalent route if the app is deployed as static assets.

Saved lead filter APIs are currently in-memory `Map` state scoped by account and page title; filter data is lost when the page/module reloads.

## Administration

Routes cover affiliate, demo, collaboration, contact and user-feedback request lists and creation forms; a generic request detail route is `/administration/requests/:requestType/:requestId`, with `/administration/emails` for email UI. The request store and permissions state are in browser memory. The current source does not establish a durable server API for these actions.

## Blogs and downloads

- `/blogs`: Liferay blogs Object collection.
- `/downloads`: current list/download/delete functions use `features/downloads/mocks/handlers.js`; no durable download API is configured.

## Other / placeholder routes

`/data-management`, `/commerce`, `/marketing-management`, `/marketing-accelerator`, `/small-business-data`, `/resource-center`, `/notifications` and `/profile` are placeholder title pages in the current top-level router. They are route placeholders rather than complete feature implementations.

---

## API and integration reference

This file documents frontend request paths and the gateway routes present in the workspace. The Spring Boot business API and Liferay server are external, so the backend controller implementations and full response schemas are not available here.

## Frontend request clients

| Client / file | Base/path | Auth | Used by |
|---|---|---|---|
| `liferayFetch` (`src/auth/liferayAuth.js`) | `https://liferay.react.local.com` + Liferay path | Liferay PKCE bearer token | Accounts and Blogs |
| `gatewayFetch` (`src/shared/api/gatewayClient.js`) | `VITE_API_GATEWAY_URL` + `/api/**` | Exchanges Keycloak token, then Spring API bearer token | Market intelligence |
| direct fetch (`leadProspectorApi.js`) | `/lead-api/leadworkspaceitems` | Vite proxy can add configured Basic auth to upstream; browser function itself does not attach Liferay bearer token | Lead Prospector |
| downloads wrapper | Mock handler functions | None | Downloads page |

## Liferay Object paths

### Clients

`accountsApi` uses `/o/c/clients` through `liferayObjectUrl("clients", path)` and `liferayFetch`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/o/c/clients?page={page}&pageSize=200` | Fetch all available pages, then filter/page by B2B/B2C in the frontend |
| GET | `/o/c/clients/{id}` | Read account for edit/status toggle |
| POST | `/o/c/clients` | Create account from mapped form payload |
| PATCH | `/o/c/clients/{id}` | Edit account |
| PATCH | `/o/c/clients/{id}` with `{ clientStatus }` | Activate/deactivate; partial update |
| DELETE | `/o/c/clients/{id}` | Delete client |

### Blogs

The Blogs page calls Liferay Object collection `/o/c/blogs/` with paging and query parameters assembled by the page. Inspect `features/blogs/pages/Blogs.jsx` for exact current parameter names and table behavior; the collection and method are direct Liferay calls using `liferayFetch`.

### Leads (through configured Vite proxy)

The browser-side URL is `/lead-api/leadworkspaceitems`. In `vite.config.js`, it is rewritten to `/o/c/leadworkspaceitems` and sent to `LIFERAY_LEAD_BASE_URL`. A Basic `Authorization` header is added by the server-side Vite proxy only when both `LIFERAY_LEAD_USERNAME` and `LIFERAY_LEAD_PASSWORD` are present.

| Method | Browser path | Purpose |
|---|---|---|
| GET | `/lead-api/leadworkspaceitems/?page={n}&pageSize=100` | Fetch all lead pages; frontend deduplicates by ID |
| PATCH | `/lead-api/leadworkspaceitems/{leadId}` with `{ "isWorkspaceItem": true }` | Add lead to workspace |
| PATCH | same path with `{ "isWorkspaceItem": false }` | Remove lead from workspace |
| PATCH | same path with `{ "leadWorkspaceStatus": { "key": "InEvaluation" } }` | Change workspace status; supported status keys map from UI status |

Account code is validated in the frontend function signature, but current request URLs do not add it as a query parameter or path segment. Backend scoping therefore depends on the API behavior/authentication outside the visible frontend request.

## Spring API gateway paths

`api-gateway/src/main/resources/application.yml` routes `Path=/api/**` to `SPRING_BOOT_BASE_URL`. A more specific refresh route appears first. The React market-intelligence client uses these routes:

| Method | Path | Frontend caller |
|---|---|---|
| GET | `/api/spend-insights/awards` and `/.../{awardId}` | Awards list/detail |
| GET | `/api/spend-insights/solicitations` and `/.../{solicitationNumber}` | Solicitation list/detail |
| GET | `/api/spend-insights/contracts` and `/.../{contractNumber}` | Contract list/detail; optional `accountExternalReferenceCode` on detail |
| GET | `/api/spend-insights/vehicles` and `/.../{contractKey}` | Vehicle list/detail |
| GET | `/api/entities/vendors` | Vendor entity list |
| GET | `/api/entities/agencies` | Agency entity list |
| GET | `/api/entities/offices` | Office entity list |
| GET | `/api/entities/people` | People entity list |
| POST (documented gateway contract) | `/api/spend-insights/auth/token` | Exchange Keycloak access token for backend-issued Spring token |
| POST (documented gateway contract) | `/api/spend-insights/auth/refresh` | Refresh-token flow |

List query parameters assembled by `marketIntelApi` include `page`, `size`, `keyword`, `matchType`, filter field values and optional `{field}From` / `{field}To`, plus `sortBy` / `sortDir`. The exact response schema belongs to the external Spring API. Gateway configuration documents 20 req/s + burst 40 for general routes and 2 req/s + burst 5 for refresh.

Gateway routes are limited to `/api/**`; Liferay routes and the browser `/lead-api/...` path are not Spring gateway endpoints. `/actuator/health` is the gateway health route. The rate-limit key resolver uses authenticated JWT principal ID when available and otherwise the request client's remote IP.

## Mock / browser-memory integrations

- Downloads reads, delete and file retrieval call mock handlers.
- Administration requests begin from frontend-provided/mock initial data and keep edits/deletion/permissions in JS Maps.
- Saved lead filter operations keep data in a JS Map.

These are not durable APIs and have no server endpoints in this workspace.

---

## Authentication and tokens

The app has two distinct browser-facing identity flows. Keep their issuers, client configuration, callback paths and tokens separate.

## Keycloak OIDC for the React app

1. `AuthProvider` uses `src/auth/oidcConfig.js`.
2. Authority is `{VITE_KEYCLOAK_URL or current-origin /keycloak}/realms/{VITE_KEYCLOAK_REALM}`; client ID is `VITE_KEYCLOAK_CLIENT_ID`.
3. The client uses Authorization Code flow (`response_type: code`) with OIDC client PKCE behavior, scope `openid profile email`, automatic silent renew and `localStorage` user store.
4. `AuthGuard` redirects unauthenticated users to Keycloak with a same-origin `returnTo`, and sends the user back to that app route after sign-in.
5. If a Keycloak token expires and silent renew fails, the guard starts sign-in again.

The Vite `/keycloak` proxy and Nginx edge `/keycloak/` proxy are optional local routing patterns. Keycloak must be configured with the same external issuer/hostname and exact redirect URIs/web origins.

## Liferay OAuth PKCE for content APIs

`src/auth/liferayAuth.js` starts a separate Authorization Code + PKCE S256 flow at Liferay `/o/oauth2/authorize`. It stores verifier/state/return path in session storage, checks state on `/liferay/callback`, and POSTs the authorization code and verifier to `/o/oauth2/token`. The resulting access token is kept in module memory, not localStorage, and `liferayFetch` sends it to Liferay requests.

On missing/expired token it starts the login redirect. On one 401, it clears the token and retries once. A Liferay token is not a Keycloak token and should not be sent to the Spring gateway.

The separate `liferaySession.js` implements a portal session hop after a fresh Keycloak sign-in. This creates/refreshes Liferay's browser session using the configured Liferay sign-in mechanism. It has loop guards and session storage flags.

## Gateway token exchange for Spring APIs

For market-intelligence calls, `gatewayClient` reads the stored Keycloak access token and POSTs it as bearer auth to `/api/spend-insights/auth/token`. Per the gateway README, external Spring Boot returns `auth_token` and optionally `refresh_token`; the frontend caches `auth_token` in memory for 25 minutes. Business API requests use that token. A 401 triggers one fresh exchange/retry. The client translates 429/503 errors to user-facing messages.

The actual token endpoint implementation and token response fields are external to this repository; the gateway's JWT validators and route policy are included here.

## Gateway validation

- The token exchange path is validated against Keycloak JWKS and configured issuer, allowed `azp`, optional audience.
- Other `/api/**` requests are checked using configured Spring token JWKS or HS256 mode.
- Refresh path is permitted without a valid access token so a refresh token can be processed by the upstream backend; it is still rate-limited.
- The gateway strips caller-supplied `X-Gateway-Secret` and `X-User-Id`, injects its configured secret and authenticated principal ID, and adds `X-Correlation-Id`.

## Important config/security notes

- Register exact redirect URLs: app root for Keycloak; `${app-origin}/liferay/callback` for Liferay.
- Use public clients with PKCE in browser code; never embed a client secret in React.
- Keep real client secrets, shared gateway secret, Liferay proxy credentials and signing secrets out of git and Vite `VITE_*` values.
- Set HTTPS and issuer values consistently. Local `mkcert` certificates are development certificates, not public trust certificates.

---

## Infrastructure guide

## Nginx edge (`nginx-edge`)

- Nginx 1.27 Alpine container publishes host ports 80/443.
- Port 80 redirects to HTTPS. Port 443 uses the configured certificate and TLS/security snippet.
- `app.react.local.com` traffic goes to the `react_app_1` upstream; upstream config uses least-connections, keepalive and passive failover.
- `/keycloak/` can be proxied to `KEYCLOAK_UPSTREAM`.
- Provides `/nginx-health`, request/connection limits, forwarded headers and structured JSON access logs.
- Current Compose file starts two dummy SPA containers to exercise proxy behavior. Its sample upstream uses those containers, not the real React/Vite server.

## Nginx Liferay proxy (`nginx-liferay/nginx-liferay`)

- Separate Nginx 1.27 Alpine container for `liferay.react.local.com`.
- Publishes ports 80/443; redirects HTTP to HTTPS; proxies to `LIFERAY_UPSTREAM` over HTTP.
- Adds forwarded host/protocol/port/client/request headers, request and connection limits, large request/header buffers and 300-second upstream timeout.
- Handles OPTIONS preflight for the configured app origin and provides `/nginx-health`.
- The Nginx Compose service does not run or manage the Liferay DXP instance. Liferay forwarded-header settings are example files and must be copied/applied in the actual Liferay installation.

## API gateway (`api-gateway`)

Spring Cloud Gateway is a reactive WebFlux service on container port 8090. Compose builds it with Java 21 / Maven in the Dockerfile and runs a Redis 7 Alpine service. Redis health is checked before gateway startup. Gateway routes `/api/**` to `SPRING_BOOT_BASE_URL` and exposes health/info actuator endpoints.

Gateway concerns in this repo:

- OAuth2 resource server and dual JWT decoder selection (Keycloak on token exchange path; Spring token on other API paths).
- CORS for `https://app.react.local.com` and `http://localhost:5173`.
- Redis request rate limiting by authenticated principal or client IP (resolver is configured in YAML/Java bean setup; review the implementation before changing).
- Circuit breaker fallback route and 8-second time limiter.
- Global correlation/security-header filter and request log.

## Spring Boot

`api-gateway` depends on a separate Spring Boot service configured as `SPRING_BOOT_BASE_URL`, with a JWKS endpoint when using JWKS mode and API endpoints under `/api/**`. No business Spring Boot application/controllers/entities/database are in this workspace. Gateway dependencies include Spring Cloud Gateway, OAuth2 Resource Server, reactive Redis, Resilience4j circuit breaker and Actuator.

## Liferay DXP

The frontend expects Headless Object APIs, especially `clients`, `blogs` and `leadworkspaceitems`. Liferay user/client setup, Object definitions, permissions and persistent storage live on the external Liferay system. Neither Liferay nor its database is in this repository.

## Port and topology constraints

Both Nginx Compose files bind host `80:80` and `443:443`; only one can own each host port. A practical local setup can use one edge proxy with explicit routes, separate hosts/VMs, or changed published ports. The checked-in edge and Liferay setups are independent examples and are not automatically joined to one Docker network.

`host.docker.internal` is configured for containers to reach services on the Docker host. For container-to-container routing, services must share a Docker network and use the service DNS name.

---

## Configuration reference

Values below are variable names and purposes, not production secrets. Use `.env.local`/`.env` files excluded from git and replace all examples with local valid values.

## Frontend Vite (`govcon360-web/.env.local`)

### Browser-exposed `VITE_*` values

| Variable | Purpose |
|---|---|
| `VITE_KEYCLOAK_URL` | Browser-facing Keycloak base path/origin; default is current origin plus `/keycloak` |
| `VITE_KEYCLOAK_REALM` | Realm used in OIDC authority |
| `VITE_KEYCLOAK_CLIENT_ID` | Public OIDC client ID |
| `VITE_API_GATEWAY_URL` | Optional browser-facing gateway base URL; empty means same-origin `/api/...` |

Anything prefixed `VITE_` is bundled into client-side JavaScript and must be treated as public.

### Vite server/preview proxy values (not `VITE_*`)

| Variable | Purpose |
|---|---|
| `API_GATEWAY_BASE_URL` | Required by current `vite.config.js`; target for `/api/customer-content`, `/api/entities`, `/api/spend-insights` |
| `KEYCLOAK_PROXY_TARGET` | Target for `/keycloak` proxy in Vite |
| `LIFERAY_BASE_URL` | Target for `/api/clients` and `/api/blogs` rewrite rules; proxy code has a Liferay hostname default |
| `LIFERAY_USERNAME`, `LIFERAY_PASSWORD` | Optional Basic header for those Vite Liferay proxies |
| `LIFERAY_PROXY_SECURE` | Set to string `false` only when intentionally accepting an untrusted TLS certificate for local proxying |
| `LIFERAY_LEAD_BASE_URL` | Target for `/lead-api/leadworkspaceitems`; required when using Lead Prospector Vite proxy |
| `LIFERAY_LEAD_USERNAME`, `LIFERAY_LEAD_PASSWORD` | Optional Basic header for lead upstream |

The checked-in frontend `.env.example` does not currently list all values above. In particular, add `LIFERAY_LEAD_BASE_URL` and the optional lead credentials locally if that proxy is needed.

## API gateway (`api-gateway/.env`)

| Variable | Purpose |
|---|---|
| `SPRING_PROFILES_ACTIVE` | Optional dev profile; current profile adds an ngrok warning-bypass header |
| `KEYCLOAK_JWK_SET_URI` | Keycloak public signing keys, reachable from gateway container |
| `KEYCLOAK_EXPECTED_ISSUER` | Exact Keycloak `iss` claim expected by validator |
| `KEYCLOAK_ALLOWED_CLIENTS` | Allowed `azp` client IDs (comma-separated property binding) |
| `KEYCLOAK_EXPECTED_AUDIENCE` | Optional audience check |
| `SPRING_BOOT_BASE_URL` | External business API base URL, reachable from gateway container |
| `SPRING_AUTH_TOKEN_PATH` | Keycloak-token exchange path; default `/api/spend-insights/auth/token` |
| `SPRING_AUTH_REFRESH_PATH` | Refresh path; default `/api/spend-insights/auth/refresh` |
| `SPRING_JWT_MODE` | `JWKS` or fallback `HS256` mode for Spring API token validation |
| `SPRING_JWT_JWKS_URI` | Spring public JWKS endpoint when using JWKS mode |
| `SPRING_JWT_SECRET` | HS256 secret if that mode is explicitly used |
| `GATEWAY_SHARED_SECRET` | Secret injected as `X-Gateway-Secret` to the backend |
| `REDIS_HOST`, `REDIS_PORT` | Redis endpoint; Compose sets the host to `redis` and port 6379 |

## Nginx edge (`nginx-edge/.env`)

| Variable | Purpose |
|---|---|
| `DOMAIN` | Edge hostname/certificate prefix, sample `app.react.local.com` |
| `REACT_APP1_PRIMARY` | Primary SPA upstream host:port |
| `REACT_APP1_SECONDARY_LINE` | Optional literal Nginx `server ...;` line for another replica |
| `KEYCLOAK_UPSTREAM` | Keycloak host:port for `/keycloak/` |

The sample `.env.example` points the app upstream at dummy Compose test containers. Set it to the real app hosting target for a real frontend.

## Liferay Nginx (`nginx-liferay/nginx-liferay/.env`)

| Variable | Purpose |
|---|---|
| `LIFERAY_DOMAIN` | Public hostname and certificate prefix |
| `LIFERAY_UPSTREAM` | Liferay `host:port` reachable from Nginx (no scheme/path) |
| `REQ_RATE`, `REQ_BURST`, `CONN_LIMIT` | Per-IP request and connection limits |

## Frontend path routing map

| Incoming Vite path | Upstream / rewrite |
|---|---|
| `/api/clients...` | `LIFERAY_BASE_URL`, rewrite to `/o/c/clients...` |
| `/api/blogs...` | `LIFERAY_BASE_URL`, rewrite to `/o/c/blogs...` |
| `/api/customer-content...`, `/api/entities...`, `/api/spend-insights...` | `API_GATEWAY_BASE_URL`, path preserved |
| `/lead-api/leadworkspaceitems...` | `LIFERAY_LEAD_BASE_URL`, rewrite `/lead-api` to `/o/c` |
| `/keycloak...` | `KEYCLOAK_PROXY_TARGET`, path preserved |

These are Vite dev/preview server proxy entries, not automatically active in a static Nginx production deployment.

---

## Deployment guide

## Local topology

For development, run Vite on host port 5173 and the gateway + Redis in Docker. Keep Keycloak, Liferay DXP and the Spring Boot business API reachable at the configured addresses. Optionally front the app with Nginx edge and Liferay with its separate Nginx proxy.

```mermaid
flowchart LR
  Browser --> Edge[Nginx HTTPS edge]
  Edge --> Vite[Vite :5173 or static app upstream]
  Vite -->|/api/**| Gateway[Gateway :8090]
  Gateway --> Redis[(Redis)]
  Gateway --> Spring[Spring API upstream]
  Vite -->|Liferay Object paths| LiferayProxy[Nginx Liferay proxy]
  LiferayProxy --> Liferay[Liferay DXP]
```

## Container services

### Gateway

```powershell
cd api-gateway
Copy-Item .env.example .env
# Edit .env with real reachable upstreams/keys/secrets.
docker compose up -d --build
docker compose ps
Invoke-RestMethod http://localhost:8090/actuator/health
```

### Nginx edge

The Compose file is a proxy test rig with dummy React replicas by default. Before using it for the real app:

1. Set `DOMAIN` and install the matching certificate/key in the mounted `certs/` folder.
2. Set `REACT_APP1_PRIMARY` to a reachable real static-server/Vite upstream and adjust replicas.
3. Set the Keycloak upstream and forwarded-header expectations.
4. Verify port 80/443 are available and the hostname resolves to the Docker host.
5. Start Nginx and check `/nginx-health`, config and logs.

```powershell
docker compose up -d nginx-edge
docker compose logs -f nginx-edge
```

### Liferay proxy

Configure `.env`, certificate/key names and reachable `LIFERAY_UPSTREAM`, then run `docker compose up -d`. Apply the example forwarded-header properties in the actual Liferay system if it must generate correct HTTPS links. This proxy uses plain HTTP from Nginx to its upstream by default.

## Production routing checklist

- Put a publicly trusted TLS certificate and DNS name at the public edge; local mkcert certs are for local trust only.
- Route `/keycloak/` to the Keycloak service if same-origin Keycloak is desired.
- Route `/api/**` to the Spring gateway and expose only the intended origin.
- Route Liferay requests to the Liferay proxy or service. The frontend's PKCE code expects the browser-facing Liferay URL configured in `liferayAuth.js`.
- Route `/lead-api/leadworkspaceitems` to an equivalent server-side rewrite/proxy if using a static frontend server. Vite's proxy does not ship inside `dist/`.
- Do not send `/o/c/*` through the Spring gateway; gateway accepts Spring `/api/**` routes only.
- Use durable server endpoints for Administration and saved filters before relying on cross-session persistence; current code stores these in memory.
- Store secrets in a secret manager/host environment; do not ship Basic credentials in browser code.
- Configure CORS, OAuth issuer/client redirect URI, gateway upstream and backend shared-secret enforcement as one consistent deployment.
- Ensure `nginx-edge` and `nginx-liferay` do not collide on host ports 80/443.

## Operations and health

| Component | Check |
|---|---|
| Vite | Browser loads app and route deep links; inspect terminal for proxy errors |
| Nginx edge | `/nginx-health`, `docker compose ps`, `docker logs nginx-edge` |
| Liferay proxy | `/nginx-health`, Nginx logs, then a real Liferay page/API request |
| Gateway | `GET :8090/actuator/health`; container logs include correlation IDs and timings |
| Redis | Compose health check runs `redis-cli ping` |
| Spring/Liferay upstream | Verify from the proxy/gateway container network; local host reachability alone is insufficient |

---

## Folder structure

```text
Project02/
├── README.md                         # Project entry point
├── docs/                             # Project documentation
├── govcon360-web/                    # React + Vite frontend
│   ├── public/                       # Static public assets
│   ├── src/
│   │   ├── app/                      # App, router, layout, generic pages
│   │   ├── auth/                     # Keycloak OIDC + Liferay PKCE/session flows
│   │   ├── shared/api/               # Gateway and Liferay path helpers
│   │   └── features/
│   │       ├── accounts/             # Client list/forms/API/data
│   │       ├── administration/       # Request screens, hooks, memory store
│   │       ├── blogs/                # Blogs page/API flow
│   │       ├── customer-content/     # Market intel, lead prospector, filters
│   │       └── downloads/            # Download UI + mocks
│   ├── vite.config.js                # Dev/preview path proxies
│   └── package.json                  # Dependencies and scripts
├── api-gateway/                      # Java Spring Cloud Gateway + Redis Compose
│   ├── src/main/java/.../ApiGatewayApplication.java # Boot app + rate-limit key resolver
│   ├── src/main/java/.../config/     # JWT, CORS and security properties
│   ├── src/main/java/.../filter/     # Correlation/header filter + fallback controller
│   ├── src/main/resources/           # Gateway routes and profiles
│   ├── Dockerfile
│   └── docker-compose.yml
├── nginx-edge/                       # App/Keycloak HTTPS edge proxy + dummy SPA rig
│   ├── templates/                    # Domain/upstream template
│   ├── snippets/                     # TLS, proxy and security headers
│   └── docker-compose.yml
└── nginx-liferay/nginx-liferay/      # Liferay HTTPS reverse proxy
    ├── templates/                    # Liferay Nginx host template
    ├── liferay/                      # Example forwarded-header configs
    └── docker-compose.yml
```

## Frontend folders in more detail

- `src/app`: root provider, browser router, page shell and generic pages.
- `src/auth`: Keycloak configuration/guard/callback, Liferay PKCE helper and Liferay session hop.
- `src/shared/api`: gateway JSON/fetch helper and Liferay Object path builder.
- `features/accounts`: account routes, list/form components, account service mapping, validation, NAICS/SIC data.
- `features/customer-content`: market intelligence and Lead Prospector pages; API/config/hooks/utils/components.
- `features/administration`: request pages, add/edit forms, actions, dialogs and in-memory request store.
- `features/blogs`: Liferay-backed blog view plus SSO helper.
- `features/downloads`: status/table UI and current mock handlers.

The `api-gateway` source does not contain the Spring Boot domain API. The proxy folders do not contain the Keycloak or Liferay server source.

---

## Troubleshooting

## Frontend does not start

- Confirm `npm ci` completed and use a supported Node version.
- Current Vite config requires `API_GATEWAY_BASE_URL`; missing value throws during config startup even if you are not currently opening market-intelligence screens.
- If using the custom app hostname, ensure Vite `allowedHosts` and local DNS/hosts entry match.

## Login loops or callback errors

- Check Keycloak issuer, realm, client ID, app callback URI, Web Origin and browser-facing hostname.
- Keycloak code must return to the SPA origin. Do not process `/liferay/callback` as a Keycloak callback.
- For Liferay, check OAuth client redirect URI equals `${window.location.origin}/liferay/callback`, verify state/sessionStorage and allow the React origin in CORS.
- If Liferay login redirects repeatedly, check cookies, session-hop state and configured portal sign-in client.
- While the app is authenticated, it sends a credentialed request to Liferay's `/c/portal/extend_session` endpoint every 15 minutes. Confirm that endpoint is available through the configured Liferay host and that the browser sends its Liferay session cookie. The cookie value may remain unchanged when the session is extended.

## API request failures

- `Token API returned HTML instead of JSON`: likely request reached the SPA fallback instead of gateway; verify `VITE_API_GATEWAY_URL` or Vite/Nginx `/api` proxy.
- Gateway `401`: check which token type the path expects, issuer, allowed `azp`, JWKS URL and token expiry.
- Gateway `429`: rate limit is active; inspect caller retry loops and wait for the bucket to refill.
- Gateway `503`: inspect gateway circuit-breaker/upstream logs and `SPRING_BOOT_BASE_URL` connectivity.
- CORS errors: compare exact browser origin with gateway allowed origins and Liferay/Nginx CORS settings.
- Liferay `401`: the separate Liferay PKCE token may be absent/expired; confirm callback/token exchange works and inspect browser network requests.
- Liferay `502`: check `LIFERAY_UPSTREAM` from inside Nginx container network.

## Lead Prospector returns 404 or HTML

- The browser path is `/lead-api/leadworkspaceitems`, not a gateway `/api/...` endpoint.
- Set `LIFERAY_LEAD_BASE_URL` for Vite and restart it. Optional Basic auth needs both lead username and password.
- In production, add a server-side rewrite/proxy; Vite config is not included in the generated static `dist/` bundle.

## Nginx fails to start or returns 502

- Check certificate/key path and filename match the configured domain.
- Check Compose port ownership. Both Nginx sample projects bind host ports 80 and 443; they cannot run together unchanged on one host.
- Check upstream host/port is reachable from the Nginx container and DNS/network is configured.
- For edge proxy, remember current Compose starts dummy frontends. Set real upstream before expecting the GovCon360 app.

## Data appears to reset

Downloads and administration actions are mock/in-memory. Saved lead filters are in-memory. Their current state is not durable across browser reloads or server restart. Use a backend API/database integration for persistent behavior.

---

## Code guide

This guide maps the main source files to their responsibilities and shows where to start for common changes.

## App startup and routing

| File | Responsibility |
|---|---|
| `govcon360-web/src/main.jsx` | Mount React, OIDC `AuthProvider`, global CSS; special-case Liferay callback |
| `govcon360-web/src/app/App.jsx` | Place `AuthGuard` around the browser router |
| `govcon360-web/src/app/router.jsx` | Root routes, shared layout, feature route arrays and placeholders |
| `govcon360-web/src/app/layout/*` | Header, nav, logo, user menu, notifications, footer and layout |
| `govcon360-web/src/auth/AuthGuard.jsx` | Require valid Keycloak auth and coordinate token expiry/Liferay hop |
| `govcon360-web/src/auth/oidcConfig.js` | Keycloak authority/client/callback and return-path handling |

## Feature source map

| Feature | Route/page source | API/data source | Notes |
|---|---|---|---|
| Accounts | `features/accounts/routes.jsx`, `pages/` | `api/accountsApi.js`, `schema.js` | Liferay clients; models map backend and form/table values |
| Blogs | `features/blogs/routes.jsx`, `pages/Blogs.jsx` | `shared/api/liferayApi.js`, `auth/liferayAuth.js` | Liferay blogs Object collection |
| Customer content | `features/customer-content/routes.jsx`, `pages/` | `api/marketIntelApi.js`, `config/marketIntelConfig.js` | Spring gateway endpoints for market intelligence |
| Lead Prospector | `leadProspectorRoutes.jsx`, `pages/lead-prospector/`, `components/lead-prospector/` | `api/leadProspectorApi.js`, `api/savedLeadFilterApi.js`, `utils/` | Liferay Object via Vite proxy plus memory-only saved filters |
| Administration | `features/administration/routes.jsx`, `pages/` | `requestStore.js`, `hooks/useRequestActions.jsx` | Current request mutation/permissions state is in memory |
| Downloads | `features/downloads/routes.jsx`, `pages/` | `api/downloadsApi.js`, `mocks/handlers.js` | Local mock files/data; no configured server API |

## API and identity files

| File | Responsibility |
|---|---|
| `src/shared/api/gatewayClient.js` | Spring token exchange and `/api/**` fetch/JSON helpers |
| `src/shared/api/liferayApi.js` | Builds `/o/c/{collection}` paths |
| `src/auth/liferayAuth.js` | Liferay PKCE authorize/callback and bearer fetch wrapper |
| `src/auth/liferaySession.js` | Liferay browser portal session hop after Keycloak sign-in |
| `src/features/customer-content/api/marketIntelApi.js` | Market-intel list/detail URLs, response unwrapping and API errors |
| `src/features/customer-content/api/leadProspectorApi.js` | Lead list paging, workspace/status PATCH and category filtering |

## Gateway source map

| File | Responsibility |
|---|---|
| `api-gateway/src/main/java/com/company/gateway/ApiGatewayApplication.java` | Spring startup, config scan and rate-limit key resolver |
| `.../config/GatewaySecurityProperties.java` | Binds `gateway.security.*` values |
| `.../config/SecurityConfig.java` | JWT decoders, route authentication rules and CORS |
| `.../filter/CorrelationAndGatewaySecretFilter.java` | Strip/inject trusted headers; add correlation logging |
| `.../filter/FallbackController.java` | Structured fallback responses |
| `api-gateway/src/main/resources/application.yml` | Gateway route predicates, Redis limiters and circuit breaker |
| `api-gateway/src/main/resources/application-dev.yml` | Dev-only request header addition |

## Common changes

### Add a frontend route

1. Create the page/component under its feature folder.
2. Add a route to that feature's `routes.jsx` (or `leadProspectorRoutes.jsx`).
3. Confirm its route array is included in `src/app/router.jsx`.
4. Add shared navigation only if users should see a navigation link.

### Add a market-intelligence dataset

1. Define its endpoint, columns, filters and sort behavior in `customer-content/config/marketIntelConfig.js`.
2. Extend `customer-content/api/marketIntelApi.js` if the existing generic flow cannot handle it.
3. Ensure the external Spring API implements the matching path and response shape.
4. Route the path to the gateway in Vite and in the production hosting proxy.

### Change a Liferay Object field

1. Update form initial values/schema and the relevant wizard field component.
2. Update `toFormValues`, `toLiferayPayload` and/or `toRow` in `accountsApi.js` as appropriate.
3. Confirm field names/types, permissions and data in the external Liferay Object definition.

### Change gateway behavior

1. Update route/rate-limit properties in `application.yml`.
2. Update token and authorization policy in `SecurityConfig.java` when needed.
3. Update `GatewaySecurityProperties.java` for newly bound config.
4. Check backend shared-secret, user-ID and correlation expectations before changing filter behavior.

### Make feature data durable

Replace module-level Maps/mock handlers with a documented service API and loading/error states. The business backend contract and database schema must be supplied separately; neither is in this workspace.

---

## Implementation status

This describes the checked-in source. It is not a live service status report.

## Implemented in this workspace

- React/Vite application bootstrap, route composition and shared shell.
- Keycloak OIDC frontend configuration, guard and callback handling.
- Liferay PKCE browser API helper and session-hop orchestration.
- Accounts list/form client mapping and Liferay Object calls.
- Blogs page calls to the Liferay blogs collection.
- Market-intelligence frontend endpoint/configuration modules and gateway client.
- Lead Prospector views, lead mapping/filtering and Liferay Object calls through the Vite proxy path.
- Java Spring Cloud API gateway: routing, JWT validation, CORS, rate limits, security/correlation filter, fallback controller and Actuator.
- Redis and gateway Docker Compose service definitions.
- Nginx configuration for the app edge and separate Liferay reverse proxy.

## Mocked or browser-memory-only

- Downloads records and file contents are generated by `features/downloads/mocks/handlers.js` as sample values.
- Administration request update/delete/permissions are held in JavaScript Maps. The source does not call a durable administration backend.
- Saved lead filters are held in a JavaScript Map and do not persist across a full page reload.
- Some top-level destinations render title-only placeholder pages.

## External dependencies for end-to-end behavior

- Keycloak realm, signing keys, OIDC client and reachable issuer/JWKS.
- Liferay DXP, OAuth client, Headless Object definitions, permissions and data.
- Spring Boot business APIs under `/api/**`, token exchange/refresh implementation, and JWKS endpoint or configured signing secret.
- A production route for `/lead-api/leadworkspaceitems` if Vite is not serving the frontend.
- Durable backend APIs/storage for Administration, saved filters or Downloads if persistence is required.

## Not present in the repository

- Keycloak server configuration or realm import.
- Liferay DXP installation/source; example forwarded-header files only are present.
- Spring Boot business-service source code, controllers, domain entities or migrations.
- Application database schema, seed data or production data model.
- A tested production deployment manifest that combines the frontend, proxies, identity and all upstream services.

## Deployment review points

- `nginx-edge/docker-compose.yml` currently includes dummy frontend containers. Point it at the real frontend target for an app deployment.
- `nginx-edge` and `nginx-liferay` both bind host ports 80 and 443 in their sample Compose files; choose a topology that avoids collision.
- The lead Vite proxy requires `LIFERAY_LEAD_BASE_URL`, absent from the checked-in frontend `.env.example`.
- Vite dev/preview proxy rules do not ship with static `dist/` output.
