---
name: verify
description: Build, launch and check the Expo monorepo (packages, Native Component List app, docs site) on Linux from a clean checkout. Use to confirm a change works in a running app and not only in tests.
---

# Verify the Expo monorepo

Needs pnpm 10.33 or later 10.x (`npm i -g pnpm@10.33.0`). Packages and apps run on Node 22.13+ or 24; `docs/` needs Node 24. Run from the repo root.

## Build

```bash
pnpm install --frozen-lockfile --ignore-scripts
pnpm turbo build --concurrency=3      # every package; about 4 min the first time, then cached
```

`--ignore-scripts` skips the full build and the git hook that `prepare` would add. For one app, use `pnpm turbo build --filter native-component-list...`. The root `CLAUDE.md` covers `et check-packages` for a package you changed.

The app bundles each package's `build/` output, not its `src/`. After you edit a package, run the build again before you launch the app. Otherwise the app runs the old code and the check still passes.

## Launch the Native Component List app

```bash
(cd apps/native-component-list && npx expo export --platform web --output-dir /tmp/ncl-web)
node .claude/skills/verify/open.cjs --allow=ERR_TUNNEL_CONNECTION_FAILED /tmp/expo-shots \
  "ncl=/tmp/ncl-web::APIs in Expo SDK"
```

The app loads audio from `cdn.freesound.org`, and the docs home page loads images from `i3.ytimg.com`. `--allow=ERR_TUNNEL_CONNECTION_FAILED` keeps the check from failing when the session's network refuses those hosts. Local files never fail with that error.

For live reload of app code, run `pnpm web` in `apps/native-component-list`. An edit to a package shows up after you rebuild it.

## Launch the docs site

`docs/` has its own lockfile and is not in the root workspace.

```bash
cd docs                               # use Node 24 here
pnpm install --frozen-lockfile
pnpm dev                              # http://localhost:3002, leave running
```

Then, from the repo root:

```bash
node .claude/skills/verify/open.cjs --allow=ERR_TUNNEL_CONNECTION_FAILED /tmp/expo-shots \
  "docs-home=http://localhost:3002/" \
  "docs-haptics=http://localhost:3002/versions/latest/sdk/haptics/"
```

The first request to each page compiles it and can take 10 seconds. `docs/AGENTS.md` lists the checks CI runs on docs.

`/versions/latest/` shows a copy of the current SDK version's pages, made at install time. `pnpm dev` does not refresh it. To check a page you edited in `docs/pages/versions/`, open that folder's URL, such as `/versions/unversioned/sdk/haptics/`. For the current version, `pnpm copy-latest` (in `docs/`) also updates `latest`.

`open.cjs` needs Playwright with Chromium (preinstalled in Claude cloud sessions). Look at the screenshots in `/tmp/expo-shots`.

## What this does not prove

- The web build does not run native code. Swift and Kotlin tests use `et native-unit-tests` and need macOS (iOS) or the Android SDK.
- `apps/expo-go` and `apps/bare-expo` need Xcode or Android Studio.
