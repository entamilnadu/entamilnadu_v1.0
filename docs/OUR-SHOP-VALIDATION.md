# நம்ம கடை — Release validation

## Automated baseline
GitHub Actions run 49100984392 completed successfully: dependency installation, calendar tests, shop regression tests, simulated IndexedDB storage tests, catalogue validation, feature policy tests, TypeScript and production build. Previous run 49100911828 also passed.

## Release acceptance (pending)
- Real browser desktop and mobile: setup, unlock, recovery, idle lock, refresh and multi-tab conflicts.
- Sale, purchase, expense, partial payment, stock and outstanding balances; verify persisted values after reopening.
- Ordinary and GST receipts, invoice particulars, print layout, historical retrieval, UPI QR and CSV.
- Backup export and restore on a clean browser; wrong password and malformed backup rejection.
- Central feature enable/disable while shop is open; verify no decrypted UI remains after disable.
- Authenticated MCP discovery and calculation; disabled flag, malformed input and unauthorized requests rejected.
- Review dependency security and browser XSS exposure. Simulated IndexedDB is not real browser verification.

## Release policy
Keep `ourShop` and `one2Storefront` false until their respective acceptance criteria are met. No statutory GST compliance claim; no reverse-charge or tax-inclusive billing. Google Drive OAuth and live backups deferred. No remote access to private shop records. Do not merge solely on this automated baseline. No additional feature expansion.


## One2 storefront/order release checks (pending)
- Review and manually apply `supabase/storefront-orders.sql` in the intended Supabase project; verify trigger/backfill results, table grants, RLS policies and the `service_role` RPC grant with two separate test accounts.
- Configure `SUPABASE_SERVICE_ROLE_KEY` and Upstash Redis REST credentials. Without both, public order intake intentionally returns unavailable; it fails closed if durable rate limiting is unavailable.
- Enable `one2Storefront` only through the Super Admin feature endpoint after `myDesktop`, `login`, `instantApps` and `ourShop` are approved. It is default OFF.
- Browser-test public catalog/order request and seller inbox with separate owner/member accounts; verify tenant isolation, manager-only status changes, immutable status events and that payment remains `unpaid`.
- Verify catalog-to-private-stock reconciliation, payment-provider webhooks, refund workflow, buyer tracking and storefront slug entitlement separately before merchant production. None is implemented by this batch.
