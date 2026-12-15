# Browser Model Manager foundation

Ported lifecycle concepts from MouliLocalAgent (mouli_p2p_os_real.zip). Unlike the original Dart size-only check, verify exact size and SHA-256 against an independently approved manifest. Browser capability probes report unknown storage/memory rather than inventing values. Candidate does not guarantee inference compatibility. Whole-buffer hashing is only suitable for bounded artifacts; large weights require a streaming verifier. No model catalogue, download manager, inference runtime or UI is enabled yet. Full build and browser tests pending.

## Unified prompt workflow, 2026-12-15

Model Manager publishes a local adapter only after preparation succeeds. The shared bilingual prompt uses the same policy for route selection and execution. When several runners are available the default order is browser-native, GGUF, then experimental WASM. The local selector allows an explicit override. A removed manual selection requires reselection. Changing mode or runner clears the prompt, aborts active work and discards late results. Private AUTO and Offline have no provider fallback. Shared remains unavailable pending W06.

GGUF and WASM check the approved manifest before execution and again before displaying output. GGUF buffers the bounded result until approval is confirmed. Cloud maintains streaming, account verification, explicit one-use consent and the existing server quota. See W02-CLOUD-INFERENCE.md for the revised request body.

Run `pnpm test:ai-browser` with Chrome. The test uses the production Model Manager and browser Cache API with an intercepted model, a fixture Prompt API and an intercepted SSE response. It does not establish model quality or provider availability.

## Model storage and retirement, 2026-12-15

Refresh catalogue lists account-scoped Cache Storage entries and their approved manifest byte totals. These totals exclude retired files and filesystem overhead. Cleanup requires confirmation and a successful fresh catalogue read. Only previously shown keys still absent from that catalogue are removed. Invalid or unrelated keys and other account namespaces are excluded. Web Locks serialize operations per account across cooperating tabs, falling back to a tab-local queue when unavailable. The manager revalidates after persistence before announcing ready. Failure removes a newly written file and preserves an existing verified file.

Wllama stores GGUF separately in a browser-wide cache. The selected approved URL determines the exact cache key. Removing that file has a separate confirmation because other accounts in this browser can use it. Close other GGUF runners first. A same-size cache hit is eligible for verification only. The manager checks the header, hash and current approval before loading the verified blobs. A missing or corrupt cache hit requires a new action and never silently downloads replacement weights. Do not clear all site storage to free model space. That would also remove local vaults and documents.
