# One employee directory for Admin and HR contract evaluations

HR entry point: QUẢN TRỊ → Danh sách nhân viên. Removed the duplicate Nhân viên submenu from employee evaluation; former links and edit handlers route to the shared directory. Existing employee IDs, contract data, salary cycle dates and shared leave remain authoritative, with no production data rewrite in this change.

| Required data | Shared directory handling |
| --- | --- |
| ID, name, hire date | Existing required fields |
| Office/production block, department, position, active status | Existing fields; evaluation includes both blocks, while Goals keeps its office restriction |
| Current contract type | Existing field; missing contract is visibly flagged and cannot create a valid period |
| Duration, conditional renewal months | Existing fields; number inputs now allow fractional trial duration such as 2.5 months |
| Actual effective and end dates | Existing fields, now checked against hire date and chronological order |
| Current contract iteration | Added optional field; blank retains type-based calculation; 0 is trial, positive numbers identify fixed-term iteration |
| Evaluation begin, submit deadline, HR deadline, period end | Read-only preview calculated by the same HR employeePlan from saved master data and rules |

The due-draft scheduler, release/response/HR/CEO validation and final contract-period check all read the same merged shared directory instead of mixing it with raw legacy employee rows. The existing 07:00 job, default assignment rules, draft approval, signed-case snapshots, revision guards and email gates remain in place. Changed-contract drafts are superseded with history as before; issued cases are not rewritten. Missing contract fields require HR correction in Admin.

Validation includes fractional trial and date-order saves, preservation of salary/leave data, canonical and legacy directory precedence, and a real in-memory API chain from shared-directory due creation through HR/CEO approval to actual-contract confirmation with period deduplication. No production contracts, signatures, sender connections, source cutover or emails are changed during QA.
