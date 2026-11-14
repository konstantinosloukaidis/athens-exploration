Expo local development loads .env.development. The EAS development build
profile in eas.json uses the same http://localhost:8080 API URL. Override
it in the ignored .env.development.local file when the backend is not
reachable as localhost: use http://10.0.2.2:8080 for the standard Android
emulator and the host's LAN address for a physical device.
