# W04 — Public Instant Tools and MCP experimental milestone

## Scope and reuse
Shared, deterministic execution contracts use the existing numericApps and executeNumericTool in lib/numeric-tools.ts, convertUnit in lib/unit-converter.ts, selected Unicode/Tamil UTILITIES in lib/local-utilities.ts, plus existing server feature policy and rate limiter. No private vault, document, business, payment, geolocation, AI provider, file system or remote command is exposed.

## Default-off Super Admin controls
publicToolApi and publicToolMcp are each default OFF, and depend on instantApps. Both also require UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN to be configured. Without both credentials the corresponding endpoint returns 404. Existing local-only Instant Tools do not require enabling either API. A live Redis deployment is required before trying to enable public requests. These endpoints have not been deployed or production abuse-tested.

## REST API
GET /api/public-tools?q=word&limit=20 searches typed metadata and example arguments. POST /api/public-tools accepts Content-Type application/json with a single validated tool call. Examples:
{"name":"numeric.percentage-change","arguments":{"values":[100,125]}}
{"name":"unit.land","arguments":{"value":"1","from":"acre","to":"cent"}}
{"name":"text.words","arguments":{"input":"தமிழ் வணக்கம்"}}
Success: {"result":{"kind":"number","value":"25","unit":"%"}}.
The browser demo is /instant-tools-api when the API gate and durable limiter are configured. **Inputs submitted to these public endpoints are sent to the platform server. Do not send sensitive information.** No tool history is persisted in the API.

## Public MCP
POST /api/mcp supports the current stateless MCP 2026-07-28 protocol and the legacy 2025-11-25 handshake-based revision. All requests use Content-Type: application/json and Accept: application/json, text/event-stream. Modern requests require matching MCP-Protocol-Version and params._meta protocolVersion/clientCapabilities, plus matching Mcp-Method and (for named methods) Mcp-Name headers. Legacy requests use MCP-Protocol-Version: 2025-11-25 after initialize; because this server does not mint sessions, any supplied Mcp-Session-Id receives 404.
Modern methods: server/discover, ping, tools/list, tools/call. Legacy methods: initialize, ping, tools/list, tools/call, notifications/initialized. tools/list returns at most 50 tools per page and uses the opaque string nextCursor as the next request's params.cursor; the final page omits nextCursor. notifications return HTTP 202 and no body. tools/call returns a request-scoped SSE stream with the final JSON-RPC response; discovery/list/ping return JSON. No session ID is minted; GET/DELETE return 405. Private MCP, prompts, resources, subscriptions and arbitrary tools are not exposed.

## Security, tests and current blockers
HTTP bodies are bounded at 16 KiB and validated, public text inputs at 8 KiB, and outputs at 16 KiB. Unknown/extra fields, nonfinite numbers, malformed JSON, unsupported protocol headers and oversized requests are rejected. The public MCP endpoint permits non-credentialed CORS (`Access-Control-Allow-Origin: *`) for browser MCP clients; it never enables credentialed cross-origin requests. The REST API remains same-origin. Responses are no-store. The existing Redis quota is 100 requests per client identifier per day; an infrastructure-side trustworthy client IP remains a prerequisite for production abuse resistance.
scripts/test-public-tools.ts checks current tool registry reuse, calculations, Tamil Unicode, private/unknown tool rejection, strict inputs, MCP request/response and transport limits. CI executes it alongside existing suites. Real MCP clients, production Redis/IP handling and live browser acceptance remain pending.

## Current and legacy MCP protocol support

