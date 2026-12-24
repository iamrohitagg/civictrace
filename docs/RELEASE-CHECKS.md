# Release checks · 24 December 2026

[Automated validation](https://github.com/iamrohitagg/civictrace/actions/runs/51524603853) ran against [97b2d29](https://github.com/iamrohitagg/civictrace/commit/97b2d29). The subsequent scene delegate test is recorded in the [latest workflow](https://github.com/iamrohitagg/civictrace/actions/workflows/check.yml).

## Evidence and limits

| Check | Observation | Limit |
|---|---|---|
| Clean installation | Installed shared and mobile packages from lockfiles outside the working tree, without local environment files. All three Expo exports succeeded. | The store binaries still need signing. |
| Dependency audit | Mobile production findings fell from 13 to zero. The backend production audit also returned zero. | This measures known npm advisories on the test date. Transitive deprecation warnings remain. |
| Browser and API | Website version `fe85dbfe-393c-4c23-8dbd-d56134ba429a` deployed after the dependency change. The API health response named civictrace-api. | Sign-in, data access and push delivery need separate provider checks. |
| Android | Installed an existing debug APK on a disposable emulator. Loaded the updated Metro bundle and observed React Native starting main with Fabric enabled. | No fresh signed APK or hardware testing. |
| iOS | Compiled and installed a Debug app for an iPhone 18 Pro simulator on iOS 27.2. Observed the runtime evaluate the JavaScript bundle and initialise MapLibre. | Simulator start-up only. Camera, deep links, permissions and notification delivery still need device tests. |
| Workflow | The database test now checks that distant reports and activity disappear, a split decision stays pending, a changed vote replaces the original and stale reviews fail. | Test identity, uploads and push providers are simulated. |

## What failed and what changed

1. An automatic npm fix left all 13 findings. Forcing the suggested dependency changes would have moved unrelated framework versions. We kept Expo SDK 55, changed transitive dependency versions and tested the integration boundaries.
2. The first zero-advisory install broke query parsing. The CommonJS consumer attempted to call an ES module object. [A postinstall compatibility script](../mobile/scripts/router-compat.cjs) selects the default export. [Regression tests](../mobile/tests/navigation.test.ts) round-trip Hindi, spaces and a literal plus. Review both patches when updating Expo Router. Skipping installation scripts omits these fixes.
3. Xcode rejected an old generated resource bundle targeting iOS 9. The generated pods predated the existing target plugin. The simulator build used IPHONEOS_DEPLOYMENT_TARGET=15.1. A second error exposed an iOS 16-only subtitle property, now guarded by an availability check.
4. A successful compile still produced a launch crash. The simulator reported UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption. [Apple's scene migration guide](https://developer.apple.com/documentation/uikit/transitioning-to-the-uikit-scene-based-life-cycle) explains the requirement. [The Expo plugin](../mobile/plugins/withSceneLifecycle.js) creates the scene manifest, attaches the app window to the scene and forwards link events. The [template test](../mobile/tests/ios.test.ts) checks generation and repeat application.
5. The client initially received an IPv4 bundle URL while Metro was bound to IPv6 loopback. Using localhost consistently allowed the simulator to load the bundle.

## Reproduce locally

From the repository root with Node 24 and npm, run the following commands.

```sh
npm ci --prefix shared
npm ci --prefix web
npm ci --prefix mobile
npm audit --prefix mobile --omit=dev
npm audit --prefix web --omit=dev
npm run check
npm run cf:check --prefix web
npm run build --prefix mobile
```

On macOS with Xcode and CocoaPods, regenerate the iOS project from mobile/ with `npx expo prebuild --platform ios`. Use a booted simulator. Run `npm run start:simulator` in one mobile/ terminal and `npx expo run:ios --no-bundler` in another. Select the localhost server if the development launcher prompts. The local Android notification configuration requires the project's own google-services.json.

Before real use, replace any exposed credentials through the providers, refresh the Worker secrets and verify that old credentials no longer work. Keep credentials and test-user details out of Git.
