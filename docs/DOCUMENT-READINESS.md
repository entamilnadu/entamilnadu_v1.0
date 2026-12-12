# Document workspace release gates

Native PDF, DOCX, TXT and CSV extraction runs in the browser. OCR sends the selected file to OCR.space after UI consent; AI chat sends reviewed extracted text to the configured AI provider. Local document drafts are opt-in browser storage, not encrypted or access-controlled by the account namespace. JSON backups contain plaintext. Account deletion removes the current browser's account library, not backups or other devices.

## Required staging checks

- Run CI including CSV and artifact regression tests.
- Test Tamil Unicode PDFs and DOCX, scanned PDFs, password-protected PDFs, malformed archives and oversized decompression.
- Switch account and chat during extraction, OCR and backup import; verify stale results never appear.
- Test multiple tabs, quota errors, backup round trips and account deletion.
- Configure OCR_SPACE_API_KEY and AI provider credentials server-side; verify provider language support and privacy terms.
- Verify AI citations, translation completeness and prompt injection resistance. Prompt instructions alone are not a security boundary.

## Outstanding

Cross-tab coordination, strict shared document schema, cancellation of in-flight external requests, browser integration tests and malicious file fixtures are not complete. Do not certify production security until staging checks pass.
