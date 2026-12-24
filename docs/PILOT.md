# CivicTrace resident trial

Recruit three to five volunteers who consent to a short usability test. Let each participant stop at any time. Avoid collecting names, addresses, account credentials or photographs. Use the public practice screen for the first exercise. Use a separate staging project for report creation. Never send a test complaint to an authority.

1. Ask what happened the last time the participant tried to get a repair completed. Record a short anonymous paraphrase with permission.
2. Ask them to compare the slab images and make one verification and one dispute. Before the next vote, ask whether they think the repair has been verified. Record their answer without prompting.
3. Ask them to finish the review and explain what the result means. Check whether they confuse resident agreement with municipal closure.
4. On staging only, time how long they take to find an existing issue and prepare a complaint. Stop before external submission.
5. Ask what they would change first. Link the most common blocker to a change and repeat the exercise.

| Participant code | Task | Completed unaided | Time | Misunderstanding or blocker | Retest |
|---|---|---|---|---|---|

No observations have been collected. Report denominators, incomplete attempts and limitations alongside any results.

## Guided web pilot

For this round use the invitation-only feedback form. The four-minute activity covers the fictional repair review only. The live form does not collect timings or test real complaint filing. Use the longer protocol above as a separate follow-up if appropriate.

1. Invite three to five adults individually. Send only one message per person from the private invitation folder. Keep a count of links actually sent, including nonresponses. Keep any contact list outside the repository.
2. Do not tell people how votes are counted or coach them through answers. If a person cannot finish, ask them to select the appropriate failure option. One submission per invitation limits duplicates but cannot establish identity.
3. In the web directory run `npm run pilot:report` with the authorised Cloudflare account. The command reads only participant records P1–P5. It writes a summary and private text comments in the ignored .pilot-private directory. Refresh it each time you need current results.
4. Check the summary against the returned comments, including negative answers. Report submitted and invited counts separately. Do not turn an absent response into a success or failure. Group similar comments manually. Count each volunteer once per theme. Use exact quotes only with explicit permission and omit anything identifying. Do not publish small demographic breakdowns, raw answers, timestamps or invitation URLs.
5. Choose a recurring problem or a serious blocker. Save a redacted baseline, open a GitHub issue with expected and observed behaviour, add a regression test and link the fix commit and passing CI. Repeat the same task with fresh invitations in a separate round. Keep the original results and report both rounds, including repeat participation and possible learning effects.
6. Copy only the reviewed aggregate results and permitted observations into the competition evidence pack. Keep the private originals available for verification during the consent period. Delete local comments and any contact mapping when no longer needed, within 90 days of invitation creation. Server records expire automatically.

### Evidence template

> Between [dates], [n] of [invited] invited volunteers responded to a guided fictional case on [tested version]. [a]/[n] finished with only the written instructions. [b]/[n] recognised the split decision, and [c]/[n] distinguished resident agreement from official closure. [d]/[n] mentioned [theme]. We changed [specific behaviour] in [commit], verified by [test and CI link]. [Retest result, or “Resident retest pending.”] This was a small convenience sample with self-reported outcomes.

For Codex evidence, record the actual model and effort shown for the improvement task, the anonymised prompt, proposed change, decision, diff and test output. Never paste private comments or live invitations into public issues or transcripts.
