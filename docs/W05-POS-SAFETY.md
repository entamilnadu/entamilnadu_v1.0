# W05 — Account-isolated POS (experimental)

## Scope and reuse

The new Desktop POS is backed by the **same** encrypted Our Shop account database and ledger as existing purchases, customers, products, GST billing and reports. Source reuse: `lib/our-shop/business.ts` (`appendEntry`, `summarize`), `lib/our-shop/account-storage.ts` (account owner context, AES-GCM, optimistic revision), `app/OurShopLedger.tsx`, `app/OurShop.tsx` and Super Admin flags. From supplied archives, One2 order APIs and Kanmani inventory views were inspected; no live storefront/organization writes were imported because organizational account mapping and approval are still outstanding.

## Enabling

In Super Admin, `pos` defaults OFF and requires `myDesktop`, `login`, `instantApps` and `ourShop`. Existing central server flag and server-verified Desktop session gates still apply. Use the POS entry in My Desktop, unlock or create an encrypted account Shop and acknowledge the recovery key. Under *Inventory, purchases, customers and shop ledger*, add products and purchase stock first; only available stock appears in checkout.

## Atomic checkout

1. Add one or more distinct products at their trusted ledger price and safe positive integer quantities.
2. Select customer for credit, or walk-in for fully received tender. Enter observed amount; blank means full.
3. Choose cash, UPI or bank. **Explicitly acknowledge that settlement is operator-observed, not bank/API-verified.**
4. Record the sale. Each line becomes a validated `sale` entry under one randomly generated POS reference. `appendEntry` validates stock availability, customer kind, due amounts and numeric limits.
5. One encrypted account-Shop compare-and-swap write commits the complete cart. A concurrent write fails without partially posting lines; reload the Shop and review inventory before retrying.
6. Review/download a plain-text sale receipt. **This is not a GST tax invoice or proof of UPI/bank settlement.** Backup remains via existing AES-GCM account Shop backup. Plain-text receipts should be handled sensitively by operators.

## Account and lifecycle boundaries

Only a verified Desktop account can launch POS. The existing encrypted Shop owner domain isolates accounts; no private shop data is sent to a server or copied into legacy anonymous Shop. The unlocked Shop locks when the tab is hidden or dismissed, and on account switch; discarding an unrecorded POS cart requires confirmation. Browser-local encryption alone is not a substitute for browser device security or a cross-device recovery solution.

## Tests and release blockers

`pnpm test:pos` covers atomic two-line checkout, stock/dues, receipts, payment validation, supplier vs customer policies, duplicated/invalid carts, wrong-account storage and backups, and concurrent IndexedDB writes. `pnpm test:features` covers default OFF and dependency gates. CI also runs TypeScript and production build.

Pending: actual browser POS testing; payment gateway/webhook verification; returns, refunds and multi-user role controls; storefront order synchronization and permissions; GST receipts and tax compliance. Do not enable for merchant production until these are verified.

## Returns and refunds (W05 second batch)

The POS now includes **Returns / refunds** for eligible fully paid, non-GST-invoiced sale lines. The operator selects an original sale, a bounded number of return units, and a tender method. The system derives the original unit price and prohibits returns beyond the original quantity, including returns recorded in earlier transactions. The operator must separately acknowledge that a refund has been made.

The resulting `return` journal entry retains `returnOf` (original sale transaction ID), original party and product, return quantity, recorded full amount, tender method and manual/unverified label. Account Shop commits the entire new encrypted ledger snapshot with revision compare-and-swap. Stock increases, recorded cashbook decreases and net sales decrease. Returns are NOT proof of UPI/bank refunds; the optional plain-text receipt is unencrypted and explicitly warns about payment status.

Credit-sale returns and GST tax credit notes are deliberately unavailable until accounting, invoice and provider verification rules are approved. Legacy product ledger and business reports replay return transactions; POS tests exercise rollback and encrypted recovery. No server-side payment refund is called.

### W05 POS refund CI check and corrected cashbook expectation
- GitHub Actions 49242223831: all existing suites passed up to the new `test:pos`; regression failed at test-pos.ts:97 because its expected cashbook balance ignored two prior **cash purchases totalling 66,000 paise**. Corrected the expectation to -66,000 paise; the refund correctly reverses only the original 5,000-paise cash sale, preserving purchase outflows. Tightened return journal validation to reject supplier-party returns. The code still requires full payment, same product/party, source reference, valid quantity and manual refund acknowledgement. Strict TypeScript and Next build did not run on that failing CI attempt, so new CI must verify. No deployment or feature activation.


## Cash drawer reconciliation (operator close-out aid)

