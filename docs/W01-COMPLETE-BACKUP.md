# W01: single-file encrypted Desktop recovery

The experimental Desktop Settings panel now has **Download complete encrypted backup** and **Restore complete encrypted backup**. This reuses the current IndexedDB vault, AES-GCM key, encrypted Tamil Documents archive and optimistic revision check. No new cloud dependency, account-sharing channel, raw key export, or public endpoint is introduced.

## Format and privacy
- JSON envelope format `entamilnadu-encrypted-desktop-complete-v1` holds only the already-sealed vault snapshot and the separately sealed Tamil Documents archive. File name: `entamilnadu-encrypted-complete-backup.json`.
- Both components must authenticate for the **same verified account** with the **same vault password and non-extractable data key** before a user may confirm restore.
- No document title, note or content is serialized outside ciphertext. The maximum bundle size is bounded at approximately 40 MiB. Neither component is sent to servers.
- Vault export checks current persisted revision before and after document export; a stale session or lock aborts the bundle. Browser tabs can still edit documents concurrently; document archive reflects the records read during export, not an atomic multi-database snapshot. Unsaved local editor drafts block complete download while known.
- Bundle recovery will not proceed while any encrypted account documents already exist. Existing vault replacement uses optimistic revision matching. On a new device with an empty account document store, restore first writes the validated vault, then imports authenticated document records via create-only, all-or-nothing IndexedDB import. Cross-database atomic commit is not available; if import fails after vault write, retain the original backup and retry recovery of documents, never silently discard them. A backup should be test-restored before discarding old devices.
- Older separate vault and document export/import flows remain available.

## Tests and verification
`pnpm test:desktop-vault` exercises bundle encryption, password/owner rejection, tampered document rejection, existing-document conflict and restore approval. CI also covers strict TS and Next.js build.
Real two-device restore, low-storage/denied IndexedDB, browser race conditions, concurrent document autosave and accessibility still require manual acceptance. Feature flags remain OFF. Never publish this private archive.

## Recovery resume after a partial write
The encrypted document-import control also accepts the original complete recovery package while the vault is unlocked. It extracts only the sealed documents archive and authenticates with the **current** session data key; this avoids writing a vault a second time after a partial failure. Existing document IDs remain create-only with transaction-wide conflict rejection. The full backup stays encrypted and no secret material is copied to other browser tabs.

## Safety refinements
The encrypted-document-only download is also blocked while the editor has unsaved drafts. A lock between vault restore and document import is reported as partial recovery; users unlock the newly restored vault and select the same encrypted complete package in the document import control. Cross-account packages are rejected without mutating account vault records. New fake-IndexedDB regression cases cover these conditions.
