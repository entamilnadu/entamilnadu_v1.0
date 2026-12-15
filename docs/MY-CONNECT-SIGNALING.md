# My Connect — signed signaling inbox (W03 partial)

## Current flow
1. Both accounts must have the existing My Connect identity registered. The identity private key remains AES-GCM encrypted in the local Desktop vault; the server registry contains only public SPKI and fingerprint.
2. A signed signal is bound to both the sender's authenticated Supabase user ID and the intended recipient account ID, as well as the sender's registered fingerprint. The recipient ID is inside the signed payload; the API rejects a mismatch between that signed value and the delivery target, preventing a valid envelope from being redirected. The API checks a strict payload schema, P-256 signature, two-minute timestamp window, registered recipient, and request origin.
3. The server queues the envelope for at most two minutes. The service-role-only table rejects duplicate sender sequence numbers and nonces. Recipient polling returns the sender's registered public key; the client verifies the signature and replay guard before displaying the request.
4. New signals are refused once the recipient has 50 unexpired queued rows. A transaction-scoped advisory lock serializes admissions per recipient, making the 50-row ceiling concurrency-safe in PostgreSQL. The database sets `created_at` and clamps `expires_at` to at most two minutes after that server timestamp; already-expired inserts are rejected.
5. The recipient acknowledges the inbox row. The browser verifies against a copy of its replay state and commits that state only after the acknowledgment succeeds; a transient acknowledgment failure therefore does not consume a valid signal. Acknowledgment marks the row rather than deleting it, retaining its sender sequence/nonce uniqueness tombstone until the two-minute expiry; acknowledged rows are excluded from inbox delivery and capacity, and expired rows are then deleted during inbox reads.

## Privacy and boundaries
- Current UI sends only a ping and an explicit pong acknowledgment. No chat message, document content, private key, audio, video or screen content is sent.
- The queue is transient signaling metadata, not a message-history database. A server operator can observe the envelope and account identifiers. Acknowledged rows remain as short-lived replay tombstones, are excluded from inbox capacity, and are removed after expiry. PostgreSQL enforces at most 50 unacknowledged, unexpired rows per recipient under concurrent inserts and caps every accepted envelope at a server-timed two-minute lifetime. The HTTP count check is an early user-facing rejection only; the database trigger is authoritative. Fingerprints should be compared through another trusted channel before accepting a peer.
- Offer, answer, ICE and hangup envelope shapes are bounded and validated for a future WebRTC negotiation phase. No WebRTC peer connection, TURN relay, media call, file transfer or screen sharing is implemented here.
- The route requires the existing My Connect, login, Desktop and encrypted-vault flags plus the existing Desktop vault preview gate. All remain disabled by default.
- Apply supabase/my-connect-signals.sql manually only after reviewing the existing Supabase schema. This batch does not apply migrations, configure credentials, or enable feature flags.

## Tests
pnpm test:my-connect covers encrypted account identity, signature verification, replay rejection, isolated tentative replay-state copies, signal payload schema, timestamp freshness, offer bounds, ICE candidate bounds and rejection of extra fields. GitHub CI is the execution authority for this batch; live two-account browser acceptance remains pending.

## Inbox capacity

The send route checks the recipient's unexpired queue before inserting a signal and returns HTTP 429 at 50 pending rows. A composite `(to_user_id, expires_at)` index supports this count. The database trigger serializes concurrent inserts per recipient and enforces the same 50-row ceiling; the database also owns `created_at`, rejects already-expired envelopes and clamps expiry to two minutes. The API returns the database-authoritative expiry timestamp. Every signal expires automatically and recipient acknowledgment marks it as acknowledged while retaining its short-lived replay tombstone.


## Database-enforced signal lifetime (2026-12-15)

- The signaling trigger now sets `created_at` from the database clock, rejects expiry timestamps that are already elapsed, and clamps caller-supplied expiry to no more than two minutes after server creation time. This prevents clock skew or a future API regression from creating long-lived signaling records.
- The send API returns the persisted `expires_at`, not its pre-insert client-calculated value.
- Disposable PostgreSQL integration assertions cover lifetime clamping and rejection of already-expired inserts. This is not production migration approval or browser acceptance; apply the manual migration only after review.


## Signed recipient binding (2026-12-15)

