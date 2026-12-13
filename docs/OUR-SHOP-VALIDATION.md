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
Keep ourShop false until acceptance. No statutory GST compliance claim; no reverse-charge or tax-inclusive billing. Google Drive OAuth and live backups deferred. No remote access to private shop records. Do not merge solely on this automated baseline. No additional feature expansion.
