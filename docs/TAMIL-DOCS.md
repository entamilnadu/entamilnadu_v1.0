# தமிழ் ஆவணம் / Tamil Docs

Priority: Batch 05, before remaining MCP expansion. One Instant Tool, free and no account. Default off until acceptance.

## Required scope
- Multiple local IndexedDB documents, autosave, rename/delete, recovery/export/import; no silent uploads.
- Rich text, headings, lists, tables, images, links, alignment, colours, undo/redo, find/replace, A4 margins/orientation.
- Tamil Unicode, phonetic transliteration, Tamil99 and on-screen keyboard; verify mappings and Tamil shaping.
- Licensed Unicode fonts and locally imported fonts; legacy conversion only with verified mappings (existing registry has no enabled adapters).
- DOCX, PDF via print, TXT, HTML, versioned native backup; DOCX/TXT/native import. Verify Tamil shaping and round trips.
- MCP explicit input/consent only; no access to local document library.

## Central configuration
tamilDocs, tamilDocsDictation, tamilDocsReadAloud default false. Parent instantApps and tamilDocs disable child voice flags. Admin controls availability for public users, not a requirement for user login. Reuse existing browser recognition/synthesis and transcription infrastructure. Browser vendor services may receive audio/text; explicit consent, stop on disable/unmount, no automatic fallback. Any server voice endpoint used by editor needs server-side policy enforcement, quotas and bounded uploads; client flags alone are not authorization. No provider keys in browser.

## Implementation order
1. Local document model/storage/editor and feature policy.
2. Tamil input and fonts.
3. Import/export and print.
4. Voice integration with independent admin gates.
5. MCP and browser/mobile acceptance, security review.
No public activation until tests pass.

## 2026-12-16 — Local review and encrypted copies

Review text reuses the existing Instant Tools transformations for NFC normalization, Tamil or Western digits, duplicate-line removal and edge trimming. Select Preview changes to inspect the proposed text and local counts. Preview and discard leave the original untouched. Apply changes edits the current draft only when its source text still matches. The existing save, autosave and revision checks handle persistence. Preview is limited to 65,536 UTF-16 units.

Received My Connect text can be reviewed separately. Applying a transformation changes only the working copy. A title and explicit Save encrypted copy create a fresh document in the unlocked recipient account, without writing chat history or overwriting another document. Reopen Tamil Docs to refresh a document list that was already open.
