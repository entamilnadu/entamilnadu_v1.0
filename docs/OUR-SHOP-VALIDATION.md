# நம்ம கடை — Release validation

## Automated baseline
Latest relevant GitHub Actions evidence: run [49453865056](https://github.com/1topstarai/entamilnadu/actions/runs/49453865056) passed the build, BACC agent tests and storefront PostgreSQL tests. Run [49455207053](https://github.com/1topstarai/entamilnadu/actions/runs/49455207053) also passed after subsequent My Connect changes. These runs do not establish real-browser acceptance or production migration application.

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
- Configure `SUPABASE_SECRET_KEY` and Upstash Redis REST credentials. Without both, public order intake intentionally returns unavailable; it fails closed if durable rate limiting is unavailable. Legacy `SUPABASE_SERVICE_ROLE_KEY` remains supported server-side during key migration.
- Enable `one2Storefront` only through the Super Admin feature endpoint after `myDesktop`, `login`, `instantApps` and `ourShop` are approved. It is default OFF.
- Browser-test public catalog/order request and seller inbox with separate owner/member accounts; verify tenant isolation, manager-only status changes, immutable status events and that payment remains `unpaid`.
- A bounded private crosswalk now lets a seller map active storefront catalog items to private Shop products. The seller can manually post a fulfilled, still-unpaid order to the private ledger using a seller-selected posting date. Product quantities deduct stock once; service lines do not. The posting remains a zero-paid credit sale and does not assert payment receipt. Deterministic IDs and full-content/date checks make retries idempotent and reject conflicting or partial records. This is manual reconciliation, not automatic stock reservation, live synchronization or payment settlement.
- Keep `one2Storefront` default OFF. Before enabling, review and manually apply `supabase/storefront-orders.sql` in the intended project; verify trigger/backfill, grants, RLS and the privileged RPC with separate accounts. Configure `SUPABASE_SECRET_KEY` and Upstash Redis REST credentials, then perform buyer/seller browser acceptance and operational monitoring.
- Payment-provider webhooks, verified settlement, refunds, buyer tracking/delivery/enquiry, paid slug entitlements and statutory GST issuance remain unimplemented or unverified. Do not enable for merchant production on the basis of source-level tests alone.
