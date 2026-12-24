# CivicTrace API

The executable contract lives in [shared/index.ts](../shared/index.ts). Supply the Supabase access token as a Bearer token. Request and response bodies use JSON. Errors return a message and an HTTP status. Missing authentication returns 401, invalid fields 400 and conflicting updates 409. Draft, matching and repair endpoints have a shared allowance of 40 requests per citizen per UTC database hour.

| Method and path | Request | Result |
|---|---|---|
| GET /api/home | Optional lat and lon | Record counts, five recent open and verified cases, latest events. Coordinates restrict community records to 5 km |
| GET /api/issues | cursor, q, category, status, severity, bounds or scope | Up to 40 summaries and nextCursor. Bounds are west,south,east,north. Scopes are reported, contributed and subscribed |
| GET /api/issues/:id | — | Summary, dated evidence, timeline, latest review, complaint history and viewer permissions |
| POST /api/issues/draft | capture | Editable draft based on notes and optional category. Severity defaults to Moderate |
| POST /api/issues/find-duplicates | capture and assessment | Five nearest open same-category matches with distance in metres, history and explanation. Maximum radius 750 m |
| POST /api/issues | report including requestId | Issue ID. Repeating a creation key for the same citizen returns the original ID |
| POST /api/issues/:id/evidence | photos | Issue ID after attaching supporting evidence |
| POST /api/issues/:id/confirm | {} | Issue ID. One confirmation per account |
| POST /api/issues/:id/subscribe | enabled boolean | Issue ID |
| POST /api/issues/:id/flag | reason | Issue ID |
| POST /api/issues/:id/complaints | language en or hi | Prepared complaint ID |
| POST /api/issues/:id/escalate | language en or hi | Escalation draft ID |
| POST /api/issues/:id/complaints/:complaintId/submit | reference and optional ack | Issue ID. Records a citizen’s submission to an external authority |
| POST /api/issues/:id/verify-resolution | photos | Issue ID. Fetch detail for the pending citizen review |
| POST /api/issues/:id/resolution-vote | reviewId and decision verify, dispute or reopen | Case ID after recording an independent vote |
| GET /api/notifications | — | Latest 60 notifications for this citizen |
| POST /api/devices/register | token and enabled | ok boolean |
| POST /api/jobs/notifications | Scheduler bearer secret | Number of push tickets accepted |

A capture includes one to five timestamped photo references, location with GPS accuracy and address, and optional notes represented by an empty string when omitted. Upload compressed JPEGs to the private civic-evidence bucket at user-uuid/file-uuid.jpg. Acknowledgement JPEGs and PDFs use the civic-acknowledgements bucket. The server verifies ownership and object metadata. Read URLs expire after one hour. Only the complaint owner receives its acknowledgement URL.

Report creation, evidence attachment, timeline updates and notification fan-out use transactions. Citizens compare original and updated photographs. The resolution vote checks the latest review inside a row lock to prevent a stale vote from verifying a newer claim.

## Evidence and integrity rules

Photos accept `source` (camera or gallery), `capturedAt` (UTC ISO string) and `gps` (latitude, longitude and optional nullable accuracy in metres). These optional fields also appear on case evidence. The required `timestamp` falls back to the time added when capture time is unknown. Future values in either time field are rejected. Older records may omit all provenance. Metadata is client supplied and unverified. Case viewers can see photo coordinates. The first available photo GPS sets the report location, with a current fix as fallback. EXIF times without an offset use the device time zone.

Proposals are accepted for Reported, Community confirmed, Complaint prepared, Submitted and Reopened cases. Detail includes `votes` with numeric `verify`, `dispute`, `reopen`, `required` and the viewer's decision `mine` or null. Each citizen except the proposer has one replaceable vote per review and status. Two matching votes trigger a change. Verify applies to eligible reported resolutions, dispute to reported or verified resolutions, and reopen to disputed or verified cases.

Hourly limits per citizen are 40 issue creations, 40 evidence requests, 10 complaint drafts, 5 escalation drafts and 15 flags. Exceeding a limit returns HTTP 429. Drafts do not notify subscribers. Escalation requires the caller's submitted reference on a case that is not community verified.

Admin-only `GET /api/admin/flags` returns an array of objects with `id`, `title`, `moderation` (visible or hidden) and `reasons` (strings). Admin-only `POST /api/admin/flags/:id` accepts `action` (restore or remove) and returns `{id}`. See [moderation setup](../web/README.md#moderation).
