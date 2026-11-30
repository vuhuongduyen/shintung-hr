# WEB CAR project instructions

- Whenever a user-facing rule, policy, workflow, timing, automation, permission requirement, scoring rule, or notification behavior is introduced or changed, update the relevant on-site “Quy tắc, quy định & cách hoạt động” / “Quy định & cách hoạt động” content in the same change. This is the user’s standing requirement.
- Write guidance for HR and the relevant users: trigger, timing and timezone, actor, recipient, automatic behavior, manual steps, prerequisites, failures and recovery. Distinguish configured capability from verified operating status; do not promise automatic email delivery when sender connection or background scheduling is incomplete.
- Keep source preparation and cutover status explicit. Do not activate migration, change access grants, send real evaluation mail, or sign employment records as part of documentation/UI testing. Follow the user's current authorization for those operations.
- Preserve the configured sender account and Site audience. The user chose the HR Gmail sender and has not authorized adding the eight missing evaluator viewers.
