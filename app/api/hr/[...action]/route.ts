import {directorReminder} from '../../../../lib/hr-director-reminder.mjs';
import {carStageJobs} from '../../../../lib/car-stage-mail.mjs';
import {handoffMailStillDue} from '../../../../lib/car-assessment-mail.mjs';
import {directorBellTasks} from '../../../../lib/car-shared-domain.mjs';
import {salaryMailWindow} from '../../../../lib/salary-reminders.mjs';
import {isAdditionalCarHrSender,directorApprovalNotices,hrReviewNotices,participantInvitations} from '../../../../lib/car-assessment-mail.mjs';
import {deliverCarAssessmentMail} from '../../../../lib/car-assessment-delivery';
import {reviewMailPayload} from '../../../../lib/review-workflow.mjs';
import {deliverGoalApprovalMail} from '../../../../lib/goal-approval-delivery';
import {runGoalReporting} from '../../../../lib/goal-reporting.mjs';
import {EXISTING_LINK_BATCH,existingAccountLinks} from '../../../../lib/existing-account-links.mjs';
import {POST as saveGoalMaster} from '../../goals/[...action]/route';
import {runSalaryReminders} from '../../../../lib/salary-reminders.mjs';
import { env } from 'cloudflare:workers';
import { chatGPTSignInPath } from '../../../chatgpt-auth';
import { connectorsForRequest } from '../../../../lib/connectors';
import * as U from '../../../../lib/user-directory.mjs';
import * as M from '../../../../lib/employee-master.mjs';
import * as H from '../../../../lib/hr-domain.mjs';
import {notificationPayload,deliverQueued,mailSummary,providerProfileEmail,providerMessageId} from '../../../../lib/hr-mail-delivery.mjs';
import {workflowRecipients,workflowMail,currentMail} from '../../../../lib/hr-workflow-mail.mjs';
const E=()=>env as any,DB=()=>E().DB;
const json=(value:any,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const digest=async(v:any)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(typeof v==='string'?v:JSON.stringify(v))))).map(n=>n.toString(16).padStart(2,'0')).join('');
const get=async(dataset:string,id:string)=>{const r=await DB().prepare('SELECT payload,revision FROM hr_records WHERE dataset=? AND id=?').bind(dataset,id).first();return r?{value:JSON.parse(r.payload),revision:r.revision}:null;};
const all=async(dataset:string)=>{const r=await DB().prepare('SELECT id,payload,revision FROM hr_records WHERE dataset=? ORDER BY id').bind(dataset).all();return r.results.map((r:any)=>({...JSON.parse(r.payload),...(dataset==='reviewers'?{roles:U.directoryRoles(JSON.parse(r.payload),E().HR_OWNER_EMAIL)}:{}),revision:r.revision}));};
async function actor(request:Request,preloadedPeople?:any[]){
 let id=request.headers.get('oai-authenticated-user-id'),email=request.headers.get('oai-authenticated-user-email')?.toLowerCase();
 if(E().HR_PREVIEW_MODE==='1'&&['127.0.0.1','localhost'].includes(new URL(request.url).hostname)){id='hr-local-preview';email=E().HR_PREVIEW_EMAIL||'hr-preview@sites.test';}
 H.ensure(id&&email,'AUTH_REQUIRED: Đăng nhập ChatGPT để mở đánh giá nhân viên.');
 const people=preloadedPeople??await all('reviewers'),person=people.find((p:any)=>p.active&&p.email.toLowerCase()===email),owner=email===String(E().HR_OWNER_EMAIL||'').toLowerCase();
 H.ensure(owner||person,'FORBIDDEN: Tài khoản chưa thuộc danh bạ đánh giá đang hoạt động.');
 const old=await DB().prepare('SELECT id,email FROM hr_actors WHERE id=? OR email=?').bind(id,email).all();
 H.ensure(old.results.every((r:any)=>r.id===id&&r.email===email),'FORBIDDEN: Danh tính đăng nhập không khớp liên kết tài khoản đã lưu.');
 if(!old.results.length)await DB().prepare('INSERT OR IGNORE INTO hr_actors(id,email,created_at) VALUES(?,?,?)').bind(id,email,new Date().toISOString()).run();
 return {id,email,name:person?.name||email,isOwner:owner,isAdmin:owner||U.hasDirectoryRole(person,'admin'),isEvaluator:U.hasDirectoryRole(person,'evaluator'),isHr:owner||U.hasDirectoryRole(person,'hr'),workflowNames:{hr:people.filter((p:any)=>U.hasDirectoryRole(p,'hr')).map((p:any)=>p.name).join(', '),ceo:people.filter((p:any)=>U.hasDirectoryRole(p,'director')).map((p:any)=>p.name).join(', ')},isCeo:U.hasDirectoryRole(person,'director')};
}
async function employeeDirectory(includeCancelled=false,catalog?:any[]){const departments=catalog??await M.departmentDirectory(DB());return M.sharedEmployees(await all('employees'),(await get('goal_settings','roster'))?.value,await all('goal_profiles'),includeCancelled).map((e:any)=>({...e,...M.profileDepartment(e,departments)}));}
async function readUserDirectory(people:any[]){
 const [departments,records]=await Promise.all([
  M.departmentDirectory(DB()),
  DB().prepare("SELECT dataset,payload FROM hr_records WHERE dataset IN ('employees','goal_profiles') OR (dataset='goal_settings' AND id='roster')").all()
 ]);
 const groups:Record<string,any[]>={employees:[],goal_profiles:[],goal_settings:[]};
 for(const row of records.results)groups[row.dataset].push(JSON.parse(row.payload));
 const employees=M.sharedEmployees(groups.employees,groups.goal_settings[0],groups.goal_profiles,true);
 return {departments,users:M.userDepartments(people,employees,departments)};
}
function requireHr(a:any){H.ensure(a.isHr,'FORBIDDEN: Chỉ HR / quản trị đánh giá được thực hiện.');}
function canSee(c:any,a:any){return a.isOwner||a.isHr||a.isCeo||a.isEvaluator&&!['draft','superseded'].includes(c.state)&&c.assignments.some((x:any)=>x.email.toLowerCase()===a.email);}
function signatureKeys(c:any){const keys=new Set<string>();const add=(s:any)=>{if(s?.key)keys.add(s.key);};add(c.releaseSignature);add(c.hrSignature);add(c.ceoSignature);for(const x of c.summaryHistory||[]){add(x.hrSignature);add(x.ceoSignature);}for(const x of c.assignments||[]){add(x.signature);for(const h of x.history||[])add(h.signature);}return keys;}
function publicCase(c:any,a:any){
 if(a.isOwner||a.isHr||a.isCeo)return {...c,workflow:H.evaluationWorkflow(c,a.workflowNames),myTasks:H.evaluationTasks(c,a),calculation:H.calculate(c)};
 const assignments=c.assignments.filter((x:any)=>x.email.toLowerCase()===a.email),groups=new Set(assignments.map((x:any)=>x.group));
 return {id:c.id,revision:c.revision,state:c.state,testMode:c.testMode,uiSample:c.uiSample,
 employee:Object.fromEntries(['id','name','department','title','hire','effective','end','submitDue'].map(k=>[k,c.employee[k]])),
 rules:{weights:c.rules.weights.map((w:any,i:number)=>groups.has(i)?w:0),keep:c.rules.keep,conditional:c.rules.conditional},
 criteria:c.criteria.map((items:any,i:number)=>groups.has(i)?items:[]),assignments,myTasks:H.evaluationTasks(c,a),
 peerRemaining:c.assignments.filter((x:any)=>x.group===1&&x.state!=='declined').length};
}

