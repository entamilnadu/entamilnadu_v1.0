# Supabase and payment source security audit

## Scope and result

Repository-level source audit for W01/W05/W06 B06.02. Reviewed all SQL migrations under `supabase/`, organization and storefront APIs, feature authorization, model catalogue access, My Connect private tables, admin-token validation, and PayU checkout/callback verification. The audit found and fixed one hardening issue: `public.handle_new_user()` was `SECURITY DEFINER` with `search_path=public`; it now uses an empty search path and its profile table reference is schema-qualified.

## Source controls verified

- All 17 public tables declared in the checked-in SQL migrations enable row-level security. Storefront buyer orders, line items, and event history additionally force RLS and grant authenticated sellers only the narrowly needed reads/status update. Organization and membership reads/writes use role policies; membership administration checks the authenticated owner and protects the owner role.
- The 11 declared `SECURITY DEFINER` functions pin `search_path`. The storefront order-creation function is executable only by `service_role`; private Connect identity/signaling and model/feature configuration tables revoke browser-role access. Feature state remains default-off and server-enforced.
- Admin APIs share the server-only platform token validator. `.env.example` documents privileged server variables without `NEXT_PUBLIC_` aliases.
- Donation checkout is default-off, origin-checked, size-bounded and validates INR amounts/donor fields. Callback hashes bind the signed transaction fields; a successful browser callback is not treated as payment proof until PayU's fixed verification endpoint confirms captured status, transaction ID, product, and matching charged amounts. Provider requests are bounded and do not follow redirects. Verification failure remains explicitly unconfirmed.
- `scripts/test-supabase-security.ts` makes the reviewed source invariants executable and is wired into CI.

## Verification and limits

Passed locally: `node_modules/.bin/tsx scripts/test-supabase-security.ts` (17 RLS tables, 11 privileged functions, PayU boundaries), `node_modules/.bin/tsx scripts/test-storefront-orders.ts`, `node scripts/test-payu-donations.mjs` (including Chrome against mocked PayU), and `node_modules/.bin/tsc --noEmit`.

The local environment has no PostgreSQL client/server or database credentials. CI contains PostgreSQL 16 migration/RLS suites for storefront and My Connect, but a run for this change has not yet been observed. Production migration application, actual Supabase grants/RLS state, live provider behavior, secret configuration, and live merchant acceptance are not established here; keep those checks under database/runtime release acceptance and B05 payment approval. No migration was applied, payment flag changed, credential configured, or deployment triggered.
