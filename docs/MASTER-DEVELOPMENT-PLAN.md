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
