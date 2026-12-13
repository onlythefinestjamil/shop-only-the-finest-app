# Maestro on Jamil's Mac

Flows live in `.maestro/`. They are not in GitHub Actions. A macOS simulator is required.

```bash
brew install maestro
npm start
# in another terminal, with a simulator booted and the dev client or a local build installed
maestro test .maestro/
```

The app id in the flows is `com.onlythefinest.shop`. A standalone build uses `com.onlythefinest.shop.standalone`; change `appId` in the yaml if you are on that profile.

Sign-in and delete-account flows stop at the signed-out screen. A signed-in delete needs a test account Jamil creates. Do not put passwords in the yaml.

`.maestro/screenshots.yaml` captures shop, product, cart, lookbook, and profile. It expects the first-launch welcome button. Reset the app or clear `@otf/welcome-seen` before running it. Do not add this flow to GitHub Actions.
