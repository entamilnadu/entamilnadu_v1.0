# Browser Model Manager foundation

Ported lifecycle concepts from MouliLocalAgent (mouli_p2p_os_real.zip). Unlike the original Dart size-only check, verify exact size and SHA-256 against an independently approved manifest. Browser capability probes report unknown storage/memory rather than inventing values. Candidate does not guarantee inference compatibility. Whole-buffer hashing is only suitable for bounded artifacts; large weights require a streaming verifier. No model catalogue, download manager, inference runtime or UI is enabled yet. Full build and browser tests pending.

## Unified prompt workflow, 2026-12-15

Model Manager publishes a local adapter only after preparation succeeds. The shared bilingual prompt uses the same policy for route selection and execution. When several runners are available the default order is browser-native, GGUF, then experimental WASM. The local selector allows an explicit override. A removed manual selection requires reselection. Changing mode or runner clears the prompt, aborts active work and discards late results. Private AUTO and Offline have no provider fallback. Shared remains unavailable pending W06.

GGUF and WASM check the approved manifest before execution and again before displaying output. GGUF buffers the bounded result until approval is confirmed. Cloud maintains streaming, account verification, explicit one-use consent and the existing server quota. See W02-CLOUD-INFERENCE.md for the revised request body.

Run `pnpm test:ai-browser` with Chrome. The test uses the production Model Manager and browser Cache API with an intercepted model, a fixture Prompt API and an intercepted SSE response. It does not establish model quality or provider availability.
