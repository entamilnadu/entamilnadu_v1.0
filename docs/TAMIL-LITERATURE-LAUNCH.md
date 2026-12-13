# தமிழ் நூல்கள் — initial launch

Bring திருக்குறள் (Thirukkural), ஆத்திசூடி (Aathichudi, Avvaiyar), திருவாசகம் (Thiruvasagam, Manikkavacakar) and வேல் மாறல் (Vel Maaral) forward from Batch 15 into launch scope. Continue Tamil Docs as active editor priority; do not expand to the entire library yet.

## Content
Thirukkural: all 1330 couplets, 133 chapters, three divisions. Aathichudi: complete verified edition, preserving its ordering and orthography. Record edition, source, rights, attribution and verification status. Original classical texts are public domain; modern explanations/translations require separate rights verification or original reviewed explanations. No invented or incomplete corpus presented as complete.

Thiruvasagam: complete verified edition with hymn titles, verse ordering and traditional numbering. Vel Maaral: verify the specific traditional compilation, sequence, repeated passages, attribution and edition rights; preserve recitation order without deduplication. Distinguish original classical verses from later editorial arrangements, commentary and recordings.

## Reader
Tamil-first, English toggle, search by original text, number and chapter where applicable, simple Tamil meaning, English meaning when reviewed, copy/share, optional read-aloud using centrally enabled existing voice infrastructure. No login. Local bookmarks optional.

## MCP
thirukkural-get: number 1–1330.
thirukkural-search: bounded query, optional division/chapter, pagination.
aathichudi-get: stable edition-specific entry ID.
aathichudi-search: bounded query, pagination.
thiruvasagam-get: stable hymn/verse identifier.
thiruvasagam-search: bounded query and pagination.
vel-maaral-get: stable sequence identifier, preserving repeated verses.
vel-maaral-search: bounded query and pagination.
Return original text, source/edition and reviewed meaning if available. Shared local data and execution core for reader and MCP; no AI-generated substitute for canonical text. Authenticated allowlist and central flags; default off until corpus validation. No user library access.

## Acceptance
Verify complete corpus, unique stable IDs, chapter counts, Unicode normalization, source provenance, search, MCP schemas, disabled access, Tamil rendering and mobile reader. No activation before verification.