- The canonical P-256 signed payload now includes the intended recipient account UUID. The send schema, API and receiver verification all enforce that this value matches the authenticated delivery destination; changing only the HTTP recipient field cannot redirect an existing signed envelope.
- `pnpm test:my-connect` includes a regression that rejects a mismatched delivery target and verifies that an envelope fails when checked against a different recipient. GitHub CI is the execution authority; this does not constitute live two-account browser acceptance.


## B07.02 signaling input validation hardening (2026-12-15)

- Prepared the WebRTC signaling boundary before adding peer connections: SDP offers/answers must contain bounded, structurally valid session/media lines and reject control characters, duplicate version lines, oversized lines and excessive line counts.
- ICE candidates are checked against a bounded candidate grammar, valid component/transport/type and numeric priority/port ranges; end-of-candidates is accepted only with a media-section identifier. SDP remains capped at 8 KiB and candidates at 4 KiB.
- Deterministic tests cover valid SDP/candidates, malformed SDP, oversized lines, invalid candidate ports and missing media-section binding. This is input validation only: no WebRTC negotiation, call consent UI, TURN, messaging, media, file transfer or screen sharing is implemented. CI must verify this change; migrations remain manual/unapplied and feature flags OFF.


## B07.02 consent-first call lifecycle foundation (2026-12-15)

- Added a pure, deterministic call-state transition contract for outgoing ringing, incoming ringing, connecting and connected states. A transport-connected event cannot bypass explicit recipient acceptance; outgoing setup cannot proceed until the remote party's signed acceptance is processed.
- Ringing expires after 30 seconds, inbound invitations may not claim more than the existing two-minute server signal lifetime, late acceptance is ignored, simultaneous active calls are rejected, and vault lock or explicit end clears the call state.
- This is a tested state-machine foundation only. The current UI still sends ping/pong; no signaling message for call acceptance/rejection, RTCPeerConnection, ICE gathering, TURN credentials or media is implemented. The state machine is not wired to a UI and does not itself create a secure call.


## Signed call-control transition bridge (2026-12-15)

- Added a pure adapter for already-verified signed `invite`, `accept`, `reject` and `hangup` bodies. It maps the signed sender and issue time into the consent-first lifecycle; it does not perform signature verification itself, so callers must verify sender, recipient, fingerprint, freshness and replay before invoking it.
- Added a negotiation gate: SDP offer/answer and ICE are eligible only for the matching call while its lifecycle is `connecting` or `connected`. Ringing, idle, stale invitation, mismatched call ID and unrelated control messages fail closed.
- The caller must independently verify the signed envelope and replay state before applying any control or consuming negotiation data; the negotiation gate binds the authenticated sender to the peer already stored in the lifecycle. Invalid peer UUIDs, self-pairs, invalid clocks and cross-peer accept/reject/hangup attempts are covered by deterministic regressions.
- Deterministic regression tests cover matching and mismatched call IDs, invitation expiry, remote hangup, and rejection of SDP/ICE before consent. The inbox UI is not wired to this adapter; no RTCPeerConnection, media, TURN, chat or file/screen sharing is enabled.

 
## 2026-12-15 — W03 signed call-control UI wiring (consent signaling only)
- Replaced the ping/pong-only panel flow with signed outgoing invite, incoming accept/reject, remote accept/reject/hangup processing and explicit local hangup. Every received control is applied only after the existing P-256 signature, authenticated sender, signed recipient, fingerprint, freshness and replay verification succeeds and the inbox acknowledgment succeeds.
- Connected the existing pure call lifecycle to the UI, including one active call at a time, 30-second ring timeout, visible incoming consent controls, vault/account-epoch component teardown, and clear status when acceptance reaches connecting.
- This is call-control signaling, not a media call: no RTCPeerConnection, SDP/ICE exchange, TURN credentials, audio/video, chat history or file/screen sharing is implemented. The UI explicitly states media transport is unavailable. Existing feature flags and manual SQL migration requirements are unchanged.
- Added source regressions for outgoing invite, incoming accept/reject, hangup, verified control dispatch, timeout and teardown. Target command: pnpm test:my-connect. No local runner is available in this batch; CI is required. B07.02 is advanced, not complete; B07.01 migration and live two-account browser acceptance remain open.


