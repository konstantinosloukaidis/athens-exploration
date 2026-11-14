# City MVP: Mode Selection and Personal Lobbies

## Goal

Implement the first two signed-in mobile pages from the supplied Stitch export:
mode selection and the selected mode's personal-lobbies view. City is presented
first; both modes remain available.

## Page 1: Mode Selection

- Show City Exploration and Museum as the two selectable mode cards from the
  supplied design.
- Use the approved Mediterranean Monolith system as-is: its colors, Outfit and
  Inter typography, spacing, rounded cards, pill actions, safe-area layout, and
  high-contrast field-readable controls.
- Route every visible string through i18n JSON resources, with a locale control
  consistent with the supplied header.
- Selecting a mode navigates to that mode's personal-lobbies route.
- Omit placeholder copy, public-lobby discovery, and navigation items whose
  behavior is not specified. Do not create or start a game from this page.
- Treat the user as signed in; login and session recovery are outside this page.

## Page 2: Personal Lobbies

- Show only lobbies belonging to the signed-in Player. The mode tabs switch
  between City and Museum personal-lobby views.
- Support an empty state and multiple City memberships. Show at most one active
  Museum membership; never imply that joining a second active Museum lobby
  succeeds.
- Keep Create Lobby and Join with Code actions visible, but expose them as
  callbacks only. Backend requests, lobby mutations, and navigation to create/join
  flows are owned by the user and are not implemented here.
- Use typed lobby data passed into the screen. Include clearly named local preview
  fixtures for the supplied City and Museum designs; they are not product data.
- Omit public lobby discovery. Do not show GPS, distance, or next-checkpoint
  details on lobby cards.

## App structure

- Use Expo Router for file-based routes; each route delegates rendering to a
  feature screen component.
- Keep mode-selection and personal-lobby UI under focused feature directories.
- Keep shared visual values in a theme module and all frontend wording in i18n
  JSON resources. Provide English source strings and empty Greek values for the
  user to translate; empty values fall back to English until translated.
- Keep locale in app-level i18n state so language changes survive route navigation.
- Use route parameters for the selected mode and typed screen props for preview
  data and action callbacks.

## Boundaries

- No gameplay, backend/API changes, lobby persistence, or real create/join logic.
- No list of public lobbies or fake successful lobby mutations.
- Do not add a bottom navigation dock or extra destinations unless a later
  approved page requires them.
- Bundle the mode-card images referenced by the supplied screen as local assets;
  do not make runtime rendering depend on the HTML export's third-party image URLs.

## Verification

- Both routes render with the approved visual system and source all visible
  wording from i18n JSON resources.
- Mode selection and mode tabs navigate to the correct personal-lobby view.
- The personal-lobby view renders empty, multiple-City, and single-Museum data
  states without showing public lobbies or hidden location details.
- TypeScript checks and an Expo iOS export pass.
- No unauthenticated or public-lobby flow is introduced.
