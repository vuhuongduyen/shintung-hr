import * as M from '../../../../lib/employee-master.mjs';
import {carStageTransitionJobs} from '../../../../lib/car-stage-mail.mjs';
import {assessmentTransitionNotice,localizeCarJobs,directorApprovalNotices,isSampleCar,hrReviewNotices,assessmentHandoffMails,participantInvitations} from '../../../../lib/car-assessment-mail.mjs';
import {deliverCarAssessmentMail} from '../../../../lib/car-assessment-delivery';
import {env} from 'cloudflare:workers';
import * as C from '../../../../lib/car-shared-domain.mjs';
import * as U from '../../../../lib/user-directory.mjs';
import * as R from '../../../../lib/review-workflow.mjs';
const E=()=>env as any,db=()=>E().DB;
const json=(v:any,status=200)=>new Response(JSON.stringify(v),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
async function actor(request:Request){
 const id=request.headers.get('oai-authenticated-user-id'),email=C.email(request.headers.get('oai-authenticated-user-email'));C.fail(id&&email,'CAR_AUTH');
 const rows=(await db().prepare("SELECT payload FROM hr_records WHERE dataset='reviewers'").all()).results.map((r:any)=>JSON.parse(r.payload)),p=rows.find((p:any)=>p.active&&C.email(p.email)===email),owner=email===C.email(E().HR_OWNER_EMAIL);C.fail(owner||p,'CAR_FORBIDDEN');
 const bound=(await db().prepare('SELECT id,email FROM hr_actors WHERE id=? OR email=?').bind(id,email).all()).results;C.fail(bound.every((r:any)=>r.id===id&&r.email===email),'CAR_FORBIDDEN');
 return {id,email,personId:p?.id||'owner:'+id,name:p?.name||email,isOwner:owner,roles:U.directoryRoles(p,E().HR_OWNER_EMAIL)};
}
async function read(){const r=await db().prepare("SELECT payload,revision FROM hr_records WHERE dataset='car_workspace' AND id='main'").first();return r?{data:JSON.parse(r.payload),revision:r.revision}:null;}
const reply=(r:any,a:any)=>({assessmentMail:r?.mail||null,initialized:!!r,revision:r?.revision||0,data:r?C.visibleWorkspace(r.data,a):null,canInitialize:!!a.isOwner,manager:C.manager(a),canEditIssuance:a.roles.includes('hr'),minCarId:Math.min(0,...(r?.data.cars||[]).map((c:any)=>Number(c.id)||0)),canSignReward:a.roles.includes('hr'),canApproveDirector:a.roles.includes('director'),canReleaseAssessment:!!(a.roles?.includes('hr')||a.email===C.email(E().HR_MAIL_SENDER_EMAIL)),actor:{id:a.id,email:a.email,name:a.name}});
async function activeDirectory(){
 return (await db().prepare("SELECT payload FROM hr_records WHERE dataset='reviewers'").all()).results.map((row:any)=>JSON.parse(row.payload));
}
function departmentInUse(department:any,people:any[]){
 return people.some(person=>String(person.department||'').trim()===department.name.trim());
}
// Retire only the two paused entries requested by the owner, once in the shared directory.
async function workspaceForBootstrap(a:any){
 const old=await read();
 const admin=old?.data.admin;
 if(!old||!C.manager(a)||!admin||admin.removedProductionDepartments20261128)return old;
 const selected=admin.departments.filter((d:any)=>d.active===false&&
  ((d.code==='BP07'&&d.name==='Sản xuất B')||(d.code==='BP08'&&d.name==='Sản xuất C')));
 if(!selected.length)return old;
 const people=await activeDirectory();
 if(selected.some((d:any)=>departmentInUse(d,people)))return old;
 const ids=new Set(selected.map((d:any)=>d.id));
 const data=C.clone(old.data);
 data.admin.departments=data.admin.departments.filter((d:any)=>!ids.has(d.id));
 data.admin.removedProductionDepartments20261128=true;
 try{return await write(old,data,a,'remove-bp07-bp08',crypto.randomUUID());}
 catch(error){if(error instanceof Error&&error.message==='CAR_CONFLICT')return read();throw error;}
}
async function signingReceipts(a:any){
 const rows=(await db().prepare("SELECT o.id,o.case_id,o.recipient,o.subject,o.body,o.status,o.created_at,o.sent_at,o.provider_id,COALESCE((SELECT json_extract(m.payload,'$.senderEmail') FROM hr_records m WHERE m.dataset='car_mail_sender' AND m.id=o.id),(SELECT json_extract(j.payload,'$.senderEmail') FROM hr_records j WHERE j.dataset='mailjobs' AND json_extract(j.payload,'$.messageId')=o.id LIMIT 1)) AS sender FROM hr_outbox o WHERE case_id LIKE 'car-stage:%' OR case_id LIKE 'car-review:%' OR case_id LIKE 'car-sign:%' OR case_id LIKE 'car-assessment:%' OR case_id LIKE 'car-assessment-step:%' OR case_id LIKE 'car-branch:%' OR case_id LIKE 'car-hr-review:%' OR case_id LIKE 'car-director:%' ORDER BY created_at DESC").all()).results;
 const current=await read(),cars=new Map((current?.data?.cars||[]).map((c:any)=>[String(c.id),c]));
 return rows.filter((row:any)=>{
  if(row.case_id.startsWith('car-review:'))return C.manager(a)||row.recipient===a.email;
  const car=cars.get(row.case_id.split(':')[1]);
  if(car&&C.owns(car,a)&&(row.case_id.startsWith('car-stage:')||row.case_id.startsWith('car-assessment-step:')||row.case_id.startsWith('car-director:'))&&row.recipient!==a.email)return false;
  return car&&C.canRead(car,a)&&(C.manager(a)||C.owns(car,a)||row.recipient===a.email);
 }).map((row:any)=>({key:row.id,caseId:row.case_id,to:row.recipient,from:row.sender,subject:row.subject,body:row.body,status:row.status,at:row.created_at,sentAt:row.sent_at,confirmed:!!row.provider_id}));
}
async function write(old:any,data:any,a:any,operation:string,nonce:string,origin='',signatureSnapshot?:any){
 const at=new Date().toISOString(),directorJobs=[],hrImages=[];
 if(old&&operation==='save'){
  R.guardReviewEdits(old.data,data,a);
  for(const review of data.reviews){
   const prior=old.data.reviews.find((p:any)=>p.id===review.id);
   if(!R.liveReview(review))continue;
   if(!review.signingStage&&R.reviewScheduleChanged(prior,review)){C.fail(a.roles.includes('hr'),'CAR_FORBIDDEN');review.deliveryMode='hr';}
   if(review.deliveryMode==='hr'&&review.signingStage==='members'&&prior?.circulationId!==review.circulationId){
    const saved=await db().prepare("SELECT payload FROM hr_records WHERE dataset='signatures' AND id=?").bind(a.id).first();
    const image=saved&&JSON.parse(saved.payload);C.fail(image?.key?.startsWith('hr-signatures/'+a.id+'/'),'CAR_NO_SIGNATURE');
    R.stampReviewStart(review,a,await activeDirectory(),at);
    hrImages.push(db().prepare("INSERT INTO hr_records(dataset,id,payload,revision,updated_at,mutation) SELECT 'car_review_signatures',?,?,1,?,? WHERE EXISTS(SELECT 1 FROM hr_records WHERE dataset='car_workspace' AND id='main' AND mutation=?)").bind(JSON.stringify([review.id,review.circulationId,a.email,'Người lập']),JSON.stringify({key:image.key,actor:a.id,at}),at,nonce,nonce));
   }
  }
  for(const car of data.cars){
   const prior=old.data.cars.find((item:any)=>item.id===car.id);
   if(prior&&!isSampleCar(prior)&&C.directorPending(prior)&&([4,5].includes(car.status)||car.reportFlow==='approved'||car.approvalSignature&&!C.same(car.approvalSignature,prior.approvalSignature)))C.fail(false,'CAR_USE_DIRECTOR_FORM');
   if(!prior||isSampleCar(prior)||car.reportFlow!=='leadership'||car.status!==3||prior.status===3)continue;
   C.fail(a.roles.includes('hr'),'CAR_FORBIDDEN');
   C.fail(prior.status===2&&prior.reportFlow==='hrReview'&&prior.reportVersion===car.reportVersion&&prior.workflowReturn?.status!=='open'&&
    C.same(prior.reportSigners,car.reportSigners)&&C.same(prior.signedReportSnapshot,car.signedReportSnapshot),'CAR_NOT_PENDING');
   const people=await activeDirectory();
   C.fail(hrReviewNotices(prior,people,origin).length,'CAR_NOT_PENDING');
   const examiner=people.find((p:any)=>U.hasDirectoryRole(p,'examiner')&&C.email(p.email)===C.email(car.examinerEmail));
   C.fail(examiner,'CAR_EXAMINER_REQUIRED');
   car.examinerName=examiner.name;car.examinerEmail=examiner.email;
   const saved=await db().prepare("SELECT payload FROM hr_records WHERE dataset='signatures' AND id=?").bind(a.id).first();
   const image=saved&&JSON.parse(saved.payload);
   C.fail(image?.key?.startsWith('hr-signatures/'+a.id+'/'),'CAR_NO_SIGNATURE');
   hrImages.push(db().prepare("INSERT INTO hr_records(dataset,id,payload,revision,updated_at,mutation) SELECT 'car_hr_signatures',?,?,1,?,? WHERE EXISTS(SELECT 1 FROM hr_records WHERE dataset='car_workspace' AND id='main' AND mutation=?)").bind(JSON.stringify([String(car.id),car.reportVersion]),JSON.stringify({key:image.key,actor:a.id,at}),at,nonce,nonce));
   car.hrSubmission={version:car.reportVersion,accountId:a.id,email:a.email,name:a.name,signedAt:at};
   const notices=directorApprovalNotices(car,people,origin);C.fail(notices.length===1,'CAR_DIRECTOR_REQUIRED');
   directorJobs.push(...notices);
  }
 }
 if(signatureSnapshot){
  hrImages.push(db().prepare("INSERT INTO hr_records(dataset,id,payload,revision,updated_at,mutation) SELECT ?,?,?,1,?,? WHERE EXISTS(SELECT 1 FROM hr_records WHERE dataset='car_workspace' AND id='main' AND mutation=?)").bind(signatureSnapshot.dataset||'car_director_signatures',signatureSnapshot.id,JSON.stringify(signatureSnapshot.image),at,nonce,nonce));
 }
 if(data.admin?.departments)data.admin.departments=M.departmentNamesFromHistory(data.admin.departments,[old?.data?.admin?.departments||[]]);
 const payload=JSON.stringify(data),revision=old?.revision||0;C.fail(payload.length<=1500000,'CAR_SIZE');
 const statement=old?db().prepare("UPDATE hr_records SET payload=?,revision=revision+1,updated_at=?,mutation=? WHERE dataset='car_workspace' AND id='main' AND revision=?").bind(payload,at,nonce,revision):db().prepare("INSERT OR IGNORE INTO hr_records(dataset,id,payload,revision,updated_at,mutation) VALUES('car_workspace','main',?,1,?,?)").bind(payload,at,nonce);
 const audit=db().prepare("INSERT INTO hr_audit(id,dataset,record_id,actor_id,actor_email,operation,before_json,after_json,at) SELECT ?,'car_workspace','main',?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM hr_records WHERE dataset='car_workspace' AND id='main' AND mutation=?)").bind(nonce,a.id,a.email,operation,old?JSON.stringify({revision:old.revision}):null,payload,at,nonce);
 const jobs=operation==='save'&&(a.roles?.includes('hr')||a.email===C.email(E().HR_MAIL_SENDER_EMAIL))?assessmentHandoffMails(old?.data,data,a,origin):[];
 jobs.push(...directorJobs);
 if(old&&['save','director-approve'].includes(operation)){const directory=await activeDirectory();for(const car of data.cars)jobs.push(...carStageTransitionJobs(old.data.cars.find((p:any)=>p.id===car.id),car,a,directory,origin));}
 if(old&&['save','review-sign'].includes(operation))jobs.push(...R.reviewTransitionJobs(old.data,data,await activeDirectory(),origin));
 if(old&&operation==='save'){
  for(const car of data.cars){
   const prior=old.data.cars.find((item:any)=>item.id===car.id);
   const notice=assessmentTransitionNotice(prior,car,a,origin);
   if(notice)jobs.push(notice);
  }
  const changed=data.cars.filter((c:any)=>c.status===2&&c.reportFlow==='signing'&&old.data.cars.find((p:any)=>p.id===c.id)?.reportVersion!==c.reportVersion);
  if(changed.length){
   const people=await activeDirectory();
   for(const c of changed)jobs.push(...participantInvitations(c,people,origin));
  }
 }
 if(old&&operation==='report-action'){
  const ready=data.cars.filter((c:any)=>c.reportFlow==='hrReview'&&old.data.cars.find((p:any)=>p.id===c.id)?.signatureEvents?.length!==c.signatureEvents?.length);
  if(ready.length){const people=await activeDirectory();for(const c of ready)jobs.push(...hrReviewNotices(c,people,origin));}
 }
 if(jobs.length)localizeCarJobs(jobs,await activeDirectory(),data.cars);
 const notices=jobs.map(j=>db().prepare("INSERT OR IGNORE INTO hr_outbox(id,case_id,recipient,subject,body,status,created_at) SELECT ?,?,?,?,?,'queued',? WHERE EXISTS(SELECT 1 FROM hr_records WHERE dataset='car_workspace' AND id='main' AND mutation=?)").bind(j.id,j.caseId,j.recipient,j.subject,j.body,at,nonce));
 const r=await db().batch([statement,audit,...hrImages,...notices]);C.fail(r[0].meta.changes===1,'CAR_CONFLICT');let mail=null;
 if(jobs.length){try{mail=await deliverCarAssessmentMail(jobs.map(j=>j.id),a.roles.includes('hr')?a.email:undefined);}catch{mail={blocked:true};}}
 return {data,revision:revision+1,mail};
}
// Only a transition recorded by the signing account can disclose its signature image.
// Workspace edits and imported demo signers are not evidence of this transition.
async function reportSignature(request:Request,url:URL,a:any){
 const workspace=await read();
 const car=workspace?.data.cars.find((item:any)=>String(item.id)===url.searchParams.get('car'));
 C.fail(car&&C.canRead(car,a),'CAR_FORBIDDEN');
 const version=Number(url.searchParams.get('version')),signerId=url.searchParams.get('signer');
 C.fail(version===Number(car.reportVersion),'CAR_CONFLICT');
 const signer=car.reportSigners?.find((item:any)=>String(item.id)===signerId);
 C.fail(signer?.signedAt&&signer.accountId&&Number(signer.signedVersion)===version,'CAR_NOT_FOUND');
 const scope=JSON.stringify([String(car.id),version,signerId,signer.accountId,signer.signedAt]);
 const attached=await db().prepare("SELECT payload FROM hr_records WHERE dataset='car_signature_attachments' AND id=?").bind(scope).first();
 let image=attached?JSON.parse(attached.payload):null;
 if(!image){
  const stamp=Date.parse(signer.signedAt);
  C.fail(Number.isFinite(stamp),'CAR_NOT_FOUND');
  const eventQuery=`SELECT 1 FROM json_each(log.after_json,'$.cars') c, json_each(c.value,'$.signatureEvents') e
    WHERE CAST(json_extract(c.value,'$.id') AS TEXT)=? AND json_extract(e.value,'$.kind')='report'
    AND json_extract(e.value,'$.at')=? AND json_extract(e.value,'$.actorId')=?
    AND CAST(json_extract(e.value,'$.signerId') AS TEXT)=? AND json_extract(e.value,'$.version')=?`;
  const args=[String(car.id),signer.signedAt,signer.accountId,signerId,version];
  const proof=await db().prepare(`SELECT log.rowid AS n FROM hr_audit log
    WHERE dataset='car_workspace' AND record_id='main' AND operation='report-action' AND actor_id=?
    AND at>=? AND at<=? AND EXISTS(${eventQuery}) ORDER BY log.rowid LIMIT 1`)
    .bind(signer.accountId,signer.signedAt,new Date(stamp+60000).toISOString(),...args).first();
  if(!proof&&request.method==='GET'&&!url.searchParams.has('image'))return json({hasImage:false,canAttach:false});
  C.fail(proof,'CAR_NOT_FOUND');
  const previous=await db().prepare(`SELECT EXISTS(${eventQuery}) AS alreadyPresent FROM hr_audit log WHERE log.rowid=(
    SELECT MAX(rowid) FROM hr_audit WHERE dataset='car_workspace' AND record_id='main' AND rowid<?)`).bind(...args,proof.n).first();
  if(previous?.alreadyPresent&&request.method==='GET'&&!url.searchParams.has('image'))return json({hasImage:false,canAttach:false});
  C.fail(previous&&!previous.alreadyPresent,'CAR_NOT_FOUND');
  const saved=await db().prepare("SELECT after_json FROM hr_audit WHERE dataset='signatures' AND record_id=? AND actor_id=? AND at<=? AND rowid<? ORDER BY at DESC,rowid DESC LIMIT 1")
    .bind(signer.accountId,signer.accountId,signer.signedAt,proof.n).first();
  if(saved)image=JSON.parse(saved.after_json);
 }
 const isMine=signer.accountId===a.id&&C.email(signer.signedByEmail)===a.email;
 if(request.method==='POST'){
  C.fail(request.headers.get('origin')===url.origin&&isMine,'CAR_FORBIDDEN');
  if(!image){
   const saved=await db().prepare("SELECT payload FROM hr_records WHERE dataset='signatures' AND id=?").bind(a.id).first();
   C.fail(saved,'CAR_NO_SIGNATURE');
   image={...JSON.parse(saved.payload),attachedAt:new Date().toISOString(),attachedBy:a.id};
   await db().prepare("INSERT OR IGNORE INTO hr_records(dataset,id,payload,revision,updated_at,mutation) VALUES('car_signature_attachments',?,?,1,?,?)")
     .bind(scope,JSON.stringify(image),image.attachedAt,crypto.randomUUID()).run();
  }
  return json({saved:true});
 }
 if(!url.searchParams.has('image'))return json({hasImage:!!image,attachedAt:image?.attachedAt||null,canAttach:isMine&&!image});
 C.fail(image?.key?.startsWith('hr-signatures/'+signer.accountId+'/'),'CAR_NOT_FOUND');
 const file=await E().BUCKET.get(image.key);C.fail(file,'CAR_NOT_FOUND');
 return new Response(file.body,{headers:{'Content-Type':file.httpMetadata?.contentType||'image/png','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}

async function run(request:Request){
 const a=await actor(request),url=new URL(request.url),path=url.pathname.split('/').at(-1);
 if(['hr-signature-image','director-signature-image','reward-signature-image'].includes(path)&&request.method==='GET'){
  const carId=url.searchParams.get('car'),version=Number(url.searchParams.get('version'));
  const car=(await read())?.data.cars.find((c:any)=>String(c.id)===carId);
  C.fail(car&&C.canRead(car,a),'CAR_FORBIDDEN');
  const saved=await db().prepare("SELECT payload FROM hr_records WHERE dataset=? AND id=?").bind(path==='director-signature-image'?'car_director_signatures':path==='reward-signature-image'?'car_reward_signatures':'car_hr_signatures',JSON.stringify([carId,version])).first();
  C.fail(saved,'CAR_NOT_FOUND');const image=JSON.parse(saved.payload);
  const object=await E().BUCKET.get(image.key);C.fail(object,'CAR_NOT_FOUND');
  return new Response(object.body,{headers:{'Content-Type':object.httpMetadata?.contentType||'image/png','Cache-Control':'private, no-store'}});
 }
 if(path==='report-signature')return reportSignature(request,url,a);
 if(path==='review-signature'){
  const workspace=await read(),r=workspace?.data.reviews.find((r:any)=>String(r.id)===url.searchParams.get('id'));
  C.fail(r&&C.visibleWorkspace(workspace.data,a).reviews.some((x:any)=>x.id===r.id),'CAR_FORBIDDEN');
  C.fail(r.circulationId===url.searchParams.get('version'),'CAR_CONFLICT');
  const signer=r.resultSignatures?.find((s:any)=>C.email(s.email)===C.email(url.searchParams.get('email'))&&s.role===url.searchParams.get('role')&&s.accountId&&s.date);C.fail(signer,'CAR_NOT_FOUND');
  const saved=await db().prepare("SELECT payload FROM hr_records WHERE dataset='car_review_signatures' AND id=?").bind(JSON.stringify([r.id,r.circulationId,C.email(signer.email),signer.role])).first();C.fail(saved,'CAR_NOT_FOUND');
  const object=await E().BUCKET.get(JSON.parse(saved.payload).key);C.fail(object,'CAR_NOT_FOUND');
  return new Response(object.body,{headers:{'Content-Type':object.httpMetadata?.contentType||'image/png','Cache-Control':'private, no-store'}});
 }
 if(request.method==='GET'&&path==='bootstrap')return json(reply(await workspaceForBootstrap(a),a));
 if(request.method==='GET'&&path==='sign-mail-status')return json(await signingReceipts(a));
 if(request.method==='GET'&&path==='file'){
 const fileId=url.searchParams.get('id')||'',row=await db().prepare("SELECT payload FROM hr_records WHERE dataset='car_files' AND id=?").bind(fileId).first();C.fail(row,'CAR_NOT_FOUND');const file=JSON.parse(row.payload),workspace=await read(),car=workspace?.data.cars.find((c:any)=>String(c.id)===String(file.carId));C.fail(car&&C.canRead(car,a),'CAR_FORBIDDEN');const object=await E().BUCKET.get(file.key);C.fail(object,'CAR_NOT_FOUND');return new Response(object.body,{headers:{'Content-Type':file.mime,'Content-Disposition':"inline; filename*=UTF-8''"+encodeURIComponent(file.name),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
 }
 if(request.method==='POST'&&path==='upload'){
 C.fail(request.headers.get('origin')===url.origin,'CAR_FORBIDDEN');const form=await request.formData(),carId=String(form.get('carId')||''),workspace=await read(),car=workspace?.data.cars.find((c:any)=>String(c.id)===carId);C.fail(car&&(C.manager(a)||C.owns(car,a)),'CAR_FORBIDDEN');const file=form.get('file') as File;C.fail(file&&typeof file.arrayBuffer==='function'&&file.size<=10*1024*1024&&['application/pdf','image/png','image/jpeg','image/webp'].includes(file.type),'CAR_FILE_INVALID');
 const legacy=String(form.get('legacyId')||'');if(legacy){C.fail(a.isOwner,'CAR_FORBIDDEN');C.fail(JSON.stringify(car).includes(JSON.stringify(legacy)),'CAR_FORBIDDEN');}
 const id=legacy||crypto.randomUUID();C.fail(/^[a-zA-Z0-9_-]{1,100}$/.test(id),'CAR_FILE_INVALID');const existing=await db().prepare("SELECT payload FROM hr_records WHERE dataset='car_files' AND id=?").bind(id).first();if(existing){const old=JSON.parse(existing.payload);C.fail(String(old.carId)===carId,'CAR_FORBIDDEN');return json(old);}
 const key='car-shared-evidence/'+id,value={id,carId,key,name:file.name.slice(0,240),mime:file.type,size:file.size,kind:'shared-file',purpose:String(form.get('purpose')||'assessment'),description:'Tệp bằng chứng CAR dùng chung.'};await E().BUCKET.put(key,await file.arrayBuffer(),{httpMetadata:{contentType:file.type}});await db().prepare("INSERT OR IGNORE INTO hr_records(dataset,id,payload,revision,updated_at,mutation) VALUES('car_files',?,?,1,?,?)").bind(id,JSON.stringify(value),new Date().toISOString(),crypto.randomUUID()).run();return json(value);
 }

 C.fail(request.method==='POST'&&request.headers.get('origin')===url.origin,'CAR_FORBIDDEN');const raw=await request.text();C.fail(raw.length<=2000000,'CAR_SIZE');const input=JSON.parse(raw);
 if(path==='delete-department'){
  C.fail(C.manager(a),'CAR_FORBIDDEN');
  const old=await read();C.fail(old,'CAR_UNINITIALIZED');
  const data=C.clone(old.data),department=data.admin.departments.find((d:any)=>d.id===input.id);
  if(!department)return json(reply(old,a));
  C.fail(department.code===input.code&&department.name===input.name,'CAR_CONFLICT');
  const records=(await db().prepare("SELECT dataset,payload FROM hr_records WHERE dataset IN ('employees','goal_profiles') OR (dataset='goal_settings' AND id='roster')").all()).results;
  const rows=(dataset:string)=>records.filter((r:any)=>r.dataset===dataset).map((r:any)=>JSON.parse(r.payload));
  const employees=M.sharedEmployees(rows('employees'),rows('goal_settings')[0],rows('goal_profiles'),true);
  const people=M.userDepartments(await activeDirectory(),employees,data.admin.departments);
  C.fail(![...employees,...people].some(p=>M.profileDepartment(p,data.admin.departments).departmentId===department.id),'CAR_DEPARTMENT_IN_USE');
  data.admin.departments=data.admin.departments.filter((d:any)=>d.id!==department.id);
  data.admin.logs.unshift({time:new Date().toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}),actor:a.name,action:'Xóa bộ phận: '+department.name});
  return json(reply(await write(old,data,a,'delete-department',crypto.randomUUID()),a));
 }
 if(path==='edit-issuance'){
  C.fail(a.roles.includes('hr'),'CAR_FORBIDDEN');
  const old=await read();C.fail(old,'CAR_UNINITIALIZED');
  const data=C.clone(old.data);
  const changed=C.correctIssuance(data,input,a,await activeDirectory(),new Date().toISOString());
  return json(reply(changed?await write(old,data,a,'edit-issuance',crypto.randomUUID(),url.origin):old,a));
 }
 if(path==='sign-reward-summary'){
  C.fail(a.roles.includes('hr'),'CAR_FORBIDDEN');
  const old=await read();C.fail(old,'CAR_UNINITIALIZED');
  const data=C.clone(old.data),car=data.cars.find((c:any)=>String(c.id)===String(input.car));
  C.fail(car?.assessmentCompletedAt&&car.assessment?.version===input.assessmentVersion&&car.assessment?.status==='signed-demo'&&[0,1,2].every(i=>car.assessment.signatures?.[i]?.date),'CAR_NOT_PENDING');
  const r=data.rewards.find((r:any)=>r.id===input.rewardId&&r.carId===car.id);
  C.fail(r&&!r.confirmed&&!r.batchId,'CAR_NOT_PENDING');
  C.fail(old.revision===input.revision,'CAR_CONFLICT');
  const note=String(input.note||'').trim();
  C.fail(note.length>0&&note.length<=5000&&['award','none'].includes(input.result),'CAR_INVALID');
  if(input.result==='award')C.fail(Number.isSafeInteger(r.total)&&r.total>0&&!r.reasons?.length&&!car.isTargetRelated&&car.predecessorId==null&&!car.isContinuation&&!(car.continuationIndex>0)&&!/^STC-FR-04-05-\d+-\d+$/.test(car.carNumber||'')&&(!car.isInternalAudit||(car.report?.procedureRevision&&r.inputs?.document)),'CAR_INVALID');
  if(input.result==='award'&&r.hrReviewed){
   const before=Number(car.assessment.before?.rpn),after=car.assessment.after?.rpn;
   C.fail(before>0&&Number.isFinite(after)&&after>=0&&after<=before*.5&&r.inputs?.clear&&r.inputs?.onTime,'CAR_INVALID');
   const count=r.people?.length;
   C.fail(count>0&&r.shares?.length===count,'CAR_INVALID');
   const direct=Math.round(r.total*(count===1?1:count===2?.7:.6)),rest=r.total-direct;
   C.fail(r.people.every((p:any,i:number)=>p.amount===r.shares[i]&&p.amount===(i===0?direct:Math.floor(rest/(count-1))+(i<=rest%(count-1)?1:0))),'CAR_INVALID');
  }
  const saved=await db().prepare("SELECT payload FROM hr_records WHERE dataset='signatures' AND id=?").bind(a.id).first();
  const image=saved&&JSON.parse(saved.payload);C.fail(image?.key?.startsWith('hr-signatures/'+a.id+'/'),'CAR_NO_SIGNATURE');
  const at=new Date().toISOString(),date=new Date(Date.parse(at)+7*3600000).toISOString().slice(0,10);
  if(input.result==='none'&&r.total>0){
   data.rewardHistory.push(C.clone(r));r.automaticTotal??=r.total;r.adjustment={amount:0,reason:note};
   r.total=0;r.shares=r.people.map(()=>0);r.people.forEach((p:any)=>p.amount=0);
  }
  r.version=(r.version||0)+1;r.confirmed=true;r.confirmedAt=at;r.confirmedDate=date;r.year=date.slice(0,4);r.confirmedBy=a.name;r.note=note;
  r.hrSignature={accountId:a.id,name:a.name,at,result:input.result,assessmentVersion:input.assessmentVersion};
  const snapshot={dataset:'car_reward_signatures',id:JSON.stringify([String(car.id),input.assessmentVersion]),image:{key:image.key,actor:a.id,at}};
  return json(reply(await write(old,data,a,'sign-reward-summary',crypto.randomUUID(),url.origin,snapshot),a));
 }
 if(path==='review-sign'){
  for(let attempt=0;attempt<3;attempt++){
   const old=await read();C.fail(old,'CAR_UNINITIALIZED');
   const saved=await db().prepare("SELECT payload FROM hr_records WHERE dataset='signatures' AND id=?").bind(a.id).first();
   const image=saved&&JSON.parse(saved.payload);C.fail(image?.key?.startsWith('hr-signatures/'+a.id+'/'),'CAR_NO_SIGNATURE');
   const at=new Date().toISOString(),data=R.signReview(old.data,input,a,await activeDirectory(),at);
   const review=data.reviews.find((r:any)=>String(r.id)===String(input.id)),role=old.data.reviews.find((r:any)=>String(r.id)===String(input.id)).signingStage==='members'?'Người tham gia':'TỔNG GIÁM ĐỐC';
   const snapshot={dataset:'car_review_signatures',id:JSON.stringify([review.id,input.version,a.email,role]),image:{key:image.key,actor:a.id,at}};
   try{return json(reply(await write(old,data,a,'review-sign',crypto.randomUUID(),url.origin,snapshot),a));}
   catch(error:any){if(error.message!=='CAR_CONFLICT'||attempt===2)throw error;}
  }
 }
 if(path==='director-approve'){
  C.fail(a.roles.includes('director'),'CAR_FORBIDDEN');
  C.fail(['A','B','C','D'].includes(input.grade),'CAR_GRADE_REQUIRED');
  for(let attempt=0;attempt<3;attempt++){
   const old=await read(),data=old&&C.clone(old.data),car=data?.cars.find((c:any)=>String(c.id)===String(input.car));
   C.fail(car&&input.version===(car.reportVersion||0),'CAR_CONFLICT');
   C.fail(C.directorPending(car),'CAR_NOT_PENDING');
   const saved=await db().prepare("SELECT payload FROM hr_records WHERE dataset='signatures' AND id=?").bind(a.id).first();
   const image=saved&&JSON.parse(saved.payload);C.fail(image?.key?.startsWith('hr-signatures/'+a.id+'/'),'CAR_NO_SIGNATURE');
   const at=new Date().toISOString(),date=new Date(Date.parse(at)+7*3600000).toISOString().slice(0,10);
   car.grade=input.grade;car.approvedBy=a.name;car.status=5;car.reportFlow='approved';
   car.approvalSignature={role:'TỔNG GIÁM ĐỐC',name:a.name,accountId:a.id,email:a.email,signedAt:at,date,grade:input.grade,reportVersion:input.version,note:String(input.note||'').trim().slice(0,5000)};
   (car.history??=[]).push(at+' · '+a.name+' ký phê duyệt CAR · '+input.grade);
   const snapshot={id:JSON.stringify([String(car.id),input.version]),image:{key:image.key,actor:a.id,at}};
   try{return json(reply(await write(old,data,a,'director-approve',crypto.randomUUID(),url.origin,snapshot),a));}
   catch(error:any){if(error.message!=='CAR_CONFLICT'||attempt===2)throw error;}
  }
 }
 if(path==='recover-hr-review-mail'){
  C.fail(a.roles.includes('hr'),'CAR_FORBIDDEN');
  const workspace=await read(),car=workspace?.data.cars.find((c:any)=>String(c.id)===String(input.car));
  C.fail(car&&car.reportVersion===input.version,'CAR_CONFLICT');
  const job=hrReviewNotices(car,await activeDirectory(),url.origin).find(j=>j.recipient===a.email);
  C.fail(job,'CAR_NOT_PENDING');
  await db().prepare("INSERT OR IGNORE INTO hr_outbox(id,case_id,recipient,subject,body,status,created_at) SELECT ?,?,?,?,?,'queued',? WHERE EXISTS(SELECT 1 FROM hr_records WHERE dataset='car_workspace' AND id='main' AND revision=?)").bind(job.id,job.caseId,job.recipient,job.subject,job.body,new Date().toISOString(),workspace.revision).run();
  try{await deliverCarAssessmentMail([job.id],a.email);}catch{}
  const row=await db().prepare("SELECT status,provider_id FROM hr_outbox WHERE id=?").bind(job.id).first();
  C.fail(row,'CAR_CONFLICT');return json({status:row.status,confirmed:row.status==='sent'&&!!row.provider_id});
 }
 if(path==='send-sign-mail'){
  const workspace=await read(),car=workspace?.data.cars.find((c:any)=>String(c.id)===String(input.car));
  C.fail(car&&(C.manager(a)||C.owns(car,a)),'CAR_FORBIDDEN');
  C.fail(car.reportVersion===input.version,'CAR_CONFLICT');
  const job=participantInvitations(car,await activeDirectory(),url.origin).find(j=>j.recipient===C.email(input.to));C.fail(job,'CAR_NOT_PENDING');
  const at=new Date().toISOString();
  const inserted=await db().prepare("INSERT OR IGNORE INTO hr_outbox(id,case_id,recipient,subject,body,status,created_at) SELECT ?,?,?,?,?,'queued',? WHERE EXISTS(SELECT 1 FROM hr_records WHERE dataset='car_workspace' AND id='main' AND revision=?)").bind(job.id,job.caseId,job.recipient,job.subject,job.body,at,workspace.revision).run();
  if(!inserted.meta.changes)C.fail(await db().prepare('SELECT id FROM hr_outbox WHERE id=?').bind(job.id).first(),'CAR_CONFLICT');
  let delivery;try{delivery=await deliverCarAssessmentMail([job.id],a.roles.includes('hr')?a.email:undefined);}catch{delivery={blocked:true};}
  return json({delivery,receipts:await signingReceipts(a)});
 }
 if(path==='initialize'){
 C.fail(a.isOwner&&input.source==='chatgpt'&&input.confirmSource===true,'CAR_FORBIDDEN');const old=await read();C.fail(!old,'CAR_ALREADY_INITIALIZED');const data=C.cleanWorkspace(input.data);
 const r=await write(null,data,a,'Khởi tạo CAR dùng chung từ dữ liệu ChatGPT',crypto.randomUUID());return json(reply(r,a));
 }
 for(let attempt=0;attempt<3;attempt++){
 const old=await read();C.fail(old,'CAR_UNINITIALIZED');let next:any,sampleId:any;
 if(path==='sample'){const result=C.signingSample(old.data,a,new Date().toISOString());next=result.data;sampleId=result.id;}
 else if(path==='save')next=C.applyPatch(old.data,input.changes,a);
 else if(path==='report-action')next=C.reportAction(old.data,input,a,new Date().toISOString(),crypto.randomUUID()).data;
 else C.fail(false,'CAR_NOT_FOUND');
 try{return json({...reply(await write(old,next,a,path,crypto.randomUUID(),url.origin),a),...(sampleId?{sampleId}:{})});}catch(error:any){if(error.message!=='CAR_CONFLICT'||attempt===2)throw error;}
 }return json({error:'CAR_CONFLICT'},409);
}
export async function GET(request:Request){try{return await run(request);}catch(error:any){const code=String(error.message||'');return json({error:code.startsWith('CAR_')?code:'CAR_SERVER'},code==='CAR_AUTH'?401:code==='CAR_FORBIDDEN'?403:code==='CAR_NOT_FOUND'?404:['CAR_CONFLICT','CAR_ALREADY_INITIALIZED','CAR_ALREADY_SIGNED','CAR_NOT_PENDING'].includes(code)?409:400);}}
export const POST=GET;
