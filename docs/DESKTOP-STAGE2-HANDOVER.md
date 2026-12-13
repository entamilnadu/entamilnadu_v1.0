# Desktop batch staging
Base: main f6d5fe0ea43637b3c5a9faac07b027267cbe2688.
New pure window geometry module; not yet wired into Desktop.tsx. Next integration: replace initial geometry with cascadeWindow; pointer drag/resize with dragWindow/resizeWindow; use ResizeObserver to fit windows on workspace changes. Preserve existing feature gates and mobile full-screen styling. Also fix duplicate shop/docs launcher entries and tools-window lifecycle before consolidated push.
Validation previously reported: tsc strict compilation and 360 boundary assertions. Full application CI not run.

Stage 2: window-state.ts adapts Retro Mac OS app-context lifecycle and recent apps into a pure reducer. Feature allowlist reconciliation, bounded z-order and geometry constraints added. From repository root run `npx tsc --strict --target ES2020 --module commonjs --outDir tests/desktop/build app/my-desktop/window-geometry.ts app/my-desktop/window-state.ts`, then `node tests/desktop/window-geometry.test.cjs` and `node tests/desktop/window-state.test.cjs`. Not yet wired to Desktop.tsx; no full application build. No simulated Wi-Fi/Bluetooth or private data persistence imported.

Continue with registry, icons, pinned/recent apps, menu and dock, then wire reducer and run full validation. Reuse original archives. Keep one consolidated commit per major batch and avoid unnecessary Vercel deployments. Six batches: desktop; tools; encrypted workspace and One2 commerce; AI infrastructure and TNACC; MCP/open APIs/payments; launch readiness.
