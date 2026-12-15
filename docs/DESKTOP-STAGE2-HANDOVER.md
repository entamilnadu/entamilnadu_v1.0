# Desktop batch staging — corrected handover

This handover supersedes the stale integration claims below. Current `main` evidence at `168caad7bb563b4a3b3276184f14714afbeae71f`:

- `app/my-desktop/Desktop.tsx` imports and uses `windowReducer`, `initialWindowState`, `activeWindow` and `requiresDiscardConfirmation` through React `useReducer`.
- Desktop imports `dragWindow` and `resizeWindow`; pointer gestures use pointer capture and clean up pointermove/up/cancel/lost-capture listeners.
- Workspace sizing is reconciled through `ResizeObserver` and the reducer's `reconcile` action.
- `window-state.ts` reuses `cascadeWindow` and `fitWindow`, tracks bounded z-order/recent apps, reconciles the allowed-app set, and handles open/activate/minimize/close/maximize/cycle/geometry actions. Existing duplicate same-app open behavior reactivates the existing window rather than adding another.
- The integrated application CI job in run `49453865056` passed `pnpm test:desktop`, vault/storage/identity tests, TypeScript and production build.

Do not rebuild geometry/reducer integration. Remaining acceptance is specifically B01.03's original full criteria: verify duplicate launcher behavior in the integrated UI, tools-window lifecycle and nested chat navigation, plus real browser interaction. Reducer unit tests and CI do not establish browser acceptance. Keep Chat and Shop fail-closed in Desktop until account-isolation/security acceptance is demonstrated; do not remove those gates.

W01 remains open for two-account and multi-tab isolation, storage denial/quota, restore/recovery, idle lock, account transitions, bfcache/foreground, accessibility and physical browser/device checks. Continue with those gaps rather than repeating completed window-manager work. Preserve one consolidated non-force commit per coherent batch; no deployment or feature-gate changes.


W01 correction: geometry and reducer are already wired in Desktop.tsx as documented above. W01-PROGRESS.md includes historical notes predating the gated DesktopSession/VaultSettings/Tamil Docs bridge; rely on current source and later integration notes. Chat and Our Shop remain fail-closed; Tamil Docs remains behind central flags and compile-time preview. No gates enabled.
