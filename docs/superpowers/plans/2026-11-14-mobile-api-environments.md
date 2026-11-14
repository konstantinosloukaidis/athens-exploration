# Mobile API Environment Configuration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Default local Expo development to the backend at `http://localhost:8080`, while allowing device-specific and deployed builds to configure their own API URL.

**Architecture:** Use Expo's standard env-file loading with a tracked development default and an ignored `.env.development.local` override. Keep `HttpClient`'s existing public-variable lookup and validation; staging and production provide the same variable through EAS or CI.

**Tech Stack:** Expo SDK 58, TypeScript, Expo CLI env files, Node.js test runner.

## Global Constraints

- Commit `mobileapp/.env.development` with the non-secret local API URL. Expo loads it for local development.
- Keep `mobileapp/.env.development.local` ignored so Android emulators and physical devices can override localhost with a host-reachable address.
- Supply staging and production `EXPO_PUBLIC_API_BASE_URL` values through EAS or CI build environments. Do not define a production fallback in app code.
- Retain the existing `process.env.EXPO_PUBLIC_API_BASE_URL` access in `HttpClient`; Expo statically substitutes its public environment variables into the bundle.
- Preserve `HttpClient` validation so missing or malformed URLs fail explicitly. API URLs are public configuration, never credentials.
- Do not inspect or log the developer's current shell environment values.
- Run mobile commands from `mobileapp/` on Node.js `>=22.13.0`.

---

## File Map

- Create `mobileapp/.env.development` with the local backend URL; Expo consumes it for `expo start`.
- Modify root `.gitignore` to unignore only the safe tracked development file while continuing to ignore `.env.development.local`.
- Create `mobileapp/API_ENVIRONMENTS.md` to document the local default, per-device overrides, and EAS/CI configuration without touching the pre-existing mobile agent instructions.
- Leave `mobileapp/src/api/client.ts` unchanged; it already reads and validates `EXPO_PUBLIC_API_BASE_URL`.

### Task 1: Configure Expo development and deployment environments

**Files:**
- Create: `mobileapp/.env.development`
- Modify: `.gitignore`
- Create: `mobileapp/API_ENVIRONMENTS.md`
- Validate: `mobileapp/package.json` scripts and the existing mobile test suite

**Interfaces:**
- Produces: Expo development configuration `EXPO_PUBLIC_API_BASE_URL=http://localhost:8080`.
- Preserves: `HttpClient`'s existing `new HttpClient()` behavior and its explicit missing/invalid URL errors.

- [ ] **Step 1: Add the tracked local development default**

Create `mobileapp/.env.development` with exactly:

```dotenv
EXPO_PUBLIC_API_BASE_URL=http://localhost:8080
```

- [ ] **Step 2: Permit only the safe development default through `.gitignore`**

Keep the existing `.env` and `.env.*` ignore rules and the `.env.example` exception. Add this exception after them:

```gitignore
!/mobileapp/.env.development
```

Do not add an exception for `.env.development.local`; developers' local overrides must remain ignored.

- [ ] **Step 3: Document overrides and deployed configuration**

Create `mobileapp/API_ENVIRONMENTS.md` with:

```text
Expo local development loads .env.development. Override it in the ignored
.env.development.local file when the backend is not reachable as localhost:
use http://10.0.2.2:8080 for the standard Android emulator and the host's
LAN address for a physical device. Set EXPO_PUBLIC_API_BASE_URL through EAS
or CI for staging and production; never rely on a localhost fallback there.
```

Keep `process.env.EXPO_PUBLIC_API_BASE_URL` in the client; do not print or inspect the shell's current environment values.

- [ ] **Step 4: Verify tracked and ignored env-file behavior**

From the repository root, confirm the development default is not ignored and a local override is ignored:

```bash
git check-ignore --no-index -q mobileapp/.env.development
```

Expected: exit code `1` because the committed development default is not ignored.

```bash
git check-ignore --no-index -v mobileapp/.env.development.local
```

Expected: output naming the existing `.env.*` ignore rule.

- [ ] **Step 5: Verify Expo loads its development env file**

From `mobileapp/`, run:

```bash
npx expo start --offline
```

Expected: Expo reports loading `.env.development` and exporting `EXPO_PUBLIC_API_BASE_URL`. Stop the dev server after this check. Do not print the value from the shell environment.

- [ ] **Step 6: Run mobile validation**

From `mobileapp/`, run:

```bash
npm run typecheck
node --test tests/components/UI.test.cjs tests/games/*.test.cjs tests/navigation/*.test.cjs tests/api/*.test.cjs tests/lobbies/*.test.cjs
npx expo export --platform ios
```

Expected: typecheck and all tests pass, and iOS export completes. The export validates bundling; the development-server check above validates `.env.development` loading.

- [ ] **Step 7: Commit the scoped environment configuration**

Stage only the files for this task and verify no unrelated files are included:

```bash
git add -- .gitignore mobileapp/.env.development mobileapp/API_ENVIRONMENTS.md
git diff --cached --check
git diff --cached --name-only
```

Expected staged files: `.gitignore`, `mobileapp/.env.development`, and `mobileapp/API_ENVIRONMENTS.md`. Commit them with:

```bash
git commit -m "chore: configure mobile API environments" -m "Co-authored-by: Copilot <223556219+Copilot@users.noreply.github.com>"
```
