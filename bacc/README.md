# BACC module

BACC is an isolated college-compute consortium module inside entamilnadu.ai. It adds a public college-interest form, an administrator console, one-time node enrollment, node health reporting, and signed desired-configuration delivery.

The consortium identifier is BACC throughout source, routes, database objects, agent state paths, and configuration. Deployments must configure `BACC_CONFIG_SIGNING_PRIVATE_KEY`; nodes must use the BACC agent and `/api/bacc` endpoints. This source rename does not alter a live database or deployed secret. The BACC migrations/schema have not been applied in production, so perform the normal reviewed BACC setup before enabling any compute workflow.

## Boundaries

- All BACC domain code, database schema, and the node agent live under bacc/. App Router files are thin adapters under app/bacc and app/api/bacc.
- Supabase is the initial central registry and configuration store, using the repository's existing server-side Supabase clients.
- College nodes make outbound HTTPS requests. The control plane does not open inbound ports or provide remote shell access.
- Node credentials are unique per node, stored hashed centrally, and returned only once at enrollment.
- Node configurations are versioned and signed with Ed25519. Nodes verify them with a public key.
- The initial agent stores verified desired configuration and reports health. It deliberately does not execute arbitrary commands or deploy containers yet.

## Setup

1. Apply bacc/database/schema.sql after the existing entamilnadu schema.
2. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and server-only `SUPABASE_SECRET_KEY` for BACC admin APIs. Legacy anon/service-role variable names remain supported during transition.
3. Generate an Ed25519 key pair:
   - openssl genpkey -algorithm ED25519 -out bacc-config-private.pem
   - openssl pkey -in bacc-config-private.pem -pubout -out bacc-config-public.pem
4. Set BACC_CONFIG_SIGNING_PRIVATE_KEY to the private PEM contents on the server only. Never commit it or expose it to the browser. For a multiline secret supplied as a single environment value, preserve or escape its newline characters.
5. Distribute the public PEM to node administrators and configure it as the agent's verification key.
6. Bootstrap the first platform administrator by signing in to the app once, then run this SQL in Supabase (replace the email):

       insert into public.bacc_user_roles(user_id, role, college_id, is_active)
       select id, 'platform_admin', null, true
       from auth.users
       where lower(email) = lower('admin@example.edu')
       on conflict do nothing;

7. Start the Next.js app and visit /bacc. Use /bacc/admin for administration.

## Enrollment flow

1. A college submits the form at /bacc.
2. A platform administrator reviews the application at /bacc/admin.
3. An authorised platform or college administrator generates a one-time enrollment token from the console.
4. The node administrator installs the Python agent and runs its enroll command.
5. The node appears as pending_approval. An administrator approves it in /bacc/admin before configuration is released.
6. An administrator publishes a validated node configuration in the console.
7. The agent polls the config endpoint, verifies the Ed25519 signature, stores the last-known-good configuration, and sends heartbeats.

If the college contact had no entamilnadu account at the time an application was approved, create/activate their account first and assign the college_admin role for the resulting college in bacc_user_roles. The contact is auto-linked during approval when an account with the same email already exists.

## Protected API

- POST /api/bacc/colleges/apply — public college application.
- GET /api/bacc/admin/applications — platform-admin application queue.
- PATCH /api/bacc/admin/applications/:applicationId — platform-admin approval/rejection.
- GET /api/bacc/admin/colleges — permitted college list.
- GET /api/bacc/admin/nodes — permitted node list.
- PATCH /api/bacc/admin/nodes/:nodeId — approve or disable a node.
- POST /api/bacc/admin/nodes/enrollment-tokens — platform/college-admin enrollment token.
- POST /api/bacc/nodes/enroll — redeem a one-time enrollment token.
- POST /api/bacc/nodes/:nodeId/heartbeat — authenticated node heartbeat.
- GET /api/bacc/nodes/:nodeId/config — authenticated signed configuration.
- POST /api/bacc/admin/nodes/:nodeId/config — publish the next configuration revision.

Privileged APIs use the service-role client only after checking the signed-in user's BACC role. Node endpoints use the per-node bearer credential. The service-role key and signing private key must remain server-side.

## Example node configuration

See bacc/examples/node-config.json. In this first release the agent verifies and stores configuration; it does not yet pull the named image or run vLLM/SGLang. Do not enable public routing until a separately tested runtime adapter and model-serving health check are deployed.

## Production gates

- Configure HTTPS before issuing node credentials.
- Add client-certificate mTLS/credential rotation, alerting, retention policies, and a model-runtime adapter before production workloads.
- Review model licenses and consortium privacy, acceptable-use, and institution agreements.
- The application endpoint has coarse IP rate limiting; configure shared Upstash Redis for multi-instance deployments.
- Do not advertise a node as schedulable merely because it has a heartbeat. Approve it and verify its model deployment first.
