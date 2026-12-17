# Releasing Atlas

Atlas publishes a static site at `/atlas/`. It loads geography, photos and software from that site and keeps travel records in IndexedDB in the current browser profile. The app sends no journal records to the host. The host still receives asset requests. GitHub Pages logs visitor IP addresses for security. Use a trusted origin for a personal journal and review other sites that share that origin before storing sensitive notes. [GitHub Pages overview](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)

## Prepare the candidate

```sh
npm ci
npm run lint
npm test
npm run build
npm run release:check
npx playwright install chromium firefox webkit
npm run test:e2e
ATLAS_BROWSER=firefox npm run test:release -- --grep @hosted
ATLAS_BROWSER=webkit npm run test:release -- --grep @hosted
npm run test:baseline
```

`release:check` validates the `dist/` file list, the local entrypoints, the reviewed public files and photograph checksums. Keep downloads and browser profiles out of the repository. Archive `dist/` only, and save the archive and its SHA-256 alongside the commit and test evidence for each deployment. A successful **Verify Atlas** run on `main` also retains the tested files as its `atlas-site` artifact. Save a durable copy before GitHub's artifact retention period expires.

The running map links to geographic sources and software notices under **Map information**. Photos are credited at their trail stops. Use a fresh browser profile and example data for review. Rehearse the find, save, return and restore journey on both physical phones with the [performance profile](ARCHITECTURE.md#performance-targets-to-validate). Check iOS Safari with VoiceOver, Android Chrome with TalkBack, desktop keyboard focus, and the [formative journeys](PRODUCT.md#how-to-test-the-idea). Record evidence in the roadmap.

## Publish an approved build

Confirm the repository visibility, trusted host, HTTPS and `/atlas/` subpath before authorizing a release. In the approved repository, select **GitHub Actions** as the Pages source. Restrict the `github-pages` deployment environment to `main`. If using a different base path, change the build and smoke tests together and verify the new output before publishing. [Configure GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

Run **Release Atlas** from `main` and enter the ID of the approved **Verify Atlas** run. The workflow checks that the run succeeded on a `main` push in this repository and that Pages reports the `/atlas` base path. It deploys the verified files from that run, then opens a deep link on the live site and tests saving, revisiting, restoring and credits in fresh browser profiles.

If the live HTML still references `/src/main.tsx`, Pages is serving the source from a previous branch deployment. The **Release Atlas** workflow publishes the built HTML, which references JavaScript under `/atlas/assets/`. A green **Verify Atlas** run produces the artifact for release. Its Linux Firefox and WebKit smoke tests use a virtual display and software graphics so they can verify the map renders.

Record the URL, source commit and workflow IDs. In a fresh profile, confirm the site serves compressed assets, the map and worker come from the same subpath, and the hosted browser and device checks still pass. If a stale tab references a retired map chunk, the directory remains usable and **Reload Atlas** requests the current document.

## Rehearse a rollback

Use the previous tested `dist/` and the new candidate built in the current checkout, each with a different entrypoint. The rehearsal switches builds at one local origin to retain the browser's existing database. It exports from the previous build, restores and edits on the new build, then rolls back and compares the exported visits and preferences.

```sh
ATLAS_ROLLBACK_DIR=/absolute/path/to/previous/dist npm run test:rollback
```

Review journal compatibility before redeploying a previous build. If the rehearsal passes, use **Release Atlas** with the previous approved run ID. If the workflow artifact has expired, use the retained archive to rehearse the rollback, then verify a compatible revert on `main` to produce a new build run. If the previous build cannot read the current journal database, keep the existing data and fix forward with a compatible build. Preserve site data during deployment and rollback.

## Move or recover a journal

Open **Journal backups** and download a JSON backup before moving to a new browser, device or site address. The backup includes readable notes and memories. Keep it in private storage. In the destination browser, open **Journal backups**, choose the file, review the counts and choose **Replace journal**. Download the destination's current journal first if it already contains records. A verified restore replaces local records as one transaction. Clearing browser data before exporting can remove your only copy.
