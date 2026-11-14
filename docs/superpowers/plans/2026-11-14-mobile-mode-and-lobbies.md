# Mobile Mode Selection and Personal Lobbies Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the signed-in mode-selection and personal-lobbies screens in TypeScript using the approved Stitch design, leaving backend wiring to the user.

**Architecture:** Expo Router owns file routes. Route components delegate to presentational feature screens; shared theme and i18next JSON resources live outside those screens. Personal-lobby cards consume typed local preview data and callback props, with no network calls or fake mutations.

**Tech Stack:** Expo SDK 58, React Native 0.88.1, React 19.3.0, TypeScript ~6.0.3, Expo Router, i18next/react-i18next, Expo Font, Outfit and Inter.

## Global Constraints

- Node.js `>=22.13.0`.
- Use the approved Mediterranean Monolith visual system as-is.
- Mode cards navigate locally to their matching personal-lobbies route. The
  Mode Selection language indicator, profile, and bottom navigation are static.
- Provide English source strings and matching empty Greek translation values;
  empty Greek strings fall back to English until the user translates them.
- Start from a signed-in Player; login and session recovery are outside scope.
- Show only the Player's own lobbies; never add public-lobby discovery.
- City supports multiple memberships; show at most one active Museum membership.
- No gameplay, backend/API changes, lobby persistence, or real create/join logic.
- Preview fixtures are local design data, not product data.
- Do not show GPS, distance, or next-checkpoint details on lobby cards.
- Every visible UI string comes from i18n JSON resources; the user supplies Greek translations.

---

## File Structure

- `mobileapp/app/_layout.tsx` — root Expo Router stack and i18n initialization.
- `mobileapp/app/index.tsx` — signed-in mode-selection route.
- `mobileapp/app/lobbies/[mode].tsx` — validates the mode route and renders the personal-lobbies screen.
- `mobileapp/src/components/AppChrome.tsx` — shared header and static bottom navigation.
- `mobileapp/src/features/modes/ModeSelectionScreen.tsx` — mode cards.
- `mobileapp/src/features/lobbies/PersonalLobbiesScreen.tsx` — empty and populated lobby views, mode tabs, action callbacks.
- `mobileapp/src/features/lobbies/types.ts` — presentation-only mode and lobby types.
- `mobileapp/src/features/lobbies/previewData.ts` — clearly named City/Museum design fixtures.
- `mobileapp/src/theme/tokens.ts` — colors, type styles, spacing, and radii used by these pages.
- `mobileapp/src/i18n/index.ts` — i18next setup and locale changes.
- `mobileapp/src/i18n/locales/en.json` — English source strings.
- `mobileapp/src/i18n/locales/el.json` — matching keys with empty values for user translation; empty values fall back to English.
- `mobileapp/assets/modes/` — bundled mode-card images.
- Keep `mobileapp/src/api.ts` unchanged; no screen in this plan calls it.

### Task 1: Add the Expo Router and shared page foundation

**Files:**
- Modify: `mobileapp/package.json`
- Modify: `mobileapp/app.json`
- Delete: `mobileapp/App.tsx`
- Delete: `mobileapp/index.ts`
- Create: `mobileapp/app/_layout.tsx`
- Create: `mobileapp/src/theme/tokens.ts`
- Create: `mobileapp/src/i18n/index.ts`
- Create: `mobileapp/src/i18n/locales/en.json`
- Create: `mobileapp/src/i18n/locales/el.json`

**Interfaces:**
- i18next language is `'en' | 'el'`; the locale control calls `i18n.changeLanguage`.
- `useTranslation()` supplies all visible page wording.
- Expo Router becomes the package entry point; no API service changes.

- [ ] **Step 1: Install SDK-compatible navigation and font packages**

Run from `mobileapp/`:

```bash
npx expo install expo-router expo-linking expo-constants expo-status-bar react-native-safe-area-context react-native-screens expo-font react-dom@19.3.0
npm install @expo-google-fonts/outfit @expo-google-fonts/inter
npm install i18next react-i18next
```

