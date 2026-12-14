# W01 — Secure document save and vault-key continuity

## Tamil Docs save ordering

A pending IndexedDB save contains a snapshot of one document, an authenticated expected revision and an edit-generation identifier. Any further edits remain visible while the promise is pending. On successful commit, the editor advances the latest persisted revision; if edits were made since the snapshot, it retains the newer draft and dirty state. The next autosave uses the newly committed revision instead of an obsolete compare-and-swap token. A failed save never clears the unsaved text.

## Restore / initialization guard

Encrypted Tamil Documents use the same nonextractable data key as their account vault, but are stored in a separate owner-scoped IndexedDB database. Never create or restore a new vault key while any account document rows exist, including when the vault snapshot is missing. Initialization and restore each check both before presenting an action and immediately before commit, in addition to the existing one-shot epoch and revision rules.

**Recovery:** Retain the original account vault credentials and both encrypted backups. Document import remains account-checked, authenticated and create-only; encrypted document archives require the matching vault data key. Simply restoring a new key cannot decrypt old documents.

## Regression and release blockers

`pnpm test:account-documents` now exercises an in-flight document save followed by a newer Tamil draft and the second optimistic write. `pnpm test:desktop-vault` exercises a database containing documents without a vault, plus a race where documents appear after initialization is prepared. CI also runs TypeScript and production build. Real-browser account switching, hidden-tab locking, multiple open tabs, denied/quota-exhausted IndexedDB, recovery on a second device and accessibility remain **unverified** and must be completed before broad activation.