- The current protocol is MCP `2026-07-28`: stateless per-request `_meta` version/capabilities, `MCP-Protocol-Version`, `Mcp-Method`, and `Mcp-Name` validation; mandatory `server/discover`; server identity in result `_meta`; JSON responses for discovery/list/ping and request-scoped SSE for `tools/call`.
- The last handshake-based revision `2025-11-25` remains available for `initialize` and subsequent stateless requests. The server does not mint `Mcp-Session-Id`; legacy GET/DELETE return 405, which is permitted when no standalone SSE stream/session is offered. Both eras return SSE for `tools/call`.
- Cross-origin browser MCP clients can call this public, deterministic tool endpoint through non-credentialed CORS. The authenticated/private REST API remains same-origin. MCP remains feature-flagged and Redis-rate-limited.
- The server advertises only `tools` capability. It does not advertise resources, prompts, tool-list change notifications or `subscriptions/listen`; unknown modern methods return 404 with JSON-RPC method-not-found. No private MCP tools are exposed here.


## Canonical route and compatibility alias

- `/api/mcp` is the sole MCP implementation and source of truth for protocol parsing, deterministic public tool registry, server feature policy, Redis quota, request bounds and JSON/SSE behavior.
- The historical `/mcp` route is a compatibility alias only. When the same central `instantApps` + `publicToolMcp` gates and Redis configuration are available, it applies a smaller alias-level quota and returns HTTP 308 to `/api/mcp`. It does not parse or execute MCP requests and has no independent tool IDs, bearer token or allowlist.
- The alias stays 404 when the central gate or Redis configuration is absent. This change does not enable the service, alter its public tool catalogue, change the primary endpoint or trigger a deployment.
- CI source assertions prevent reintroducing a second MCP protocol/registry implementation at `/mcp`.


- Compatibility alias redirect details: GET/OPTIONS use HTTP 308; POST uses HTTP 307 to preserve the MCP request method and body. All requests are still gated and rate-limited before redirect.

## Text statistics and private scope

Instant Tools displays bilingual statistics. Gated REST and both public MCP versions accept `{"name":"text.statistics","arguments":{"input":"தமிழ் Hello"}}`. The existing text result envelope contains JSON in `value`. The only output fields are words, graphemes, tamilLetters, lines, utf8Bytes and readingSeconds. Counts use whitespace-delimited words, Tamil-locale grapheme segmentation, Tamil letter clusters excluding numerals, CRLF/CR/LF line boundaries, and a 200-word-per-minute estimate rounded up to whole seconds. Empty input returns zero counts. Public input remains bounded by 4096 characters and 8192 UTF-8 bytes.

Desktop private MCP defaults to aggregate counts. The five-minute local capability advertises only `documents.statistics` with an empty argument object. The selection is fixed to the displayed document IDs **and revisions** at grant time and limited to 20 encrypted documents and 256 KiB of combined body text. A scoped read takes one IndexedDB snapshot and checks all requested revisions before decrypting any records. Missing or changed revisions revoke the capability; no replacement content or partial statistics is released. The panel reloads the current revision list and requires a new explicit selection and confirmation. Refreshing the list, vault lock, tab hide, freeze or pagehide clears the selection and grant. Visibility restoration never restores consent. Each document contributes its own word and line boundaries. No document IDs, titles, text or per-document breakdown are returned. The local panel displays the owner's titles for selection. The separate full-read grant still offers documents.list and documents.read. Changing the selection or permission requires renewed consent.

The public tool cannot resolve document IDs. The private broker never calls public endpoints, ONNX or a provider. Aggregate counts can still reveal document length. Revoke the grant to clear its displayed result.

### Local Tamil category totals

The separate Tamil letter category permission advertises only documents.tamil_counts. It accepts an empty object and returns one JSON text block with numeric uyir, mei, uyirmei, aytham and other totals across the reviewed revisions. Documents are segmented separately after NFC normalization. Other counts unclassified Tamil-block clusters, including Tamil digits. This is orthographic analysis only.

The existing 20-document, 256 KiB aggregate and five-minute limits apply. A revision change invalidates the grant on access. Switching permissions requires fresh consent. General statistics and read permissions cannot invoke this tool. No titles, IDs, per-letter frequencies or source text are returned. The interactive frequency and component table is available locally in text review. No public API or remote MCP access was added.
