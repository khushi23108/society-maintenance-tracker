# System Design Write-up

## Complaint history model

Every status change lives in its own table, `complaint_history`, rather than
just a `status` column with an `updated_at` timestamp on `complaints`. Each
row records the complaint it belongs to, the new status, an optional note,
who made the change (`actor_id`), and when. Complaint creation itself inserts
the first row (`status = 'Open'`), so a complaint's full lifecycle — from
being raised to being resolved — is always reconstructable as an ordered
list, with no separate "was it ever reopened" logic needed later.

This design was chosen over mutating a single row for three reasons. First,
the assignment explicitly asks for a timestamped, attributable history —
that's naturally a one-row-per-event table, not a single mutable field.
Second, it keeps `complaints` itself simple: `status` is always "whatever the
latest history row says", so the current state and the history can never
drift out of sync — an `UPDATE` and an `INSERT` happen in the same request.
Third, it's extensible for free: if the assignment later needed "average
time to resolve" or "how many times did this complaint change hands," that's
a query over `complaint_history`, not a schema change.

The trade-off is an extra join whenever the UI wants "status + full
timeline" together, which is why `GET /api/complaints/:id` and the list
endpoints eagerly attach history in one round trip instead of making the
frontend fetch it separately.

## Overdue detection

A complaint is overdue if its status is not `Resolved` and it was created
more than `OVERDUE_THRESHOLD_DAYS` days ago (default 5, set via `.env`).
This is computed at query time with a SQL expression
(`julianday('now') - julianday(created_at) > threshold`) rather than stored
as a boolean column.

The reasoning: "overdue" is not a fact about a complaint, it's a fact about
the relationship between a complaint and the current time. Storing it as a
column means either a background job to keep it fresh, or a stale flag that
lies the moment enough time passes without a write. Computing it on read
means it's always correct, and — importantly for this brief — changing the
threshold in `.env` re-evaluates every complaint immediately, with no
migration or backfill. The cost is a slightly more complex `SELECT`, which
is negligible at this scale (a society's complaint volume is in the
hundreds, not millions).

Overdue complaints are surfaced by sorting, not filtering: the admin list
endpoint orders by `is_overdue DESC`, then priority, then newest first, so
overdue items are always what an admin sees first without needing a
separate view. A `?overdue=true` filter is also available for a focused
list.

## Photo handling

Photos are optional, single-file-per-complaint, and handled with Multer
writing directly to a local `uploads/` directory rather than being stored as
base64 in the database. Filenames are randomized
(`timestamp-random.ext`) to avoid collisions and to avoid leaking the
original filename. The server validates MIME type (JPEG/PNG/WEBP/GIF only)
and caps size at 5MB before accepting the file, so a bad upload fails fast
with a clear error rather than silently corrupting a row.

Storing the photo out of the database keeps `complaints` rows small and lets
`/uploads` be served directly as static files — no extra serialization step
to view an image. The known limitation, documented in the README, is that
free hosting tiers often have ephemeral disks: an uploaded photo can be lost
on redeploy. For this assignment's scope that's an acceptable, clearly
stated trade-off rather than added complexity (e.g. wiring up a paid
object-storage service) that the brief doesn't ask for.

## Notification flow

Two events trigger email: a complaint's status changing, and a notice being
posted with `is_important = true`. Both go through a single `mailer.js`
utility built on Nodemailer, configured from `.env` SMTP credentials (works
with a free Gmail app password or any SMTP provider).

Email sending is deliberately non-blocking and fail-soft: if SMTP isn't
configured, or a send throws, the utility logs it and returns rather than
throwing — a status update or notice post should never fail *because* an
email couldn't be delivered. The email itself is not the source of truth;
the `complaint_history` row and the `notices` row are written first and
always succeed independently of email delivery. This ordering means a
resident who never receives the email still sees the accurate status the
next time they open the app — the notification is a convenience layer on
top of state that's already durable, not a replacement for it.

(≈740 words)
