# நம்ம கடை — Our Shop

One Tamil-first Instant Tool, English translation, no account. Core local scope: sales, purchases, expenses, customer and supplier dues, products, basic stock, invoices, cashbook, summaries, encrypted backup and restore. The separate account-scoped Our Shop can expose an optional One2 public storefront/order-request module behind a default-OFF Super Admin flag and a manually applied Supabase migration. Buyer orders do not collect or verify payment and are not synchronized to private inventory. No payroll, statutory filing, cloud sync or enterprise accounting.

## Mandatory security design
- Require a password at setup (minimum 12 characters, allow long passphrases). Local unlock is not server authentication.
- Generate a random 256-bit data encryption key. Wrap it using a password-derived AES-256-GCM key via Web Crypto PBKDF2-SHA256, random salt and at least 600000 iterations; version parameters. Generate independent random recovery secret and separately wrap the data key for recovery. Never persist plaintext passwords, recovery secrets or unwrapped keys.
- Encrypt all sensitive records and shop metadata before IndexedDB writes using AES-256-GCM with fresh random 96-bit IV per encryption and authenticated record identity/schema context. Persist only ciphertext and necessary cryptographic metadata. No plaintext financial records in logs, caches or telemetry.
- Keep unlocked keys in memory only; manual lock and five-minute idle lock; clear decrypted UI state on lock. Require unlock after reload. Password changes rewrap data key; recovery requires saved recovery secret and existing encrypted data or backup.
- Encrypted versioned backups include wrapped keys and ciphertext; authenticate and validate before atomic restore. Warn that browser deletion/device loss requires backup. Request persistent storage, without promising retention.
- No AI or remote MCP access to records by default; explicit scoped consent and unlocked local execution required. No claim that encryption protects against malicious scripts or compromised unlocked devices.
- Test wrong passwords, tampered ciphertext, reload, locking, recovery, password change, backup/restore, storage failure and migration before launch. Review XSS defenses and dependencies.

Proposed implementation scope, not shipped. Preserve Batch 05 launch scope gate; avoid building a general accounting platform.
