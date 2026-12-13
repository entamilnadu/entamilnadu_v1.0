# EnTamilNadu — development handover

## Source of truth
Repository https://github.com/1topstarai/entamilnadu, branch main. Baseline after desktop and TNACC merges: 80dd96e25393fbc55ee975aa2ba70db370edeab7. Always fetch current main before development. Earlier batch-05 and batch-19 were squash merged; do not replay their commits.

## Current state
- Tamil-first public chat, 540-tool catalogue, Instant Tools, calendar, shop and documents code present; verify actual functionality and counts, not just catalogue entries.
- My Desktop route and sidebar link exist; myDesktop defaults off. Pure geometry and window lifecycle modules and tests are merged but not wired to Desktop.tsx. See docs/DESKTOP-STAGE2-HANDOVER.md. Re-run tests; full CI not confirmed.
- TNACC onboarding, role-protected control plane, database schema and Python node agent merged. See tnacc/README.md and API.md. Agent verifies signed config and reports health; no actual model runtime or public routing yet. Review overlapping TNACC pages and README during validation; migration and credentials not applied by this merge.
- Vercel is current host; custom domain not connected. Deployment quota previously exhausted. Admin route /admin uses server-only PLATFORM_ADMIN_TOKEN, no username. Never commit secrets.
- Read docs/MASTER-DEVELOPMENT-PLAN.md and docs/MY-DESKTOP-ARCHITECTURE.md for existing requirements.

## Consolidated roadmap
1. Desktop: reuse Retro Mac OS, integrate reducer and geometry, shared registry, dedicated icons, bilingual menu, dock/pins/recent apps, responsive windows and feature flags. Fix duplicate shop/docs launchers and nested chat navigation. Validate.
2. Tools: audit 200 functional Instant Tools and 540 AI catalogue, reuse My Tools Hub/OpenWidgets, Tamil literature, calendar, Jathagam, games and docs. No placeholders counted as tools.
3. Workspace and commerce: Google authentication for Desktop, encrypted IndexedDB AES-GCM, optional encrypted Drive backup, Our Shop, One2 public storefronts and orders, paid slug registration only, explicit public projection, Kanmani business modules. Private data stays private.
4. AI and TNACC: reuse Topstar AI/model aggregators; integrate TNACC with central configuration, federated college governance, free access, runtime health and safe routing.
5. MCP/open APIs/payments: public tools only without private data; scoped consent for private desktop access, UPI/PayU and donations, En Tamizhagam.
6. Release: security, migration, accessibility, performance, SEO, end-to-end validation, domain connection only when approved.

## Workflow and acceptance
- User owns uploaded source archives; directly reuse compatible source and tests, inspect exact files first. Retro Mac OS for desktop, One2 for storefront, Kanmani for business, My Tools Hub and OpenWidgets for tools, Topstar and aggregators for AI, UPI Direct for payments, Intent OS for multilingual, Phone Login Alerts for authentication support.
- Use current main as baseline, one local staging workspace and cumulative versioned packages. Keep change manifest, tests, blockers and handover. Avoid repeated GitHub calls, commits and Vercel deployments. One consolidated PR per major batch; local tests first. Do not force push or delete unverified branches.
- Vercel preview suppression is not verified. Avoid deployment retries during rate limit. Target production releases after batches 1–2, 3–5, and 6.
- Before next push run pnpm install, pnpm validate:catalog, pnpm test:features, pnpm exec tsc --noEmit, pnpm build, relevant regression scripts and TNACC Python tests. Record actual results; do not claim unrun tests. Wire desktop tests into CI. Audit migrations and server-side authorization.
- On Next/Continue implement actual next pending work. Output only Done plus artifact link when applicable; disclose blockers, failed tests and unverified work briefly.

## Immediate next action
Analyze latest main, verify merged TNACC and desktop modules against original archives, then integrate desktop window state and geometry into live Desktop.tsx. Do not start a new implementation from scratch.
