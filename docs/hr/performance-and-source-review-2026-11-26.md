# HR loading and migration follow-up — 26 November 2026

Source rechecked through the existing Google Sheet and its bound Apps Script editor. The last `HR_quet_`, `HR42_schedule_`, `HR27_queue_`, `HR27_notify_` and `HR_kiemTraHangNgay` implementations were inspected without edits or execution. Source daily trigger remains installed (one trigger, observed last run 25 November 08:24:49, reported errors 0%). It is retained while Site access and HR sender connection are incomplete.

Before this change, UI opened HR by clearing the content, awaiting session, then overview. The fixture audit counted 20 SQL operations (18 reads and 2 actor-registration writes). Observed browser click-to-heading times were approximately 5.65 seconds on first list entry and 4.61 seconds on re-entry, including browser automation overhead.

The new authenticated bootstrap reads only the application datasets and the current actor's signature in one query, then validates actor binding in a second query. Existing bindings no longer perform a redundant insert. A first-time account binding adds one insert. The bootstrap retains the existing role-filtered case projection and never returns other users' signature profiles, the source archive, or personnel lists to evaluators.

HR keeps a snapshot only in page memory for the same authenticated account. Menu navigation renders it immediately; after 15 seconds it refreshes in the background. Explicit refresh and successful mutations refresh data, and mutations invalidate earlier in-flight loads. Identity changes and 401/403 clear the snapshot; late replies cannot restore an older account's data. Transient network errors retain the last view with a visible warning. Open edit dialogs are not replaced by background rendering. No personnel data is written to localStorage or sessionStorage.

The email history now has a read-only Gmail readiness check for HR/admin: configured sender, observed connected sender, mismatch/not-connected/error states and source cutover state. It does not claim or send emails. This is separate from live send verification. Sender remains the configured HR account; no evaluator access grants or migration activation are changed.

Operational guidance and Traditional Chinese dynamic count/loading/readiness labels were updated with this change. Verify the deployed UI and timings; passing isolated tests is not evidence that real HR email was sent or that every reviewer signed in.

Hosted UI check on v108: first HR list entry 1.68 seconds; switching to employees 1.63 seconds and returning to the list 2.50 seconds including browser-control overhead, with zero full-page loading placeholders on menu return. The readiness control was read-only; it initially reported an unverified profile. Nested provider response envelopes are now normalized before reading profile email or a send receipt, while nested provider errors remain unsuccessful. No send attempt was performed.
