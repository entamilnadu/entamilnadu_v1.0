# My Desktop — என் டெஸ்க்டாப்

Proposed native workspace at /my-desktop. Preserve the main chat and Instant Tools. No separate deployment or mandatory account. Implementation is deferred until the current Batch 05 validation gate; central feature flag defaults off.

## Source reuse
retro-mac-os-v1-1.zip: desktop, window manager, app context, registry, menu bar and sidebar are architectural references. Audit each app before migration; do not import global styles or duplicate existing tools. The file explorer needs actual persistent storage integration. Oru Shop source and scope require verification. Do not reuse topstar-ai.zip APIKeyVault placeholder Base64 encoding as encryption.

## Design
Reuse existing entamilnadu tokens and fonts: background #F9F8F6, text #1F1E1D, terracotta #B85032, selection #EAD0C5. Tamil-first with English toggle. Desktop movable/resizable windows, mobile full-screen views, accessible keyboard navigation and focus management.

## Storage
One versioned IndexedDB database with app namespaces and encrypted record payloads. Web Crypto AES-256-GCM with fresh random 96-bit IV per encryption, authenticated record identity/schema version, random salt and calibrated PBKDF2-SHA256 passphrase derivation. Keep unlocked key in memory only; auto-lock, explicit lock, encrypted backup/restore, transactional migrations, quota/error handling. No plaintext persistent application payloads. Minimize exposed record metadata. Warn about browser eviction, forgotten passphrase and same-origin XSS; no claim of protection while unlocked. Audit CSP, dependencies and cross-app access. No cloud sync by default. Existing local data migration must be opt-in and verified before deletion.

## App integration
Shared typed registry, lazy-loaded components, stable IDs, bilingual labels, central flags, scoped storage adapters. Reuse existing Instant Tools instead of duplicating them. Proposed apps: Oru Shop (products, sales, stock, suppliers), accounts, files, invoices/receipts, UPI profiles, notes, calendar, tasks, projects, library. AI access only through explicit user-selected data; no automatic transmission of vault contents. Browser-only data is not exposed by public MCP.

## Delivery gates
1. Finish current Batch 05 build/typecheck and browser tests.
2. Audit existing storage and retro source; confirm Oru Shop source.
3. Implement and test encrypted storage, backup/restore and lock lifecycle.
4. Native desktop shell and central disabled-by-default feature flag.
5. Pilot notes/files and existing tools, then Oru Shop.
6. Security, mobile, accessibility, offline and migration tests before enabling.

## Commercial model
All private desktop apps and encrypted local storage are free. Charge only for public slug registration; pricing and renewal remain undecided. Proposed route /s/[slug]. Verify ownership and paid entitlement server-side. Publish only explicitly selected public fields, never the private vault. Private functionality survives slug expiry.

## One2 source review
Reviewed one2-main.zip README, app/s/[slug]/page.tsx and app/api/storefront/route.ts. Reuse storefront management, discovery, enquiry, order request and tracking patterns; migrations 0059–0066 are references only. Existing slug validation: 3–48 lowercase ASCII letters/digits and hyphen separators. Existing order requests do not collect payment, reserve stock or book couriers. Paid entitlement, reservation, renewal, reserved names and local-to-public publishing need new implementation. All UI follows entamilnadu design and bilingual labels. Pricing and payment activation require approval.

## Revised desktop identity and backup decision
User requires Google authentication for My Desktop, while public AI Chat and Instant Tools remain free without mandatory login. Preserve the retro desktop interaction model (window manager, dock, launcher, menus, multitasking) with existing entamilnadu visual tokens. All 540 AI tools and target 200 Instant Tools must be discoverable from the shared desktop registry; reuse existing components/routes and enforce feature flags. Include personal and business apps without duplicate implementations.

Use encrypted IndexedDB as the authoritative local working database. Google Drive is a user-owned encrypted backup destination, not a live transactional database. Request Google identity separately from optional Drive backup consent; prefer restricted drive.appdata scope and appDataFolder. No broad Drive access. Use versioned authenticated encrypted snapshots, atomic local restore, integrity validation, manual export, backup timestamps, retention and explicit conflict detection. Never silently overwrite newer data from another device. Initial release is backup/restore, not concurrent multi-device sync. Google identity does not replace vault encryption or recovery credentials. Keep keys in memory, do not upload plaintext keys or vault data, and isolate local vaults by Google subject identifier. Offline unlock after prior setup should not require a network request. Account switching locks the vault. Google OAuth setup, token lifecycle, revocation, quota and recovery tests are release gates. Drive storage is subject to user quota and Google policies. No paid desktop or backup feature gates; only public slug registration is paid.

