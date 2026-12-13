# தமிழ் நூலகம் / Tamil Library

Proposed product scope, pending implementation. Start with Thirukkural (1330 verses, 133 chapters), then Aathichudi, Kondrai Vendhan, Naladiyar, Tolkappiyam, Silappathikaram, Manimekalai, Purananuru, Akananuru and Kamba Ramayanam.

## Reading format
Tamil-first, English toggle; original text, stable verse number, chapter, section, author, source edition, source URL, license, optional independently authored simple Tamil explanation and English translation. Distinguish original text, editorial commentary and AI-generated explanation. Never silently alter original text. Support search by Tamil/English title, verse number, chapter and keywords; verse navigation, local bookmarks, share links, optional audio and quizzes. Free, no login. Search-first discovery, no default bulk tool listing.

## Data architecture
Versioned UTF-8 structured corpus with stable book/chapter/passage identifiers. Preserve edition-specific numbering and variants. Verify source and rights for each edition and commentary separately; ancient originals may be public domain but modern editions/translations may not be. No unverified scraped corpus. Validate completeness, unique identifiers, chapter counts, provenance and Unicode. Keep original text immutable; corrections versioned.

## Integration
Separate Tamil Library reading experience, accessible through global search and future En Tamizhagam navigation. Shared retrieval layer for website and MCP, with source citations and passage identifiers. AI explanations must be clearly labeled and grounded in retrieved passages. Central configuration controls publication and per-book availability. No mandatory account or paid service.

## Delivery order
1. Verify reusable Thirukkural source and edition rights.
2. Import and validate complete corpus.
3. Implement reader, bilingual search and local bookmarks.
4. Add citation-aware MCP retrieval and optional AI explanations.
5. Expand other works after source verification.

Tamil Calendar remains the active implementation priority; library is a proposed subsequent workstream. No corpus or reader has been implemented by this document.
