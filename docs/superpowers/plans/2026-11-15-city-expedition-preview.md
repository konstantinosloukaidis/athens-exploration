# City Expedition Preview Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a connected, bilingual, local-only preview of five City expedition screens without changing backend behavior.

**Architecture:** Keep route containers, sample state, and screen components separate. A preview-specific in-memory Zustand store owns the two-player fixture and simulated actions; presentational screens receive typed data and callbacks. Expo Router connects the five screens and an explicit Personal Lobbies entry, while the existing API-backed flows remain unchanged.

**Tech Stack:** Expo Router, React Native, TypeScript, Zustand, react-i18next, Node.js test runner.

## Global Constraints

- No backend requests, GPS permissions, persistence, offline queueing, or production API changes.
- All interface text and sample game content come from English and Greek i18n JSON resources.
- Preview actions are labeled as simulations and never imply that real location, lobby, or gameplay services have run.
- Use the existing typed React Native UI primitives, theme, and screen/style conventions.
- The fixture is a two-player cooperative City lobby with two threads (two sequential locations in Thread A and one in Thread B), a one-active-thread limit, and three total locations.
- Follow-ups are optional, earn no points, do not advance location progress, and remain available until Finish.
- The sample ends only when Finish is selected; there is no automatic start or completion.
- Each screen agent owns one screen component, its dedicated style, tests, and one scoped commit in an isolated worktree.

---

## File map

| Files | Responsibility |
|---|---|
| `mobileapp/src/features/expeditionPreview/previewData.ts` | Typed City fixture and i18n keys for two threads, three locations, and optional follow-ups. |
| `mobileapp/src/stores/expeditionPreviewStore.ts` | Preview-only readiness, start, active-thread, location, follow-up, and finish state/actions. |
| `mobileapp/src/features/expeditionPreview/*.tsx` | Five callback-driven screen components, each with a matching `.styles.ts`. |
| `mobileapp/app/preview/*.tsx` | Route containers selecting store state, dispatching local actions, and navigating between screens. |
| `mobileapp/app/_layout.tsx` | Register authenticated preview routes during integration. |
| `mobileapp/src/features/lobbies/PersonalLobbiesScreen.tsx` and `lobbies.styles.ts` | Add a clearly labeled preview entry separate from real Create/Join actions. |
| `mobileapp/app/lobbies/index.tsx` | Navigate from Personal Lobbies into `/preview/lobby`; do not add API calls. |
| `mobileapp/src/i18n/locales/{en,el}.json` | Add the full `expeditionPreview` namespace and Personal Lobbies entry copy in both locales. |
| `mobileapp/tests/expeditionPreview/*.test.cjs` | Store rules and screen callback/render behavior. |
| `mobileapp/tests/lobbies/dataScreens.test.cjs` | Verify preview entry visibility and separation from backend lobby data. |
| `mobileapp/tests/navigation/routes.test.cjs` | Verify authenticated route registration and all preview navigation edges. |

## Shared contracts

Create these types in `previewData.ts`:

```ts
export type PreviewThreadId = 'thread-a' | 'thread-b';
export type PreviewLocationId = 'a-location-1' | 'a-location-2' | 'b-location-1';
export type PreviewFollowUpId = 'follow-up-a1';
```

`PreviewThread` provides `id`, `titleKey`, and ordered location IDs.
`PreviewLocation` provides `id`, `threadId`, `titleKey`, `clueKey`, and an
optional `followUpId`. `PreviewFollowUp` provides `id`, `questionKey`,
`optionKeys`, and `correctOptionIndex`; answer feedback is local and awards no
points. All displayed content uses these translation keys, never hard-coded
screen copy.

`useExpeditionPreviewStore` exposes:

```ts
type ExpeditionPreviewState = {
  selfReady: boolean;
  partnerReady: boolean;
  started: boolean;
  activeThreadId: PreviewThreadId;
  completedLocationIds: PreviewLocationId[];
  followUpAnswers: Partial<Record<PreviewFollowUpId, number>>;
  finished: boolean;
  setSelfReady(ready: boolean): void;
  simulatePartnerReady(): void;
  start(): void;
  selectThread(id: PreviewThreadId): void;
  simulateArrival(id: PreviewLocationId): void;
  answerFollowUp(id: PreviewFollowUpId, optionIndex: number): void;
  finish(): void;
  reset(): void;
};
```

