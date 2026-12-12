# SDK and audit upgrade plan

`npm audit` is 11 after the non-breaking `ws` and `engine.io-client` bumps. Do not apply `npm audit fix --force` on `fix/launch-2027`. Each remaining fix is a major move.

## Order

1. **`uuid` under `@expo/ngrok` (moderate, no fix).** Dev-tunnel only. Leave it until Expo publishes a patched `@expo/ngrok`. Risk if forced: the Expo dev tunnel breaks. Store builds do not ship this.

2. **`react-native-svg` suggested downgrade to 10 (moderate, `css-what`).** Stay on 15.15.4, which SDK 57 expects. Risk of the suggested fix: SVG icons and the monogram break, and Expo Doctor will reject the version. Revisit only when SDK 58 names a patched svg 15.

3. **`expo-router` 58.1.0 (high, `query-string` / `decode-uri-component`).** Do this only as part of an Expo SDK 58 upgrade, together with `expo`, `react-native`, and the rest of the SDK 57 package set. Risk of upgrading the router alone: peer dependency mismatches (`expo-constants` 58 vs 57) and broken typed routes. The issue is a denial-of-service in query parsing, not a store-data leak.

4. **`expo` suggested downgrade to 52.0.49 (moderate, `minimatch` via `@expo/fingerprint`).** Do not downgrade. The advisory is in the fingerprint tool used at build time. A downgrade leaves SDK 57. Wait for an Expo 57 or 58 patch that bumps `minimatch`.

## When Jamil schedules SDK 58

- Upgrade the Expo package set with `npx expo install expo@^58` and let Expo align the rest. Do not hand-edit one package.
- Re-run `npm test`, `npm run typecheck`, `npm run lint`, and `npx expo-doctor`.
- Re-check `npm audit`. Expect the router and fingerprint advisories to move. The svg advisory moves only if the new SDK pins a fixed `css-what`.
- No EAS build until Jamil asks.
