# City MVP: Mode Selection and Personal Lobbies

## Goal

Implement the first two signed-in mobile pages from the supplied Stitch export:
mode selection and the selected mode's personal-lobbies view. City is presented
first; both modes remain available.

## Page 1: Mode Selection

- Show City Exploration and Museum Duel as the two mode cards from the supplied
  design.
- Use the approved Mediterranean Monolith system as-is: its colors, Outfit and
  Inter typography, spacing, rounded cards, pill actions, safe-area layout, and
  high-contrast field-readable controls.
- Include the supplied header (brand, language indicator, and profile) and
  bottom navigation (Explore, Lobbies, Archive).
- Mode actions navigate locally to the matching personal-lobbies view. The
  language indicator, profile, and bottom navigation remain visual-only.
- Route every visible string through i18n JSON resources. Replace placeholder
  copy with the supplied English source descriptions.
- Do not create or start a game from this page.
- Treat the user as signed in; login and session recovery are outside this page.

## Page 2: Personal Lobbies

- Reuse the supplied header and bottom navigation; their language, profile, and
  navigation controls remain visual-only.
- Show only lobbies belonging to the signed-in Player. The mode tabs switch
  between City and Museum personal-lobby views.
- Support an empty state and multiple City memberships. Show at most one active
  Museum membership; never imply that joining a second active Museum lobby
  succeeds.
- Keep Create Lobby and Join with Code actions visible, but expose them as
  callbacks only. Backend requests, lobby mutations, and navigation to create/join
  flows are owned by the user and are not implemented here.
- In the preview route, Create, Join, and Enter actions are disabled because no
  callbacks are supplied; do not show fake success.
- Use typed lobby data passed into the screen. Include clearly named local preview
  fixtures for the supplied City and Museum designs; they are not product data.
  Add a TODO comment to remove these fixtures when backend data is connected.
- Omit public lobby discovery. Do not show GPS, distance, or next-checkpoint
  details on lobby cards.

## App structure

- Use Expo Router for file-based routes; each route delegates rendering to a
  feature screen component.
- Keep mode-selection and personal-lobby UI under focused feature directories.
- Keep shared visual values in a theme module and all frontend wording in i18n
  JSON resources. Provide English source strings and empty Greek values for the
  user to translate; empty values fall back to English until translated.
- The language indicator is static; the app starts in English.
- Use typed screen props for preview data and action callbacks on the
  personal-lobbies page.

## Boundaries

- No gameplay, backend/API changes, lobby persistence, or real create/join logic.
- No list of public lobbies or fake successful lobby mutations.
- Do not add destinations beyond the mode-specific personal-lobby routes and
  supplied static bottom navigation.
- Bundle the logo, profile, and mode-card images as local assets; do not make
  runtime rendering depend on the HTML export's third-party image URLs.

## Verification

- Both pages render with the approved visual system and source all visible
  wording from i18n JSON resources.
- Mode actions and mode tabs navigate to the matching local route.
- The supplied header and bottom navigation are present; their controls do not
  respond to taps.
- Create, Join, and Enter actions do not call backend APIs or report fake success.
- The personal-lobbies page renders empty, multiple-City, and single-Museum data
  states without showing public lobbies or hidden location details.
- TypeScript checks and an Expo iOS export pass.
