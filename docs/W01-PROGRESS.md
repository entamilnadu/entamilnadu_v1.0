# W01 partial implementation

Reused existing Retro-derived window-state.ts and window-geometry.ts in Desktop.tsx. Added workspace ResizeObserver reconciliation, pointer termination/unmount cleanup, bounded geometry and duplicate shop/docs catalogue removal. Existing feature gates retained. Full build and browser tests not run. Chat iframe, registry, identity, vault, admin audit and remaining W01 requirements are open.

Added shared desktop built-in registry, bilingual built-in search, recent apps, Escape dismissal and disabled future Model Manager/POS/My Connect entries. Tool catalogue remains existing source; server-side gates, full registry metadata, pins, identity and vault pending. Build/browser verification pending.

Implemented persistent non-sensitive launcher pins, bounded preference validation, active dock indication and dock minimize/restore using existing reducer. Pins only render for enabled apps. Browser/build tests pending; preferences are browser-local, not account-synced.

Wired existing geometry and lifecycle tests plus new launcher preference regression tests into pnpm test:desktop. Generated test output ignored. Test command not executed in this environment.
