# City MVP: Mode Selection Design

## Goal

Implement the first signed-in mobile page from the supplied Stitch export. This is
the entry to the City Exploration and Museum flows; City is presented first, while
both modes remain available.

## Page 1

- Show City Exploration and Museum as the two selectable mode cards from the
  supplied design.
- Use the approved Mediterranean Monolith system as-is: its colors, Outfit and
  Inter typography, spacing, rounded cards, pill actions, safe-area layout, and
  high-contrast field-readable controls.
- Support English and Greek on this page, with a locale control consistent with
  the supplied header.
- Selecting a mode navigates to that mode's personal-lobbies route. Those pages
  are implemented separately, one at a time.
- Omit placeholder copy, public-lobby discovery, and navigation items whose
  behavior is not specified. Do not create or start a game from this page.
- Treat the user as signed in; login and session recovery are outside this page.

## App structure

- Use Expo Router for file-based routes; each route delegates rendering to a
  feature screen component.
- Keep mode-selection UI and its strings under a focused feature directory.
- Keep shared visual values in a theme module and API/auth calls in a services
  module. Reuse the existing API client rather than adding a second client.
- Keep mode selection in route state and locale in app-level state so language
  changes survive navigation between pages. This page requires no API call.
- Add each destination page in its own route and screen during its page-by-page
  implementation; do not scaffold placeholder pages in advance.

## Boundaries

- No gameplay, lobby creation/joining, lobby listings, or new server API behavior
  on the mode-selection page.
- Do not add a bottom navigation dock or extra destinations unless a later
  approved page requires them.
- Bundle the mode-card images referenced by the supplied screen as local assets;
  do not make runtime rendering depend on the HTML export's third-party image URLs.

## Verification

- The route renders both modes and can navigate to the correct mode route.
- English/Greek switching updates the page's visible labels without resetting
  the selected mode or other flow state.
- TypeScript checks and an Expo iOS export pass.
- No unauthenticated or public-lobby flow is introduced.
