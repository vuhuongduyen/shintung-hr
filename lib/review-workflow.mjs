import * as C from './car-shared-domain.mjs';
import {hasDirectoryRole,sampleAddress} from './user-directory.mjs';
import {reviewWorkflowEmail} from './review-email-core.mjs';

export const liveReview=r=>!!r&&!r.sourceKey&&!r.sample&&!r.testMode;
const members=r=>(r.resultSigners||[]).filter(s=>s.role==='Người tham gia');
const signed=(r,s)=>(r.resultSignatures||[]).some(x=>x.role===s.role&&C.email(x.email)===C.email(s.email)&&x.date&&x.accountId);
const hr=r=>r.resultSigners?.find(s=>s.role==='Người lập');
export const authenticatedReview=r=>liveReview(r)&&r.deliveryMode==='hr'&&hr(r)&&signed(r,hr(r));
const full=p=>['admin','hr','leadership','director'].some(role=>hasDirectoryRole(p,role));
const eligible=p=>p?.active&&['hr','leadership','director','supervisor'].some(role=>hasDirectoryRole(p,role))&&!sampleAddress(p.email);
const scheduleKey=r=>JSON.stringify([r.date,r.time,r.location,r.rows?.map(c=>[c.id,c.email]),r.recipients]);

export const reviewScheduleChanged=(prior,next)=>!prior||scheduleKey(prior)!==scheduleKey(next);