`start()` changes state only when both readiness flags are true. `selectThread`
allows one active incomplete thread while preserving each thread's completed
locations. `simulateArrival` completes only the current location of the active
thread after `start()`. `answerFollowUp` records one valid option for an
unlocked follow-up without changing location progress. `finish()` is explicit
and only succeeds after all three locations are complete. Screen components
do not import the store.

## Task 1: Build preview state, fixture, translations, and entry wiring

**Owner:** Orchestrator; complete before launching screen agents.

**Files:**
- Create: `mobileapp/src/features/expeditionPreview/previewData.ts`
- Create: `mobileapp/src/stores/expeditionPreviewStore.ts`
- Modify: `mobileapp/src/i18n/locales/en.json`
- Modify: `mobileapp/src/i18n/locales/el.json`
- Modify: `mobileapp/src/features/lobbies/PersonalLobbiesScreen.tsx`
- Modify: `mobileapp/src/features/lobbies/lobbies.styles.ts`
- Modify: `mobileapp/app/lobbies/index.tsx`
- Test: `mobileapp/tests/expeditionPreview/store.test.cjs`
- Test: `mobileapp/tests/lobbies/dataScreens.test.cjs`
- Test: `mobileapp/tests/navigation/routes.test.cjs`

- [ ] Add failing store tests proving start is blocked until both players are ready; thread switching retains progress and only one thread is active; a follow-up answer changes no location progress; and finishing is explicit.
- [ ] Assert the readiness gate before and after the second player readies:

```js
const store = useExpeditionPreviewStore;
store.getState().start();
assert.equal(store.getState().started, false);
store.getState().setSelfReady(true);
store.getState().simulatePartnerReady();
store.getState().start();
assert.equal(store.getState().started, true);
```

- [ ] Run `node --test tests/expeditionPreview/store.test.cjs` from `mobileapp/` and confirm the new behavior tests fail before implementation.
- [ ] Implement the typed fixture and store using only local in-memory data. Define English and Greek labels, clue, question, answer choices, feedback, simulation notices, and navigation labels under `expeditionPreview`.
- [ ] Add the City-only Personal Lobbies preview action with copy stating it opens a sample and does not create/join a real lobby. Pass a navigation callback; do not alter Create, Join, or lobby-list data.
- [ ] Wire the entry to `/preview/lobby`; defer route registration until the route containers exist in Task 7.
- [ ] Verify `en.json` and `el.json` contain matching keys throughout `expeditionPreview`.
- [ ] Add tests proving the preview entry does not add sample data to API lobby lists, Museum does not show the City preview entry, and the entry targets `/preview/lobby`.
- [ ] Run `node --test tests/expeditionPreview/store.test.cjs tests/lobbies/dataScreens.test.cjs tests/navigation/routes.test.cjs` from `mobileapp/`.
- [ ] Commit only foundation files as `feat: add local City expedition preview flow`.

## Screen-agent contract

After Task 1 is committed, create five isolated worktrees from that commit.
Each worker receives exactly one screen task below, owns only its screen `.tsx`,
`.styles.ts`, and `mobileapp/tests/expeditionPreview/<screen>.test.cjs`, and
commits that scope. Workers use the shared fixture/store types and translation
keys, reuse generic components (`Card`, `Button`, `Badge`, `PageHeading`,
`DetailRow`, `Notice`, `SummaryCard` as appropriate), and do not edit shared
routes, state, locale JSON, or another screen's files.

## Task 2: Create Expedition Party Lobby screen

**Owner:** Agent 1.

**Files:**
- Create: `mobileapp/src/features/expeditionPreview/ExpeditionPartyLobbyScreen.tsx`
- Create: `mobileapp/src/features/expeditionPreview/expeditionPartyLobby.styles.ts`
- Test: `mobileapp/tests/expeditionPreview/expeditionPartyLobby.test.cjs`

**Interface:** `ExpeditionPartyLobbyScreen` receives `selfReady`, `partnerReady`,
`onSetSelfReady(ready: boolean)`, `onSimulatePartnerReady()`, and `onStart()`.
Use localized names/roles for two vertically stacked explorers and a disabled
Start action until both are ready. Keep the partner-ready simulation explicitly
labeled as a preview control.

- [ ] Write tests for two stacked participants, each readiness state, the ready toggle callback, the preview-only partner action, and Start disabled/enabled state.
- [ ] Run `node --test tests/expeditionPreview/expeditionPartyLobby.test.cjs` and confirm the new screen tests fail.
- [ ] Compose the screen from existing generic components and dedicated styles; use only the shared `expeditionPreview.lobby.*` keys.
- [ ] Run the focused test and commit only the three owned files as `feat: add expedition preview lobby screen`.

