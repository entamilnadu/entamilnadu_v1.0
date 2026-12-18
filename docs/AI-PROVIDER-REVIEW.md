# AI provider routing and observability review

## Scope

This closes the repository-level acceptance for W02 B04.01. The provider source comparison uses the prior archive review recorded in `docs/DEVELOPMENT-HANDOVER.md`: Topstar's `lib/routing/engine.ts` and the model aggregator's `lib/platform/ai/model-router.ts` were inspected as candidates. Their framework-specific runtime and silent/global fallback behavior were not copied into the browser-private inference path.

## Current server provider boundary

- `lib/ai-engine/provider-config.ts` is the single finite provider catalogue for Groq, Google AI Studio, and OpenRouter. Endpoints, model identifiers and attribution headers are fixed in code; only server-side `GROQ_API_KEYS`, `GOOGLE_AI_STUDIO_KEYS`, and `OPENROUTER_API_KEYS` supply credentials. No browser-provided endpoint or key is accepted.
- `AI_TIMEOUT_MS` is validated to 1,000–120,000 ms; unset or malformed values use 45,000 ms.
- `runServerInference` enters the Unified AI Engine. AUTO keeps private input local; explicit Cloud requires network consent. A cancelled request is not retried against another provider. Provider failover is limited to the configured catalogue after rate-limit, provider, transport, or timeout failures.
- Chat uses per-user or per-IP request limits. Desktop Cloud inference requires the durable quota path and fails closed if Redis is unavailable. Provider keys and raw error text are not returned to clients.
- `GET /api/admin/ai-health` requires the shared Super Admin token and returns per-provider attempt/outcome counters and last latency for the current server instance. A structured log event carries only provider ID, bounded latency, outcome and timestamp. Neither path records prompts, account IDs, credentials or raw provider errors. Counters reset when the process restarts; this is diagnostic telemetry, not a durable uptime/SLA monitor.

## Regression evidence

`test:ai-cloud` covers the fixed configured provider list, secret parsing, timeout bounds/default, 429 failover, cancellation without failover, a timed-out provider falling through to another configured provider, sanitized outcome telemetry, durable desktop quota failure, and the admin health route boundary. `test:ai-engine` covers shared gateway and private AUTO routing.

## Still outside B04.01

Live provider credentials, real model quality, commercial terms, data retention and production availability are B04.02 acceptance. No provider was contacted or configured during these local tests.
