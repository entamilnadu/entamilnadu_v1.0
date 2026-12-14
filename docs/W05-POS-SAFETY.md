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
