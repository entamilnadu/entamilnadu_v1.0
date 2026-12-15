# Browser Model Manager foundation

Ported lifecycle concepts from MouliLocalAgent (mouli_p2p_os_real.zip). Unlike the original Dart size-only check, verify exact size and SHA-256 against an independently approved manifest. Browser capability probes report unknown storage/memory rather than inventing values. Candidate does not guarantee inference compatibility. Whole-buffer hashing is only suitable for bounded artifacts; large weights require a streaming verifier. No model catalogue, download manager, inference runtime or UI is enabled yet. Full build and browser tests pending.

## Unified prompt workflow, 2026-12-15

Model Manager publishes a local adapter only after preparation succeeds. The shared bilingual prompt uses the same policy for route selection and execution. When several runners are available the default order is browser-native, GGUF, then experimental WASM. The local selector allows an explicit override. A removed manual selection requires reselection. Changing mode or runner clears the prompt, aborts active work and discards late results. Private AUTO and Offline have no provider fallback. Shared remains unavailable pending W06.

GGUF and WASM check the approved manifest before execution and again before displaying output. GGUF buffers the bounded result until approval is confirmed. Cloud maintains streaming, account verification, explicit one-use consent and the existing server quota. See W02-CLOUD-INFERENCE.md for the revised request body.

Run `pnpm test:ai-browser` with Chrome. The test uses the production Model Manager and browser Cache API with an intercepted model, a fixture Prompt API and an intercepted SSE response. It does not establish model quality or provider availability.

## Model storage and retirement, 2026-12-15

Refresh catalogue lists account-scoped Cache Storage entries and their approved manifest byte totals. These totals exclude retired files and filesystem overhead. Cleanup requires confirmation and a successful fresh catalogue read. Only previously shown keys still absent from that catalogue are removed. Invalid or unrelated keys and other account namespaces are excluded. Web Locks serialize operations per account across cooperating tabs, falling back to a tab-local queue when unavailable. The manager revalidates after persistence before announcing ready. Failure removes a newly written file and preserves an existing verified file.

Wllama stores GGUF separately in a browser-wide cache. The selected approved URL determines the exact cache key. Removing that file has a separate confirmation because other accounts in this browser can use it. Close other GGUF runners first. A same-size cache hit is eligible for verification only. The manager checks the header, hash and current approval before loading the verified blobs. A missing or corrupt cache hit requires a new action and never silently downloads replacement weights. Do not clear all site storage to free model space. That would also remove local vaults and documents.

## Approved ONNX byte decoders

The Super Admin catalogue accepts a dedicated `onnx-byte-v1` format. The existing login, Desktop, Model Manager and external WASM switches still apply. For upgrades, review `supabase/model-catalogue-onnx.sql` after the GGUF migration. Fresh databases use `supabase/model-catalogue.sql`. Neither script approves a model. Existing generic artifacts remain storage-only. Because catalogue revisions are immutable, use a distinct model ID for a previously registered generic file.

| Requirement | Contract |
| --- | --- |
| Manifest | WASM runtime, single self-contained .onnx file up to 64 MiB, exact size and SHA-256, revision equal to the 40-character source commit |
| Input | Required input_ids and optional attention_mask and position_ids. Each tensor may use int32 or int64 with shape [1, sequence] or [batch, sequence]. The sequence axis must be dynamic. Execution always uses one unpadded sequence, an all-ones mask and positions starting at zero. |
| Encoding | Begin with token 256 and append raw UTF-8 bytes 0–255. The prompt is limited to 512 bytes. |
| Output | One float32 tensor named logits with shape [1, sequence, 258], [1, 1, 258] or [1, 258]. A symbolic batch dimension is allowed. The final row must contain finite scores. |
| Generation | Greedy decoding, lowest token ID wins ties. End with token 257 after at most 128 output bytes. The maximum input sequence including the generated prefix is 641. |
| Exclusions | No external weights, remote tokenizer, custom operators, sampling, KV cache, other inputs or arbitrary Hugging Face pipelines. |

Model Manager checks exact bytes before passing the graph to a dedicated worker. The worker loads the pinned local ONNX Runtime Web assets copied during postinstall, uses one WASM thread and probes two sequence lengths before registering a local runner. The existing 15-second request timeout terminates the worker. Empty results, invalid UTF-8, invalid control tokens and missing end tokens fail closed.

The execution check calls the catalogue API with the expected Desktop account before and after preparation and generation. It sends no prompt or generated text. A network connection is required for these checks even in Offline mode. A revoked result is discarded. Private AUTO cannot fall back to Cloud.

Run `pnpm test:ai-onnx` with Chrome. The test trains a multiclass perceptron on ten ASCII digit prompts and Tamil numeral targets, exports learned weights into a Gather and CumSum graph, and tests byte generation on ten prompts prefixed with “digit ”. The original single-input graph still checks full-sequence logits, Unicode and error paths. Supabase and feature settings are fixtures. This deterministic graph supplies no evidence of language-model quality. Large-model compatibility, physical device memory limits and production provider acceptance remain separate work.
