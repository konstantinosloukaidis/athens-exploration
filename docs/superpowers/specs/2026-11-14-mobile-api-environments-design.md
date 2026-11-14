# Mobile API Environment Configuration

## Goal

Make the mobile app use the local backend at `http://localhost:8080` during development while allowing device-specific and deployed environments to supply their own API URL.

## Design

- Commit `mobileapp/.env.development` with the non-secret local API URL. Expo loads it for local development.
- Keep `mobileapp/.env.development.local` ignored so Android emulators and physical devices can override localhost with a host-reachable address.
- Supply staging and production `EXPO_PUBLIC_API_BASE_URL` values through EAS or CI build environments. Do not define a production fallback in app code.
- Retain the existing `process.env.EXPO_PUBLIC_API_BASE_URL` access in `HttpClient`; Expo statically substitutes its public environment variables into the bundle.
- Preserve `HttpClient` validation so missing or malformed URLs fail explicitly. API URLs are public configuration, never credentials.

## Validation

- Confirm Expo resolves the development env file to `http://localhost:8080`.
- Run mobile typecheck and tests, then export the iOS app.
- Confirm ignored local overrides remain untracked and production configuration has no localhost fallback.
