# Yugo Passenger App — Roadmap

## Done (July 2026)

- [x] Stripped Manus template (embedded server, tRPC, Drizzle, mock store)
- [x] Production structure: config / lib/api (client, types, services) / hooks/queries / stores
- [x] Real API integration against api.yugoo.online, DTOs verified vs live Swagger
- [x] Auth: phone+password login, JWT + refresh (401 → refresh → retry), session restore, route guard
- [x] Signup with phone OTP verification (send / verify / resend with cooldown)
- [x] Forgot password (OTP + reset)
- [x] Wallet: live balance, transactions, Khalti top-up (idempotency key + paymentUrl browser)
- [x] Trips: real history, active-trip polling
- [x] Tap screen: QR-first flow (5-min token, countdown, regenerate), tap-out with GPS
- [x] Journey planner: real stops autocomplete, /routing/journeys, confidence badges
- [x] expo-location wired for tap-out coordinates
- [x] Mock mode via EXPO_PUBLIC_USE_MOCKS for offline dev

## Next

- [ ] Offline wallet holds (`POST /api/v1/wallet/holds` → signed holdToken QR)
- [ ] Live bus positions on map (poll `/tracking/buses/{routeId}/positions`; WS later)
- [ ] Route map rendering (journey leg paths, react-native-maps or maplibre)
- [ ] Profile screen (update profile, KYC document upload for discount types)
- [ ] Nearest-stop detection via GPS on planner (prefill origin)
- [ ] Nepali-first i18n
- [ ] Push notifications (trip complete, low balance)
- [ ] Saved journeys
- [ ] E2E smoke tests against staging
