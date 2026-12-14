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
POST /api/mcp supports stateless Streamable HTTP JSON-response subset, protocol 2025-11-25. Include Accept: application/json, text/event-stream and Content-Type: application/json, with matching optional Mcp-Protocol-Version: 2025-11-25.
Supported methods: initialize, ping, tools/list, tools/call. tools/list returns at most 50 tools per page and uses the opaque string nextCursor as the next request's params.cursor; the final page omits nextCursor. notifications/initialized returns HTTP 202 and no body. All other methods return JSON-RPC errors. There are no sessions, GET/SSE streams, private MCP, prompts, remote resource loading or arbitrary tools. This endpoint does **not** claim compatibility with the separate 2026-07-28 wire protocol.

## Security, tests and current blockers
HTTP bodies are bounded at 16 KiB and validated, public text inputs at 8 KiB, and outputs at 16 KiB. Unknown/extra fields, nonfinite numbers, malformed JSON, cross-site browser Origins, unsupported protocol headers and oversized requests are rejected. Responses are no-store and do not include CORS wildcards. The existing Redis quota is 100 requests per client identifier per day; an infrastructure-side trustworthy client IP is still a prerequisite for production abuse resistance.
scripts/test-public-tools.ts checks current tool registry reuse, calculations, Tamil Unicode, private/unknown tool rejection, strict inputs, MCP request/response and transport limits. CI executes it alongside existing suites. Real MCP clients, production Redis/IP handling and live browser acceptance remain pending.