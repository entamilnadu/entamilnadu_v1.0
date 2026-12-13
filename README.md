# entamilnadu.ai

Tamil-first AI workspace for writing, learning, creator workflows and document utilities.

## Local setup

1. `pnpm install`
2. Copy `.env.example` to `.env.local` and add at least one server-side AI provider key.
3. `pnpm dev`

The workspace and 540-tool catalogue can be browsed without API credentials. Chat requires a configured Groq, Google AI Studio or OpenRouter key. Supabase sign-in and persistence are optional. OCR requires an OCR.space API key. Browser speech support varies by device.

## Supabase tools catalogue

Run `supabase/schema.sql`, then `pnpm seed:tools` and import `supabase/seed_500_tools.sql`. See [deployment guide](docs/DEPLOYMENT.md).

External AI/OCR services are not unlimited or guaranteed to remain free. Free quotas, models and terms may change. Legacy Tamil font mappings are deliberately disabled until validated against real font-version samples.

## TNACC college compute consortium

TNACC onboarding and administration are available at `/tnacc` and `/tnacc/admin`. The module, Supabase migration, protected control-plane APIs, and Python node agent are documented in [tnacc/README.md](tnacc/README.md). Apply `tnacc/database/schema.sql` after the existing Supabase schema before enabling the module.
