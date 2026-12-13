# SDK and audit upgrade plan

The security review of `39875e7` listed five highs: `decode-uri-component`, `engine.io-client`, `expo-router`, `query-string`, and `ws`.

On the current branch, `engine.io-client` is pinned to 6.6.9 and that client uses `ws` 8.23.2. Expo's nested `ws` is also pinned to 8.23.2, and the hoisted Metro / React Native copy is pinned to 7.5.15, so the Dec 9 highs (`GHSA-rx28-c24h-x234`, `GHSA-w7p6-25gg-jppr`) are covered even though `npm audit` has not listed them yet. `npm audit` no longer lists `engine.io-client` or `ws`. `overrides` points `decode-uri-component` at `packages/decode-uri-component`, a CommonJS build of 0.5.1. The published 0.5.1 tarball is ESM-only, and `query-string` 7 calls `require()`, so the published tarball breaks routing. `postinstall` repairs npm's file-link, which otherwise points one directory too high. `query-string` and `expo-router` were high only because they depended on decoder `<=0.5.0`.

Do not apply `npm audit fix --force`. That installs `expo-router` 58 and suggests downgrading `expo` to 52.

## Order

1. **`uuid` under `@expo/ngrok` (moderate, no fix).** Dev-tunnel only. Leave it until Expo publishes a patched `@expo/ngrok`. Risk if forced: the Expo dev tunnel breaks. Store builds do not ship this.

2. **`react-native-svg` suggested downgrade to 10 (moderate, `css-what`).** Stay on 15.15.4, which SDK 57 expects. Risk of the suggested fix: SVG icons and the monogram break, and Expo Doctor will reject the version. Revisit only when SDK 58 names a patched svg 15.

3. **`expo-router` 58.** Stay on SDK 57. The decoder advisory is covered by the `decode-uri-component@0.5.1` override. Upgrading the router alone pulls `expo-constants` 58 and breaks this SDK set. Do that only inside a full SDK 58 upgrade.

4. **`expo` suggested downgrade to 52.0.49 (moderate, `minimatch` via `@expo/fingerprint`).** Do not downgrade. The advisory is in the fingerprint tool used at build time. A downgrade leaves SDK 57. Wait for an Expo 57 or 58 patch that bumps `minimatch`.

## When Jamil schedules SDK 58

- Upgrade the Expo package set with `npx expo install expo@^58` and let Expo align the rest. Do not hand-edit one package.
- Re-run `npm test`, `npm run typecheck`, `npm run lint`, and `npx expo-doctor`.
- Re-check `npm audit`. Expect the router and fingerprint advisories to move. The svg advisory moves only if the new SDK pins a fixed `css-what`.
- No EAS build until Jamil asks.
