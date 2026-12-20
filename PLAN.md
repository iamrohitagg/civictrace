# CivicTrace implementation plan

1. Foundation. Configure Expo, strict TypeScript, navigation, design tokens, authenticated sessions and the validated API transport. Verify static checks and bundles.
2. Reporting and discovery. Capture and compress evidence, bind uploads to private storage, review draft suggestions, check duplicates and make the citizen choose explicitly. Add proximity discovery, map and evidence timelines.
3. Complaints and verification. Generate complaint previews and PDFs, record official references, track activity and compare new evidence with original photographs. Keep verification votes separate from repair proposals.
4. Community and release. Add notification registration, Hindi strings, escalation and profile improvements. Exercise live endpoints and native builds. Consider offline drafts and resumable upload only after release-critical tests pass.

## Compatibility risks

Use Expo SDK 55 with React Native 0.83 and React 19.2 as a stable baseline. Expo SDK 55 requires the New Architecture and MapLibre requires a custom native build. Use Node 22 LTS, JDK 17, Android SDK 36 and Xcode 26.2 or newer for reproducible builds. This host has Node 26, JDK 21, Android SDK 36 and Xcode 27.2. Confirm native tooling and MapLibre compatibility on devices before release. Push delivery needs native credentials and a physical test device. SecureStore can reject large values on some platforms, so the session adapter stores chunks.
