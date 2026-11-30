# Monthly report reminders — 2026-11-26

The original goal start day anchors each calendar-month due date. Month +1 is the first due date; nonexistent days clamp to that month's last date, without moving later anchors. Windows open at the previous anchor; reporting month denotes the **due month**, not a calendar-month work log. Deadlines end at 23:59:59 Vietnam time.

Only approved real projects accrue obligations. Deadlines before approval or the effective date are not penalized. Drafts and samples are excluded. Active/submitted/changes continue until a final accept/reject; staged accept does not close the project. Completion freezes deadlines at the final decision date.

The existing linked daily 07:00 Vietnam `hr_daily_check` runs `runGoalReporting`. It records overdue observations under `goal_report_issues` with deterministic project/member/deadline IDs. Late submission stores deadline, server submission day and late days on the report itself. Read-time calculation also surfaces overdue periods if a scheduled run is delayed. Goal results retain late submissions; scoring and salary decisions are unchanged.

Each real office participant with an active account receives one reminder seven calendar days before the deadline. Missed checks catch up only through the deadline, and only while unsubmitted. Queue jobs use `goal_report_mail` + `hr_outbox`, separate from evaluation mail and salary mail. Conditional claim prevents duplicates. Gmail profile must match configured HR sender. An uncertain send is never retried automatically. Invalid pending jobs expire; HR must resolve account/sender problems. No sample or test mail is sent to real recipients during validation.

`lastGoalReportCheck` is persisted and exposed through `hr_migration_status`. Production maintenance readback proves the checker executed, not delivery of a message when no real reminder is due. The configured HR Gmail connection remains a delivery prerequisite. Automated checks must report blocked/uncertain/missingRecipient fields rather than compose ad hoc replacement mail.
