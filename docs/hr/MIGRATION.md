# Employee evaluation migration

The native employee evaluation module is part of the existing Human Resources Site, beside CAR and Objectives. It uses authenticated Site identity and shared D1 records, with private immutable signature images in R2. CAR remains at the same origin and retains its existing browser-local demo state.

## Source and import

Import the owner-provided spreadsheet through the owner-only import flow. The importer validates the source ID, unique employees/reviewer emails, all four scoring groups, six-position department defaults and assignment parent IDs. Empty checkbox rows are excluded. Raw source tables are retained in an HR-only archive; source authentication tokens, OTP sessions and signature profiles are not imported. Existing source drafts retain their IDs and periods. Import is single-use, transactional and refuses replacement.

Source dates are verified against the native date calculation outside the repository; never commit personnel fixtures. Every new evaluation freezes employee information, criteria, rules and deadlines. Later rule changes affect future cases only.

## Workflow

HR enters employees and reviewers, configures department assignments and creates/reviews drafts. HR signs release; assigned accounts draft, decline where allowed, or sign scores. At least one peer must remain. All four groups and all remaining assignments must be complete before HR signs the weighted summary. Only the configured CEO can sign or return that summary. HR then confirms an actually signed employment contract; the evaluation itself never automatically changes a contract.

Returns preserve prior signatures in history, invalidate current targeted signatures and require the appropriate new signature. Signing uses the authenticated actor's registered signature, not the CAR identity selector. Test cases are marked, never send operational email and never update real employee contracts.

All writes use same-origin POST, server role checks, optimistic revisions and audit history. Case transitions and their outbox messages commit in one D1 batch. Outbox delivery claims each message once; an uncertain provider result never triggers automatic retry. Visitor-triggered HR mail uses the visitor Gmail consent. Background messages use the owner-authorized native notification sender, with a claimed job and a provider receipt; a build does not prove real delivery.

## Cutover

1. Publish and import in prepared mode. Verify personnel counts, dates, assignments, own-account access and test flow.
2. Review the exact Site account allowlist. Invite missing reviewers only with explicit action-time approval. Authentication does not grant access to other reviewers' evaluation responses.
3. Verify native signatures using each signer's own account. Never reuse someone else's signature.
4. Stop the source Apps Script daily create/send trigger, retaining source data and deployments for reference.
5. Owner activates native operations through the web after confirming source scheduling is stopped and access has been checked.
6. Connect the Site's generated plugin. Keep the linked daily `hr_daily_check` at 07:00 Asia/Bangkok. It creates due drafts and queues once-per-case HR notices. Background transport uses `hr_claim_notifications` and `hr_notification_receipt`; source-origin due notices stay queued until source scheduling is confirmed stopped, preventing duplicate HR reminders during cutover. Test cases never send mail.
7. HR releases individual or selected drafts in one confirmation. HR summary signing sends the CEO notification in that click. Other workflow notifications are dispatched automatically by the owner-authorized background sender. Gmail consent is still required and uncertain sends are not automatically replayed.

The source trigger must remain active until steps 1–3 pass. Do not claim unattended email delivery or completion of cutover while those checks remain outstanding.

## Verification

- `node --test docs/hr/test-domain.mjs`: cutoff, leap/month-end dates, 6 vs 36 month contract classification, fractional trial duration, four-group requirements, ownership, signatures, score validation, peer declines, threshold without reweighting, targeted returns, CEO return/re-sign and immutable snapshots.
- `node docs/test-*.cjs` individually: existing CAR regressions.
- Build with the Sites build helper. No personnel data or `.dev.vars` in the deployment.

## Shared navigation and account profile

Employee evaluation now uses **Danh sách đánh giá**, with server-filtered work and case flow projections. There is no separate My Work menu. The shared header bell receives only work for the authenticated actor; its links reload authorized case data before opening a specific assignment or HR/CEO case. Notifications disappear when the current assignment is submitted or the case moves forward, and returned assignments receive a version-specific new task key. The case list has an actor-work filter and a clickable forward/return flow with current signatures only.

`/api/account/profile`, `/api/account/file` and `/api/account/signature` provide the user's shared profile and signature. HR and the shared profile use the same Site-user-keyed signature record. Saving a new signature keeps immutable prior image keys; assignment/summary signatures continue to reference the image used at signing time. Account APIs never accept a caller-supplied actor ID. Profile/file reads are private/no-store and signature writes require same-origin requests. Role and reviewer assignment authorization remain on HR routes.

CAR is still browser-local simulated workflow. The common bell may show CAR demo work only for a unique directory email matching the authenticated account, explicitly labelled as simulated. Selecting that work sets the corresponding demo actor for the existing CAR action. It never grants HR permissions or authenticates a simulated CAR signature. CAR has no separate signature upload; the shared account entry point is visible in every menu. Do not claim CAR signatures or shared records are fully migrated to the native HR backend.

## Unified users and roles

Quản trị → Người dùng is the single editable directory for both CAR and employee evaluation. The existing reviewer record IDs and assignments are retained; `users` is the public API alias for that canonical directory. There is no separate reviewer-management tab. Evaluation pickers select active users carrying the evaluator role. One user may carry several roles, displayed in a collapsed disclosure in the table and editor.

Existing records without explicit roles retain their previous evaluator, HR and CEO capabilities. New writes persist an explicit role list; changing the descriptive job title no longer changes authorization. Only an owner/admin may alter protected admin/HR/CEO roles or privileged identities. Owner bootstrap remains tied to the configured owner email, and the last HR/CEO cannot be removed. Site access grants remain separate and are not changed by directory saves.

CAR receives a session-only contact and role projection for selection, preserving matching legacy IDs by email. Historical demo actors remain available for existing records. Canonical directory rows are excluded from the CAR localStorage serialization, and old signed records are not rewritten when roles change.