Expected: Expo selects compatible versions and updates `package-lock.json`.
Pin `react-dom` to `19.3.0` to match the project's `react` version.

- [ ] **Step 2: Configure Expo Router entry**

Set `package.json` main to `expo-router/entry`. Add the `expo-router` plugin and
a URL scheme to `app.json`. Remove the obsolete `App.tsx` and `index.ts`.

Create `app/_layout.tsx` with a Stack, import the i18n setup once, and load the
bundled Outfit/Inter font package assets before rendering routes:

```tsx
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_700Bold,
} from '@expo-google-fonts/outfit';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import '../src/i18n';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_700Bold,
  });
  if (fontError) throw fontError;
  if (!fontsLoaded) return null;
  return <Stack screenOptions={{ headerShown: false }} />;
}
```

- [ ] **Step 3: Add shared design tokens and i18n JSON resources**

Create a small token object from the supplied `DESIGN.md`; include only colors,
spacing, radii, and font-family names used by the two pages. Initialize i18next
with `en.json` as the source wording and `el.json` with the same keys and empty
values for the user to translate. Configure `fallbackLng: 'en'` and
`returnEmptyString: false`.

Use this resource shape; put the corresponding keys with `""` values in
`el.json`:

```json
{
  "common": {
    "english": "English",
    "greek": "Greek"
  },
  "modeSelection": {
    "title": "Choose a game mode",
    "cityTitle": "City Exploration",
    "cityDescription": "Explore Athens through shared historical quests.",
    "cityAction": "Select City Mode",
    "museumTitle": "Museum",
    "museumDescription": "Explore museum collections through team challenges.",
    "museumAction": "Select Museum Mode"
  },
  "lobbies": {
    "title": "My Expeditions",
    "cityTitle": "Your City Lobbies",
    "museumTitle": "Your Museum Lobby",
    "create": "Create Lobby",
    "join": "Join with Code",
    "emptyTitle": "No lobbies yet",
    "emptyBody": "Create a lobby or join with an invitation code.",
    "waiting": "Waiting to Start",
    "active": "In Progress",
    "gameMaster": "Game Master",
    "enter": "Enter Lobby",
    "copyCode": "Copy Code",
    "playerCount": "{{count}}/{{capacity}} Players"
  }
}
```

```ts
i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, el: { translation: el } },
  lng: 'en',
  fallbackLng: 'en',
  returnEmptyString: false,
  interpolation: { escapeValue: false },
});
```

- [ ] **Step 4: Verify the router shell**

Run from `mobileapp/`:

```bash
npm run typecheck
npx expo export --platform ios
```

Expected: both commands pass with the Expo Router entry and root layout.

### Task 2: Build the mode-selection page

**Files:**
- Create: `mobileapp/app/index.tsx`
- Create: `mobileapp/src/features/modes/ModeSelectionScreen.tsx`
- Create: `mobileapp/assets/ui/brand-logo.png`
- Create: `mobileapp/assets/ui/profile-avatar.jpg`
- Create: `mobileapp/assets/modes/city.jpg`
- Create: `mobileapp/assets/modes/museum.jpg`
- Modify: `mobileapp/package.json`
- Modify: `mobileapp/src/i18n/locales/en.json`
- Modify: `mobileapp/src/i18n/locales/el.json`
- Modify: `mobileapp/src/theme/tokens.ts`

**Interfaces:**
- `ModeSelectionScreen` receives no action callbacks in this task.
- `app/index.tsx` renders `ModeSelectionScreen` at the root route.

- [ ] **Step 1: Install the matching icon set**

Run from `mobileapp/`:

```bash
npx expo install @expo/vector-icons
```

Use its `MaterialIcons` for the supplied language, expand-more, arrow-forward,
explore, groups, and history-edu icons. Do not add a separate icon library.

- [ ] **Step 2: Bundle the four first-page images**

