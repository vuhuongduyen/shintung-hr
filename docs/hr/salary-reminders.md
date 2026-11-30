# Salary-review HR reminders

New employees need only hire date: the first planned promotion is day 1 of the same month two years later, for every valid hire day. Preserve the eight confirmed 2027-01-01 anchors and explicit HR overrides; subsequent cycles retain the planned two-year cadence. Contract renewal is independent.

The existing linked 07:00 Vietnam daily task invokes hr_daily_check. This operation separately processes salary reminders before the unchanged draft-only contract evaluation check. Only salary reminders may send automatically; evaluation mail remains governed by its existing approval/cutover rules. Failures in salary processing do not prevent draft creation.

Two stages per employee/planned review/active HR recipient: one calendar month before promotion, then seven calendar days before promotion. Score cutoff remains day 15 of the preceding month. A delayed daily run catches up only the currently valid stage (first until second; second until promotion); it does not send both stages together or send expired stages. Departed staff and simulation records are excluded.

Persistent salary_mail records plus hr_outbox use a SHA-256 identity of employee, planned promotion date, stage and recipient. Insert-if-absent and conditional queued→sending transitions prevent normal and concurrent replay. Changed dates/recipients invalidate old pending messages. Only Gmail provider message IDs produce sent status. Errors after claim are uncertain and never automatically retried. A crash after claim leaves sending, also never replayed automatically. HR must inspect actual sent mail before any further intervention.

The configured HR_MAIL_SENDER_EMAIL is preserved. Verify the connected Gmail profile before claiming any messages; missing or wrong connections retain queued messages and record a blocker. A saved schedule is not proof of real delivery. settings/lastSalaryCheck stores check time, counts and blocker, exposed through hr_migration_status. The existing HR mail history exposes queued/sent/uncertain messages. Scheduled runs must report blockers without disclosing personnel details.

Verification: pure-domain tests cover calendar boundaries, date changes, duplicates, concurrent claims, missing sender and uncertain receipts. API integration uses simulated Gmail; it does not prove actual delivery. No test emails sent to real staff.
