# BACC control-plane API notes

All paths are relative to the entamilnadu deployment. Administrative calls require a signed-in Supabase user with the relevant BACC role and same-origin session cookies. Node calls use the unique bearer credential returned at enrollment. Use HTTPS outside localhost.

## Bootstrap roles

Sign in to entamilnadu once, then use the Supabase SQL editor to create the initial platform administrator:

    insert into public.bacc_user_roles(user_id, role, college_id, is_active)
    select id, 'platform_admin', null, true
    from auth.users
    where lower(email) = lower('admin@example.edu')
    on conflict do nothing;

The reviewer role is reserved for a future read-only review view. In this release, the application queue is restricted to platform_admin; college_admin can only see and manage their own college's nodes and enrollment tokens.

## Admin console

Open /bacc/admin. The console lists applications, reviews them, creates node enrollment tokens, approves enrolled nodes, and publishes configuration revisions.

The corresponding endpoints are described in bacc/README.md. The private signing key is required before a node can receive configuration.

## Manual API flow

Create a token (run as a platform admin or the matching college admin):

    curl -X POST https://YOUR_HOST/api/bacc/admin/nodes/enrollment-tokens \
      -H 'Content-Type: application/json' \
      -b 'YOUR_AUTH_SESSION_COOKIES' \
      -d '{"college_id":"COLLEGE_UUID","label":"pilot GPU node","expires_in_hours":24}'

The response includes a plaintext token once. Hand it to the college's node administrator through a secure channel. Never paste it into tickets or source control.

Enroll from the college server using the node agent, which prompts for the token without echoing it:

    python agent.py --state-dir /var/lib/bacc enroll \
      --control-plane https://YOUR_HOST \
      --node-name college-a-gpu-01

Approve the node in the admin console. Then select it, edit the desired JSON configuration, and publish. The agent verifies the Ed25519 signature and saves the current revision in desired-config.json.

## Credential and signing-key handling

- SUPABASE_SECRET_KEY is server-only. The legacy SUPABASE_SERVICE_ROLE_KEY remains supported for existing deployments.
- BACC_CONFIG_SIGNING_PRIVATE_KEY is server-only. Never put it in NEXT_PUBLIC_* variables.
- The node bearer token is displayed only once and is persisted as a SHA-256 hash centrally.
- The node agent stores its state file with mode 0600 and its state directory with mode 0700.
- If a node credential is compromised, disable the old node, issue a fresh one-time token, and enroll a replacement using a new unique node name. Retain the disabled node record for audit history.
