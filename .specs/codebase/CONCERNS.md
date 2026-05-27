# Concerns

## [HIGH] No Test Coverage

**Evidence:** No test files exist. `package.json` has no `test` script. No test framework in `devDependencies`.
**Risk:** Every change ships untested. Billing, auth, and admin flows have no regression guard.
**Fix:** Add Vitest for unit/integration (Server Actions, middleware logic) and Playwright for critical flows (login → dashboard, billing checkout). Start with the payment webhook — it touches money.

---

## [HIGH] OCR Feature Is a Stub

**Evidence:** `src/app/(dashboard)/ocr/page.tsx` is 12 lines — a static upload area with no actual file upload logic, no API call, no result display.
**Risk:** Core product feature does not function. Users navigating to `/ocr` hit a dead end.
**Fix:** Implement file upload (multipart POST or Supabase Storage), call OCR API, display results.

---

## [HIGH] Supabase Types Not Generated

**Evidence:** No `database.types.ts` file. All table access uses untyped `.from("table_name")` with inferred types from `.select()` columns. No `supabase gen types` in scripts.
**Risk:** Column renames, type mismatches, or missing fields fail silently at runtime rather than compile time.
**Fix:** Run `supabase gen types typescript` and import generated types into the three Supabase clients. Add to CI or pre-commit.

---

## [MEDIUM] Double Auth Check on Every Dashboard Request

**Evidence:** `proxy.ts` calls `supabase.auth.getUser()` (1 DB round-trip), then `(dashboard)/layout.tsx` also calls `supabase.auth.getUser()` + `profiles` select (2 more round-trips) on every page load.
**Risk:** Unnecessary latency on every authenticated page navigation; 3 Supabase round-trips per render.
**Fix:** Rely on middleware session validation; in the layout, use the session from cookies rather than re-fetching. Or pass user data via headers set by middleware.

---

## [MEDIUM] API Keys Stored Without Rate Limiting or Usage Metering

**Evidence:** `api_keys` table has `last_used_at` column (updated externally) but no call count, rate limit, or credit deduction logic in this codebase.
**Risk:** API keys issued to clients can make unlimited calls without consuming credits or triggering any limit.
**Fix:** Implement credit deduction per OCR call in the API layer. Add rate limiting at the API gateway or middleware level.

---

## [MEDIUM] `NEXT_PUBLIC_APP_URL` Not Required but Critical

**Evidence:** `src/app/billing/actions.ts:47` — `const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3001"`. Stripe success/cancel URLs fall back to localhost in production if this var is missing.
**Risk:** Stripe redirects users to localhost after payment in production — silent misconfiguration.
**Fix:** Add env var validation at startup (throw if not set in production). Add to deployment checklist.

---

## [MEDIUM] Admin Role Checked Twice Per Admin Action

**Evidence:** Middleware (`proxy.ts:41`) checks `profiles.role` for `/admin` routes, then each server action calls `assertAdmin()` which re-fetches `profiles.role`. This is correct for security but doubles DB queries.
**Risk:** Latency on admin operations (2 extra DB round-trips per action call).
**Fix:** Accept the overhead — defense in depth is correct here. Document intentionally.

---

## [LOW] Sidebar Sign-Out Doubles as User Button

**Evidence:** `Sidebar.tsx:137` — the user button's `onClick` triggers `handleSignOut()`, with only a `title="Clique para sair"` hint. There's no confirmation dialog.
**Risk:** Users accidentally sign out by clicking their name expecting a profile menu.
**Fix:** Separate sign-out into the settings icon or a dropdown menu. The settings button (`sidebar__icon-btn`) is currently a no-op.

---

## [LOW] `app/page.tsx` Redirects to `/dashboard` for All Users

**Evidence:** Root `/` redirects to `/dashboard`. Middleware redirects unauthenticated users from `/dashboard` to `/login`. This works but results in an extra redirect for unauthenticated visitors hitting `/`.
**Risk:** Minor: an extra redirect for unauthenticated users hitting root.
**Fix:** In `proxy.ts`, add a root `/` → `/login` redirect for unauthenticated users (or handle in `page.tsx` using server-side session check).

---

## [LOW] No Error Boundary or Global Error Page

**Evidence:** No `error.tsx` or `global-error.tsx` files in the app directory.
**Risk:** Unhandled server errors show Next.js default error page in development or a blank page in production.
**Fix:** Add `src/app/(dashboard)/error.tsx` to handle dashboard-level errors gracefully.
