# What is left before the first upload

Done in the code: the app says it is the Play app, sells nothing, holds the first set of apps, has a no-internet page, a web page for
deleting an account, reporting and blocking, and a banner (`music-connectz-backend/brand/play/feature-graphic-1024x500.png`).

Corey, in this order:

1. **Play developer account**: https://play.google.com/console/signup ($25 once, ID check). *Organization* if there is an LLC: it skips the
   12-tester rule but needs a free D-U-N-S number.
2. **Signing key**: open https://shell.cloud.google.com, run `tools/make_upload_key.sh` from the backend repo, and put the four values
   it prints into GitHub (backend repo, Settings, Secrets and variables, Actions). Never in a chat.
3. **Build**: GitHub, backend repo, Actions, *Android APK*, Run workflow. The signed file lands on the `aab-latest` release.
4. **Create the app** in Play Console and upload `MusicConnectZ.aab` to *Internal testing*.
5. **Send two fingerprints** (public, safe to share): the `SHA256:` line from step 2, and the one Play shows under *App signing*. Both go
   in `public/.well-known/assetlinks.json`. Without them the app shows a browser bar at the top.
6. **Fill in the forms** from `listing/`, `data-safety.md` and `content-rating.md`, with a test login for Google's reviewer.
7. **Closed test**: 12 people, 14 days in a row (personal accounts).

During the test: Google Play billing for Premium and StatZ, monthly and yearly. Public release waits for it.

Not updated for this release: `listing/translations/` and `listing/custom/` still describe apps the first release doesn't have. Don't paste them.