## Task 3: Create Thread Selection Overview screen

**Owner:** Agent 2.

**Files:**
- Create: `mobileapp/src/features/expeditionPreview/ThreadSelectionOverviewScreen.tsx`
- Create: `mobileapp/src/features/expeditionPreview/threadSelectionOverview.styles.ts`
- Test: `mobileapp/tests/expeditionPreview/threadSelectionOverview.test.cjs`

**Interface:** Receives `activeThreadId: PreviewThreadId`,
`threads: PreviewThread[]`, `completedLocationIds: PreviewLocationId[]`,
`onSelectThread(id: PreviewThreadId)`, and `onContinue()`. Show both threads,
retained per-thread progress, explicit selection distinct from opening details,
and the one-active-thread rule.

- [ ] Test explicit activation callbacks, active/inactive presentation, per-thread progress, and that only one thread appears active.
- [ ] Run the focused test and confirm it fails before implementing the screen.
- [ ] Compose the screen from existing generic components and dedicated styles; use only `expeditionPreview.threads.*` keys.
- [ ] Run the focused test and commit only the three owned files as `feat: add expedition preview thread overview`.

## Task 4: Create Thread Detail — Clue Investigation screen

**Owner:** Agent 3.

**Files:**
- Create: `mobileapp/src/features/expeditionPreview/ThreadDetailScreen.tsx`
- Create: `mobileapp/src/features/expeditionPreview/threadDetail.styles.ts`
- Test: `mobileapp/tests/expeditionPreview/threadDetail.test.cjs`

**Interface:** Receives `location: PreviewLocation`, `questionNumber: number`,
`questionCount: number`, `completed: boolean`, `onSimulateArrival()`, and
`onBack()`. Show only the current localized clue,
hide future targets, distinguish unverified from simulated verified arrival,
and expose progression only through the arrival callback.

- [ ] Test current-question copy, hidden future content, unverified/verified arrival states, and that the arrival control invokes only the simulation callback.
- [ ] Run the focused test and confirm it fails before implementing the screen.
- [ ] Compose the screen from existing generic components and dedicated styles; use only `expeditionPreview.clue.*` keys.
- [ ] Run the focused test and commit only the three owned files as `feat: add expedition preview clue screen`.

## Task 5: Create Optional Location Follow-ups screen

**Owner:** Agent 4.

**Files:**
- Create: `mobileapp/src/features/expeditionPreview/OptionalFollowUpsScreen.tsx`
- Create: `mobileapp/src/features/expeditionPreview/optionalFollowUps.styles.ts`
- Test: `mobileapp/tests/expeditionPreview/optionalFollowUps.test.cjs`

**Interface:** Receives `followUp: PreviewFollowUp`,
`selectedOptionIndex?: number`, `answered: boolean`,
`correctOptionIndex: number`, `onSelectOption(index: number)`,
`onContinueLocationPlay()`, and `onSkip()`. Display localized choices and
correct/incorrect feedback, make answering optional, and show no points or
rewards.

- [ ] Test choice selection, localized feedback state, the skip/continue callbacks, and absence of points/rewards UI.
- [ ] Run the focused test and confirm it fails before implementing the screen.
- [ ] Compose the screen from existing generic components and dedicated styles; use only `expeditionPreview.followUps.*` keys.
- [ ] Run the focused test and commit only the three owned files as `feat: add optional expedition preview follow-ups`.

## Task 6: Create All Locations Completed — Finish screen

**Owner:** Agent 5.

**Files:**
- Create: `mobileapp/src/features/expeditionPreview/AllLocationsCompletedScreen.tsx`
- Create: `mobileapp/src/features/expeditionPreview/allLocationsCompleted.styles.ts`
- Test: `mobileapp/tests/expeditionPreview/allLocationsCompleted.test.cjs`

**Interface:** Receives `completedLocationCount: number`,
`totalLocationCount: number`, `sessionCapMinutes: number`,
`followUpsAvailable: boolean`, `onOpenFollowUps()`, and `onFinish()`. Show the
completed count, localized session-cap duration, unlocked optional follow-ups
when available, and explicit Finish. Completing locations must not auto-finish.

- [ ] Test the completed state, localized session-cap label, optional follow-up action visibility, and explicit Finish callback.
- [ ] Run the focused test and confirm it fails before implementing the screen.
- [ ] Compose the screen from existing generic components and dedicated styles; use `expeditionPreview.finish.*` keys and the shared `gameCatalog.duration` key for the session cap.
- [ ] Run the focused test and commit only the three owned files as `feat: add expedition preview finish screen`.