async function mutate(dataset:string,id:string,value:any,expected:number|null,a:any,operation:string,nonce:string,extra:any[]=[]){
 const current=await get(dataset,id),now=new Date().toISOString();H.ensure((current?.revision||0)===(expected||0),'CONFLICT: Dữ liệu đã thay đổi. Tải lại trước khi lưu.');
 const payload=JSON.stringify(value),revision=(current?.revision||0)+1;
 const update=current?DB().prepare('UPDATE hr_records SET payload=?,revision=?,updated_at=?,mutation=? WHERE dataset=? AND id=? AND revision=?').bind(payload,revision,now,nonce,dataset,id,expected):DB().prepare('INSERT OR IGNORE INTO hr_records(dataset,id,payload,revision,updated_at,mutation) VALUES(?,?,?,?,?,?)').bind(dataset,id,payload,1,now,nonce);
 const audit=DB().prepare('INSERT INTO hr_audit(id,dataset,record_id,actor_id,actor_email,operation,before_json,after_json,at) SELECT ?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM hr_records WHERE dataset=? AND id=? AND mutation=?)').bind(crypto.randomUUID(),dataset,id,a.id,a.email,operation,current?JSON.stringify(current.value):null,payload,now,dataset,id,nonce);
 const result=await DB().batch([update,audit,...extra]);H.ensure(result[0].meta.changes===1,'CONFLICT: Có người vừa cập nhật. Tải lại trước khi lưu.');return {id,revision};
}
async function signature(a:any){return (await get('signatures',a.id))?.value||null;}
function businessWritable(c:any,policy:any){H.ensure(H.canWriteCaseOnWeb(c,policy),'Hồ sơ nguồn vẫn do Apps Script xử lý. Chưa kích hoạt chuyển đổi chính thức.');}
async function mailStatements(c:any,action:string,base:string,at:string,nonce:string,excludeEmails:string[]=[]){
 const people=await all('reviewers'),targets=action==='hr-due'?people.filter((p:any)=>U.hasDirectoryRole(p,'hr')):workflowRecipients(c,action,people),mail=workflowMail(c,action,base),statements=[];c.lastMailIds=[];if(action==='issue')c.releaseMailIds=[];
 for(const p of targets){const email=p.email.toLowerCase();if(excludeEmails.includes(email))continue;const id=await digest(action==='hr-due'?[c.id,action,email]:[c.id,c.summaryVersion,c.state,action,email,c.events?.length]),meta={id,caseId:c.id,kind:action,recipient:email,version:c.summaryVersion||1,htmlBody:mail.htmlBody};c.lastMailIds.push(id);if(action==='issue')c.releaseMailIds.push(id);
 statements.push(DB().prepare("INSERT OR IGNORE INTO hr_outbox(id,case_id,recipient,subject,body,status,created_at) SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM hr_records WHERE dataset='cases' AND id=? AND mutation=?)").bind(id,c.id,email,mail.subject,mail.body,c.testMode?'test':'queued',at,c.id,nonce));
 statements.push(DB().prepare("INSERT OR IGNORE INTO hr_records(dataset,id,payload,revision,updated_at,mutation) SELECT 'mailmeta',?,?,1,?,? WHERE EXISTS(SELECT 1 FROM hr_records WHERE dataset='cases' AND id=? AND mutation=?)").bind(id,JSON.stringify(meta),at,nonce,c.id,nonce));
 }return statements;
}
const GMAIL='connector_2128aebfecb84f64a069897515042a44';
async function deliverCaseMail(caseId:string,onlyId?:string,batchIds?:string[]){
 const record=await get('cases',caseId),ids=new Set(batchIds||record?.value.releaseMailIds||[]);const rows:any[]=(await DB().prepare(onlyId?'SELECT * FROM hr_outbox WHERE case_id=? AND id=?':'SELECT * FROM hr_outbox WHERE case_id=?').bind(...(onlyId?[caseId,onlyId]:[caseId])).all()).results.filter((r:any)=>onlyId||ids.has(r.id));
 let connector:any=null;
 if(rows.some(r=>r.status==='queued')){
  const mailer=connectorsForRequest(),context:any=await mailer.getContext(),gmail=context.status==='success'?context.connectors.find((x:any)=>x.connectorId===GMAIL):null;
  if(context.status!=='success'||gmail?.policy!=='enabled')return {...mailSummary(rows),blocked:'Chưa có kết nối Gmail được phép gửi. Hồ sơ đã duyệt; thư vẫn chờ gửi.'};
  const actionName=gmail.tools?.find((t:any)=>/send_email$/.test(t.actionName))?.actionName||'send_email';
  const sender=String(E().HR_MAIL_SENDER_EMAIL||'').trim().toLowerCase();
  if(!sender)return {...mailSummary(rows),blocked:'Chưa thiết lập tài khoản Gmail gửi thư của HR. Thư vẫn chờ gửi.'};
  const profileAction=gmail.tools?.find((t:any)=>/get_profile$/.test(t.actionName))?.actionName||'get_profile';
  let connectedEmail=null;try{connectedEmail=providerProfileEmail(await mailer.invoke(GMAIL,profileAction,{}));}catch{}
  if(connectedEmail!==sender)return {...mailSummary(rows),blocked:'Cần kết nối Gmail '+sender+' để gửi thư. Tài khoản hiện tại chưa đúng hoặc chưa xác minh được; thư vẫn chờ gửi.'};
  connector={mailer,actionName};
 }
 await deliverQueued(rows,{
  claim:async(id:string)=>{const row=rows.find(r=>r.id===id),meta=(await get('mailmeta',id))?.value,latest=await get('cases',caseId),c=latest?.value,p=(await all('reviewers')).find((p:any)=>p.active&&p.email===row.recipient),allowed=p&&(['ceo-reminder','hr-sign'].includes(meta?.kind)?U.hasDirectoryRole(p,'director'):['issue','hr-return'].includes(meta?.kind)?U.hasDirectoryRole(p,'evaluator'):U.hasDirectoryRole(p,'hr')||p.email===String(E().HR_OWNER_EMAIL||'').toLowerCase());if(meta?.kind==='ceo-reminder'){
   if(!allowed||c?.state!=='ceo_review'||c.hrSignature?.signedAt!==meta.submitted||c.ceoEmail?.toLowerCase()!==row.recipient||c.testMode||c.uiSample){await DB().prepare("UPDATE hr_outbox SET status='skipped' WHERE id=? AND status='queued'").bind(id).run();return false;}
   if(!directorReminder(c,new Date(),await reminderHolidays()))return false;
   return (await DB().prepare("UPDATE hr_outbox SET status='sending' WHERE id=? AND status='queued' AND EXISTS(SELECT 1 FROM hr_records WHERE dataset='cases' AND id=? AND revision=?)").bind(id,caseId,latest.revision).run()).meta.changes===1;
  }if(!allowed||!meta||!currentMail(c,meta)){await DB().prepare("UPDATE hr_outbox SET status='skipped',error='Người nhận hoặc bước xử lý đã đổi' WHERE id=? AND status='queued'").bind(id).run();return false;}return (await DB().prepare("UPDATE hr_outbox SET status='sending' WHERE id=? AND status='queued'").bind(id).run()).meta.changes===1;},
  invoke:async(row:any)=>{const hr=(await all('reviewers')).find((p:any)=>p.id==='DG08'&&U.hasDirectoryRole(p,'hr'));return connector.mailer.invoke(GMAIL,connector.actionName,{to:row.recipient,subject:row.subject,...(hr?{reply_to:hr.email}:{}),payload:notificationPayload(row)});},
  settle:async(id:string,status:string,result:any,receipt:string|null)=>DB().prepare('UPDATE hr_outbox SET status=?,sent_at=?,provider_id=?,error=? WHERE id=?').bind(status,status==='sent'?new Date().toISOString():null,status==='sent'?receipt:null,status==='sent'?null:JSON.stringify(result),id).run()
 });
 return mailSummary((await DB().prepare(onlyId?'SELECT id,status FROM hr_outbox WHERE case_id=? AND id=?':'SELECT id,status FROM hr_outbox WHERE case_id=?').bind(...(onlyId?[caseId,onlyId]:[caseId])).all()).results.filter((r:any)=>onlyId||ids.has(r.id)));
}
async function importData(packet:any,request:Request,ownerAuthorized=false){
 H.ensure(ownerAuthorized||E().HR_IMPORT_TOKEN&&request.headers.get('authorization')==='Bearer '+E().HR_IMPORT_TOKEN,'FORBIDDEN: Không có quyền nhập dữ liệu.');
 const existing=await get('settings','import');if(existing)return {alreadyImported:true,summary:existing.value};
 const parsed=H.importSheets(packet),at=new Date().toISOString(),records:any[]=[];
 for(const [dataset,list] of [['employees',parsed.employees],['reviewers',parsed.reviewers],['defaults',parsed.defaults],['cases',parsed.cases]] as any)for(const value of list)records.push({dataset,id:value.id,value});
 const summary={sourceId:H.SOURCE_ID,at,sourceCapturedAt:packet.capturedAt,counts:{employees:parsed.employees.length,reviewers:parsed.reviewers.length,cases:parsed.cases.length,assignments:parsed.cases.reduce((n:number,c:any)=>n+c.assignments.length,0)},sourceHash:await digest(packet)};
 records.push({dataset:'settings',id:'rules',value:{id:'rules',...parsed.rules}},{dataset:'settings',id:'mode',value:{id:'mode',enabled:false,sourceId:H.SOURCE_ID,sourceStopped:false}},{dataset:'settings',id:'import',value:summary},{dataset:'archives',id:'google-sheet-original',value:packet});
 await DB().batch(records.map(r=>DB().prepare('INSERT INTO hr_records(dataset,id,payload,revision,updated_at,mutation) VALUES(?,?,?,?,?,?)').bind(r.dataset,r.id,JSON.stringify(r.value),1,at,'initial-import')));
 return {imported:true,summary};
}

