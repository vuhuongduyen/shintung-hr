# Follow-up: HR notifications and delivery receipts

Existing due drafts imported from the source now receive a missing HR notification during the regular due check. The operation preserves assignments, signatures, draft state and contracts. A stable per-case/per-HR key prevents duplicate notices; existing messages of any delivery state are not replayed. All active users with the HR role are considered, rather than a fixed directory identifier.

Visitor-triggered delivery now requires an actual Gmail message ID in the provider result before storing `sent`. An acknowledgement without an ID remains `uncertain` and is not automatically retried.

Verification: 41 HR tests passed, including migrated drafts without notifications, changing HR identity, missing provider receipt, concurrent delivery and the full evaluation/contract flow. Provider responses in these tests are simulated; this is not evidence of real email delivery.

Outstanding operating choices: confirm sender account (currently connected owner Gmail differs from HR Gmail) and approve the exact missing evaluator Site viewers. Retain the source daily trigger until access and sender are resolved. The current 07:00 Site automation only creates drafts; background email dispatch must be configured after the sender is chosen. Source mode remains disabled and sourceStopped remains false during this preparation.

Owner selected HR sender haaiquyen0210@gmail.com and declined granting the eight missing evaluator viewers. Production sends must verify the connected Gmail profile equals HR_MAIL_SENDER_EMAIL before claiming an outbox item. A different or unverifiable Gmail leaves mail queued. Background jobs may be claimed only by the configured HR sender identity, and receipts are tied to that claimant. Sender account connection and access remain outstanding; do not stop the source trigger or activate global cutover.
