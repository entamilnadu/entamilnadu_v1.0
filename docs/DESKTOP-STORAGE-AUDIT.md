# Desktop storage isolation audit (partial)
Inspected LocalTools.tsx, InstantGame.tsx, FallingBlocks.tsx, UnitConverter.tsx, LocationProvider.tsx and lib/local-utilities.ts at 4394b53e9b85a724135008aa2c13707b28696193.
No direct localStorage, sessionStorage or IndexedDB references found in those files. This is a static direct-reference check, not a complete transitive audit or proof of isolation. LocationProvider is shared context; network calls, browser permissions and imported modules need separate review.
Chat, Our Shop and Tamil Documents remain blocked in Desktop until their legacy persistent data is migrated. Removed unreachable root chat iframe from Desktop.
Sign-out now invalidates pending identity verification immediately; other auth events continue server verification. Browser session tests pending.
