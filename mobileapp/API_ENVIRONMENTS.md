Expo local development loads .env.development. Override it in the ignored
.env.development.local file when the backend is not reachable as localhost:
use http://10.0.2.2:8080 for the standard Android emulator and the host's
LAN address for a physical device. Set EXPO_PUBLIC_API_BASE_URL through EAS
or CI for staging and production; never rely on a localhost fallback there.