## Task 7: Integrate routes and verify the full local journey

**Owner:** Orchestrator; integrate the five agent commits onto the main worktree.

**Files:**
- Create: `mobileapp/app/preview/lobby.tsx`
- Create: `mobileapp/app/preview/threads.tsx`
- Create: `mobileapp/app/preview/clue.tsx`
- Create: `mobileapp/app/preview/follow-ups.tsx`
- Create: `mobileapp/app/preview/finish.tsx`
- Modify: `mobileapp/app/_layout.tsx`
- Modify: `mobileapp/app/lobbies/index.tsx`
- Modify: `mobileapp/src/features/expeditionPreview/ExpeditionPartyLobbyScreen.tsx`
- Modify: `mobileapp/src/features/expeditionPreview/ThreadSelectionOverviewScreen.tsx`
- Modify: `mobileapp/src/features/expeditionPreview/ThreadDetailScreen.tsx`
- Modify: `mobileapp/src/features/expeditionPreview/OptionalFollowUpsScreen.tsx`
- Modify: `mobileapp/src/features/expeditionPreview/AllLocationsCompletedScreen.tsx`
- Modify: `mobileapp/src/i18n/locales/{en,el}.json`
- Modify: `mobileapp/tests/expeditionPreview/expeditionPartyLobby.test.cjs`
- Test: `mobileapp/tests/expeditionPreview/threadSelectionOverview.test.cjs`
- Modify: `mobileapp/tests/expeditionPreview/threadDetail.test.cjs`
- Modify: `mobileapp/tests/expeditionPreview/optionalFollowUps.test.cjs`
- Modify: `mobileapp/tests/expeditionPreview/allLocationsCompleted.test.cjs`
- Create: `mobileapp/tests/expeditionPreview/routes.test.cjs`
- Modify: `mobileapp/tests/navigation/routes.test.cjs`

- [x] Cherry-pick each screen-agent commit from its isolated worktree; resolve no shared-file changes because worker ownership is disjoint.
- [x] Add route containers that select only the needed preview-store state, dispatch the typed actions, and navigate along the approved sequence.
- [x] Reset preview state from the Personal Lobbies entry so each newly opened sample starts fresh. Disable thread continuation when the active thread is complete until another incomplete thread is explicitly activated.
- [ ] Keep the clue visible after simulated arrival so the verified state is shown; its Continue action routes to an unlocked unanswered follow-up if present, otherwise to the overview, or Finish after the third location.
- [ ] Keep the follow-up visible after an answer so correct/incorrect feedback can render; Continue routes to overview unless all three locations are complete. Skip routes the same way. From Finish, permit reopening any unlocked unanswered follow-up. Call `finish()` only from its explicit button.
- [ ] Render the localized preview label and simulation notice on each of the five screens.
- [ ] Use replacement navigation for sequential preview steps and return to `/lobbies` on Finish so back navigation cannot revive stale preview routes. Redirect an already-started lobby route to the current journey.
- [ ] Give the partner a distinct localized role and provide a Greek translation for the duration shared by the Finish screen.
- [ ] Add at least one route-integration test using the real `useExpeditionPreviewStore` rules.
- [ ] Test the five route transitions and confirm no route imports or invokes `src/api/*`, `fetch`, geolocation, or persistence.
- [x] Verify all five preview routes are session-protected in `tests/navigation/routes.test.cjs`.
- [x] Test that a completed active thread cannot be continued until the player explicitly activates another available thread.
- [ ] Run `node --test tests/expeditionPreview/*.test.cjs tests/lobbies/dataScreens.test.cjs tests/navigation/routes.test.cjs` from `mobileapp/`.
- [ ] Run `npm run typecheck` from `mobileapp/`.
- [ ] Run `npx expo export --platform ios` from `mobileapp/`.
- [x] Commit route containers and integration tests as `feat: connect City expedition preview screens`.

## Plan self-review

- **Spec coverage:** The local entry, five connected screens, local-only fixture,
  readiness/start gate, one active thread, three locations, verified-arrival
  simulation, optional follow-ups, explicit Finish, English/Greek text,
  isolated agent commits, and required validation each map to Tasks 1–7.
- **Placeholder scan:** No TBD/TODO items or unspecified implementation steps.
- **Type consistency:** Shared thread/location/follow-up IDs and store actions
  are defined before screen task interfaces. Route containers own store access;
  screen components consume typed props only.
