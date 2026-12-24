# CivicTrace · Codex evidence pack

[Try CivicTrace](https://civictrace.rohitaggarwal376.workers.dev/) · [Eight lifecycle stages](#work-that-can-be-reproduced) · [Review in two minutes](#review-in-two-minutes) · [Source and tests](https://github.com/iamrohitagg/civictrace)

## Submission summary

CivicTrace helps residents check whether a reported repair fixed the original problem. Neighbours compare photographs and vote. Two independent votes must agree for a community decision. The app records a resident’s complaint reference separately from the community verdict.

Codex helped build the shared Expo interface and backend, test the voting rules with three simulated residents, diagnose a missing database view and deploy the website. The project passed 10 mobile and 4 backend tests. GitHub Actions runs the checks on pushes and pull requests.

**Activity snapshot through 24 December 2026 at 07:21:29 UTC.** This public summary includes aggregate figures and descriptive task labels. It excludes transcripts, tool arguments, raw outputs and private identifiers.

## Project history

The local Codex history contains 6 project chats, 44 turns, 46 user messages, 95 progress updates and 41 final responses. A turn can include several messages. Recorded turn durations total 2:08:15 (hours, minutes, seconds). This excludes idle time between turns and the unfinished turn. It does not measure human effort.

| Chat | Start date (UTC) | Focus | Turns | User / Codex messages | Duration | Tokens |
|---|---|---|---:|---:|---:|---:|
| C01 | 2026-12-01 | Build the mobile app | 3 | 4 / 10 | 0:30:28 | 8,628,369 |
| C02 | 2026-12-02 | Complete backend and mobile workflows | 1 | 1 / 4 | 0:06:05 | 1,034,644 |
| C03 | 2026-12-02 | Review judging criteria and release readiness | 20 | 19 / 51 | 0:42:58 | 26,991,690 |
| C04 | 2026-12-21 | Plan Cloudflare deployment | 1 | 1 / 2 | 0:00:52 | 106,460 |
| C05 | 2026-12-24 | Deploy and verify CivicTrace | 16 | 17 / 59 | 0:44:16 | 27,950,533 |
| C06 | 2026-12-24 | Prepare the challenge submission | 3 | 4 / 10 | 0:03:36 | 1,131,282 |

## Models and reasoning effort

| Model | Effort | Usage records | Input | Cached within input | Output | Total |
|---|---|---:|---:|---:|---:|---:|
| gpt-6.2-astra | medium | 76 | 7,923,735 | 7,821,824 | 44,752 | 7,968,487 |
| gpt-6.2-sol | low | 127 | 10,864,330 | 10,517,021 | 40,580 | 10,904,910 |
| gpt-6.3-astra | low | 426 | 46,850,422 | 46,063,096 | 119,159 | 46,969,581 |

Across 629 usage records, **65,842,978 tokens** comprise 65,638,487 input (64,401,941 cached) and 204,491 output (12,580 reasoning tokens included). Model calls repeatedly process shared context. These totals cannot establish cost or unique text length.

## Recorded capabilities

| Capability | Events |
|---|---:|
| Shell commands | 516 |
| Browser and computer interaction | 29 |
| Web search | 22 |
| Image inspection | 11 |
| Running summary updates | 9 |
| Chat listing | 3 |
| Chat retrieval | 3 |
| Image generation | 3 |
| File change events | 2 |
| Plugin search | 1 |
| GitHub repository lookup | 1 |
| **Total** | **600** |

## Counting method

The snapshot covers six locally indexed CivicTrace chats. Of 44 turns, 40 completed, one failed, two were interrupted and one was still running. It excludes 11 automated review threads, deleted chats, activity on other devices and work after the cutoff.

Message counts come from visible history. Tool events include attempts. A shell command can perform several actions, including edits. Usage records count distinct model responses within each chat. They include tool activity, so individual messages cannot reliably be assigned token totals.

Model labels come from response records for 499 calls and from the associated turn settings for the remaining 130. Effort comes from turn settings. The same chat can use multiple models.

All token totals use response records. For C03 those records sum to 26,991,690 tokens, while the chat counter reports 26,745,060. The reason for the 246,630 difference is unknown. C06 was still active at the cutoff.

**Retrospective assessment.** Initial architecture involved coupled decisions about navigation, authentication and shared contracts. Medium effort is a reasonable fit for that scope. For narrower deployment tasks, a dry run and an observable endpoint gave quick feedback. Low effort alone was insufficient assurance for the live database. Health and authentication checks passed even while the dashboard was broken. The read-only query and post-migration checks below provided stronger evidence. The history does not establish that these trade-offs motivated the original choices.

## From a Codex suggestion to a verified change

The request to resolve outstanding mobile advisories exposed the limits of a single automated check. The deployment chat (C05) recorded low effort. We used package audits for triage, a clean installation to test reproducibility, and native builds for platform behaviour. The choice to add each check came from an observed failure.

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

The website displayed a generic request error after the user selected Use my location. Codex ran read-only dashboard queries with a random user ID. PostgreSQL returned 42P01 for civic.visible_issues. The base table existed and had zero rows. Migration 002 was applied in a transaction with both dashboard checks before commit. Fresh read-only checks with and without test coordinates succeeded. The website now distinguishes denied location access, unavailable location, timeout, connectivity and a server failure. The original signed-in session remains unverified.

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
- The tested Cloudflare build served the landing page at 1280 and 375 CSS pixels. The comparison measured 647 × 431 and 335 × 223 respectively. A public practice vote sequence of verify, dispute, dispute produced Disputed. Real reporting opened the sign-in form.
- Android and iOS JavaScript exports succeeded. No physical device results are claimed.

## Resident pilot · awaiting responses

On 24 December 2026 at 06:33 UTC, the private report and a direct aggregate query against Cloudflare D1 both showed **0 volunteer submissions**. The number actually sent is unknown, so a response rate cannot be calculated. The hosted form was reachable. A separate technical test was excluded from participant data.

The [guided protocol](PILOT.md) asks whether participants recognise a split vote and distinguish resident agreement from official closure. Task completion, ease ratings and comprehension remain unmeasured. There are no resident quotes, feedback-driven fixes or retest results to report at this checkpoint.

Keep the pilot experience consistent during the initial round. When feedback arrives, report counts including people who could not finish, then link each selected issue to the change, regression test and follow-up observation. Publish only de-identified results within the consent provided.

## Reproduce the checks

Follow the [local setup instructions](../README.md#local-development), then run `npm run check` from the repository root. On a working tree based on `d9430bd`, TypeScript and ESLint passed for both packages. All 10 mobile tests and 4 backend tests passed. The backend suite needs permission to listen on localhost.

## Project timeline

The earliest recorded Codex project thread dates to December 1. The [first Git commit](https://github.com/iamrohitagg/civictrace/commit/a7ba0a8) dates to December 20. The [December 24 snapshot](https://github.com/iamrohitagg/civictrace/tree/d9430bd) includes the pilot baseline. These records alone cannot establish the participant’s challenge window or solo authorship.