export function reviewJobs(r,directory,origin){
 if(!liveReview(r)||r.deliveryMode!=='hr')return [];
 let kind,people;
 if(!r.signingStage&&r.meetingStatus==='scheduled'){
  kind='schedule';people=directory.filter(p=>eligible(p)&&(r.recipients||[]).some(to=>C.email(to)===C.email(p.email)));
 }else if(authenticatedReview(r)){
  if(r.signingStage==='members'){kind='member';people=members(r).filter(s=>!signed(r,s));}
  else if(r.signingStage==='director'&&members(r).length&&members(r).every(s=>signed(r,s))){kind='director';people=(r.resultSigners||[]).filter(s=>s.role==='TỔNG GIÁM ĐỐC'&&!signed(r,s));}
  else if(r.signingStage==='completed'&&r.approvedAt&&(r.resultSigners||[]).some(s=>s.role==='TỔNG GIÁM ĐỐC'&&signed(r,s))){kind='complete';people=[hr(r)];}
 }
 return (people||[]).flatMap(s=>{
  const p=directory.find(p=>eligible(p)&&C.email(p.email)===C.email(s.email));if(!p)return [];
  const person={...p,role:kind==='director'?'TỔNG GIÁM ĐỐC':kind==='complete'?'HR / ĐDLĐ':hasDirectoryRole(p,'director')?'TỔNG GIÁM ĐỐC':full(p)?'HR / Ban lãnh đạo':'Người giám sát CAR'};
  const mail=reviewWorkflowEmail(r,person,kind,origin);
  if(!full(p)&&!(r.rows||[]).some(c=>C.email(c.email)===C.email(p.email)))return [];
  return [{id:'car-review:'+JSON.stringify([r.id,kind,kind==='schedule'?scheduleKey(r):r.circulationId,C.email(p.email)]),caseId:'car-review:'+r.id,recipient:C.email(p.email),subject:mail.subject,body:mail.body}];
 });
}
export function reviewTransitionJobs(old,next,directory,origin){
 return (next.reviews||[]).flatMap(r=>{
  const previous=old?.reviews?.find(p=>p.id===r.id),oldKeys=new Set(reviewJobs(previous,directory,origin).map(j=>j.id));
  return reviewJobs(r,directory,origin).filter(j=>!oldKeys.has(j.id));
 });
}
export function reviewMailPayload(row,data,directory,origin){
 const r=data.reviews.find(r=>String(r.id)===row.case_id.slice('car-review:'.length));
 const job=reviewJobs(r,directory,origin).find(j=>j.id===row.id&&j.recipient===row.recipient);if(!job)return null;
 const [,kind]=JSON.parse(row.id.slice('car-review:'.length));
 const p=directory.find(p=>C.email(p.email)===row.recipient);
 const currentRows=full(p)?r.rows:r.rows.filter(item=>data.cars.some(c=>String(c.id)===String(item.id)&&C.email(c.email)===row.recipient));
 if(!currentRows.length)return null;
 const person={...p,role:kind==='director'?'TỔNG GIÁM ĐỐC':kind==='complete'?'HR / ĐDLĐ':hasDirectoryRole(p,'director')?'TỔNG GIÁM ĐỐC':full(p)?'HR / Ban lãnh đạo':'Người giám sát CAR'};
 return {mime_type:'text/html',charset:'UTF-8',body:{content:reviewWorkflowEmail({...r,rows:currentRows},person,kind,origin).html}};
}
export function guardReviewEdits(old,next,a){
 for(const r of next.reviews){
  const prior=old.reviews.find(p=>p.id===r.id);if(authenticatedReview(prior))C.fail(liveReview(r),'CAR_USE_REVIEW_FORM');if(!liveReview(r))continue;
  if(!prior){C.fail(!r.signingStage&&!r.resultSignatures?.length&&!r.approvedAt,'CAR_USE_REVIEW_FORM');continue;}
  // A shared-workspace patch must never impersonate a member or the director.
  if(prior.signingStage&&prior.deliveryMode==='hr'){
   for(const key of ['resultSigners','resultSignatures','signingStage','approvedAt','resultDraft','rows','circulationId','deliveryMode','resultDocument','resultDocumentHistory','meetingStatus','handedOff','finalizedAt','sourceKey','sample','testMode'])C.fail(C.same(prior[key],r[key]),'CAR_USE_REVIEW_FORM');
  }else if(r.signingStage&&r.deliveryMode==='hr')C.fail(a.roles.includes('hr'),'CAR_FORBIDDEN');
 }
}
export function stampReviewStart(r,a,directory,at){
 C.fail(a.roles.includes('hr')&&r.signingStage==='members','CAR_FORBIDDEN');
 const roster=r.resultSigners||[],h=hr(r),m=members(r),ceo=roster.filter(s=>s.role==='TỔNG GIÁM ĐỐC');
 C.fail(h&&C.email(h.email)===a.email&&m.length&&ceo.length===1,'CAR_REVIEW_ROSTER');
 C.fail(new Set(m.map(s=>C.email(s.email))).size===m.length,'CAR_REVIEW_ROSTER');
 C.fail(m.every(s=>directory.some(p=>C.email(p.email)===C.email(s.email)&&(full(p)||(r.rows||[]).some(c=>C.email(c.email)===C.email(s.email))))),'CAR_REVIEW_ROSTER');
 C.fail([...m,...ceo].every(s=>directory.some(p=>eligible(p)&&C.email(p.email)===C.email(s.email)&&(s.role!=='TỔNG GIÁM ĐỐC'||hasDirectoryRole(p,'director')))),'CAR_REVIEW_ROSTER');
 C.fail((r.resultSignatures||[]).length===1&&r.resultSignatures[0].role==='Người lập','CAR_REVIEW_ROSTER');
 const date=new Date(Date.parse(at)+7*3600000).toISOString().slice(0,10);
 C.fail(r.resultSignatures[0].date===date,'CAR_CONFLICT');
 r.resultSignatures=[{...h,name:a.name,email:a.email,accountId:a.id,date,signedAt:at}];
 refreshReviewDocument(r,at);
}
export function refreshReviewDocument(r,at){
 const prev=r.resultDocument?.snapshot||{},snapshot={...prev,id:r.id,month:r.month,date:r.date,time:r.time,location:r.location,people:r.people,rows:C.clone(r.rows.map(row=>{const d=r.resultDraft?.[row.id]||{};return {...row,decision:d.decision,note:d.note||row.note||'',next:d.next,meetingRemark:d.remark};})),signatures:C.clone(r.resultSignatures),status:r.approvedAt?'approved':'pending'};
 if(r.resultDocument)(r.resultDocumentHistory??=[]).push(r.resultDocument);
 r.resultDocument={formCode:'STC-FR-04-09',version:(r.resultDocument?.version||0)+1,savedAt:at,snapshot};
}
export function signReview(data,input,a,directory,at){
 const next=C.clone(data),r=next.reviews.find(r=>String(r.id)===String(input.id));
 C.fail(r&&authenticatedReview(r),'CAR_NOT_PENDING');C.fail(r.circulationId===input.version,'CAR_CONFLICT');
 const role=r.signingStage==='members'?'Người tham gia':r.signingStage==='director'?'TỔNG GIÁM ĐỐC':'';
 const s=r.resultSigners.find(s=>s.role===role&&C.email(s.email)===a.email);
 C.fail(s&&directory.some(p=>eligible(p)&&C.email(p.email)===a.email)&&(role!=='TỔNG GIÁM ĐỐC'||a.roles.includes('director')),'CAR_FORBIDDEN');
 C.fail(!signed(r,s),'CAR_ALREADY_SIGNED');
 const date=new Date(Date.parse(at)+7*3600000).toISOString().slice(0,10);
 r.resultSignatures.push({...s,name:a.name,email:a.email,accountId:a.id,signedAt:at,date});
 if(role==='Người tham gia'&&members(r).every(s=>signed(r,s))){r.signingStage='director';r.directorRequestedAt=at;}
 if(role==='TỔNG GIÁM ĐỐC'){
  C.fail(members(r).length&&members(r).every(s=>signed(r,s)),'CAR_NOT_PENDING');
  r.rows=r.rows.map(row=>{const d=r.resultDraft?.[row.id]||{},c=next.cars.find(c=>String(c.id)===String(row.id));if(d.decision==='continue'&&c&&d.next)c.reviewNext=d.next;return {...row,decision:d.decision,note:d.note||'',next:d.next,meetingRemark:d.remark,successorId:c?.successorId};});
  r.signingStage='completed';r.meetingStatus='completed';r.approvedAt=at;r.finalizedAt=at;
 }
 refreshReviewDocument(r,at);return next;
}