Read the brand logo, profile avatar, City card, and Museum card image `src`
values from `stitch_mediterranean_portal_ui/mode_selection_athens_history_game/code.html`.
Save them under the corresponding paths in `assets/ui/` and `assets/modes/`;
do not reference the export's remote URLs at runtime.

- [ ] **Step 3: Implement the mode screen**

Render the supplied header, City Exploration card, Museum Duel card, and bottom
navigation (Explore, Lobbies, Archive). Match the card layout, color palette,
Outfit/Inter type, pill actions, margins, and safe areas. Use `View` elements for
the language indicator, profile, mode actions, and footer items; none have
handlers in this task. Put every visible string in locale JSON. Use the supplied
English descriptions without the Lorem ipsum text and leave matching Greek
values empty for user translation.

Update the page's JSON keys to these exact English values, removing the unused
`modeSelection.title`. Add the same keys with `""` values to `el.json`:

```json
{
  "header": {
    "brandAlt": "Athens History Game",
    "profileAlt": "Profile",
    "languageLabel": "English",
    "languageCode": "EN"
  },
  "modeSelection": {
    "cityTitle": "City Exploration",
    "cityDescription": "Explore iconic Athenian monuments and unravel historical secrets across the ancient city.",
    "cityAction": "Select City Mode",
    "museumTitle": "Museum Duel",
    "museumDescription": "Challenge rivals through artifacts, classical pottery, and curated exhibits.",
    "museumAction": "Select Museum Mode"
  },
  "navigation": {
    "explore": "Explore",
    "lobbies": "Lobbies",
    "archive": "Archive"
  }
}
```

- [ ] **Step 4: Render the page at the root route**

In `app/index.tsx`, render `ModeSelectionScreen` directly. Do not add a route
transition or a locale-switch handler in this task.

- [ ] **Step 5: Verify the page**

Run `npm run typecheck` and `npx expo export --platform ios` from `mobileapp/`.
Open the app and confirm the header, both cards, and footer render; every visible
label uses i18n; the language pill, profile, mode actions, and footer items are
static and do not navigate.

### Task 3: Build the personal-lobbies page

**Files:**
- Create: `mobileapp/app/lobbies/[mode].tsx`
- Create: `mobileapp/src/components/AppChrome.tsx`
- Create: `mobileapp/src/features/lobbies/PersonalLobbiesScreen.tsx`
- Create: `mobileapp/src/features/lobbies/types.ts`
- Create: `mobileapp/src/features/lobbies/previewData.ts`
- Modify: `mobileapp/app/index.tsx`
- Modify: `mobileapp/src/features/modes/ModeSelectionScreen.tsx`
- Modify: `mobileapp/src/i18n/locales/en.json`
- Modify: `mobileapp/src/i18n/locales/el.json`
- Modify: `mobileapp/src/theme/tokens.ts`

**Interfaces:**

```ts
export type LobbyMode = 'city' | 'museum';

export type LobbyPreview = {
  id: string;
  title: string;
  status: 'inRoute' | 'waiting' | 'slotOpen';
  playerCount: number;
  capacity: number;
  isGameMaster: boolean;
  availability?: 'fullParty' | 'awaitingHost';
  inviteCode?: string;
};
```

`PersonalLobbiesScreen` receives `mode`, `lobbies`, and callbacks for mode
selection, create, join, and opening an owned lobby. It does not import the API
client or perform persistence. UI labels come from i18n; lobby titles and invite
codes are data, and player counts use the localized interpolation string.

`ModeSelectionScreen` receives
`onSelectMode(mode: 'city' | 'museum')`; `app/index.tsx` passes a local Expo
Router navigation callback. Create, Join, and Enter stay presentation-only
unless a callback is later supplied; no backend call or success state is added.

`AppChrome` receives `activeTab: 'explore' | 'lobbies'` and `children`. It owns
the shared header and bottom navigation; both remain visual-only.

`PersonalLobbiesScreen` receives:

