# TNACC — Tamil Nadu AI Compute Consortium

Federated college-operated inference nodes with free public access for education and general use, subject to fair-use quotas.

## Architecture

College nodes run open-weight models locally and expose an authenticated OpenAI-compatible inference gateway. The central control plane maintains approved institutions, node capabilities, model identifiers, health, quotas and routing policy. Colleges retain operational control. Public clients use the central gateway, not college credentials.

## Onboarding lifecycle

1. Institution submits official contact, authorization, infrastructure capacity and supported models.
2. Consortium administrator verifies institution and approves a node identity.
3. Node operator installs gateway, configures TLS and outbound connectivity, and receives a scoped enrollment credential through a secure channel.
4. Node registers capabilities and passes health, inference and security checks.
5. Administrator activates routing; node renews heartbeat and can drain or revoke participation.

## Security and operations

Keep credentials server-side; never publish college API keys. Require authenticated enrollment, credential rotation, rate limits, audit events and explicit model license review. Avoid logging prompt content by default. Restrict outbound routing to approved endpoints and protect against SSRF. Provide node opt-out, incident response and capacity-based fair scheduling.

## Delivery phases

- Phase 1: onboarding specification and registry schema.
- Phase 2: administrator approval, node enrollment and heartbeat API.
- Phase 3: inference gateway, quotas, routing and monitoring.
- Phase 4: pilot colleges, security testing and public launch.

This folder is the initial consortium blueprint, not a deployed control plane. No college endpoints or credentials have been provisioned.
