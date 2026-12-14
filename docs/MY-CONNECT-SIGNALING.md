# My Connect — signed signaling inbox (W03 partial)

## Current flow
1. Both accounts must have the existing My Connect identity registered. The identity private key remains AES-GCM encrypted in the local Desktop vault; the server registry contains only public SPKI and fingerprint.
2. A signed signal is bound to the sender's authenticated Supabase user ID and registered fingerprint. The API checks a strict payload schema, P-256 signature, two-minute timestamp window, registered recipient, and request origin.
3. The server queues the envelope for at most two minutes. The service-role-only table rejects duplicate sender sequence numbers and nonces. Recipient polling returns the sender's registered public key; the client verifies the signature and replay guard before displaying the request.
4. New signals are refused once the recipient has 50 unexpired queued rows. This is a best-effort admission ceiling; concurrent sends can briefly race it, so it is not a strict database quota.
5. The recipient acknowledges the inbox row. The browser verifies against a copy of its replay state and commits that state only after the acknowledgment succeeds; a transient acknowledgment failure therefore does not consume a valid signal. Expired rows are also deleted during inbox reads.

## Privacy and boundaries
- Current UI sends only a ping and an explicit pong acknowledgment. No chat message, document content, private key, audio, video or screen content is sent.
- The queue is transient signaling metadata, not a message-history database. A server operator can observe the envelope and account identifiers. A recipient inbox admission check limits ordinary pending accumulation to 50 unexpired rows; this application-level check is not a concurrency-proof database quota. Fingerprints should be compared through another trusted channel before accepting a peer.
- Offer, answer, ICE and hangup envelope shapes are bounded and validated for a future WebRTC negotiation phase. No WebRTC peer connection, TURN relay, media call, file transfer or screen sharing is implemented here.
- The route requires the existing My Connect, login, Desktop and encrypted-vault flags plus the existing Desktop vault preview gate. All remain disabled by default.
- Apply supabase/my-connect-signals.sql manually only after reviewing the existing Supabase schema. This batch does not apply migrations, configure credentials, or enable feature flags.

## Tests
pnpm test:my-connect covers encrypted account identity, signature verification, replay rejection, isolated tentative replay-state copies, signal payload schema, timestamp freshness, offer bounds, ICE candidate bounds and rejection of extra fields. GitHub CI is the execution authority for this batch; live two-account browser acceptance remains pending.

## Inbox capacity

The send route checks the recipient's unexpired queue before inserting a signal and returns HTTP 429 at 50 pending rows. A composite `(to_user_id, expires_at)` index supports this count. This is deliberately documented as a best-effort admission ceiling, not a strict quota: concurrent senders can race the read-before-insert check. Every signal still expires after two minutes, and recipient acknowledgment deletes it.