```ts
type PersonalLobbiesScreenProps = {
  mode: LobbyMode;
  lobbies: LobbyPreview[];
  onSelectMode(mode: LobbyMode): void;
  onCreateLobby?: () => void;
  onJoinLobby?: () => void;
  onOpenLobby?: (lobby: LobbyPreview) => void;
};
```

Use the following static data; the no-membership state uses an empty array:

```ts
export const cityLobbyPreviews: LobbyPreview[] = [
  {
    id: 'city-acropolis',
    title: 'Acropolis Circuit',
    status: 'inRoute',
    playerCount: 2,
    capacity: 2,
    isGameMaster: true,
    availability: 'fullParty',
    inviteCode: 'AKR-94',
  },
  {
    id: 'city-plaka',
    title: 'Plaka Secrets & Anafiotika',
    status: 'waiting',
    playerCount: 1,
    capacity: 2,
    isGameMaster: false,
    availability: 'awaitingHost',
    inviteCode: 'PLK-22',
  },
];

export const museumLobbyPreviews: LobbyPreview[] = [
  {
    id: 'museum-acropolis',
    title: 'Acropolis Museum Quest',
    status: 'slotOpen',
    playerCount: 1,
    capacity: 2,
    isGameMaster: true,
    inviteCode: 'MSM-401',
  },
];

export const emptyLobbyPreviews: LobbyPreview[] = [];
```

Add these labels under `lobbies` in `en.json`, with the same keys set to `""`
in `el.json`:

```json
{
  "lobbies": {
    "subtitle": "Athens Cooperative Quests",
    "cityTab": "City Exploration",
    "museumTab": "Museum",
    "activeCount": "{{count}} Active",
    "directInvitesOnly": "Direct Invites Only",
    "inRoute": "In Route",
    "waiting": "Waiting to Start",
    "slotOpen": "Slot Open",
    "gameMaster": "Game Master",
    "invitedExplorer": "Invited Explorer",
    "playerCount": "{{count}}/{{capacity}}",
    "fullParty": "Full Party",
    "awaitingHost": "Awaiting Host",
    "inviteCode": "Code: #{{code}}",
    "emptyTitle": "No lobbies yet",
    "emptyBody": "Create a lobby or join with an invitation code."
  }
}
```

- [ ] **Step 1: Add typed preview data**

Create preview fixtures from the supplied City and Museum cards, excluding GPS,
distance, and next-checkpoint values. Include two City lobbies, one Museum lobby,
and an empty list for the no-membership state. Name the fixtures as previews.
At the top of `previewData.ts`, add:

```ts
// TODO: Delete these design-preview fixtures when backend data is connected.
```

- [ ] **Step 2: Implement the personal-lobbies screen**

Extract the existing header and bottom navigation from `ModeSelectionScreen`
into `AppChrome`, then use it from both screens with the correct active tab.
Render only the passed-in Player-owned lobbies. Add City/Museum mode tabs, the
empty state, Create Lobby and Join with Code actions, and mode-specific cards.
Keep Create, Join, and Enter as callbacks only; no callback is supplied in the
preview route, so render these controls disabled and never report success. Show
no more than the single Museum preview membership. Do not render GPS status,
distance, or next-checkpoint details.

- [ ] **Step 3: Add the route and connect local mode navigation**

Read `mode` with `useLocalSearchParams`, accept only `'city'` or `'museum'`, and
redirect invalid values to `/`. Pass the matching preview fixtures to the
presentational screen. Mode tabs navigate to the corresponding dynamic route.
In `app/index.tsx`, pass this callback to `ModeSelectionScreen`:

```tsx
onSelectMode={(mode) =>
  router.push({ pathname: '/lobbies/[mode]', params: { mode } })
}
```

- [ ] **Step 4: Verify both page states and the app bundle**

Run from `mobileapp/`:

```bash
npm run typecheck
npx expo export --platform ios
```

In the app, verify mode selection opens the matching lobby view, City shows
multiple preview memberships, Museum shows one, and an empty `lobbies` prop
renders the empty state. Confirm Create, Join, and Enter actions do not call the
API or report fake success.
