# yugo-passenger-app

The passenger app for Yugo: pay the bus fare by QR or NFC and see where the bus is.

![Expo](https://img.shields.io/badge/Expo-54-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-0.81-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![NativeWind](https://img.shields.io/badge/NativeWind-4-06B6D4?logo=tailwindcss&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

[Yugo overview](https://github.com/yugo-org) · [Architecture](https://github.com/yugo-org#architecture) · [Run the platform](https://github.com/yugo-org/yugo-infra)

## What it does

A React Native (Expo) app for riders of Yugo, a public transit fare and tracking platform for Kathmandu. It talks to the Yugo microservices through the [API gateway](https://github.com/yugo-org/yugo-gateway). Conductors read the passenger's code with [yugo-ops-mobile](https://github.com/yugo-org/yugo-ops-mobile).

```mermaid
flowchart LR
  P[Passenger app] -->|HTTPS / JWT| G[API gateway]
  G --> S[auth, wallet, trip, route,<br/>routing, token, tracking]
  P -->|QR or NFC token| C[Operator app]
  C --> G
```

## Features

- Phone and password login, OTP signup and password reset
- Wallet balance, transaction history and Khalti top-up
- Boarding by QR code, or by NFC card emulation on Android
- Offline travel tickets backed by a wallet hold
- Trip history and active-trip status
- Journey planner with place search and nearby stops
- Live bus map
- KYC document upload for discounted fare types
- Mock mode that runs without a backend

## Tech stack

Expo Router, React Query, Zustand, axios, NativeWind, `react-native-maps`, `react-native-hce`, Vitest.

## Getting started

Prerequisites: Node.js, pnpm 9. NFC card emulation needs an Android development build (`pnpm android`); Expo Go does not include the native module.

```bash
pnpm install
cp .env.example .env
pnpm dev
```

| Variable | Description |
|---|---|
| `EXPO_PUBLIC_API_BASE_URL` | `<gateway-base-url>`, no trailing slash |
| `EXPO_PUBLIC_USE_MOCKS` | `true` to use local mock data |
| `EXPO_PUBLIC_API_TIMEOUT_MS` | Optional request timeout (default `30000`) |

| Command | Does |
|---|---|
| `pnpm dev` | Expo dev server (Expo Go, tunnel) |
| `pnpm dev:lan` | Expo dev server over LAN |
| `pnpm android` / `pnpm ios` | Native build and run |
| `pnpm web` | Web build on port 5173 |
| `pnpm check` | Type check |
| `pnpm lint` | ESLint |

## API usage

| Area | Endpoints |
|---|---|
| Auth | `/api/v1/auth/*`, `PATCH /api/v1/users/{id}` |
| Wallet | `/api/v1/wallets/*`, `/api/v1/wallet/holds` |
| Trips | `/api/v1/trips` |
| Routes and fares | `/api/v1/routes`, `/api/v1/stops`, `/api/v1/fares/calculate` |
| Journey and places | `POST /api/v1/routing/journeys`, `/api/v1/places/*` |
| Tracking | `/api/v1/tracking/*` |
| Tokens | `POST /api/token/qr/generate` |
| Verification | `/api/v1/documents/upload`, `/api/v1/verification/*` |

## Project layout

```
app/           expo-router screens
components/    shared UI
config/env.ts  environment variables
hooks/queries/ React Query hooks per domain
lib/api/       axios client, DTO types, one service per domain
lib/nfc/       host card emulation
lib/stores/    Zustand stores
plugins/       Expo config plugin for HCE
```

## Part of Yugo

[github.com/yugo-org](https://github.com/yugo-org)

## License

[MIT](LICENSE)
