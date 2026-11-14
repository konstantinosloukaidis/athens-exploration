# Frontend login and profile logout

## Scope

Add email/password login to the Expo frontend and a Logout dropdown to the
existing top-right profile icon. Reuse the implemented backend session API,
existing visual theme, UI primitives, and English/Greek translations. Preserve
the current mode selection and lobby flows and all unrelated worktree changes.
No registration, password reset, backend changes, or new credential persistence.

## Authentication and routing

A root authentication gate protects all existing application routes. A public
login route is available only when unauthenticated. Startup checks
`GET /api/auth/me` before rendering protected content:

- A valid session restores the account and allows the existing initial route.
- HTTP 401 shows login.
- Connectivity or other server errors show a retryable initialization error,
  not an incorrect invalid-credentials message.

Use a small in-memory authentication store for account and lifecycle state.
Passwords remain local to the login form and are never stored or logged.
Use the existing `AuthApi` and `HttpClient` for cookies and fresh CSRF tokens;
domain clients share the authenticated transport. Protected API responses with
HTTP 401 invalidate the frontend session and return to login. Login failure
must remain a form error rather than trigger unrelated navigation.

The root gate removes access to protected navigation history on logout.
Authenticated users cannot navigate back to the login form. Successful login
opens the existing mode selection screen.

## Login UI

Compose a focused presentational login screen from existing components, with
dedicated styles and translated wording. Match the existing branding, fonts,
colors, spacing, and responsive layout.

Provide labeled email and masked password fields and a Sign in action. Use email
keyboard/autofill hints, disable capitalization for email, support keyboard
submission, and prevent empty or duplicate submissions. Trim email only; preserve
the password exactly. Show a pending state while submitting. Call
`POST /api/auth/login`, then fetch the account through `/api/auth/me` before
entering protected routes.

HTTP 401 displays a generic invalid-credentials message. Network and other API
failures display a retryable sign-in error without exposing response internals.
There are no nonfunctional registration or password-reset links.

## Profile dropdown and logout

Make the existing profile icon an accessible toggle with expanded state. Its
dropdown shows the authenticated email and Logout. Dismiss on outside interaction,
selection, and supported back/escape interaction. Do not invent profile-editing
features or use fixture account details.

Logout calls `POST /api/auth/logout` through the existing client. Disable repeat
submissions while pending. On success, clear frontend authentication and
user-specific game/lobby selection state, close the dropdown, and show login.
An already-expired session has the same local result. Other failures preserve
the current session and display a retryable logout error; never imply that the
backend session was terminated when the request failed.

## Structure

Keep API access in domain modules and route/container components; pass typed
values and callbacks into presentational components. Keep authentication types
in models, shared state in a focused Zustand store, styling in `.styles.ts`
files, and all interface wording in the existing locale JSON files.

Prefer existing Expo Router authentication guards over individual redirects
in every route. Add only the transport integration needed to notify the
authentication lifecycle about protected-request 401 responses.

## Verification

Add focused tests under `mobileapp/tests/` for startup restoration and 401,
retryable initialization errors, successful and failed login, guarded navigation,
profile-menu interactions, successful/failed/expired logout, and user-state
cleanup. Reuse the project's existing Node test conventions.

Run the documented frontend tests, `npm run typecheck`, and
`npx expo export --platform ios` using Node.js >=22.13.0. Do not modify backend
contracts or unrelated pre-existing changes.
