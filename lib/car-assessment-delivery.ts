import {carStageJobs} from './car-stage-mail.mjs';
import {isAdditionalCarHrSender,directorApprovalNotices,hrReviewNotices,handoffMailStillDue,participantInvitations} from './car-assessment-mail.mjs';
import {env} from 'cloudflare:workers';
import {connectorsForRequest} from './connectors';
import {notificationPayload,providerProfileEmail,deliverQueued} from './hr-mail-delivery.mjs';
import {reviewMailPayload} from './review-workflow.mjs';

export async function deliverCarAssessmentMail(onlyKeys?:string[],delegateActor?:string){
 const e=env as any,db=e.DB;
 if(onlyKeys&&!onlyKeys.length)return {checked:0,sent:0};
 const restrict=onlyKeys?' AND id IN ('+onlyKeys.map(()=>'?').join(',')+')':'';
 const query="SELECT * FROM hr_outbox WHERE (case_id LIKE 'car-stage:%' OR case_id LIKE 'car-review:%' OR case_id LIKE 'car-assessment:%' OR case_id LIKE 'car-assessment-step:%' OR case_id LIKE 'car-branch:%' OR case_id LIKE 'car-sign:%' OR case_id LIKE 'car-hr-review:%' OR case_id LIKE 'car-director:%') AND status='queued'"+restrict+" ORDER BY created_at,id LIMIT 30";
 const rows=(await db.prepare(query).bind(...(onlyKeys||[])).all()).results;
 if(!rows.length)return {checked:0,sent:0};
 const sender=String(e.HR_MAIL_SENDER_EMAIL||'').trim().toLowerCase(),id='connector_2128aebfecb84f64a069897515042a44';
 const mailer=connectorsForRequest(),context:any=await mailer.getContext();
 const gmail=context.connectors?.find((c:any)=>c.connectorId===id&&c.policy==='enabled');
 const action=(suffix:string)=>gmail?.tools?.find((t:any)=>t.actionName.endsWith(suffix))?.actionName||suffix;
 const delegated=delegateActor&&delegateActor===String(e.CAR_SIGN_DELEGATE_EMAIL||'').trim().toLowerCase();
 if(!sender||context.connectors?.some((c:any)=>c.connectorId===id&&c.policy==='disabled'))return {checked:rows.length,sent:0,blocked:true};
 const profile=providerProfileEmail(await mailer.invoke(id,action('get_profile'),{}));
 const hrSender=!!profile&&profile===delegateActor&&isAdditionalCarHrSender(profile,e.CAR_HR_REVIEW_SENDERS);
 if(profile!==sender&&!hrSender&&(!delegated||profile!==delegateActor))return {checked:rows.length,sent:0,blocked:true};
 let sent=0;const reviewPayloads=new Map();
 await deliverQueued(rows,{
  claim:async(key:string)=>{
   const row=rows.find((r:any)=>r.id===key),carId=row.case_id.split(':')[1];
   const workspace=await db.prepare("SELECT payload,revision FROM hr_records WHERE dataset='car_workspace' AND id='main'").first();
   const data=workspace&&JSON.parse(workspace.payload),car=data?.cars.find((c:any)=>String(c.id)===carId);
   const review=row.case_id.startsWith('car-review:'),stage=row.case_id.startsWith('car-stage:');
   const signing=row.case_id.startsWith('car-sign:');
   const hrReview=row.case_id.startsWith('car-hr-review:');
   const director=row.case_id.startsWith('car-director:');
   if(profile!==sender&&!(signing&&delegated)&&!((hrReview||director)&&hrSender))return false;
   const directory=(stage||review||signing||hrReview||director)?(await db.prepare("SELECT payload FROM hr_records WHERE dataset='reviewers'").all()).results.map((r:any)=>JSON.parse(r.payload)):[];
   const payload=review&&data?reviewMailPayload(row,data,directory,new URL(row.body.trim().split('\n').at(-1)).origin):null;
   if(payload)reviewPayloads.set(key,payload);
   const due=stage?carStageJobs(car,directory,'').some(j=>j.id===row.id&&j.recipient===row.recipient):review?!!payload:(signing||hrReview||director)?(signing?participantInvitations:director?directorApprovalNotices:hrReviewNotices)(car,directory,'').some(j=>j.id===row.id&&j.recipient===row.recipient):handoffMailStillDue(row,car);
   if(!due){
    await db.prepare("UPDATE hr_outbox SET status='skipped' WHERE id=? AND status='queued'").bind(key).run();return false;
   }
   const nonce=crypto.randomUUID(),at=new Date().toISOString();
   const claim=await db.batch([
    db.prepare("INSERT OR IGNORE INTO hr_records(dataset,id,payload,revision,updated_at,mutation) SELECT 'car_mail_sender',?,?,1,?,? WHERE EXISTS(SELECT 1 FROM hr_outbox WHERE id=? AND status='queued') AND EXISTS(SELECT 1 FROM hr_records WHERE dataset='car_workspace' AND id='main' AND revision=?)").bind(key,JSON.stringify({senderEmail:profile}),at,nonce,key,workspace.revision),
    db.prepare("UPDATE hr_outbox SET status='sending' WHERE id=? AND status='queued' AND EXISTS(SELECT 1 FROM hr_records WHERE dataset='car_mail_sender' AND id=? AND mutation=?)").bind(key,key,nonce)
   ]);
   return claim[1].meta.changes===1;
  },
  invoke:(row:any)=>mailer.invoke(id,action('send_email'),{to:row.recipient,subject:row.subject,payload:reviewPayloads.get(row.id)||notificationPayload(row)}),
  settle:async(key:string,status:string,_result:any,receipt:string|null)=>{
   await db.prepare("UPDATE hr_outbox SET status=?,provider_id=?,sent_at=?,error=? WHERE id=? AND status='sending'").bind(status,receipt,receipt?new Date().toISOString():null,receipt?null:'Chưa có xác nhận từ Gmail',key).run();
   if(receipt)sent++;
  }
 });
 return {checked:rows.length,sent};
}
