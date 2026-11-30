# HR list simplification and permission-aware evaluation actions

The list keeps Refresh. Automated draft creation controls and the large status card are removed. HR checks assignments with Phân công, selects drafts, and uses the shared bulk approval button. Per-row approval is removed.

No additional evaluator menu is created. In Danh sách đánh giá, Phiếu đánh giá appears in the action column only for the signed-in evaluator assigned to a released dossier. Each own assignment has its own button when there are multiple groups. Submitted forms open read-only; issued pending or returned forms use the existing editable score and signature form. Opening refreshes the authenticated snapshot; backend permission and version checks remain unchanged. Draft and superseded records do not expose evaluator buttons.

The on-site workflow instructions and Traditional Chinese translations reflect this route. No schedule, access, source cutover, real email or signatures are changed during verification.

Refresh now shares the search/filter row. An owner-only action in the workflow guide creates one idempotent UI sample for the existing synthetic TESTVIDEO001 employee, assigned only to the requesting owner. It starts in simulated issued state without HR signature, mail/outbox calls or real contract updates; it is visibly marked MINH HỌA GIAO DIỆN. It does not modify the existing employee or real dossiers.

Evaluator-only users receive a server allowlist projection of their own assignments and employee identity/period fields, own criteria and scoring weights. They cannot receive full workflow, aggregate results, source data, HR/CEO decisions, other assignments or signature files. Admin alone does not confer HR dossier access. HR, CEO and owner keep full dossier visibility. Evaluator navigation contains only Danh sách đánh giá; direct links and notifications open own forms with the list underneath. Closing via X or Escape returns to the list preserving search/filter state. A row with own assessment buttons does not add redundant Mở xử lý.
