# Automatic drafts and HR approval / email

The hosted hr_daily_check tool uses the same due-drafts operation as HR. It creates drafts and default assignments only, even during staged migration. It never issues cases, uses signatures or sends evaluation emails. Since 2026-11-26 the daily operation separately checks salary review reminders and may send only those HR reminders through the verified configured HR Gmail. See salary-reminders.md. Each employee + effective date + end date is the unique case key; repeats leave existing assignments unchanged. Test cases have a separate deterministic namespace. Failed defaults are reported to HR instead of guessing a rater. Latest check is saved server-side.

HR may edit the draft roster. The release dialog shows employee, period, deadlines, groups, names and addresses. Duyệt và gửi mail đánh giá approves the current version of the complete case and roster, creates task notifications and sends the outbox messages in that click. A case revision conflict prevents approving a concurrently edited roster.

During migration, HR explicitly acknowledges that the selected draft moves to web and will not also be released from Apps Script. The approved case records workflowOwner=web; other source cases remain blocked. Global source mode and Apps Script are not silently activated or modified. All downstream writes and queued mail respect this case ownership.

Gmail uses the clicking HR visitor connection and consent. One message per distinct email is queued transactionally with approval. Each message is atomically claimed before invoking Gmail. Failed or unknown writes are not automatically retried. Sending remaining queued messages is a separate explicit HR click and skips sent/uncertain messages. UI reports approval separately from delivery and shows red for incomplete delivery, green only for confirmed success (or explicitly labelled test simulation).

Validation: domain and mail delivery tests; production build. Actual employment approval, signatures and email are not submitted during implementation QA.