## W03 verified-inbox acknowledgment safety (2026-12-15)

- The Desktop inbox now acknowledges only envelopes that pass sender/recipient/fingerprint/signature/freshness/replay verification **and** successfully decode against the current strict signal-body schema.
- Malformed, unsupported or unverifiable rows are left unacknowledged rather than being permanently consumed. They remain bounded by the existing database-authoritative two-minute expiry and recipient queue ceiling.
- Replay-guard state remains tentative until the server confirms acknowledgment of the verified subset. If acknowledgment fails, the committed replay guard remains unchanged so a legitimate retry can be processed.
- Added source regressions asserting that the acknowledgment IDs come only from the verified/decoded subset and that the whole fetched batch is never acknowledged.
- This advances W03 B07.01/B07.02 signaling integrity. It does not implement WebRTC, TURN, media, chat, file transfer or screen sharing. SQL migration and feature gates remain unchanged; browser two-account acceptance is pending.

## 2026-12-16 — Direct text preview

The existing registered My Connect identity, account vault, Desktop and Super Admin gates remain required. An additional build-time switch, NEXT_PUBLIC_MY_CONNECT_TEXT_PREVIEW, defaults off. Only the isolated browser test bundle opts in here. Earlier ping-only and call-control-only notes describe previous batches.

1. Start a signed invitation. The recipient can reject or accept. Acceptance alone starts no WebRTC transport.
2. Compare the peer fingerprint through a trusted channel. The caller selects Start direct text. The receiver must independently choose Accept direct text. These actions can reveal local network addresses to the peer and the signaling service.
3. The existing verified and acknowledged inbox binds the SDP to the call ID, peer account, direction and fingerprint from the signed invitation or acceptance. A single offer and answer include gathered ICE candidates. No separate trickle ICE is used. The transport accepts one ordered DTLS/SCTP data channel with a fixed label and protocol. It requests no microphone or camera. There is no external STUN or TURN configuration, so direct connectivity is not guaranteed.
4. The browser keeps the last 20 messages in memory, with a limit of 8192 UTF-8 bytes per message. Sending does not guarantee delivery. End call, lock, tab hiding, timeout or connection failure clears the session. Only explicit Save encrypted copy writes a new account document. Unsaved drafts and reviews clear on disconnect.
5. Run `pnpm test:connect-browser` with Chrome. Set CONNECT_EDGE=1 to use Edge for the recipient. Tests use real Web Crypto, separate browser profiles, WebRTC and IndexedDB. The in-memory relay supplies registered public identities and signaling queues. No live Supabase, external networks or cross-device NAT behavior is simulated by that relay.

### Saving and sharing selected text in the disabled preview

Select messages in the 20-message window and review the transcript before saving. The selection freezes at review time. Speaker labels and timestamps reflect the local browser's send or receive events. The fingerprint identifies the session peer. A saved transcript is an editable, encrypted Tamil Docs document and provides no signed proof of delivery or authorship. It persists after disconnect and follows account document backup rules.

With an empty draft, open Tamil Docs to choose a local excerpt. The existing encrypted list API decrypts documents locally to obtain titles. The picker retains title, ID and revision, then reads the selected document again and refuses a changed revision. Select text, review it, optionally transform it and stage the result. Only Send text transmits the draft. A recipient can save received text.

### Direct UTF-8 text files in the disabled preview

Both peers must use entamilnadu-text-v2. The label change prevents an older text-only client from misinterpreting file controls. Chat stays on string frames. Binary control frames are strict JSON up to 1024 bytes. The sender previews a local .txt file (1–12288 bytes) and explicitly offers its name, length, SHA-256 and random transfer UUID. Even this metadata can reveal sensitive information. Busy peers decline new offers. Pending steps expire after 60 seconds.

Acceptance permits one binary body with marker 1, the 36 ASCII UUID bytes and exactly the declared bytes. The recipient checks the identifier, length, SHA-256, fatal UTF-8 decoding and control characters before displaying plain text or acknowledging receipt. Invalid bodies close the session. Cancellation cannot recall bytes already sent. The receipt confirms verification only. No automatic download, execution or storage occurs. Review file in Tamil Docs creates a local preview, and Save encrypted copy writes a new account document. Lock and disconnect clear pending state.
