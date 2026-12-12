# Architecture

- Next.js App Router hosts the responsive Tamil-first workspace and server API routes.
- AI orchestration in `lib/orchestrator.ts` supports Groq, Google AI Studio through its OpenAI-compatible endpoint, and OpenRouter. Keys remain server-side; comma-separated key rotation and temporary 429/5xx cooldowns are supported.
- The directory is built from 12 categories × 45 distinct tasks (540 unique slugs). `pnpm seed:tools` generates SQL for Supabase. The local catalog works before database setup.
- Supabase is optional at first boot. Configure URL + anon key, run `supabase/schema.sql`, then import `supabase/seed_500_tools.sql`. RLS scopes profile and chat rows to their owner; tools are public-read.
- Rate limiting uses Upstash Redis REST when configured; otherwise a process-local best-effort limiter is used. Process-local state is not shared across serverless instances.
- Voice uses browser SpeechRecognition / SpeechSynthesis where available. Tamil voice availability varies by device and browser.
- OCR forwards allowed image/PDF files to OCR.space only when a private API key is configured.

No model, OCR, or hosted API is promised to remain free or unlimited. Provider availability, quotas, terms and rate limits are controlled by external providers and may change.