## Public versus authenticated tool boundary — latest user decision
Move every user-authentication-required tool and personal/business workspace feature into My Desktop. Outside the desktop retain only login-free tools intended for public MCP interoperability, public chat and published slug pages. All enabled public tools are also accessible inside Desktop through the same registry and components. Browser-only tools must advertise their execution constraints and must not be exposed as remotely callable MCP tools until a compatible execution path exists. Distinguish platform provider credentials from end-user authentication. Registry must classify authentication requirement, execution location, MCP exposure, data scopes and feature flags. Default deny private tool access; enforce authorization at execution and API boundaries, not just navigation. Public MCP must never access private vault data or authenticated connectors. Private MCP is separately authenticated, scoped and consent-based; local vault execution requires an unlocked client and explicit permission. Preserve admin routes as separately role-protected infrastructure. Existing authenticated routes require inventory and migration with safe redirects and data preservation. Public slug viewing remains anonymous; management requires desktop identity and paid slug entitlement. All tools remain free; only public slug registration is paid. This supersedes earlier assumptions about public access to authenticated features.

### Desktop structural and language requirement
Use retro-mac-os-v1-1.zip as the structural reference, preserving the desktop shell, window manager, sidebar, menu bar, app context and app registry (components/desktop.tsx, components/window-manager.tsx, components/sidebar.tsx, components/menu-bar.tsx, contexts/app-context.tsx, lib/app-registry.ts). Adapt existing interactions rather than replacing the desktop with a dashboard. Retain entamilnadu colours, fonts and branding. Provide a persistent EN / TN language toggle in the desktop shell, Tamil (TN, internal locale ta) by default, English (EN, en) optional. Share language state with all menus, windows, app labels, settings and tools; switching must not close windows or lose work. Persist preference locally per desktop identity and include in encrypted backup where appropriate. Verify both languages and mobile layout. No separate duplicate app implementations.

### Minimal retro desktop — latest user direction
User confirms ownership of the Retro Desktop code. Prefer direct reuse of its shell, window manager and interaction architecture, subject to dependency and security review. Do not replace it with a dashboard or tile catalogue. Keep default desktop uncluttered with only essential shortcuts and a small dock; put the full categorized searchable application/tool catalogue inside the existing menu/launcher. Optional user-pinned shortcuts and favourites only. Preserve original multi-window opening, focus/z-order, dragging, resizing, minimizing, maximizing, restoring and closing behavior where supported; verify source behavior and fill gaps without changing its feel. Keep persistent EN/TN toggle and entamilnadu visual tokens. Mobile adapts window interaction to screen size. Do not display all 740 tools on the desktop surface. This supersedes prior grid-heavy mockups.


## My Connect identity foundation (experimental)
The current W03 implementation stores a per-account P-256 ECDSA private key encrypted by the unlocked Desktop vault key and registers only its public key/fingerprint against the authenticated Supabase user. The feature flag defaults off and a manual registry migration is required. The identity and replay-guard helpers are foundations only; signaling, peer discovery, WebRTC, file/screen sharing and private MCP remain unimplemented. Do not enable the feature for users until signaling authorization, key rotation/recovery, cross-device identity, browser tests and security review are complete.


## Private MCP consent foundation (experimental)
The local-only broker grants one read-only documents.read tool for up to five minutes and at most 20 explicitly selected encrypted document IDs. It requires an unlocked account vault epoch and supports revocation/expiry. It is not connected to a network MCP transport and must not be represented as remote MCP readiness. Private MCP remains disabled by default.


## Profile and artifact apps in Desktop
Profile uses the authenticated profile API and offers the existing account JSON export (profile, cloud chat threads and artifacts; not local encrypted Tamil Documents). My Artifacts uses the authenticated user-scoped artifact API with optimistic concurrency and version snapshots. Both launchers are controlled by the existing profiles/artifactLibrary/cloudSync flags, which default off. No new migration or data copy is performed. Personal library, projects, bookmarks, notes and files remain unimplemented because their source routes/data contracts are absent from this repository; do not treat them as migrated.
