# Master development plan

Priority: finish the main entamilnadu.ai platform before expanding other initiatives. Committed features are not necessarily production verified.

## Phase 1 — Core platform
- 8.6 UI/UX refinement (next)
- 8.7 Automated end-to-end tests
- 8.8 Security and privacy audit
- 8.9 Provider orchestration and Vercel debugging
- 8.10 Supabase migrations and production verification
- 8.11 SEO, accessibility, performance benchmarks and final polish
- 9.0 Public launch after acceptance gates pass

Existing foundations: 540 Tamil tools, chat, authentication, artifacts, documents, voice, audio, personal library, universal search, mobile responsiveness and initial performance optimizations. Verify CI and runtime behavior before launch.

## Phase 2 — Expansion (paused)
- Hugging Face Spaces discovery and approved integrations
- Additional free inference providers, quotas and fallback routing
- Explore discovery experience; reference https://www.topstar.ai/explore (not yet inspected)
- Donations: தமிழகத்தின் AI வளர்ச்சிக்கு உதவுங்கள்; INR/USD slider and amount box committed; PayU link/merchant details pending. Server-side FX quote, INR charge disclosure, payment verification, international card approval and applicable compliance required. No payments enabled.
- Advanced artifact capabilities

## Phase 3 — என் தமிழகம் (paused)
- Separate daily content repository: https://github.com/1topstarai/entamilnadu_daily
- Main application route: /en-tamizhagam
- Single dynamic page, existing design, 38 districts, news, notices, power, education, schemes, services and safety.
- VizhiTN functional reference only; no wholesale source or styling reuse.
- Initial feed, validation and frontend committed; verify deployment and repository feed accessibility.
- Scheduled ChatGPT research and secure publishing, primary-source checks, deduplication, expiry, review gates, stale-feed handling. No schedule activated.

## Phase 4 — TNACC (paused)
- Tamil Nadu AI Compute Consortium, federated college-operated open-model infrastructure, free fair-use access.
- Existing registry, college registration, review and node registration under tnacc/ and corresponding app routes.
- Central configuration, node authentication, secret management, health checks, SSRF protection, routing, quotas, monitoring, institutional pilot and rollout.
- No live node connectivity or migrations verified.

## Release gates
Passing CI, browser and mobile tests, production provider inference, database migrations and RLS tests, privacy and security checks, accessibility and performance benchmarks. GitHub secrets do not automatically configure Vercel. Do not expose secrets or enable payments/automated publishing without appropriate configuration and approval.

## Active batch register (revised scope)

Target: 540 AI tools + 200 distinct functional Instant Tools = 740 tools. This is a target, not a shipped count. All tools are intended to support MCP. Preserve existing phase priorities and release gates above.

| Batch | Scope | Status |
|---|---|---|
| 01 | Central configuration, super admin, launch controls | Partial; production verification pending |
| 02 | Main UI, mobile UX, tool selection | Partial |
| 03 | AI orchestration and infrastructure | Partial |
| 04 | Tamil, English, Tanglish localization | Partial |
| 05 | 200 Instant Tools | In progress |
| 06 | Security, privacy, migrations | Verification pending |
| 07 | E2E, performance, SEO, launch | Pending |
| 08 | Documents | Readiness verification pending |
| 09 | Artifacts | Readiness verification pending |
| 10 | Voice | Readiness verification pending |
| 11 | Accounts, library, projects | Deferred; preserve disabled features |
| 12 | Hugging Face | Deferred |
| 13 | Explore | Deferred |
| 14 | Donations and PayU | Deferred |
| 15 | En Tamizhagam | Deferred; foundation committed |
| 16 | TNACC | Deferred; foundation committed |
| 17 | Open API infrastructure | Weather prototype committed; infrastructure pending |
| 18 | Universal MCP | Pending |

### Batch 05 acceptance
Dedicated accessible icon-based interfaces, Tamil/English labels, real functionality, validation and tests. No placeholder apps, duplicate conversion pairs or static lists counted as separate apps. Local processing by default; disclose external API calls.
Proposed allocation: mathematics 20, finance 20, land/construction 20, everyday 20, weather/environment 15, agriculture 15, education/science 20, documents 15, media 15, Tamil language 10, travel 10, health/fitness 10, business 10 (total 200).
Committed but not runtime verified: calculator, scientific calculator, GST, EMI, household budget, weather, world clock, stopwatch, countdown. Next implementation: air quality, currency conversion, date utilities.

### Batch 17 acceptance
Central provider configuration, fixed allowlisted upstreams, caching, timeouts, quotas, source attribution, timestamps, privacy disclosures and verified licensing. Open-Meteo, Frankfurter, OpenStreetMap and government open data are candidate providers, not blanket approvals. Direct weather integration is a prototype; migrate to shared service.

### Batch 18 acceptance
Target endpoint /mcp, using MCP Streamable HTTP and shared tool registry/execution functions. Stable IDs, validated input schemas, structured outputs, bilingual metadata, discovery and invocation. Enforce server-side feature and per-tool controls, fair-use quotas and provider policies. Do not expose disabled tools, secrets or browser-only capabilities as callable until server execution is implemented. Verify protocol interoperability, abuse resistance and deployment before public enablement.

### Development workflow
Every development turn must produce a meaningful commit unless genuinely blocked. "Next" continues the next pending implementation. Inspect existing code, preserve working features, run CI and fix failures, report commit and verification status. Do not claim production completion without evidence.
