import assert from 'node:assert/strict';
import {transition,responseDue} from '../lib/goals-domain.mjs';
import {reportReviewMail} from '../lib/goal-approval-mail.mjs';
const a={personId:'m',name:'Member'},p={id:'test-dispatch',title:'Test',start:'2027-01-01',due:'2027-12-01',status:'active',reviewerId:'r',ownerId:'m',members:[{userId:'m',employeeId:'e'}],reports:[],events:[],attachments:[]};
let q=transition(p,{action:'report',month:'2027-03',done:'Done',next:'Next'},a,null,'2027-03-05T03:00:00Z');
assert.equal(q.reports[0].reviewSentAt,undefined);
assert.equal(q.reports[0].responseDue,'2027-03-11'); // Saturday counts, Sunday does not.
assert.equal(responseDue('2026-12-31'),'2027-01-08'); // Existing system holiday range.
const id=q.reports[0].id;
assert.throws(()=>transition(q,{action:'send-report-review',reportId:id},{personId:'other'},null),/FORBIDDEN/);
q=transition(q,{action:'send-report-review',reportId:id},a,null,'2027-03-06T01:00:00Z');
assert.equal(q.reports[0].responseDue,'2027-03-11');
assert.throws(()=>transition(q,{action:'send-report-review',reportId:id},a,null),/FORBIDDEN/);
const mail=reportReviewMail(q,id,{id:'r',active:true,email:'r@example.com'},'https://example.com');
assert.equal(mail.recipient,'r@example.com');assert.ok(mail.body.includes('2027-03-11'));
assert.equal(reportReviewMail({...q,sample:true},id,null,''),null);
assert.throws(()=>reportReviewMail(q,id,{id:'r',active:false,email:'r@example.com'},''),/EMAIL_REQUIRED/);
console.log('PASS report save/send separation, permissions, deduplication, working days, mail routing; no email sent');
