# CivicTrace · Codex evidence pack

**Working record, 24 December 2026.** The [challenge brief](https://www.geeksforgeeks.org/build-with-codex-access-code) asks for eight stages and evidence of model choices. The table follows the eight stages in the supplied workshop brief. This retrospective links work that can be inspected. The chat metadata below records project-level usage. Participation date and solo authorship still require confirmation.

## Model and effort evidence

The Codex desktop project history returned these five thread settings on 24 December 2026. Dates are thread creation dates in UTC. These are the recorded model identifiers and reasoning-effort labels. They are not per-turn logs. A thread can span more than one day and the settings can change.

| Date | Task recorded in Codex | Model | Effort |
|---|---|---|---|
| Dec 1 | Build CivicTrace mobile app | `gpt-6.2-astra` | Medium |
| Dec 2 | Complete backend and mobile code | `gpt-6.2-sol` | Low |
| Dec 2 | Review CivicTrace judging criteria | `gpt-6.3-astra` | Low |
| Dec 21 | Deploy backend to Cloudflare | `gpt-6.3-astra` | Low |
| Dec 24 | Deploy mobile backend to Cloudflare | `gpt-6.3-astra` | Low |

**Retrospective assessment.** Initial architecture involved coupled decisions about navigation, authentication and shared contracts. Medium effort is a reasonable fit for that scope. For narrower deployment tasks, a dry run and an observable endpoint gave quick feedback. Low effort alone was insufficient assurance for the live database. Health and authentication checks passed even while the dashboard was broken. The read-only query and post-migration checks below provided stronger evidence. The history does not establish that these trade-offs motivated the original choices.

## From a Codex suggestion to a verified change

The request to resolve outstanding mobile advisories exposed the limits of a single automated check. The Dec 24 thread records Low effort. There is no evidence of a switch to a different model during this task. We used package audits for triage, a clean installation to test reproducibility, and native builds for platform behaviour. The choice to add each check came from an observed failure.

| Initial signal | Counterexample | Decision and evidence |
|---|---|---|
| A zero-finding npm audit | URL parsing threw a TypeError | Reject that installation as a release candidate. Add an interop fix and [round-trip test](../mobile/tests/navigation.test.ts). |
| Successful iOS compilation | The process crashed before JavaScript started | Read the crash frame, check Apple's guidance, regenerate the scene delegate and observe JavaScript evaluation. |
| Successful HTTP health check | Nearby reports had previously failed on a missing view | Run migration-backed queries with nearby and distant coordinates and check activity as well as counts. |

[Reproduction steps and scope](RELEASE-CHECKS.md) · [Hosted checks](https://github.com/iamrohitagg/civictrace/actions/runs/51524603853)

## Problem and design decision

What happens when someone marks a broken footpath repaired, but the curb is still unsafe? A resident needs the original evidence, a way to contest the repair and a record of what neighbours actually agreed on. A complaint reference proves someone recorded a reference. It cannot establish that the pavement is safe.

The design keeps those events separate. The proposer cannot vote on their own repair. Two distinct citizens must agree in the current round. This provides corroboration, with a cost in neighbourhoods where few people participate. Separate accounts alone cannot guarantee independent people. No field study or impact measurement is claimed.

## Work that can be reproduced

| Stage | Codex-assisted work and decision | Inspect or reproduce |
|---|---|---|
| Understand | Traced a reported location failure. The dashboard failed even without coordinates, ruling out a GPS-only explanation. | [Dashboard queries](../web/src/discovery.ts) and incident below |
| Plan | Split capture, discovery, complaint preparation, independent review and device validation. Defined separate records for complaint references and community decisions in the [API contract](API.md). | [Plan](../PLAN.md), [remaining work](../TASKS.md) |
| Build | Reused one Expo interface across web and native. Added an interactive explanation of the vote threshold using the same decision function as the API. | Commit 041e2b7 for the earlier cross-platform work, [practice screen](../mobile/src/features/RepairPreview.tsx), [backend](../web/src/routes.ts) for current work |
| Test | Exercised report creation, duplicate detection, complaint references, voting and disputes using isolated PostgreSQL. | [Workflow test](../web/tests/workflow.test.ts), [threshold test](../mobile/tests/repair.test.ts) |
| Review | Identified a missing database view, applied the existing migration and separated location acquisition errors from report loading failures. | [Migration](../web/supabase/migrations/002_integrity.sql), [error tests](../mobile/tests/nearby.test.ts) |
| Document | Wrote a credential-free practice walkthrough, documented the API and recorded release checks and device limitations. | [Setup](../README.md), [API](API.md), [release checks](RELEASE-CHECKS.md) |
| Ship | Used separate Cloudflare Workers for the Expo website and API. Verified the sign-in form and unauthenticated API response. | [Website](https://civictrace.rohitaggarwal376.workers.dev/), [health](https://civictrace-api.rohitaggarwal376.workers.dev/health), [configuration](../web/wrangler.site.jsonc) |
| Automate | Configured five-minute reminder processing and a read-only GitHub Actions workflow for validation on pushes and pull requests. | [Schedule](../web/wrangler.jsonc), [CI](../.github/workflows/check.yml). [Hosted check on d3aa166](https://github.com/iamrohitagg/civictrace/actions/runs/51523241034) passed. |

## One debugging session

The website displayed a generic request error after the user selected Use my location. Codex ran read-only dashboard queries with a random user ID. PostgreSQL returned 42P01 for civic.visible_issues. The base table existed and had zero rows. Migration 002 was applied in a transaction with both dashboard checks before commit. Fresh read-only checks with and without test coordinates succeeded. The website now distinguishes denied location access, unavailable location, timeout, connectivity and a server failure. The original user's signed-in browser session remains unverified.

## Review in two minutes

1. Open the updated build and choose **Try a repair review without signing in**. Select Verify, Dispute, Dispute. The split stays open, then the second matching dispute changes the outcome.
2. Start over and verify twice. Community verification appears without implying official closure. The exercise saves nothing. It simulates different neighbours and does not test identity enforcement.
3. Run `npm run check` after the installs in the README. Inspect the workflow test for rejection of self-votes and repeated votes. External identity, storage and push providers are simulated.
4. Run `npm run cf:check --prefix web` and `npm run export:web --prefix mobile`. The expanded local review passed 10 mobile and 4 backend tests, type checks, lint, bundling and web export. Expo warned about Leaflet CSS image URLs. Verify map icons on target browsers.

## Review and iteration record

- **Design review.** The first public build opened with a login form. The new landing page shows a fictional footpath comparison, a four-step case timeline and an account-free practice review. The generated images are labelled on screen. They are bundled as teaching material and never added to the case database.
- **Browser review.** Codex tried a split vote, disputed the repair, reset the exercise and verified it with two matching votes. A viewport check exposed an image rendered at its intrinsic height of 1024 pixels on a 375-pixel-wide screen. The revised layout sizes the container by aspect ratio.
- **Automation.** The workflow uses isolated SQL fixtures and no live project credentials. [Review CI runs](https://github.com/iamrohitagg/civictrace/actions). The [illustrated video](civictrace-walkthrough.mp4) explains the decision rule. It is not a recording of residents using the app.
- **Dependency review.** Production dependency audits found zero backend findings and 13 mobile findings (7 moderate, 6 high). A targeted update reduced both production audit counts to zero. See the [compatibility work](RELEASE-CHECKS.md).
- **Field validation.** Use the [resident trial protocol](PILOT.md) to test whether participants understand a split vote and distinguish verification from official closure.

## Published build

- [Backend, mobile and environment changes](https://github.com/iamrohitagg/civictrace/commit/f12bab6), [interactive walkthrough](https://github.com/iamrohitagg/civictrace/commit/1fa791e) and [automation](https://github.com/iamrohitagg/civictrace/commit/d3aa166) were published as feature groups on December 24. These commits group existing work and do not recreate earlier development history.
- Cloudflare website version `4b99cfd0-f8ff-4d1c-b04d-5a76b8e27717` served the landing page at 1280 and 375 CSS pixels. The comparison measured 647 × 431 and 335 × 223 respectively. A public practice vote sequence of verify, dispute, dispute produced Disputed. Real reporting opened the sign-in form.
- Android and iOS JavaScript exports succeeded. No physical device results are claimed.

## Resident pilot · awaiting responses

On 24 December 2026 at 06:33 UTC, the private report and a direct aggregate query against Cloudflare D1 both showed **0 volunteer submissions**. Five single-use invitations were active and unused. The number actually sent is unknown, so a response rate cannot be calculated. The hosted form was reachable. A separate technical test was excluded from participant data.

The [guided protocol](PILOT.md) asks whether participants recognise a split vote and distinguish resident agreement from official closure. Task completion, ease ratings and comprehension remain unmeasured. There are no resident quotes, feedback-driven fixes or retest results to report at this checkpoint.

The baseline remains website version `fe85dbfe-393c-4c23-8dbd-d56134ba429a`. Preserve that version for the initial round. When feedback arrives, report counts including people who could not finish, then link each selected issue to the change, regression test and follow-up observation. Publish only de-identified results within the consent provided.

## Reproduce the checks

Follow the [local setup instructions](../README.md#local-development), then run `npm run check` from the repository root. On a working tree based on `d9430bd`, TypeScript and ESLint passed for both packages. All 10 mobile tests and 4 backend tests passed. The backend suite needs permission to listen on localhost.

## Project timeline

The earliest recorded Codex project thread dates to December 1. The [first Git commit](https://github.com/iamrohitagg/civictrace/commit/a7ba0a8) dates to December 20. The [December 24 snapshot](https://github.com/iamrohitagg/civictrace/tree/d9430bd) includes the pilot baseline. These records alone cannot establish the participant’s challenge window or solo authorship.
