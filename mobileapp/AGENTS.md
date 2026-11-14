# Mobile UI conventions

- Build screens by composing reusable, typed components. Extract cohesive UI
  pieces wherever practical, not only when they are already repeated.
- Put app-wide UI in `src/components/` and reusable feature UI beside its feature
  screens. Check existing components before creating new ones.
- Put tests under `tests/`, mirroring the source organization; keep test files
  out of production component and feature directories.
- Build on generic `Card`, `ImageCard`, `Tabs`, `Badge`, `IconLabel`, `Button`,
  `CardMedia`, `ExpandableCard`, `IconButton`, `InputField`, `DetailTile`,
  `Notice`, `EmptyState`, `PageHeading`, `SummaryCard`, and `DetailRow` primitives.
  Their props accept content and callbacks, not
  City/Museum-specific data. Feature components compose these primitives.
- Moving a screen-specific block to another file is not sufficient reuse.
  Share the underlying presentation and behavior across different content.
- Keep shared colors, spacing, radii, and font families in `src/theme/tokens.ts`;
  compose common styles from `src/theme/styles.ts`. Keep style definitions in
  dedicated `.styles.ts` files, separate from rendering `.tsx` files.
  Share primitive styles in `src/components/components.styles.ts`; keep
  feature-specific layout in the feature's style file. Do not inline style
  objects or `StyleSheet.create` blocks in rendering components.
- Prefer focused props and composition over duplicating markup or building a
  speculative component framework. Do not wrap every individual `View` or `Text`.
- Preserve designs, accessibility, navigation, and callback behavior during
  extraction. Buttons without callbacks are disabled; never show fake success.
- All interface wording comes from i18n JSON. The user owns translations and
  backend integration; do not add network calls to presentational components.
- Keep API calls in domain modules under `src/api/` and data types in separate
  domain files under `src/models/`; import models directly, not through API files.
  Reuse `HttpClient` for URL validation, session cookies, HTTP errors, and fresh
  CSRF tokens on writes. Import domain clients directly and share their transport;
  do not add a central API facade or endpoint registry. Add only implemented
  backend contracts;
  do not mix backend DTOs with design-preview fixtures or wire screens implicitly.
- Use small domain-specific Zustand stores under `src/stores/` for state shared
  between screens. Game setup selection lives in `gameSetupStore`; card expansion
  and input drafts stay local. Do not mirror API responses in stores as a custom
  cache or put every feature into one global store.
  Current stores are in-memory only; persistence, queued offline actions, and
  synchronization require a separate approved gameplay scope.
- Completed pages must be reachable through local navigation: mode selection
  opens Personal Lobbies; Join with Code opens Join; City Create opens the
  catalog, and Configure opens settings. The shared Explore/Lobbies footer
  navigates between these pages, retaining Museum mode on Join. Archive and
  backend-only actions remain inactive until their pages/integration exist.
- Join Lobby is a frontend-only preview. Its found/error cards are examples,
  not verification results; keep that notice visible until backend integration.
  Code/link entry, link visibility, Clear, and local Join navigation work.
  Verify, Confirm, and the custom Paste control remain disabled without wiring.
  Do not enforce a passcode format from the contradictory design examples.
- Create Lobby currently opens the City-only prepared-game catalog.
  Expansion and selection are local; Configure Settings opens the chosen
  game's settings preview. Returning to the catalog preserves selection.
  Do not show City games for Museum or create a lobby here.
  Catalog fixtures have a removal TODO, use bundled images, and show the
  agreed 30-minute cap rather than the export's conflicting estimates.
- Settings review is City-only with 1 active thread, 1 cooperative team /
  2 explorers, and a 30-minute cap. Parameters are not editable; do not copy
  the export's unsupported settings modals. Invalid game IDs redirect to the
  catalog. Keep the design-preview disclaimer and creation disabled until
  backend integration; never generate fake codes or success states.
- Validate mobile code changes with `npm run typecheck` and
  `npx expo export --platform ios` from this directory on Node.js `>=22.13.0`.
  UI and catalog behavior are checked with
  `node --test tests/components/UI.test.cjs tests/games/*.test.cjs tests/navigation/*.test.cjs tests/api/*.test.cjs`.
- Use the running Expo development preview for on-save updates via native
  Fast Refresh. Do not add a separate deployment watcher or export on every
  save. Keep Fast Refresh enabled in the device developer menu; configuration
  or native dependency changes may require a server restart or client rebuild.
