This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Monorepo notes (this workspace)

- Deps install into `apps/mobile/node_modules` (nested), while some `@expo/*` tools hoist to the repo-root `node_modules`. Root's `expo`, `react-native`, `expo-router` are **directory junctions** into `apps/mobile/node_modules` — if they go missing after a reinstall, recreate with:
  `mklink /J node_modules\expo apps\mobile\node_modules\expo` (same for react-native, expo-router), plus `mklink /J node_modules\eslint-config-expo\node_modules\eslint apps\mobile\node_modules\eslint` so `expo lint` resolves eslint 9 (root has eslint 8 for the web app).
- Run the CLI as `./node_modules/.bin/expo` from `apps/mobile` — bare `npx expo` downloads a *second* copy of expo into the npx cache instead of using the workspace one.
- `metro.config.js` already sets `watchFolders` to the repo root + `nodeModulesPaths` to both `node_modules` dirs — required for `@hotspotcloud/shared` (resolved via tsconfig `paths` for types, symlinked package for Metro).
- API base URL: `EXPO_PUBLIC_API_URL` env wins; defaults are `10.0.2.2:3001` (Android emulator) / `localhost:3001` (iOS sim). Physical devices need the LAN IP, e.g. `EXPO_PUBLIC_API_URL=http://192.168.x.x:3001 npx expo start`.
