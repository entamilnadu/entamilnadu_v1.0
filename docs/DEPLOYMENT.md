# Deployment

1. Deploy to a Node.js-compatible host (Vercel is supported).
2. Set `NEXT_PUBLIC_APP_URL` to your canonical HTTPS origin.
3. Add one or more server-only keys: `GROQ_API_KEYS`, `GOOGLE_AI_STUDIO_KEYS`, `OPENROUTER_API_KEYS`. Keys may be comma-separated. Never use a `NEXT_PUBLIC_` prefix for provider secrets.
4. For sign-in and persistent chat, set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` remains supported during transition). For server-side account administration, set `SUPABASE_SECRET_KEY`; legacy `SUPABASE_SERVICE_ROLE_KEY` remains supported server-side only. Never expose a secret key to the browser. Back up the previous project and review each migration before applying the required SQL from `supabase/` and `bacc/` to the intended project; then run `pnpm seed:tools` and execute `supabase/seed_500_tools.sql` in the SQL editor. Configure the OAuth/email redirect URL to `https://YOUR_DOMAIN/auth/callback`.
5. Optional: set Upstash Redis REST URL/token for shared rate limits and OCR.space key for OCR.
6. Run `pnpm install && pnpm build` before deploying.

The app is browseable without external credentials. AI chat, hosted OCR and Supabase sign-in require their respective configuration. Browser speech depends on browser/device support. Free-tier quotas and model availability are controlled by providers, not by this application.
