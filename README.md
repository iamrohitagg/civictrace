# CivicTrace

**Who checks that a reported repair actually fixed the problem?** CivicTrace lets residents document an issue, prepare a complaint in English or Hindi, and challenge a proposed repair. Two independent votes must agree. A citizen-entered complaint reference and a community decision are separate records.

[Live website](https://civictrace.rohitaggarwal376.workers.dev/) · [Codex evidence and review guide](docs/CODEX-EVIDENCE.md) · [API health](https://civictrace-api.rohitaggarwal376.workers.dev/health)

[30-second illustrated walkthrough](docs/civictrace-walkthrough.mp4) · [Automated checks](https://github.com/iamrohitagg/civictrace/actions) · [Resident trial protocol](docs/PILOT.md)

![Fictional example showing a broken footpath beside the proposed repair. Both images are AI-generated.](mobile/assets/footpath-practice.jpg)

### Try the voting rule locally

After installing the dependencies below, run `npm run dev:web`. Choose **Try a repair review** on the web landing page. Verify once, dispute once, then dispute again. The split keeps the review open until two neighbours agree. This practice flow runs locally without credentials or writes. Real cases require authentication. Residents submit complaints to the relevant authority themselves.

| Project | Contents |
|---|---|
| [mobile](mobile) | Expo SDK 55, React Native, Expo Router and Android/iOS application |
| [web](web) | Next.js API, PostgreSQL migration, private storage policies and notification worker |
| [shared](shared) | TypeScript and Zod contracts used by both projects |

## Local development

Use Node 24 LTS and npm and a Supabase project. From the repository root run:

```sh
npm ci --prefix shared
npm ci --prefix web
npm ci --prefix mobile
cp web/.env.example web/.env.local
cp mobile/.env.example mobile/.env.local
```

Follow [backend setup](web/README.md) to configure server credentials, apply the migrations in order and start the API on port 3001. Configure the mobile project with the matching Supabase URL and publishable key. Set EXPO_PUBLIC_API_URL to the server origin. Desktop browsers and the iOS simulator can use http://localhost:3001. Android emulators typically reach the host at http://10.0.2.2:3001. Physical devices need a reachable LAN address or HTTPS staging origin.

In the mobile directory run `npm run android` or `npm run ios` for a native development build. MapLibre requires a development client. For a browser preview use `npx expo start --web --port 3000`. The website uses the same Expo Router screens as mobile. Map discovery uses Leaflet in browsers. Camera and location permissions require a secure origin or localhost.

Email/password sign-in works with Supabase email authentication. Enable email confirmations in the Supabase project as desired. Optional Google sign-in requires configuring the Google provider, allowlisting the native redirect civictrace://auth-return and web origin, and setting EXPO_PUBLIC_GOOGLE_AUTH=true. For mobile push, link an EAS project, configure APNs/FCM credentials and set EXPO_PUBLIC_EAS_PROJECT_ID. Schedule the backend notification worker for delivery.

## Expo website

Run `npm run build:web` followed by `npm run start --prefix web` to serve the Expo website and API together on port 3001. The local Next.js server also offers a product overview at `/about`. Cloudflare serves the Expo landing page at the website root. Configure the public Supabase URL and publishable key in the mobile environment before building. Leave EXPO_PUBLIC_API_URL empty for same-origin production web requests. Native builds require an explicit reachable API URL.

For hot reload use `npm run dev:web` on port 3000 with `npm run dev:backend` in a second terminal. Restart the backend development command to refresh its embedded export.

## Build

For an installable Android preview with bundled JavaScript, configure the project’s EAS credentials and public environment variables, then run `eas build --platform android --profile preview` from mobile. The preview profile requests an APK. For a local debug client run `npx expo prebuild --platform android` followed by `./gradlew assembleDebug` in mobile/android. The local debug client uses Metro. For iOS run `npx expo run:ios` on macOS, or `eas build --platform ios --profile production` for distribution.

## Checks

From the repository root, use `npm run check` to run type checking, lint and tests for both apps. Run `npm run build` to build the backend and export Android, iOS and web bundles. The integration tests exercise real SQL on an isolated PostgreSQL instance and substitute the external identity and storage responses.

For local development, run `npm run dev:backend` and `npm run dev:mobile` in separate terminals from the repository root. These start the API on port 3001 and the mobile web preview on port 3000.

## Operational limits

Live workflows require the configured services. Local rules suggest a category from English or Hindi notes. Review the default severity, potential impact and department. Photographs are compared by citizens. Citizen-entered descriptions and case records retain their original language. Hindi interface coverage includes navigation, reporting actions, status labels and complaint templates. Some feedback and technical messages are in English.

Offline saving and restoring is available for native report drafts. Users initiate upload retries. Map discovery loads up to 40 cases per page. Manual complaint submission and independent verification are intentional parts of the workflow. Push delivery, camera behaviour, share sheets, and Google login require testing on configured devices before release. See the [release checks and remaining limits](docs/RELEASE-CHECKS.md) for dependency and simulator evidence.

[API contract](docs/API.md) · [Architecture](docs/ARCHITECTURE.md) · [Implementation plan](PLAN.md) · [Task status](TASKS.md)
