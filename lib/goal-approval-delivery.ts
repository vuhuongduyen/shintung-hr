import {env} from 'cloudflare:workers';
import {connectorsForRequest} from './connectors';
import {notificationPayload,providerProfileEmail,providerMessageId} from './hr-mail-delivery.mjs';
import {hasDirectoryRole} from './user-directory.mjs';
const GMAIL='connector_2128aebfecb84f64a069897515042a44';
export async function deliverGoalApprovalMail(onlyId?:string){
 const e=env as any,db=e.DB;
 const rows:any[]=(await db.prepare("SELECT * FROM hr_outbox WHERE status='queued' AND case_id LIKE 'goal-approval:%'"+(onlyId?' AND id=?':'')+' ORDER BY created_at LIMIT 30').bind(...(onlyId?[onlyId]:[])).all()).results;
 if(!rows.length)return {sent:0,queued:0};
 const sender=String(e.HR_MAIL_SENDER_EMAIL||'').trim().toLowerCase();
 let mailer:any,gmail:any;
 try{mailer=connectorsForRequest();const c:any=await mailer.getContext();gmail=c.status==='success'?c.connectors.find((x:any)=>x.connectorId===GMAIL&&x.policy==='enabled'):null;
 if(!sender||!gmail||providerProfileEmail(await mailer.invoke(GMAIL,gmail.tools?.find((t:any)=>/get_profile$/.test(t.actionName))?.actionName||'get_profile',{}))!==sender)return {sent:0,queued:rows.length,blocked:'HR_SENDER_REQUIRED'};
 }catch{return {sent:0,queued:rows.length,blocked:'HR_SENDER_REQUIRED'};}
 let sent=0;
 for(const row of rows){
 const raw=await db.prepare("SELECT payload FROM hr_records WHERE dataset='goal_projects' AND id=?").bind(row.case_id.slice('goal-approval:'.length)).first();const p=raw?JSON.parse(raw.payload):null;
 const reportMail=row.id.startsWith('goal-report-review:'),report=reportMail?p?.reports?.find((r:any)=>r.reviewMailId===row.id):null;
 const who=p?await db.prepare("SELECT payload FROM hr_records WHERE dataset='reviewers' AND id=?").bind(reportMail?p.reviewerId:p.approverId).first():null;const person=who?JSON.parse(who.payload):null;
 const result=row.id===p?.resultApprovalMailId;
 if(!p||p.sample||p.testMode||(reportMail?!report?.reviewSentAt:result?p.status!=='result-pending':p.approvedAt||['draft','returned'].includes(p.status)||p.approvalMailId!==row.id)||!person?.active||(!reportMail&&!hasDirectoryRole(person,'director',e.HR_OWNER_EMAIL))||person.email?.trim().toLowerCase()!==row.recipient){await db.prepare("UPDATE hr_outbox SET status='skipped',error='Recipient or registration changed' WHERE id=? AND status='queued'").bind(row.id).run();continue;}
 if((await db.prepare("UPDATE hr_outbox SET status='sending' WHERE id=? AND status='queued'").bind(row.id).run()).meta.changes!==1)continue;
 let receipt=null;try{receipt=providerMessageId(await mailer.invoke(GMAIL,gmail.tools?.find((t:any)=>/send_email$/.test(t.actionName))?.actionName||'send_email',{to:row.recipient,subject:row.subject,payload:notificationPayload(row)}));}catch{}
 await db.prepare("UPDATE hr_outbox SET status=?,sent_at=?,provider_id=?,error=? WHERE id=? AND status='sending'").bind(receipt?'sent':'uncertain',receipt?new Date().toISOString():null,receipt,receipt?null:'No provider receipt; verify before retry',row.id).run();if(receipt)sent++;
 }
 return {sent,checked:rows.length};
}
