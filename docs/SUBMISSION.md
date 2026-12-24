# CivicTrace · From a complaint to a verified repair

[Try the website](https://civictrace.rohitaggarwal376.workers.dev/) · [Public source](https://github.com/iamrohitagg/civictrace) · [Codex evidence pack](CODEX-EVIDENCE.md) · [30-second illustrated video](civictrace-walkthrough.mp4) · [Passing checks](https://github.com/iamrohitagg/civictrace/actions/runs/51524603853)

## Project summary

A resident gets a complaint number for a broken footpath. How can the next person walking past tell whether it was actually fixed? CivicTrace connects the original photograph, contributions from neighbours, a citizen-entered complaint reference and a later repair review in one case. Residents prepare letters in English or Hindi and submit them directly to the authority. Two independent residents must agree on a repair decision. A disputed repair can be reopened.

## Try it in 30 seconds

Choose **Try a repair review** on the website. Compare the two illustrations. Verify once and dispute once. The decision stays open. Dispute again to contest the repair. Start over and verify twice to see the alternative outcome. The example is fictional and creates no real complaint.

## How Codex contributed

Codex helped implement the shared web and mobile interface, validate the API contracts, exercise the three-citizen workflow with an isolated database, and deploy the project. When a location request failed, testing with and without coordinates isolated a missing database view. Applying the migration and checking both queries resolved the backend failure. We added separate messages for location and service errors and automated the build checks on GitHub.

[Release verification and known limitations](RELEASE-CHECKS.md)

## Scope

The public practice screen simulates residents. The authenticated backend enforces the vote rules. Community verification is distinct from official closure. No real-world adoption numbers, agency integrations or physical-device certifications are claimed.
