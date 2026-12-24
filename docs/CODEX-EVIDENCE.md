# CivicTrace · Codex evidence pack

**Working record, 24 December 2026.** The [challenge brief](https://www.geeksforgeeks.org/build-with-codex-access-code) asks for eight stages and evidence of model choices. The stage names below describe this project. Confirm the workshop's exact labels before submission. This retrospective links work that can be inspected. It does not establish the original model settings, participation date or authorship.

## Problem and design decision

What happens when someone marks a broken footpath repaired, but the curb is still unsafe? A resident needs the original evidence, a way to contest the repair and a record of what neighbours actually agreed on. A complaint reference proves someone recorded a reference. It cannot establish that the pavement is safe.

The design keeps those events separate. The proposer cannot vote on their own repair. Two distinct citizens must agree in the current round. This provides corroboration, with a cost in neighbourhoods where few people participate. Separate accounts alone cannot guarantee independent people. No field study or impact measurement is claimed.

## Work that can be reproduced

| Stage | Codex-assisted work and decision | Inspect or reproduce |
|---|---|---|
| Understand | Traced a reported location failure. The dashboard failed even without coordinates, ruling out a GPS-only explanation. | [Dashboard queries](../web/src/discovery.ts) and incident below |
| Plan | Split capture, discovery, complaint preparation, independent review and device validation. | [Plan](../PLAN.md), [remaining work](../TASKS.md) |
| Design | Kept the case record separate from official submission and community verification. | [API contract](API.md), [validation schemas](../shared/index.ts) |
| Build | Reused one Expo interface across web and native. Added an interactive explanation of the vote threshold using the same decision function as the API. | Commit 041e2b7 for the earlier cross-platform work, [practice screen](../mobile/src/features/RepairPreview.tsx), [backend](../web/src/routes.ts) for current work |
| Test | Exercised report creation, duplicate detection, complaint references, voting and disputes using isolated PostgreSQL. | [Workflow test](../web/tests/workflow.test.ts), [threshold test](../mobile/tests/repair.test.ts) |
| Debug and review | Identified a missing database view, applied the existing migration and separated location acquisition errors from report loading failures. | [Migration](../web/supabase/migrations/002_integrity.sql), [error tests](../mobile/tests/nearby.test.ts) |
| Deploy | Used separate Cloudflare Workers for the Expo website and API. Verified the sign-in form and unauthenticated API response. | [Website](https://civictrace.rohitaggarwal376.workers.dev/), [health](https://civictrace-api.rohitaggarwal376.workers.dev/health), [configuration](../web/wrangler.site.jsonc) |
| Automate | Configured five-minute reminder processing and a read-only GitHub Actions workflow for validation on pushes and pull requests. | [Schedule](../web/wrangler.jsonc), [CI](../.github/workflows/check.yml). A hosted CI run still needs evidence. |

## One debugging session

The website displayed a generic request error after the user selected Use my location. Codex ran read-only dashboard queries with a random user ID. PostgreSQL returned 42P01 for civic.visible_issues. The base table existed and had zero rows. Migration 002 was applied in a transaction with both dashboard checks before commit. Fresh read-only checks with and without test coordinates succeeded. The website now distinguishes denied location access, unavailable location, timeout, connectivity and a server failure. The original user's signed-in browser session remains unverified.

## Review in two minutes

1. Open the updated build and choose **Try a repair review without signing in**. Select Verify, Dispute, Dispute. The split stays open, then the second matching dispute changes the outcome.
2. Start over and verify twice. Community verification appears without implying official closure. The exercise saves nothing. It simulates different neighbours and does not test identity enforcement.
3. Run `npm run check` after the installs in the README. Inspect the workflow test for rejection of self-votes and repeated votes. External identity, storage and push providers are simulated.
4. Run `npm run cf:check --prefix web` and `npm run export:web --prefix mobile`. The local review passed 8 mobile and 4 backend tests, type checks, lint, bundling and web export. Expo warned about Leaflet CSS image URLs. Verify map icons on target browsers.

## Review and iteration record

- **Design review.** The first public build opened with a login form. The new landing page shows a fictional footpath comparison, a four-step case timeline and an account-free practice review. The generated images are labelled on screen. They are bundled as teaching material and never added to the case database.
- **Browser review.** Codex tried a split vote, disputed the repair, reset the exercise and verified it with two matching votes. A viewport check exposed an image rendered at its intrinsic height of 1024 pixels on a 375-pixel-wide screen. The revised layout sizes the container by aspect ratio.
- **Automation.** The workflow uses isolated SQL fixtures and no live project credentials. [Review CI runs](https://github.com/iamrohitagg/civictrace/actions). The [illustrated video](civictrace-walkthrough.mp4) explains the decision rule. It is not a recording of residents using the app.
- **Dependency review.** Production dependency audits found zero backend findings and 13 mobile findings (7 moderate, 6 high). The compatible fix did not resolve them. Major dependency changes need compatibility and device checks before release.
- **Field validation.** Use the [resident trial protocol](PILOT.md) to test whether participants understand a split vote and distinguish verification from official closure.

## Evidence still needed before submission

- Attach redacted Codex session records for each stage. Record the actual date, task, selected model, reasoning effort, why that setting was chosen, what output was rejected or revised and how the result was checked. Mark unavailable settings unknown. The repository does not record these settings.
- Include the workshop date and solo eligibility, the final public commit, a successful CI run and the deployed revision. The initial repository history reviewed here contained a7ba0a8 and 041e2b7. Review the subsequent commits and corresponding CI evidence before submitting.
- Include a consenting resident's account of the problem and an observed trial if available. Do not present the practice exercise as real-world adoption.
- Remove credentials, personal information, precise locations and private photographs from screenshots or transcripts.
