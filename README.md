# Yugo Passenger App

React Native (Expo) app for passengers of the Yugo bus transit system (Kathmandu). Talks to the Yugo Spring microservices through the API gateway (`https://api.yugoo.online`).

## Getting started

```bash
pnpm install
cp .env.example .env   # adjust EXPO_PUBLIC_API_BASE_URL if needed
pnpm dev               # expo start
```

Set `EXPO_PUBLIC_USE_MOCKS=true` in `.env` to run the app against local mock data with no backend.

## Structure

```
app/                    # expo-router routes (screens stay thin — data comes from hooks)
  (tabs)/               # home, route planner, tap, trips, wallet
  login.tsx, signup.tsx
components/             # shared presentational components (+ ui/ primitives)
config/env.ts           # all EXPO_PUBLIC_* env access — nothing else reads process.env
constants/              # app-level constants
hooks/
  queries/              # React Query hooks per domain (wallet, trips, routes, journey, tracking)
lib/
  api/
    client.ts           # axios instance: bearer auth, 401→refresh→retry, error normalization
    types.ts            # DTOs mirroring backend JSON exactly
    mocks.ts            # mock data (EXPO_PUBLIC_USE_MOCKS=true)
    services/           # one typed module per backend service
  auth/auth-provider.tsx# session restore + route guarding
  stores/               # zustand: auth session, active-trip session
  storage/              # SecureStore (native) / AsyncStorage (web) wrapper
  query-client.ts       # React Query defaults + centralized query keys
```

## Conventions

- **Screens never call axios directly.** Screen → hook (`hooks/queries`) → service (`lib/api/services`) → `apiClient`.
- **DTO types in `lib/api/types.ts` mirror the backend field-for-field.** UI-friendly shapes are derived in hooks/components.
- **Auth**: JWT access token in SecureStore; refresh token sent explicitly (RN doesn't persist the backend's HttpOnly cookie). 401s trigger a single shared refresh, then retry; unrecoverable 401 logs out via `AuthProvider`.
- **Top-ups are idempotent**: `POST /wallets/topup` always sends an `Idempotency-Key` header; Khalti `paymentUrl` opens in the in-app browser.
- Query keys live in `lib/query-client.ts` — never inline string arrays.

## Backend endpoints used

| Domain | Endpoints |
|---|---|
| Auth | `POST /api/v1/auth/{login,register,refresh,logout}`, `GET /api/v1/auth/me`, OTP + password reset |
| Wallet | `GET /api/v1/wallets/balance`, `GET /api/v1/wallets/transactions/user`, `POST /api/v1/wallets/topup` |
| Trips | `POST /api/v1/trips/start`, `POST /api/v1/trips/{id}/end`, `GET /api/v1/trips`, `GET /api/v1/trips/{id}` |
| Routes | `GET /api/v1/routes`, `GET /api/v1/routes/{id}/stops`, `GET /api/v1/stops`, `GET /api/v1/fares/calculate` |
| Journey | `POST /api/v1/routing/journeys` |
| Tracking | `GET /api/v1/tracking/buses/{routeId}/positions` |
| Tokens | `POST /api/token/qr/generate` |

## Scripts

| Command | What |
|---|---|
| `pnpm dev` | Start Expo dev server |
| `pnpm check` | TypeScript typecheck |
| `pnpm lint` | ESLint |
| `pnpm test` | Vitest |
