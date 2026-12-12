# Legacy Tamil font conversion

The registry intentionally ships without active Bamini / Vanavil / TAB / TAM / Anjal mappings. These encodings are context-sensitive and variants differ by font release. A guessed map can silently corrupt names and legal records.

Before registering an adapter, obtain permission to use representative documents and exact font/version; build fixtures for words, pulli forms, grantha characters, punctuation and mixed English; have a Tamil language reviewer validate the output; then add regression tests. Unicode can safely be normalized with NFC using `normalizeTamilUnicode`.
