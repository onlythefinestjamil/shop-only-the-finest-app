# Version and build numbers

The store binary on Jamil's phone is version `1.0.0`, iOS build `10`, from commit `9beeef0`. `app.json` on this branch still says iOS `buildNumber` `1` and Android `versionCode` `1`. Do not submit that lower number. The next store build must be greater than 10 on iOS and greater than any Play version code already uploaded.

This file does not change those numbers. Forge sets them when Jamil approves a build.

## When to bump

- `expo.version` (`1.0.0`) changes when shoppers should see a new version on the store listing. Bug fixes that ship before the next marketing version can stay on `1.0.0`.
- iOS `ios.buildNumber` increments by 1 for every binary uploaded to App Store Connect, even if `version` stays the same. The next one is `11` or higher.
- Android `android.versionCode` increments by 1 for every binary uploaded to Play, even if `version` stays the same. It must be an integer greater than the last uploaded code.
- Preview and standalone profiles use the `.standalone` bundle id. They do not reuse the production build number.

Do not run `eas build` or `eas submit` from this branch unless Jamil asks.