/** One authenticated snapshot per page load; never cache personnel across requests. */
async function bootstrap(request:Request){
 const started=Date.now(),id=request.headers.get('oai-authenticated-user-id')||(E().HR_PREVIEW_MODE==='1'&&['127.0.0.1','localhost'].includes(new URL(request.url).hostname)?'hr-local-preview':null);
 H.ensure(id,'AUTH_REQUIRED: Đăng nhập ChatGPT để mở đánh giá nhân viên.');
 const rows:any[]=(await DB().prepare("SELECT dataset,id,payload,revision FROM hr_records WHERE dataset IN ('reviewers','settings','cases','employees','defaults','goal_profiles','goal_settings') OR (dataset='signatures' AND id=?) ORDER BY dataset,id").bind(id).all()).results;
 const records=rows.map((r:any)=>({...r,value:JSON.parse(r.payload)})),list=(dataset:string)=>records.filter((r:any)=>r.dataset===dataset).map((r:any)=>({...r.value,revision:r.revision})),record=(dataset:string,key:string)=>records.find((r:any)=>r.dataset===dataset&&r.id===key);
 const people=list('reviewers').map((p:any)=>({...p,roles:U.directoryRoles(p,E().HR_OWNER_EMAIL)})),a=await actor(request,people),mode=record('settings','mode')?.value||{enabled:false},ruleRecord=record('settings','rules'),rules=ruleRecord?.value,lastDueCheck=a.isHr?record('settings','lastDueCheck')?.value||null:null;
 const session={user:a,mode,lastDueCheck,imported:a.isHr?record('settings','import')?.value||null:null,mailSenderEmail:a.isHr?String(E().HR_MAIL_SENDER_EMAIL||''):undefined};
 const departments=a.isHr?await M.departmentDirectory(DB()):[];
 const data={cases:list('cases').filter((c:any)=>canSee(c,a)).map((c:any)=>publicCase(c,a)),employees:a.isHr?M.sharedEmployees(list('employees'),record('goal_settings','roster')?.value,list('goal_profiles')).map((e:any)=>({...e,...M.trackingDepartment(e,departments)})).map((e:any)=>{try{return {...e,plan:H.employeePlan(e,rules)};}catch(error:any){return {...e,planError:error.message};}}):[],reviewers:a.isHr?people.filter((p:any)=>U.hasDirectoryRole(p,'evaluator')):[],defaults:a.isHr?list('defaults'):[],rules:a.isHr&&ruleRecord?{value:rules,revision:ruleRecord.revision}:null,mode,lastDueCheck,signature:record('signatures',a.id)?.value||null};
 const response=json({session,data,loadedAt:new Date().toISOString()});response.headers.set('Server-Timing','hr-bootstrap;dur='+(Date.now()-started));return response;
}
async function run(request:Request){
 const url=new URL(request.url),path=url.pathname.replace('/api/hr/','').replace(/\/$/,''),method=request.method;
 if(path==='bootstrap'&&method==='GET')return bootstrap(request);
 if(path==='users'&&method==='GET'){
  const people=await all('reviewers'),a=await actor(request,people);
  requireHr(a);
  const directory=await readUserDirectory(people.filter((p:any)=>!U.isSimulatedUser(p)));
  return json({...directory,actorId:a.id,roles:U.USER_ROLES,canManageSensitiveRoles:!!(a.isOwner||a.isAdmin)});
 }
 if(path==='import'&&method==='POST'){let trusted=!!E().HR_IMPORT_TOKEN&&request.headers.get('authorization')==='Bearer '+E().HR_IMPORT_TOKEN;if(!trusted){const owner=await actor(request);H.ensure(owner.isOwner&&request.headers.get('origin')===url.origin,'FORBIDDEN: Chỉ chủ hệ thống nhập dữ liệu nguồn.');trusted=true;}return json(await importData(await request.json(),request,trusted));}
 const a=await actor(request),mode=(await get('settings','mode'))?.value||{enabled:false},rules=(await get('settings','rules'))?.value;
 if(method==='GET'){
  if(path==='notifications'){const cases=(await all('cases')).filter((c:any)=>canSee(c,a));return json({user:a,tasks:cases.flatMap((c:any)=>H.evaluationTasks(c,a)),at:new Date().toISOString()});}
  if(path==='session')return json({user:a,counts:Object.fromEntries((await DB().prepare('SELECT dataset,COUNT(*) AS n FROM hr_records GROUP BY dataset').all()).results.map((r:any)=>[r.dataset,r.n])),mode,accountLinks:a.isHr?(await get('settings',EXISTING_LINK_BATCH))?.value:null,lastGoalReportCheck:a.isHr?(await get('settings','lastGoalReportCheck'))?.value:null,lastSalaryCheck:a.isHr?(await get('settings','lastSalaryCheck'))?.value:null,lastDueCheck:a.isHr?(await get('settings','lastDueCheck'))?.value:null,imported:a.isHr?(await get('settings','import'))?.value||null:null});
  if(path==='overview'){const cases=(await all('cases')).filter((c:any)=>canSee(c,a));return json({cases:cases.map((c:any)=>publicCase(c,a)),employees:a.isHr?(await employeeDirectory()).map((e:any)=>{try{return {...e,plan:H.employeePlan(e,rules)};}catch(error:any){return {...e,planError:error.message};}}):[],reviewers:a.isHr?(await all('reviewers')).filter((p:any)=>U.hasDirectoryRole(p,'evaluator')):[],defaults:a.isHr?await all('defaults'):[],rules:a.isHr?await get('settings','rules'):null,mode,accountLinks:a.isHr?(await get('settings',EXISTING_LINK_BATCH))?.value:null,lastGoalReportCheck:a.isHr?(await get('settings','lastGoalReportCheck'))?.value:null,lastSalaryCheck:a.isHr?(await get('settings','lastSalaryCheck'))?.value:null,lastDueCheck:a.isHr?(await get('settings','lastDueCheck'))?.value:null,signature:await signature(a)});}
  if(path==='audit'){requireHr(a);return json((await DB().prepare('SELECT * FROM hr_audit ORDER BY at DESC LIMIT 200').all()).results);}
  if(path==='outbox'){requireHr(a);return json((await DB().prepare('SELECT * FROM hr_outbox ORDER BY created_at DESC LIMIT 300').all()).results);}
  if(path==='mail-readiness'){
   requireHr(a);const expected=String(E().HR_MAIL_SENDER_EMAIL||'').trim().toLowerCase(),mailer=connectorsForRequest();let connected=null,status='unavailable',connectUrl=null;
   try{const context:any=await mailer.getContext(),gmail=context.status==='success'?context.connectors.find((x:any)=>x.connectorId===GMAIL):null;
    if(gmail?.policy!=='disabled'){const action=gmail?.tools?.find((t:any)=>/get_profile$/.test(t.actionName))?.actionName||'get_profile';const profile:any=await mailer.invoke(GMAIL,action,{});if(profile.status!=='success'){status=profile.status==='reauthentication_required'?'not-connected':'unavailable';if(profile.status==='reauthentication_required')connectUrl=chatGPTSignInPath('/');}else{connected=providerProfileEmail(profile);status=connected===expected&&expected?'ready':connected?'wrong-account':'unverified';}}else status='not-connected';
   }catch{status='unavailable';}
   return json({expectedSender:expected,connectedSender:connected,status,connectUrl,ready:status==='ready',sourceStopped:!!mode.sourceStopped,enabled:!!mode.enabled});
  }
  if(path==='contracts'){requireHr(a);return json(await all('contracts'));}
  if(path==='source'){requireHr(a);return json((await get('archives','google-sheet-original'))?.value);}
  if(path==='file'){const key=url.searchParams.get('key')||'',caseId=url.searchParams.get('case'),own=await signature(a);let permitted=own?.key===key;if(caseId){const c=await get('cases',caseId);permitted=permitted||!!c&&canSee(c.value,a)&&signatureKeys(publicCase(c.value,a)).has(key);}H.ensure(permitted,'FORBIDDEN: Không có quyền xem chữ ký này.');const file=await E().BUCKET.get(key);H.ensure(file,'Không tìm thấy tệp.');return new Response(file.body,{headers:{'Content-Type':file.httpMetadata?.contentType||'image/png','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});}
  return json({error:'Không tìm thấy chức năng.'},404);
 }
 H.ensure(method==='POST','Thao tác không được hỗ trợ.');H.ensure(request.headers.get('origin')===url.origin,'FORBIDDEN: Yêu cầu phải từ chính giao diện web.');
 if(path==='signature')return accountApi(request);
 const input:any=await request.json();H.ensure(typeof input.requestId==='string'&&/^[a-zA-Z0-9-]{20,80}$/.test(input.requestId),'Thiếu mã thao tác chống gửi trùng.');
 const requestKey=a.id+':'+input.requestId,requestHash=await digest([path,input]),old=await DB().prepare('SELECT digest,response FROM hr_requests WHERE id=?').bind(requestKey).first();if(old){H.ensure(old.digest===requestHash,'Mã thao tác đã dùng cho nội dung khác.');return json(JSON.parse(old.response));}
 let result:any;
 if(path==='import-preview'){H.ensure(a.isOwner,'FORBIDDEN: Chỉ chủ hệ thống xem trước chuyển đổi.');const parsed=H.importSheets(input);result={employees:parsed.employees.length,reviewers:parsed.reviewers.length,cases:parsed.cases.length,assignments:parsed.cases.reduce((n:number,c:any)=>n+c.assignments.length,0)};}
 else if(path==='save'){
  requireHr(a);const dataset=input.dataset==='users'?'reviewers':input.dataset;let value=input.value;H.ensure(['employees','reviewers','defaults','settings'].includes(dataset)&&value&&typeof value.id==='string','Dữ liệu không hợp lệ.');const current=await get(dataset,value.id);
  if(dataset==='settings'){H.ensure(value.id==='rules','Không được sửa thiết lập hệ thống tại đây.');H.validateRules(value);}
  if(dataset==='employees'){const department=M.selectedDepartment(value.department===undefined&&value.departmentId===undefined?(current?.value||{}):value,current?.value,await M.departmentDirectory(DB()));value={...(current?.value||{}),...value,...department};H.ensure(value.name&&H.iso(value.hire),'Mã NV, họ tên và ngày vào làm là bắt buộc.');H.ensure(['Đang làm','Đã nghỉ'].includes(value.status),'Tình trạng không hợp lệ.');H.employeePlan(value,rules);}
  if(dataset==='reviewers'){
   const departments=await M.departmentDirectory(DB());
   const [people,employees]=await Promise.all([all('reviewers'),employeeDirectory(true,departments)]);
   const links=employees.filter((e:any)=>e.masterUserId===value.id);
   try{Object.assign(value,links.length===1?M.profileDepartment(links[0],departments):M.selectedDepartment(value,current?.value,departments));}
   catch{throw Error('Hãy chọn bộ phận đang hoạt động trong Quản trị → Bộ phận.');}
   value=U.validateDirectoryUser(value,current?.value,people,a,E().HR_OWNER_EMAIL);
  }
  if(dataset==='defaults')H.ensure(value.slots?.length===6&&value.slots.every((x:any)=>x.reviewerId===''||typeof x.reviewerId==='string'),'Cấu hình phân công phải có 6 vị trí.');
  if(current)H.ensure(input.revision===current.revision,'CONFLICT: Dữ liệu đã thay đổi.');result=await mutate(dataset,value.id,{...(current?.value||{}),...value},current?.revision||null,a,'Lưu '+dataset,input.requestId);
 }
 else if(path==='case-sample'){
  H.ensure(a.isOwner&&a.isEvaluator,'FORBIDDEN: Chỉ chủ hệ thống có vai trò Người đánh giá tạo hồ sơ minh họa.');
  const summarySample=input.stage==='hr_review',id=(summarySample?'SUMMARY-SAMPLE-':'UI-SAMPLE-')+a.id,existing=await get('cases',id);
  if(existing)result={id,alreadyExists:true};
  else{
   const employee=(await get('employees','TESTVIDEO001'))?.value;
   H.ensure(employee&&employee.id==='TESTVIDEO001'&&employee.name.includes('Mẫu'),'Không tìm thấy nhân viên mẫu để minh họa.');
   if(summarySample){const at=new Date().toISOString(),c=H.buildSummarySample(employee,rules,at,id);result=await mutate('cases',id,c,null,a,'Tạo kết quả đánh giá giả lập chờ HR',input.requestId);}
   else{const reviewers=await all('reviewers'),person=reviewers.find((p:any)=>p.email.toLowerCase()===a.email.toLowerCase()&&U.hasDirectoryRole(p,'evaluator'));
   H.ensure(person,'Tài khoản chưa có phân công đánh giá hợp lệ.');
   const at=new Date().toISOString(),c=H.buildDraftCase(employee,rules,[{group:0,reviewerId:person.id}],reviewers,at,id);
   c.testMode=true;c.uiSample=true;c.workflowOwner='web';c.state='issued';c.issuedAt=at;
   c.assignments.forEach((x:any)=>x.state='waiting');
   H.appendCaseEvent(c,a,'Tạo minh họa bước đánh giá · không ký HR, không gửi mail',at);
   result=await mutate('cases',id,c,null,a,'Tạo hồ sơ minh họa',input.requestId);}
  }
 }
 else if(path==='case-create'||path==='due-drafts'){
  requireHr(a);const employees=await employeeDirectory(),reviewers=await all('reviewers'),defaults=await all('defaults'),existing=await all('cases'),created=[],skipped=[];let alreadyExists=0;
  for(const old of existing.filter((c:any)=>c.state==='draft')){const employee=employees.find((e:any)=>e.id===old.employee.id);if(employee&&employee.status==='Đang làm'&&H.sameEmployeeContract(old.employee,employee))continue;if(!employee||employee.status!=='Đang làm'||!H.sameEmployeeContract(old.employee,employee)){const changed={...old,state:'superseded',obsoleteReason:'Thông tin hợp đồng hoặc tình trạng nhân viên đã thay đổi; không duyệt nháp cũ.'};await mutate('cases',old.id,changed,old.revision,a,'Giữ lịch sử nháp cũ',input.requestId+'-old-'+await digest(old.id));}}
  const chosen=path==='case-create'?employees.filter((e:any)=>e.id===input.employeeId):employees;
  for(const e of chosen){try{if(e.status!=='Đang làm'||e.contractType==='HĐ không xác định thời hạn')continue;const frozen=existing.find((x:any)=>x.employee.id===e.id&&!x.testMode===!input.testMode&&!['superseded','contract_confirmed','decision_recorded'].includes(x.state)&&H.sameEmployeeContract(x.employee,e));if(frozen){alreadyExists++;continue;}const plan=H.employeePlan(e,rules),today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Ho_Chi_Minh'});if(path==='due-drafts'&&plan.begin>today)continue;const periodId=H.dueCaseId(e.id,plan,input.testMode);const stored=await get('cases',periodId);if(stored&&stored.value.state!=='superseded'){alreadyExists++;continue;}const dept=({'Lắp ráp A':'Line A','Lắp ráp B':'Line B','Bán thành phẩm C':'Line C'} as any)[e.department]||e.department,def=defaults.find((x:any)=>x.id===dept)||defaults.find((x:any)=>x.id==='Văn phòng'),assignments=input.assignments||def?.slots;const c=H.buildDraftCase(e,rules,assignments,reviewers,new Date().toISOString(),periodId);if(stored)c.draftHistory=[...(stored.value.draftHistory||[]),{employee:stored.value.employee,rules:stored.value.rules,assignments:stored.value.assignments,source:stored.value.source,at:new Date().toISOString()}];c.testMode=input.testMode===true;c.autoCreated=path==='due-drafts';const nonce=input.requestId+'-'+created.length,at=new Date().toISOString(),notices=path==='due-drafts'&&!c.testMode?await mailStatements(c,'hr-due',url.origin,at,nonce):[];await mutate('cases',c.id,c,stored?.revision||null,a,'Tạo hồ sơ nháp',nonce,notices);created.push(c.id);}catch(error:any){skipped.push({id:e.id,error:error.message});}}
  let noticesBackfilled=0;
  if(path==='due-drafts'&&!input.testMode){
   const today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Ho_Chi_Minh'});
   for(const c of (await all('cases')).filter((c:any)=>c.state==='draft'&&!c.testMode&&c.employee.begin<=today)){
    try{
     const notified=(await DB().prepare("SELECT o.recipient FROM hr_outbox o JOIN hr_records m ON m.dataset='mailmeta' AND m.id=o.id WHERE o.case_id=? AND json_extract(m.payload,'$.kind')='hr-due'").bind(c.id).all()).results;
     const targets=reviewers.filter((p:any)=>U.hasDirectoryRole(p,'hr'));
     if(!targets.some((p:any)=>!notified.some((n:any)=>n.recipient===p.email.toLowerCase())))continue;
     const nonce=crypto.randomUUID(),at=new Date().toISOString(),statements=await mailStatements(c,'hr-due',url.origin,at,nonce,notified.map((n:any)=>n.recipient));
     await mutate('cases',c.id,c,c.revision,a,'Bổ sung thông báo HR cho nháp tới hạn',nonce,statements);noticesBackfilled++;
    }catch(error:any){skipped.push({id:c.employee.id,error:error.message});}
   }
  }
  const checkedAt=new Date().toISOString();if(path==='due-drafts'){const check=await get('settings','lastDueCheck');await mutate('settings','lastDueCheck',{id:'lastDueCheck',checkedAt,created:created.length,alreadyExists,noticesBackfilled,skipped},check?.revision||null,a,'Kiểm tra và tạo nháp tới hạn',input.requestId+'-check');}result={created,skipped,alreadyExists,noticesBackfilled,checkedAt};
 }
 else if(path==='case-assignments'){
  requireHr(a);const c=await get('cases',input.id);H.ensure(c&&c.value.state==='draft','Chỉ sửa phân công khi hồ sơ còn nháp.');const reviewers=await all('reviewers');c.value.assignments=H.draftAssignments(input.assignments,reviewers,c.value.id,c.value.employee.name);result=await mutate('cases',input.id,c.value,input.revision,a,'Sửa phân công',input.requestId);
 }
 else if(path==='case-action'||path==='respond'){
  const current=await get('cases',input.id);H.ensure(current,'Không tìm thấy hồ sơ.');H.ensure(H.canWriteCaseOnWeb(current.value,mode,path==='case-action'?input:{},a),'HR cần xác nhận chuyển hồ sơ sang web trước khi duyệt và gửi mail.');const at=new Date().toISOString(),sig=await signature(a);if(input.action==='issue'||path==='respond'||['hr-sign','ceo-sign'].includes(input.action)){const employee=(await employeeDirectory()).find((e:any)=>e.id===current.value.employee.id);H.validateRelease(current.value,employee,rules);}if(input.action==='hr-sign'){const directors=(await all('reviewers')).filter((p:any)=>U.hasDirectoryRole(p,'director'));H.ensure(directors.length===1,'Cần đúng một TỔNG GIÁM ĐỐC đang hoạt động.');current.value.ceoEmail=directors[0].email;current.value.hrEmail=a.email;}if(path==='respond')H.ensure(a.isEvaluator,'FORBIDDEN: Tài khoản chưa có vai trò Người đánh giá nhân viên.');const value=path==='respond'?H.respondAssignment(current.value,input,a,sig,at):H.transitionCase(current.value,input,a,sig,at);if(input.action==='issue')H.ensure(!value.sourceReviewRequired||input.sourceReviewed===true,'Hồ sơ nguồn có mốc khác dữ liệu nhân viên hiện tại. HR cần đối chiếu và xác nhận trước khi phát hành.');if(input.action==='issue'){value.sourceReviewRequired=false;value.workflowOwner='web';}if(input.action==='issue')H.validateAssignments(value.assignments.map((x:any)=>({group:x.group,reviewerId:x.reviewerId})),await all('reviewers'));const messages=await mailStatements(value,input.action,url.origin,at,input.requestId);result=await mutate('cases',input.id,value,input.revision,a,input.action,input.requestId,messages);if(value.lastMailIds?.length){const delivery=a.isHr?await deliverCaseMail(value.id,undefined,value.lastMailIds):{...mailSummary((await DB().prepare('SELECT id,status FROM hr_outbox WHERE case_id=?').bind(value.id).all()).results.filter((r:any)=>value.lastMailIds.includes(r.id))),background:true};result={...result,approved:input.action==='issue',delivery};}
 }
 else if(path==='contract-confirm'){
  requireHr(a);const current=await get('cases',input.id);H.ensure(current&&current.value.state==='approved'&&current.value.ceoSignature,'Cần kết quả đã được Tổng Giám đốc ký.');businessWritable(current.value,mode);H.validateContractConfirmation(current.value,input);H.ensure(H.iso(input.signedDate)>=current.value.employee.hire,'Ngày ký không thể trước ngày vào làm.');H.ensure(input.certified&&input.contractType&&H.iso(input.signedDate)&&H.iso(input.effective),'Nhập hợp đồng thực tế đã ký và xác nhận.');H.ensure(input.contractType==='HĐ không xác định thời hạn'||Number.isInteger(input.months)&&input.months>0,'Nhập thời hạn hợp đồng thực tế.');const c=structuredClone(current.value),at=new Date().toISOString(),record={id:c.id,employeeId:c.employee.id,name:c.employee.name,prior:c.employee,contractType:input.contractType,months:input.months,effective:input.effective,end:input.contractType==='HĐ không xác định thời hạn'?'':H.dayOffset(H.monthOffset(input.effective,input.months),-1),signedDate:input.signedDate,caseId:c.id,confirmedBy:a.id,confirmedAt:at,testMode:!!c.testMode};
  H.ensure(!(await get('contracts',c.id)),'Hợp đồng đã được xác nhận trước đó.');c.state='contract_confirmed';c.contract=record;H.appendCaseEvent(c,a,'HR xác nhận hợp đồng thực tế đã ký',at);
  const employee=await get('employees',c.employee.id);H.ensure(employee,'Không tìm thấy nhân viên.');H.ensure(current.revision===input.revision,'CONFLICT: Hồ sơ đã thay đổi.');
  const payload=JSON.stringify(c),nextEmployee={...employee.value,contractType:record.contractType,months:record.months,actualEffective:record.effective,actualEnd:record.end,actualIteration:Math.min((c.employee.iteration||0)+1,c.rules.maxFixed)},condition="EXISTS(SELECT 1 FROM hr_records WHERE dataset='cases' AND id=? AND mutation=?)";
  const stmts=[DB().prepare("UPDATE hr_records SET payload=?,revision=revision+1,updated_at=?,mutation=? WHERE dataset='cases' AND id=? AND revision=? AND EXISTS(SELECT 1 FROM hr_records WHERE dataset='employees' AND id=? AND revision=?)").bind(payload,at,input.requestId,c.id,input.revision,c.employee.id,employee.revision),DB().prepare("INSERT INTO hr_records(dataset,id,payload,revision,updated_at,mutation) SELECT 'contracts',?,?,1,?,? WHERE "+condition).bind(c.id,JSON.stringify(record),at,input.requestId,c.id,input.requestId),DB().prepare("INSERT INTO hr_audit(id,dataset,record_id,actor_id,actor_email,operation,before_json,after_json,at) SELECT ?,'cases',?,?,?,?,?,?,? WHERE "+condition).bind(crypto.randomUUID(),c.id,a.id,a.email,'HR xác nhận HĐ đã ký',JSON.stringify(current.value),payload,at,c.id,input.requestId)];
  if(!c.testMode){const sharedEmployee=(await employeeDirectory()).find((e:any)=>e.id===c.employee.id);H.ensure(sharedEmployee&&H.employeePlan(sharedEmployee,c.rules).end===c.employee.end&&H.employeePlan(sharedEmployee,c.rules).effective===c.employee.effective&&sharedEmployee.status==='Đang làm','CONFLICT: Hợp đồng nhân viên đã đổi; không cập nhật từ kỳ cũ.');stmts.push(DB().prepare("UPDATE hr_records SET payload=?,revision=revision+1,updated_at=?,mutation=? WHERE dataset='employees' AND id=? AND revision=? AND "+condition).bind(JSON.stringify(nextEmployee),at,input.requestId,c.employee.id,employee.revision,c.id,input.requestId));}
  const changed=await DB().batch(stmts);H.ensure(changed[0].meta.changes===1,'CONFLICT: Có cập nhật đồng thời; tải lại hồ sơ.');result={saved:true};

 }
 else if(path==='outbox-send'||path==='release-mail'){
  requireHr(a);
  if(path==='outbox-send'){const msg=await DB().prepare('SELECT * FROM hr_outbox WHERE id=?').bind(input.id).first();H.ensure(msg&&msg.status==='queued','Thư không còn chờ gửi hoặc cần xác minh kết quả lần trước.');if(/^car-(sign|assessment|assessment-step|branch|hr-review|director|review|stage):/.test(msg.case_id)){
    const delivery=await deliverCarAssessmentMail([msg.id],a.isHr?a.email:undefined);result={delivery:{...delivery,total:1,blocked:delivery.blocked?'Chờ kết nối Gmail của HR.':null}};
   }else if(msg.case_id.startsWith('goal-approval:')){result={delivery:await deliverGoalApprovalMail(msg.id)};}
   else{const c=await get('cases',msg.case_id);H.ensure(c,'Không tìm thấy hồ sơ.');businessWritable(c.value,mode);result={delivery:await deliverCaseMail(msg.case_id,msg.id)};}}
  else{const c=await get('cases',input.id);H.ensure(c&&!['draft','superseded'].includes(c.value.state),'Hồ sơ chưa được HR duyệt.');businessWritable(c.value,mode);const ids=c.value.lastMailIds||c.value.releaseMailIds||[],meta=ids.length?(await get('mailmeta',ids[0]))?.value:null;result={approved:true,action:meta?.kind||'issue',delivery:await deliverCaseMail(input.id,undefined,ids)};}
 }
 else if(path==='activate'){
  H.ensure(a.isOwner,'FORBIDDEN: Chỉ chủ hệ thống xác nhận chuyển đổi.');H.ensure(input.sourceStopped===true&&input.certified===true,'Cần xác nhận đã dừng luồng gửi/tạo tự động trên Apps Script trước khi kích hoạt.');const current=await get('settings','mode');result=await mutate('settings','mode',{...mode,enabled:true,sourceStopped:true,activatedAt:new Date().toISOString(),activatedBy:a.id},current?.revision||null,a,'Chuyển vận hành sang web',input.requestId);
 }
 else return json({error:'Không tìm thấy thao tác.'},404);
 await DB().prepare('INSERT OR IGNORE INTO hr_requests(id,actor_id,digest,response,at) VALUES(?,?,?,?,?)').bind(requestKey,a.id,requestHash,JSON.stringify(result),new Date().toISOString()).run();return json(result);
}
async function safe(request:Request){try{return await run(request);}catch(error:any){const m=String(error.message||'Không thể hoàn tất.'),status=m.startsWith('AUTH_REQUIRED')?401:m.startsWith('FORBIDDEN')?403:m.startsWith('CONFLICT')?409:400;return json({error:m},status);}}
export const GET=safe;export const POST=safe;

/** Only authenticated Site MCP callers may run this maintenance. No connector email is sent here. */
async function linkExistingAccountsOnce(request:Request,a:any){
 const previous=await get('settings',EXISTING_LINK_BATCH);if(previous?.value.completedAt&&previous.value.schemaVersion===2)return previous.value;
 const people=await all('reviewers'),employees=await employeeDirectory(),profiles=await all('goal_profiles');
 const plans=existingAccountLinks(employees,people,profiles),results=[];
 for(const plan of plans){
  if(plan.status!=='ready'){results.push(plan);continue;}
  const e=employees.find((e:any)=>e.id===plan.employeeId),url=new URL('/api/goals/master-save',request.url),headers=new Headers(request.headers);headers.set('origin',url.origin);headers.set('content-type','application/json');
  const response=await saveGoalMaster(new Request(url,{method:'POST',headers,body:JSON.stringify({value:{id:e.id,masterUserId:plan.userId},revision:e.revision,linkOnly:true})})),result:any=await response.json();
  results.push({...plan,status:response.ok?'linked':'needs-review',...(response.ok?{}:{reason:result.error})});
 }
 const value={schemaVersion:2,completedAt:new Date().toISOString(),results,linked:results.filter((r:any)=>r.status==='linked').length};
 await mutate('settings',EXISTING_LINK_BATCH,value,previous?.revision||null,a,'Liên kết tài khoản hiện có theo yêu cầu ngày 26/11/2026',crypto.randomUUID());return value;
}
async function backfillSalaryHistory(a:any){
 let updated=0;
 for(const e of await employeeDirectory()){
  if(!e.salaryNextReview||!e.salaryLastReview||e.salaryLastReviewSource!=='calculated')continue;
  const raw=await get('employees',e.id);if(raw?.value.salaryLastReview)continue;
  await mutate('employees',e.id,{...(raw?.value||{id:e.id}),salaryLastReview:e.salaryLastReview,salaryLastReviewSource:'calculated',salaryLastReviewBasis:e.salaryNextReview},raw?.revision||null,a,'Bổ sung mốc tăng bậc gần nhất: ngày sắp tới trừ 2 năm',crypto.randomUUID());updated++;
 }return updated;
}
async function salaryMaintenance(request:Request,a:any,goals=false){
 const dataset=goals?'goal_report_mail':'salary_mail',prefix=goals?'goal-report:':'salary:',setting=goals?'lastGoalReportCheck':'lastSalaryCheck';
 const backfilledLastReview=goals?0:await backfillSalaryHistory(a);
 const at=new Date().toISOString(),today=new Date(Date.now()+7*3600000).toISOString().slice(0,10),people=await all('reviewers');
 let mailer:any=null,actionName='send_email';
 const employees=await employeeDirectory(),projects=goals?await all('goal_projects'):[];
 const run=(io:any)=>goals?runGoalReporting(projects,people,employees,today,new URL(request.url).origin,io):runSalaryReminders(employees,people.filter((p:any)=>U.hasDirectoryRole(p,'hr')).map((p:any)=>p.email),today,new URL(request.url).origin,io);
 const result=await run({
 recordIssue:async(j:any)=>{const id=await digest(j.key),old=await get('goal_report_issues',id);if(!old||old.value.status!==j.status||old.value.submitted!==j.submitted)await mutate('goal_report_issues',id,{...j,firstObserved:old?.value.firstObserved||at},old?.revision||null,a,'Ghi nhận báo cáo mục tiêu trễ',crypto.randomUUID());},
  insert:async(job:any)=>{const id=prefix+await digest(job.key),payload=JSON.stringify({...job,id});const r=await DB().batch([
   DB().prepare("INSERT OR IGNORE INTO hr_records(dataset,id,payload,revision,updated_at,mutation) VALUES(?,?,?,1,?,?)").bind(dataset,id,payload,at,id),
   DB().prepare("INSERT OR IGNORE INTO hr_outbox(id,case_id,recipient,subject,body,status,created_at) VALUES(?,?,?,?,?,'queued',?)").bind(id,prefix+(goals?job.projectId+':'+job.due:job.employeeId+':'+job.review),job.recipient,job.subject,job.body,at)]);return r[1].meta.changes===1;},
  queued:async()=>{const rows=(await DB().prepare("SELECT m.payload FROM hr_outbox o JOIN hr_records m ON m.dataset=? AND m.id=o.id WHERE o.status='queued' ORDER BY o.created_at").bind(dataset).all()).results;return rows.map((r:any)=>JSON.parse(r.payload));},
  skip:async(j:any)=>DB().prepare("UPDATE hr_outbox SET status='skipped',error='Hạn nhắc, người nhận hoặc trạng thái hồ sơ đã đổi' WHERE id=? AND status='queued'").bind(j.id).run(),
  senderReady:async()=>{if(!goals&&!salaryMailWindow())return 'Ngoài khung gửi mail nhắc tăng bậc 08:00–09:00 giờ Việt Nam. Thư giữ ở trạng thái chờ.';const sender=String(E().HR_MAIL_SENDER_EMAIL||'').trim().toLowerCase();if(!sender)return 'Chưa thiết lập Gmail gửi thư HR.';
   try{mailer=connectorsForRequest();const context:any=await mailer.getContext(),gmail=context.status==='success'?context.connectors.find((x:any)=>x.connectorId===GMAIL):null;if(gmail?.policy!=='enabled')return 'Chưa kết nối Gmail gửi thư HR.';
    const profile=gmail.tools?.find((t:any)=>/get_profile$/.test(t.actionName))?.actionName||'get_profile';actionName=gmail.tools?.find((t:any)=>/send_email$/.test(t.actionName))?.actionName||'send_email';
    if(providerProfileEmail(await mailer.invoke(GMAIL,profile,{}))!==sender)return 'Cần kết nối đúng Gmail HR '+sender+'. Thư chưa gửi.';
   }catch{return 'Không xác minh được kết nối Gmail HR. Thư chưa gửi.';}return null;},
  claim:async(j:any)=>(goals||salaryMailWindow())&&(await DB().prepare("UPDATE hr_outbox SET status='sending' WHERE id=? AND status='queued'").bind(j.id).run()).meta.changes===1,
  send:async(j:any)=>providerMessageId(await mailer.invoke(GMAIL,actionName,{to:j.recipient,subject:j.subject,payload:notificationPayload(j)})),
  settle:async(j:any,receipt:any)=>DB().prepare("UPDATE hr_outbox SET status=?,sent_at=?,provider_id=?,error=? WHERE id=? AND status='sending'").bind(receipt?'sent':'uncertain',receipt?new Date().toISOString():null,receipt||null,receipt?null:'Chưa có mã thư xác nhận từ Gmail; không tự gửi lại.',j.id).run()
 });
 const previous=await get('settings',setting);await mutate('settings',setting,{...result,backfilledLastReview,checkedAt:at},previous?.revision||null,a,goals?'Kiểm tra báo cáo mục tiêu':'Kiểm tra nhắc kỳ tăng bậc',crypto.randomUUID());return {...result,backfilledLastReview};
}
async function reminderHolidays(){
 const workspace=await get('car_workspace','main');
 return (workspace?.value?.admin?.holidays||[]).map((h:any)=>h.date);
}
export async function hrDirectorReminders(request:Request){
 try{
  const a=await actor(request);H.ensure(a.isOwner||a.isHr,'FORBIDDEN');
  const [cases,people,holidays,mode]=await Promise.all([all('cases'),all('reviewers'),reminderHolidays(),get('settings','mode')]);
  let created=0,sent=0,queued=0,uncertain=0;const blocked=new Set<string>();
  for(const c of cases){
   const at=new Date(),step=directorReminder(c,at,holidays);
   if(!step||!H.canWriteCaseOnWeb(c,mode?.value||{})||!people.some((p:any)=>U.hasDirectoryRole(p,'director')&&p.email.toLowerCase()===step.recipient&&!U.isSimulatedUser(p)))continue;
   const id=await digest([c.id,'ceo-reminder',step.version,step.submitted,step.recipient]);
   const meta={...step,kind:'ceo-reminder',caseId:c.id,id};
   const subject='[NHÂN SỰ SHINTUNG] Nhắc ký kết quả đánh giá / 評估結果簽核提醒 — '+c.employee.id;
   const body=['Hồ sơ đang chờ TỔNG GIÁM ĐỐC ký / 評估文件待總經理簽核',c.employee.id+' — '+c.employee.name,'Ngày HR trình / 人事呈送日: '+new Date(step.submitted).toLocaleDateString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}),'Vui lòng xem hồ sơ và ký hoặc trả bổ sung. / 請審閱並簽核或退回補充。',new URL('/?hrCase='+encodeURIComponent(c.id),request.url).href].join('\n');
   const guard=" WHERE EXISTS(SELECT 1 FROM hr_records WHERE dataset='cases' AND id=? AND revision=?)";
   const inserted=await DB().batch([
    DB().prepare("INSERT OR IGNORE INTO hr_outbox(id,case_id,recipient,subject,body,status,created_at) SELECT ?,?,?,?,?,'queued',?"+guard).bind(id,c.id,step.recipient,subject,body,at.toISOString(),c.id,c.revision),
    DB().prepare("INSERT OR IGNORE INTO hr_records(dataset,id,payload,revision,updated_at,mutation) SELECT 'mailmeta',?,?,1,?,?"+guard).bind(id,JSON.stringify(meta),at.toISOString(),id,c.id,c.revision)
   ]);
   created+=inserted[0].meta.changes;
   const delivery=await deliverCaseMail(c.id,id);sent+=delivery.sent;queued+=delivery.queued;uncertain+=delivery.uncertain;if(delivery.blocked)blocked.add(delivery.blocked);
  }
  return json({created,sent,queued,uncertain,blocked:[...blocked]});
 }catch(error:any){return json({error:error.message},400);}
}
export async function hrMaintenance(request:Request){
 try{const a=await actor(request);H.ensure(a.isOwner,'FORBIDDEN: Chỉ chủ hệ thống chạy lịch tự động.');
  const accountLinks=await linkExistingAccountsOnce(request,a);
  let salaryReminders:any;try{salaryReminders=await salaryMaintenance(request,a);}catch(error:any){salaryReminders={error:String(error.message||error)};}
  let carAssessmentMail:any;try{carAssessmentMail=await deliverCarAssessmentMail(undefined,a.isHr?a.email:undefined);}catch{carAssessmentMail={blocked:true};}
  let goalApprovals:any;try{goalApprovals=await deliverGoalApprovalMail();}catch{goalApprovals={blocked:'HR_SENDER_REQUIRED'};}
  let goalReports:any;try{goalReports=await salaryMaintenance(request,a,true);}catch(error:any){goalReports={error:String(error.message||error)};}
  H.ensure(await get('settings','rules'),'Chưa có quy tắc để tạo hồ sơ.');
  const url=new URL('/api/hr/due-drafts',request.url),headers=new Headers(request.headers);headers.set('origin',url.origin);headers.set('content-type','application/json');
  const response=await safe(new Request(url,{method:'POST',headers,body:JSON.stringify({requestId:crypto.randomUUID(),testMode:false})}));
  return json({...await response.json(),salaryReminders,goalReports,goalApprovals,carAssessmentMail,accountLinks},response.status);
 }catch(error:any){return json({error:error.message},403);}
}

export async function accountApi(request:Request){
 try{
  let id=request.headers.get('oai-authenticated-user-id'),email=request.headers.get('oai-authenticated-user-email')?.toLowerCase();
  if(E().HR_PREVIEW_MODE==='1'&&['127.0.0.1','localhost'].includes(new URL(request.url).hostname)){id='hr-local-preview';email=E().HR_PREVIEW_EMAIL||'hr-preview@sites.test';}
  H.ensure(id&&email,'AUTH_REQUIRED: Đăng nhập để xem thông tin tài khoản.');
  const bound=await DB().prepare('SELECT id,email FROM hr_actors WHERE id=? OR email=?').bind(id,email).all();H.ensure(bound.results.every((x:any)=>x.id===id&&x.email===email),'FORBIDDEN: Danh tính không khớp tài khoản đã liên kết.');
  const people=await all('reviewers'),p=people.find((x:any)=>x.active&&x.email.toLowerCase()===email),a={id,email,name:p?.name||email},url=new URL(request.url),action=url.pathname.split('/').at(-1);
  if(action==='directory'&&request.method==='GET'){H.ensure(p?.active||email===String(E().HR_OWNER_EMAIL||'').toLowerCase(),'FORBIDDEN: Tài khoản chưa thuộc danh mục người dùng chung.');const {users}=await readUserDirectory(people.filter((x:any)=>x.active&&!U.isSimulatedUser(x)));
   return json({users:users.map((x:any)=>({id:x.id,name:x.name,email:x.email,department:x.department,departmentId:x.departmentId,title:x.title,active:x.active,roles:x.roles}))});}
  const sig=await signature(a);
  if(action==='profile'&&request.method==='GET'){
   const roles=U.directoryRoles(p,E().HR_OWNER_EMAIL);
   const directorTasks=roles.includes('director')?directorBellTasks((await get('car_workspace','main'))?.value.cars||[]):[];
   return json({profile:{...a,department:p?.department||'',title:p?.title||'',roles},signature:sig,directorTasks,notificationDismissed:(await get('account_notifications',id))?.value.keys||[]});
  }
  if(action==='file'&&request.method==='GET'){const key=url.searchParams.get('key')||'';H.ensure(key.startsWith('hr-signatures/'+id+'/')||key===sig?.key,'FORBIDDEN: Chỉ xem ảnh chữ ký của chính tài khoản.');const file=await E().BUCKET.get(key);H.ensure(file,'Không tìm thấy chữ ký.');return new Response(file.body,{headers:{'Content-Type':file.httpMetadata?.contentType||'image/png','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});}
  H.ensure(request.method==='POST'&&request.headers.get('origin')===url.origin,'FORBIDDEN: Thao tác phải từ chính giao diện web.');
  if(action==='dismiss-notifications'){
   const body=await request.json(),keys=body.keys;H.ensure(Array.isArray(keys)&&keys.length<=1000&&keys.every((key:any)=>typeof key==='string'&&key.length>0&&key.length<=2000),'Danh sách thông báo không hợp lệ.');
   const old=await get('account_notifications',id),merged=[...new Set([...(old?.value.keys||[]),...keys])];H.ensure(merged.length<=5000,'Danh sách thông báo đã vượt giới hạn.');
   await mutate('account_notifications',id,{id,keys:merged,updatedAt:new Date().toISOString()},old?.revision||null,a,'Ẩn thông báo hiện có của chính tài khoản',crypto.randomUUID());return json({saved:true,keys:merged});
  }
  H.ensure(action==='signature','Không tìm thấy chức năng tài khoản.');
  const form=await request.formData(),file=form.get('file');H.ensure(file instanceof File&&file.size>0&&file.size<=1500000&&['image/png','image/jpeg'].includes(file.type),'Chữ ký cần là PNG/JPEG, tối đa 1,5 MB.');const bytes=new Uint8Array(await (file as File).arrayBuffer()),png=bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71,jpg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255;H.ensure(png||jpg,'Ảnh chữ ký không đúng định dạng.');
  const key='hr-signatures/'+id+'/'+crypto.randomUUID()+(png?'.png':'.jpg'),value={id,key,hash:await digest(Array.from(bytes)),updatedAt:new Date().toISOString()};await E().BUCKET.put(key,bytes,{httpMetadata:{contentType:png?'image/png':'image/jpeg'}});const old=await get('signatures',id);await mutate('signatures',id,value,old?.revision||null,a,'Lưu chữ ký dùng chung của tài khoản',crypto.randomUUID());return json({saved:true,signature:value});
 }catch(error:any){const message=String(error.message||'Không thể hoàn tất.');return json({error:message},message.startsWith('AUTH_REQUIRED')?401:message.startsWith('FORBIDDEN')?403:400);}
}

/** Native background sender: returns only server-queued, current workflow messages. */
async function claimCarNotifications(a:any,carId?:string,prefix='car-sign:'){
 const notices=prefix==='car-director:'?directorApprovalNotices:prefix==='car-hr-review:'?hrReviewNotices:participantInvitations;
 const where=carId?' AND case_id=?':'',params=carId?[prefix+carId]:[];
 const rows=(await DB().prepare("SELECT * FROM hr_outbox WHERE status='queued' AND case_id LIKE ?"+where+" ORDER BY created_at,id LIMIT 30").bind(prefix+'%',...params).all()).results;
 const messages=[];if(!rows.length)return messages;
 const workspace=await get('car_workspace','main'),people=await all('reviewers');
 for(const row of rows){
  const car=workspace?.value.cars.find((c:any)=>prefix+c.id===row.case_id);
  const review=prefix==='car-review:',handoff=['car-assessment:','car-assessment-step:','car-branch:'].includes(prefix);
  const payload=review&&workspace?reviewMailPayload(row,workspace.value,people,new URL(row.body.trim().split('\n').at(-1)).origin):null;
  const due=prefix==='car-stage:'?carStageJobs(car,people,'').some(j=>j.id===row.id&&j.recipient===row.recipient):review?!!payload:handoff?handoffMailStillDue(row,car):notices(car,people,'').some(j=>j.id===row.id&&j.recipient===row.recipient);
  if(!due){
   await DB().prepare("UPDATE hr_outbox SET status='skipped' WHERE id=? AND status='queued'").bind(row.id).run();continue;
  }
  const jobId=crypto.randomUUID(),at=new Date().toISOString(),job={id:jobId,messageId:row.id,caseId:row.case_id,recipient:row.recipient,state:'sending',claimedBy:a.id,senderEmail:a.email,claimedAt:at};
  const inserted=await DB().batch([
   DB().prepare("INSERT INTO hr_records(dataset,id,payload,revision,updated_at,mutation) SELECT 'mailjobs',?,?,1,?,? WHERE EXISTS(SELECT 1 FROM hr_outbox WHERE id=? AND status='queued') AND EXISTS(SELECT 1 FROM hr_records WHERE dataset='car_workspace' AND id='main' AND revision=?)").bind(jobId,JSON.stringify(job),at,jobId,row.id,workspace.revision),
   DB().prepare("UPDATE hr_outbox SET status='sending' WHERE id=? AND status='queued' AND EXISTS(SELECT 1 FROM hr_records WHERE dataset='mailjobs' AND id=?)").bind(row.id,jobId)
  ]);
  if(inserted[1].meta.changes===1)messages.push({jobId,from:a.email,to:row.recipient,subject:row.subject,body:row.body,payload:payload||notificationPayload(row)});
 }
 return messages;
}
// A deployment operator can authorize one replacement of a confirmed message.
// Claim it separately so the original receipt stays immutable, including on retries.
async function claimApprovedCopy(a:any, carId:string, providerId:string) {
 const prior=await DB().prepare("SELECT id,case_id,recipient,subject,body FROM hr_outbox WHERE case_id=? AND provider_id=? AND status='sent'").bind('car-sign:'+carId,providerId).first();
 if(!prior)return null;
 const workspace=await get('car_workspace','main');
 const car=workspace?.value.cars.find((c:any)=>String(c.id)===carId);
 const invitation=participantInvitations(car,await all('reviewers'),'').find(j=>j.id===prior.id&&j.recipient===prior.recipient);
 if(!invitation)return {messages:[],remaining:false,reason:'Phiếu đã đổi phiên bản hoặc người nhận không còn chờ ký.'};
 const copyId='car-sign-copy:'+await digest([prior.id,providerId]);
 const jobId=crypto.randomUUID(),at=new Date().toISOString();
 const job={id:jobId,messageId:copyId,originalMessageId:prior.id,caseId:prior.case_id,recipient:prior.recipient,state:'sending',claimedBy:a.id,senderEmail:a.email,claimedAt:at};
 const result=await DB().batch([
  DB().prepare("INSERT INTO hr_records(dataset,id,payload,revision,updated_at,mutation) SELECT 'mailjobs',?,?,1,?,? WHERE EXISTS(SELECT 1 FROM hr_records WHERE dataset='car_workspace' AND id='main' AND revision=?) AND NOT EXISTS(SELECT 1 FROM hr_outbox WHERE id=?)").bind(jobId,JSON.stringify(job),at,jobId,workspace.revision,copyId),
  DB().prepare("INSERT INTO hr_outbox(id,case_id,recipient,subject,body,status,created_at) SELECT ?,?,?,?,?,'sending',? WHERE EXISTS(SELECT 1 FROM hr_records WHERE dataset='mailjobs' AND id=?)").bind(copyId,prior.case_id,prior.recipient,prior.subject,prior.body,at,jobId)
 ]);
 if(!result[0].meta.changes||!result[1].meta.changes)return {messages:[],remaining:false,reason:'Lượt gửi lại đã được nhận hoặc hồ sơ vừa thay đổi.'};
 return {messages:[{jobId,from:a.email,to:prior.recipient,subject:prior.subject,body:prior.body,payload:notificationPayload(prior)}],remaining:false};
}
export async function hrClaimMail(request:Request,carId?:string,scope?:'car-sign'|'car-hr-review'|'car-director'){
 try{const a=await actor(request),sender=String(E().HR_MAIL_SENDER_EMAIL||'').trim().toLowerCase();const delegated=a.isHr&&!!a.email&&a.email===String(E().CAR_SIGN_DELEGATE_EMAIL||'').trim().toLowerCase();
  const carSignOnly=scope==='car-sign';
  if(scope==='car-hr-review'||scope==='car-director'){
   H.ensure(a.isHr&&(a.email===sender||isAdditionalCarHrSender(a.email,E().CAR_HR_REVIEW_SENDERS)),'FORBIDDEN: Gmail chưa được cấp quyền gửi thông báo HR cho CAR.');
   const messages=await claimCarNotifications(a,carId,scope+':');
   return json({messages,remaining:messages.length===30});
  }
  H.ensure(a.isOwner||a.isHr&&a.email===sender||delegated,'FORBIDDEN: Chỉ chủ hệ thống hoặc HR gửi thư chạy thông báo tự động.');
  const approvedReceipt=E().CAR_SIGN_COPY_RECEIPT;
  if(carId&&carSignOnly&&approvedReceipt&&(delegated||a.email===sender)){
   const copy=await claimApprovedCopy(a,carId,approvedReceipt);
   if(copy)return json(copy);
  }
  if((carId||carSignOnly||delegated&&a.email!==sender)&&(delegated||a.email===sender))return json({messages:await claimCarNotifications(a,carId),remaining:false});
  if(!sender||a.email!==sender)return json({messages:[],remaining:false,blocked:'Lịch gửi thư phải kết nối bằng tài khoản HR '+(sender||'đã thiết lập')+'. Chưa nhận hoặc gửi thư.'});
  const mode=(await get('settings','mode'))?.value||{},rows:any[]=(await DB().prepare("SELECT o.*,m.payload AS metadata FROM hr_outbox o JOIN hr_records m ON m.dataset='mailmeta' AND m.id=o.id WHERE o.status='queued' AND json_extract(m.payload,'$.kind')<>'ceo-reminder' ORDER BY o.created_at LIMIT 30").all()).results,people=await all('reviewers'),messages=[];
  for(const row of rows){const meta=JSON.parse(row.metadata),record=await get('cases',row.case_id),recipient=people.find((p:any)=>p.active&&p.email.toLowerCase()===row.recipient);
   if(meta.kind==='hr-due'&&!mode.sourceStopped&&!record?.value.workflowOwner)continue;const recipientRoleOk=recipient&&(meta.kind==='hr-sign'?U.hasDirectoryRole(recipient,'director'):['issue','hr-return'].includes(meta.kind)?U.hasDirectoryRole(recipient,'evaluator'):U.hasDirectoryRole(recipient,'hr')||recipient.email===String(E().HR_OWNER_EMAIL||'').toLowerCase());if(!recipientRoleOk||!currentMail(record?.value,meta)){await DB().prepare("UPDATE hr_outbox SET status='skipped',error='Hồ sơ đã chuyển bước hoặc người nhận không còn hợp lệ' WHERE id=? AND status='queued'").bind(row.id).run();continue;}
   const claimed=await DB().prepare("UPDATE hr_outbox SET status='sending' WHERE id=? AND status='queued'").bind(row.id).run();if(!claimed.meta.changes)continue;
   const jobId=crypto.randomUUID(),value={id:jobId,messageId:row.id,caseId:row.case_id,recipient:row.recipient,state:'sending',claimedBy:a.id,senderEmail:sender,claimedAt:new Date().toISOString()};
   await mutate('mailjobs',jobId,value,null,a,'Nhận thư để gửi tự động',jobId);
   messages.push({jobId,from:sender,to:row.recipient,subject:row.subject,body:row.body,payload:notificationPayload(row),replyTo:people.find((p:any)=>p.id==='DG08'&&U.hasDirectoryRole(p,'hr'))?.email||null});
  }
  if(!messages.length)messages.push(...await claimCarNotifications(a,undefined,'car-director:'));
  if(!messages.length)messages.push(...await claimCarNotifications(a,undefined,'car-hr-review:'));
  if(!messages.length)messages.push(...await claimCarNotifications(a));
  for(const prefix of ['car-stage:','car-review:','car-assessment:','car-assessment-step:','car-branch:'])if(!messages.length)messages.push(...await claimCarNotifications(a,undefined,prefix));
  return json({messages,remaining:messages.length===30,rule:'Chỉ gửi từng thư đã nhận một lần. Sau mỗi lần gửi phải ghi nhận kết quả; không tự gửi lại khi chưa xác định kết quả.'});
 }catch(error:any){return json({error:error.message},403);}
}
export async function hrMailReceipt(request:Request,input:any){
 try{const a=await actor(request),sender=String(E().HR_MAIL_SENDER_EMAIL||'').trim().toLowerCase();H.ensure(a.isOwner||a.isHr&&(a.email===sender||a.email===E().CAR_SIGN_DELEGATE_EMAIL||isAdditionalCarHrSender(a.email,E().CAR_HR_REVIEW_SENDERS)),'FORBIDDEN: Chỉ tài khoản gửi được ghi nhận kết quả.');H.ensure(typeof input.jobId==='string'&&['sent','uncertain'].includes(input.status),'Kết quả gửi không hợp lệ.');const job=await get('mailjobs',input.jobId);H.ensure(job,'Không có lượt gửi này.');H.ensure(!job.value.claimedBy||job.value.claimedBy===a.id,'FORBIDDEN: Chỉ tài khoản đã nhận lượt gửi ghi nhận kết quả.');if(job.value.state!=='sending')return json({alreadyRecorded:true,status:job.value.state});
  H.ensure(input.status!=='sent'||typeof input.providerMessageId==='string'&&input.providerMessageId.length>0&&input.providerMessageId.length<300,'Cần mã thư do Gmail trả về để ghi nhận đã gửi.');
  const at=new Date().toISOString(),nonce=crypto.randomUUID(),record={...job.value,state:input.status,completedAt:at,providerMessageId:input.providerMessageId||null,error:String(input.error||'').slice(0,1000)},stmt=DB().prepare("UPDATE hr_outbox SET status=?,sent_at=?,provider_id=?,error=? WHERE id=? AND status='sending' AND EXISTS(SELECT 1 FROM hr_records WHERE dataset='mailjobs' AND id=? AND mutation=?)").bind(input.status,input.status==='sent'?at:null,input.providerMessageId||null,input.status==='uncertain'?record.error||'Cần xác minh kết quả gửi':null,job.value.messageId,input.jobId,nonce);
  await mutate('mailjobs',input.jobId,record,job.revision,a,'Ghi nhận kết quả gửi tự động',nonce,[stmt]);return json({recorded:true,status:input.status});
 }catch(error:any){return json({error:error.message},403);}
}
export async function hrAuditStatus(request:Request){
 try{const a=await actor(request);H.ensure(a.isOwner,'FORBIDDEN: Chỉ chủ hệ thống xem đối chiếu chuyển đổi.');const employees=await all('employees'),people=await all('reviewers'),cases=await all('cases'),contracts=await all('contracts'),ruleValue=(await get('settings','rules'))?.value,actors=(await DB().prepare('SELECT id,email FROM hr_actors').all()).results,signatures=await all('signatures'),counts:any={};
  for(const c of cases)counts[c.state]=(counts[c.state]||0)+1;
  return json({counts:{employees:employees.length,users:people.length,cases:cases.length,contracts:contracts.length,byState:counts},mail:(await DB().prepare('SELECT status,COUNT(*) AS count FROM hr_outbox GROUP BY status').all()).results,accounts:people.filter((p:any)=>p.active).map((p:any)=>({id:p.id,name:p.name,email:p.email,roles:p.roles,hasSignature:signatures.some((s:any)=>actors.some((r:any)=>r.email===p.email&&r.id===s.id))})),dueErrors:employees.flatMap((e:any)=>{try{H.employeePlan(e,ruleValue);return [];}catch{return [{id:e.id,needsReview:true}];}})});
 }catch(error:any){return json({error:error.message},403);}
}