- Added a date-scoped cash close-out calculator inside POS. The operator enters opening float and physically counted closing cash; expected cash is opening float plus the existing ledger's net cash movements for that date. Cash sales/receipts, purchases/payments, expenses and recorded cash refunds are included through the shared `summarize` ledger calculation.
- The result displays expected, counted and variance amounts and can be exported as a bilingual plain-text close-out note. It is a read-only calculation: it does not add ledger transactions, persist a signed close, verify a bank/payment provider, or replace statutory accounting. The downloaded note is unencrypted and requires explicit confirmation.
- Deterministic tests cover cash movement reconciliation, shortage variance, date isolation, integer-paise parsing, invalid dates and overflow. Live drawer counting and merchant acceptance remain required.


## 2026-12-15 — W05 encrypted POS cash close history
- Extended the date-scoped drawer close-out workflow with append-only close snapshots persisted inside the existing encrypted, account-isolated Shop payload. Each record captures its UUID, close timestamp, opening/counting amounts, expected cash, variance, cash-movement total and ledger/cash transaction counts. It never posts a journal entry or mutates stock, dues or cashbook.
- Added bounded history (500 records), duplicate-ID rejection, structural/invariant validation on Shop open/restore, latest-ten bilingual history display and inclusion in the existing ciphertext-only backup. Existing legacy Shop payloads remain valid because the field is optional.
- Added regression coverage for immutable ledger count, duplicate/tampered record rejection, encrypted IndexedDB persistence and backup restore. This remains an operator-entered close record, not a server-authorized cashier signature, provider settlement proof or statutory account close. Browser acceptance and staff roles remain open.


## 2026-12-15 — W05 One2 storefront and tenant-scoped order workflow (implementation only)
- Reused the uploaded `one2-main.zip` storefront and seller-order API patterns, adapting them to this repository's Supabase server/admin clients, rate limiter and Super Admin feature configuration. Added a separate manually applied `supabase/storefront-orders.sql` migration: organization/member tables, default owner workspace provisioning for new users and backfill for existing auth users, role-check function, public storefront projection, catalog, buyer orders, immutable item snapshots, trigger-written status history and manager-only order-state updates.
- Added server-verified organization membership resolution; owner/admin/manager write authorization; public `/s/[slug]` catalog/order-request UI; authenticated storefront/catalog management and seller inbox inside account-scoped Our Shop; optimistic status transition checks and tenant predicates. The public order RPC is executable only by `service_role`, called server-side after durable Upstash rate limiting. Buyer-supplied prices/tenant IDs are ignored; the database derives tenant and price from the published active catalog.
- `one2Storefront` is a new default-OFF Super Admin flag dependent on `ourShop`, `instantApps`, `login` and `myDesktop`. Public routes and authenticated management APIs check the server-resolved flag. Payment status remains `unpaid`; seller order transitions cannot change it. No payment collection, settlement verification, refund or inventory mutation is claimed.
- Added `scripts/test-storefront-orders.ts` for schema/RLS/role/tenant/payment separation and order-transition/quantity/slug policy checks, and wired `pnpm test:storefront` into CI. This is source-level regression coverage; no live Supabase migration, Redis, browser, buyer/seller account or payment provider was exercised. The migration is NOT applied and the feature flag remains OFF.
- Backlog: B03.06, B03.08 and B03.09 advanced partially, not complete. Remaining: migration review/application; automated storefront-to-private-inventory synchronization and reservation policy; paid slug entitlements/renewals; tracking, delivery and enquiry workflows; verified payment/refund webhooks; browser acceptance and operational monitoring. Owner-controlled membership role/removal UI is implemented, but invitation and broader staff onboarding remain open.


## 2026-12-15 — W05 private inventory crosswalk and manual order posting

- Added a bounded (200-item) encrypted local crosswalk from public storefront catalog UUIDs to private Shop product IDs. The crosswalk is stored only inside the existing encrypted account-Shop payload; missing/deleted local products are surfaced as stale mappings, and mapping changes do not themselves post stock movements.
- Seller UI displays private available stock for mapped items and explicitly warns that online orders do not reserve or deduct inventory. This is a reference view, not live stock synchronization or an availability guarantee.
- Added a seller-initiated posting path for orders that are both `fulfilled` and still `unpaid`. Product lines require a local mapping and deduct stock through the existing validated ledger; service lines do not affect stock. The posting creates a zero-paid credit sale so the buyer balance remains outstanding, without recording a cash/UPI/bank receipt or changing payment status.
- Reconciliation is bounded to 1–20 immutable order lines and validates IDs, quantities, line totals, subtotal, posting date, mapped products and existing ledger IDs. Retries are idempotent only when every recorded line matches the original order data **and posting date**; partial records and collisions fail closed. A regression now rejects retrying the same order on a different ledger date.
- CI run [49453865056](https://github.com/1topstarai/entamilnadu/actions/runs/49453865056) passed build, TNACC and PostgreSQL jobs for commit `168caad`. No browser, live Supabase migration, payment provider or production tenant was exercised. The migration remains unapplied and `one2Storefront` remains default OFF.
