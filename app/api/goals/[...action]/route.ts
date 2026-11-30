import {approvalMail,reportReviewMail} from '../../../../lib/goal-approval-mail.mjs';
import {deliverGoalApprovalMail} from '../../../../lib/goal-approval-delivery';
import {employeeGoalSummaries} from '../../../../lib/employee-goal-summary.mjs';
import {projectReporting,vnDay} from '../../../../lib/goal-reporting.mjs';
import {env} from 'cloudflare:workers';
import * as G from '../../../../lib/goals-domain.mjs';
import * as M from '../../../../lib/employee-master.mjs';
import * as U from '../../../../lib/user-directory.mjs';
const E=()=>env as any,db=()=>E().DB;
const json=(x:any,status=200)=>new Response(JSON.stringify(x),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
async function list(dataset:string){const r=await db().prepare('SELECT id,payload,revision FROM hr_records WHERE dataset=? ORDER BY id').bind(dataset).all();return r.results.map((r:any)=>({...JSON.parse(r.payload),id:r.id,revision:r.revision}));}
async function get(dataset:string,id:string){const r=await db().prepare('SELECT payload,revision FROM hr_records WHERE dataset=? AND id=?').bind(dataset,id).first();return r?{...JSON.parse(r.payload),id,revision:r.revision}:null;}
async function context(request:Request){
 const id=request.headers.get('oai-authenticated-user-id'),email=request.headers.get('oai-authenticated-user-email')?.toLowerCase();G.fail(id&&email,'GOAL_AUTH');
 const people=(await list('reviewers')).map((p:any)=>({...p,canApprove:p.id==='DG01'&&U.hasDirectoryRole(p,'director',E().HR_OWNER_EMAIL)}));const person=people.find((p:any)=>p.active&&p.email.toLowerCase()===email),owner=email===String(E().HR_OWNER_EMAIL||'').toLowerCase();G.fail(person||owner,'GOAL_FORBIDDEN');
 const actors=(await db().prepare('SELECT id,email FROM hr_actors WHERE id=? OR email=?').bind(id,email).all()).results;G.fail(actors.every((r:any)=>r.id===id&&r.email===email),'GOAL_FORBIDDEN');
 return {people,a:{id,email,personId:person?.id||'owner:'+id,name:person?.name||email,isOwner:owner,isDirector:!!person?.canApprove,isHr:owner||U.hasDirectoryRole(person,'admin')||U.hasDirectoryRole(person,'hr')}};
}
async function save(dataset:string,id:string,value:any,expected:number,a:any,operation:string,mail:any=null){
 const now=new Date().toISOString(),nonce=crypto.randomUUID(),old=await get(dataset,id);G.fail((old?.revision||0)===expected,'GOAL_CONFLICT');const clean={...value};delete clean.revision;const payload=JSON.stringify(clean);G.fail(payload.length<=800000,'GOAL_SIZE');
 const uniqueField=dataset==='employees'&&value.masterUserId?'masterUserId':null;
 const unique=uniqueField?" AND NOT EXISTS(SELECT 1 FROM hr_records WHERE dataset='employees' AND id<>? AND json_extract(payload,'$.masterUserId')=?)":dataset==='goal_profiles'&&value.userId?" AND NOT EXISTS(SELECT 1 FROM hr_records WHERE dataset='goal_profiles' AND id<>? AND json_extract(payload,'$.userId')=?)":'';
 const extra=unique?[id,uniqueField?clean.masterUserId:clean.userId]:[];
 const stmt=old?db().prepare('UPDATE hr_records SET payload=?,revision=revision+1,updated_at=?,mutation=? WHERE dataset=? AND id=? AND revision=?'+unique).bind(payload,now,nonce,dataset,id,expected,...extra):db().prepare('INSERT OR IGNORE INTO hr_records(dataset,id,payload,revision,updated_at,mutation) SELECT ?,?,?,1,?,? WHERE 1=1'+unique).bind(dataset,id,payload,now,nonce,...extra);
 const audit=db().prepare('INSERT INTO hr_audit(id,dataset,record_id,actor_id,actor_email,operation,before_json,after_json,at) SELECT ?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM hr_records WHERE dataset=? AND id=? AND mutation=?)').bind(nonce,dataset,id,a.id,a.email,operation,old?JSON.stringify(old):null,payload,now,dataset,id,nonce);
 const extraMail=mail?[db().prepare("INSERT OR IGNORE INTO hr_outbox(id,case_id,recipient,subject,body,status,created_at) SELECT ?,?,?,?,?,'queued',? WHERE EXISTS(SELECT 1 FROM hr_records WHERE dataset=? AND id=? AND mutation=?)").bind(mail.id,mail.caseId,mail.recipient,mail.subject,mail.body,now,dataset,id,nonce)]:[];
 const r=await db().batch([stmt,audit,...extraMail]);G.fail(r[0].meta.changes===1,'GOAL_CONFLICT');return {...clean,revision:expected+1};
}

async function sharedGoalProfiles(){const raw=await list('goal_profiles'),roster=await get('goal_settings','roster'),employees=M.sharedEmployees(await list('employees'),roster,raw);return G.rosterContext(employees,raw,{...(roster||{programStart:'2027-01-01',initialDayPolicy:'exempt'}),rows:employees.map((e:any)=>({...e,nextReview:e.salaryNextReview}))}).profiles.filter((p:any)=>employees.some((e:any)=>e.id===p.id));}

async function run(request:Request){
 const {a,people}=await context(request),url=new URL(request.url),path=url.pathname.replace('/api/goals/','');
 if(request.method==='GET'){
 if(path==='master'){G.fail(a.isHr,'GOAL_FORBIDDEN');const [rules,rawEmployees,roster,rawProfiles,projects]=await Promise.all([get('settings','rules'),list('employees'),get('goal_settings','roster'),list('goal_profiles'),list('goal_projects')]);const departments=await M.departmentDirectory(db());const shared=M.sharedEmployees(rawEmployees,roster,rawProfiles,true).map((e:any)=>({...e,...M.editableDepartment(e,departments)})),summaries=employeeGoalSummaries(shared,rawProfiles,projects,roster);const employees=shared.map((e:any)=>({...e,assessment:M.contractAssessment(e,rules),goalSummary:summaries.get(e.id)}));return json({employees,sampleReassessment:G.sampleEmployeeOverview([...G.resultDemoProjects(),...G.reviewScenarioProjects(),G.groupReviewScenario()]).find((e:any)=>e.id==='SAMPLE-WALK'),departments,contacts:people.filter((p:any)=>p.active).map((p:any)=>({id:p.id,name:p.name})),actor:a});}
 if(path==='bootstrap'){
 const [projects,rawProfiles,rawEmployees,calendar,roster,reportIssues]=await Promise.all([list('goal_projects'),list('goal_profiles'),list('employees'),get('goal_settings','calendar'),get('goal_settings','roster'),list('goal_report_issues')]);
 const departments=await M.departmentDirectory(db());const shared=M.sharedEmployees(rawEmployees,roster,rawProfiles).map((e:any)=>({...e,...M.trackingDepartment(e,departments)}));const {employees,profiles}=G.rosterContext(shared,rawProfiles,{...(roster||{programStart:'2027-01-01',initialDayPolicy:'exempt'}),rows:shared.filter((e:any)=>e.workBlock==='office'&&e.status==='Đang làm').map((e:any)=>({...e,nextReview:e.salaryNextReview}))});const eligibleIds=new Set(shared.filter((e:any)=>e.workBlock==='office'&&e.status==='Đang làm').map((e:any)=>e.id));
 const employeesById=new Map(shared.map((e:any)=>[e.id,e] as const));
 const linkedEmployees=new Map(shared.filter((e:any)=>e.masterUserId).map((e:any)=>[e.masterUserId,e] as const));
 const approvalMails=(await db().prepare("SELECT id,status FROM hr_outbox WHERE case_id LIKE 'goal-approval:%'").all()).results;
 const currentProjects=projects.filter((p:any)=>G.canSee(p,a)).map((p:any)=>p.sample?p:{...p,members:p.members.map((m:any)=>({...m,name:employeesById.get(m.employeeId)?.name??m.name}))});
 const visible=[...currentProjects,...(a.isHr?[...G.resultDemoProjects(),...G.reviewScenarioProjects(),G.groupReviewScenario()]:[])],myProfiles=profiles.filter((p:any)=>eligibleIds.has(p.id)&&(a.isHr||p.userId===a.personId)),results=myProfiles.map((p:any)=>({...p,reviewCheck:G.reviewEligibility(p,projects.flatMap((x:any)=>G.awards(x)).filter((x:any)=>x.employeeId===p.id),vnDay(),projects),summary:G.cycleSummary(p,projects.flatMap((x:any)=>G.awards(x)).filter((x:any)=>x.employeeId===p.id))}));
 return json({actor:a,roster:a.isHr?roster:null,employeeGoals:G.employeeOverview(a.isHr?employees.filter((e:any)=>eligibleIds.has(e.id)):myProfiles,myProfiles,visible),sampleEmployees:a.isHr?G.sampleEmployeeOverview(visible):[],projects:visible.map((p:any)=>({...p,reports:p.reports.map((r:any)=>({...r,reviewMailStatus:approvalMails.find((m:any)=>m.id===r.reviewMailId)?.status||null})),reassessments:profiles.filter((x:any)=>x.reassessment?.projectId===p.id&&p.members.some((m:any)=>m.employeeId===x.id)).map((x:any)=>({...x.reassessment,employeeName:x.name})),approvalMailStatus:approvalMails.find((m:any)=>m.id===p.approvalMailId)?.status||null,resultApprovalMailStatus:approvalMails.find((m:any)=>m.id===p.resultApprovalMailId)?.status||null,suggestedPoints:G.scoreOptions(p.kind,p.mode,p.start,p.due),reporting:projectReporting(p,p.sample?'2027-07-01':vnDay(),reportIssues),...(p.sample?{sampleAwards:G.awards(p,true)}:{})})),profiles:results,employees:(a.isHr?employees:[]).filter((e:any)=>eligibleIds.has(e.id)).map((e:any)=>({id:e.id,name:e.name,department:e.department,joined:e.hire||''})),contacts:people.filter((p:any)=>p.active).map((p:any)=>({id:p.id,name:linkedEmployees.get(p.id)?.name??p.name,department:linkedEmployees.get(p.id)?.department??p.department,canApprove:p.canApprove})),members:profiles.filter((p:any)=>eligibleIds.has(p.id)&&people.some((u:any)=>u.active&&u.id===p.userId)).map((p:any)=>({id:p.id,name:p.name,userId:p.userId,department:p.department})),calendar});
 }
 if(path==='file'){const p=await get('goal_projects',url.searchParams.get('project')||'');G.fail(p&&G.canSee(p,a),'GOAL_FORBIDDEN');const f=p.attachments?.find((f:any)=>f.id===url.searchParams.get('id'));G.fail(f,'GOAL_NOT_FOUND');const object=await E().BUCKET.get(f.key);G.fail(object,'GOAL_NOT_FOUND');return new Response(object.body,{headers:{'Content-Type':f.type,'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(f.name),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});}
 return json({error:'GOAL_NOT_FOUND'},404);
 }
 G.fail(request.method==='POST'&&request.headers.get('origin')===url.origin,'GOAL_FORBIDDEN');
 if(path==='upload'){
 const f=await request.formData(),p=await get('goal_projects',String(f.get('project')||'')),file=f.get('file');G.fail(p&&(G.isMember(p,a)||p.sample&&p.simulationReady&&a.isHr||G.canEdit(p,a)&&String(f.get('purpose'))==='submit-result')&&['pending','active','changes','submitted','result-pending'].includes(p.status),'GOAL_FORBIDDEN');G.fail(file instanceof File&&file.size>0&&file.size<=10*1024*1024,'GOAL_FILE_INVALID');
 const data=file as File;G.fail(['application/pdf','image/png','image/jpeg','image/webp','text/plain','text/csv','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(data.type),'GOAL_FILE_INVALID');G.fail((p.attachments||[]).length<40,'GOAL_SIZE');const id=crypto.randomUUID(),key='goals/'+p.id+'/'+id;await E().BUCKET.put(key,data.stream(),{httpMetadata:{contentType:data.type}});
 try{p.attachments.push({id,key,name:data.name.slice(0,200),type:data.type,size:data.size,at:new Date().toISOString(),by:a.name});const result=await save('goal_projects',p.id,p,Number(f.get('revision')),a,'goal-upload');return json({project:result});}catch(e){await E().BUCKET.delete(key);throw e;}
 }
 const input:any=await request.json();
 if(path==='walkthrough'){
 G.fail(a.isHr,'GOAL_FORBIDDEN');const old=await get('goal_projects',G.WALKTHROUGH_ID);
 if(input.action==='open'&&old)return json(old);
 G.fail(['open','next','reset'].includes(input.action),'GOAL_ACTION_INVALID');
 const value=input.action==='next'?G.advanceWalkthrough(old):G.newWalkthrough(a);
 return json(await save('goal_projects',G.WALKTHROUGH_ID,value,Number(input.revision||0),a,'goal-walkthrough-'+input.action));
 }
 if(path==='sample-progress'){
 G.fail(a.isHr,'GOAL_FORBIDDEN');const ids=[];
 for(const id of ['goal-sample-individual-2027','goal-sample-team-2027']){const p=await get('goal_projects',id);G.fail(p?.sample,'GOAL_SAMPLE_SETUP');if(!p.simulationReady)await save('goal_projects',id,G.progressSample(p),p.revision,a,'goal-sample-progress');ids.push(id);}
 return json({ids});
 }
 if(path==='review-preview'){
 G.fail(a.isOwner,'GOAL_FORBIDDEN');const p=await get('goal_projects',input.id)||[...G.resultDemoProjects(),...G.reviewScenarioProjects(),G.groupReviewScenario()].find((x:any)=>x.id===input.id);G.fail(p?.sample,'GOAL_SAMPLE_SETUP');return json(G.reviewPreview(p,input.steps||[]));
 }
 if(path==='sample-action'){
 G.fail(a.isHr,'GOAL_FORBIDDEN');const p=await get('goal_projects',input.id);G.fail(p?.sample&&p.simulationReady&&!p.walkthrough,'GOAL_SAMPLE_SETUP');return json(await save('goal_projects',p.id,G.sampleTransition(p,input),Number(input.revision),a,'goal-simulation-'+input.action));
 }
 if(path==='samples'){
 G.fail(a.isHr,'GOAL_FORBIDDEN');const result=[];
 for(const p of G.sampleProjects(a)){let existing=await get('goal_projects',p.id);if(!existing){try{existing=await save('goal_projects',p.id,p,0,a,'goal-samples');}catch(e){existing=await get('goal_projects',p.id);if(!existing)throw e;}}result.push(existing.id);}
 return json({ids:result});
 }
 if(path==='master-cancel'||path==='master-delete'){
  G.fail(a.isHr,'GOAL_FORBIDDEN');
  const id=String(input.id||'');
  const [raw,roster,profile]=await Promise.all([get('employees',id),get('goal_settings','roster'),get('goal_profiles',id)]);
  const row=roster?.rows?.find((e:any)=>e.id===id);
  if(!raw&&!row)return json({removed:true});
  const employee=M.sharedEmployees(raw?[raw]:[],{...roster,rows:row?[row]:[]},profile?[profile]:[],true)[0];
  G.fail(employee.name===input.name&&employee.revision===input.revision,'GOAL_CONFLICT');
  if(path==='master-cancel'){
   if(employee.profileCancelled)return json({cancelled:true});
   await save('employees',id,{...employee,sharedMaster:true,profileCancelled:true},employee.revision,a,'cancel-employee-profile');
   return json({cancelled:true});
  }
  const nonce=crypto.randomUUID(),at=new Date().toISOString();
  // The audit insert gates both directory updates in the same D1 transaction.
  const audit=db().prepare(`INSERT INTO hr_audit(id,dataset,record_id,actor_id,actor_email,operation,before_json,after_json,at)
   SELECT ?,'employees',?,?,?,'delete-employee-profile',?,'null',?
   WHERE COALESCE((SELECT revision FROM hr_records WHERE dataset='employees' AND id=?),0)=?
   AND COALESCE((SELECT revision FROM hr_records WHERE dataset='goal_settings' AND id='roster'),0)=?`)
   .bind(nonce,id,a.id,a.email,JSON.stringify(employee),at,id,employee.revision,roster?.revision||0);
  const gate='EXISTS(SELECT 1 FROM hr_audit WHERE id=?)';
  const writes=[audit,db().prepare("DELETE FROM hr_records WHERE dataset='employees' AND id=? AND "+gate).bind(id,nonce)];
  if(row){
   const next={...roster,rows:roster.rows.filter((e:any)=>e.id!==id)};
   delete next.revision;
   writes.push(db().prepare("UPDATE hr_records SET payload=?,revision=revision+1,mutation=?,updated_at=? WHERE dataset='goal_settings' AND id='roster' AND "+gate).bind(JSON.stringify(next),nonce,at,nonce));
  }
  const result=await db().batch(writes);
  G.fail(result[0].meta.changes===1,'GOAL_CONFLICT');
  return json({removed:true});
 }
 if(path==='master-save'){
 G.fail(a.isHr,'GOAL_FORBIDDEN');const raw=await list('employees'),roster=await get('goal_settings','roster'),profiles=await list('goal_profiles'),all=M.sharedEmployees(raw,roster,profiles,true),old=all.find((e:any)=>e.id===input.value?.id);
 G.fail(!input.linkOnly||old,'GOAL_NOT_FOUND');
 const value=input.linkOnly?{...old,masterUserId:String(input.value.masterUserId||''),sharedMaster:true}:M.validateMaster(input.value,old,people,all);
 if(input.linkOnly){G.fail(people.some((p:any)=>p.active&&p.id===value.masterUserId),'GOAL_LINK_REQUIRED');G.fail(!all.some((e:any)=>e.id!==value.id&&e.masterUserId===value.masterUserId)&&!profiles.some((p:any)=>p.id!==value.id&&p.userId===value.masterUserId),'GOAL_LINK_DUPLICATE');}
 if(!input.linkOnly)Object.assign(value,M.selectedDepartment(input.value,old,await M.departmentDirectory(db())));
 const assessmentRules=await get('settings','rules'),assessment=M.contractAssessment(value,assessmentRules);G.fail(!value.contractType||!assessmentRules||!assessment.error,'MASTER_CONTRACT_INVALID');
 const oldProfile=profiles.find((p:any)=>p.id===value.id),projects=await list('goal_projects');G.fail(!old||old.masterUserId===value.masterUserId||!projects.some((p:any)=>p.members.some((m:any)=>m.employeeId===value.id)),'GOAL_LINK_LOCKED');
 return json(await save('employees',value.id,value,Number(input.revision||0),a,'shared-employee-save'));
 }
 if(path==='roster'){G.fail(a.isHr,'GOAL_FORBIDDEN');const value=G.validateGoalRoster(input);return json(await save('goal_settings','roster',value,Number(input.revision||0),a,'goal-roster-import'));}
 if(path==='master-leave'){
 G.fail(a.isHr,'GOAL_FORBIDDEN');const employees=M.sharedEmployees(await list('employees'),await get('goal_settings','roster'),await list('goal_profiles')),old=employees.find((e:any)=>e.id===input.id);G.fail(old,'GOAL_NOT_FOUND');
 const periods=G.validateGoalLeave(input);return json(await save('employees',input.id,{...old,leavePeriods:periods,leaveUpdatedAt:new Date().toISOString(),leaveUpdatedBy:a.name,leaveChangeReason:String(input.reason).trim()},Number(input.revision||0),a,'shared-employee-leave-update'));
 }
 if(path==='profile'){
 G.fail(a.isHr,'GOAL_FORBIDDEN');const roster=await get('goal_settings','roster'),rawEmployee=await get('employees',input.id),employee=rawEmployee?.sharedMaster?rawEmployee:roster?.rows?.find((e:any)=>e.id===input.id)||rawEmployee,old=G.rosterContext(employee?[employee]:[],(await list('goal_profiles')),roster).profiles.find((p:any)=>p.id===input.id),profile=G.validateProfile(input,employee,people,old);const profiles=await list('goal_profiles');G.fail(!profiles.some((p:any)=>p.id!==input.id&&p.userId===profile.userId),'GOAL_LINK_DUPLICATE');
 const projects=await list('goal_projects');G.fail(!old||old.userId===profile.userId||!projects.some((p:any)=>p.members.some((m:any)=>m.employeeId===old.id)),'GOAL_LINK_LOCKED');
 if(old?.cycle&&JSON.stringify(old.cycle)!==JSON.stringify(profile.cycle))G.fail(!projects.flatMap((p:any)=>G.awards(p)).some((x:any)=>x.employeeId===old.id),'GOAL_CYCLE_LOCKED');
 return json(await save('goal_profiles',input.id,profile,Number(input.revision||0),a,'goal-profile'));
 }
 if(path==='reassessment'){
 const project=await get('goal_projects',input.projectId),p=(await sharedGoalProfiles()).find((p:any)=>p.id===input.id);G.fail(project&&!project.sample&&p,'GOAL_NOT_FOUND');const value=G.recordReassessment(p,project,input,a);return json(await save('goal_profiles',p.id,value,Number(p.revision||0),a,'goal-director-reassessment'));
 }
 if(path==='cycle'){
 G.fail(a.isHr,'GOAL_FORBIDDEN');const p=(await sharedGoalProfiles()).find((p:any)=>p.id===input.id);G.fail(p?.cycle&&p.status==='Đang làm','GOAL_DATE_INVALID');G.fail(!input.expectedReview||input.expectedReview===(G.activeReassessment(p)?.date||p.cycle.end),'GOAL_CONFLICT');G.fail(input.note?.trim()&&G.date(input.date),'GOAL_NOTE_REQUIRED');
 if(input.action==='reassess'){G.fail(false,'GOAL_REASSESS_REVIEW_REQUIRED');}
 else{G.fail(input.action==='promote'&&input.confirmed===true&&input.date>=(G.activeReassessment(p)?.date||p.cycle.end)&&input.date<=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}),'GOAL_DATE_INVALID');const allAwards=(await list('goal_projects')).flatMap((x:any)=>G.awards(x)).filter((x:any)=>x.employeeId===p.id);p.history.push({reassessment:p.reassessment||null,leavePeriods:(p.leavePeriods||[]).map((x:any)=>({...x})),cycle:{...p.cycle,closedAt:new Date().toISOString()},summary:G.cycleSummary({...p,cycle:{...p.cycle,closedAt:new Date().toISOString()}},allAwards),promotedAt:input.date,note:input.note,by:a.name});p.cycle={openedAt:new Date().toISOString(),start:p.cycle.end,end:G.addMonths(p.cycle.end,24),nextReview:G.addMonths(p.cycle.end,24),lastReview:input.date,target:10,reason:''};p.reassessmentNote='';p.reassessment=null;}
 p.cycleUpdatedAt=new Date().toISOString();return json(await save('goal_profiles',input.id,p,Number(input.revision),a,'goal-'+input.action));
 }
 if(path==='calendar'){G.fail(a.isHr,'GOAL_FORBIDDEN');G.fail(input.confirmed===true&&Array.isArray(input.workdays)&&input.workdays.length&&input.workdays.every((d:any)=>Number.isInteger(d)&&d>=0&&d<=6)&&Array.isArray(input.holidays)&&input.holidays.every((d:any)=>G.date(d)),'GOAL_DATE_INVALID');return json(await save('goal_settings','calendar',{workdays:[...new Set(input.workdays)],holidays:input.holidays,confirmed:true},Number(input.revision||0),a,'goal-calendar'));}
 if(path==='save'){
 const old=input.id?await get('goal_projects',input.id):null;G.fail(!input.id||old,'GOAL_NOT_FOUND');if(old)G.fail(G.canEdit(old,a)&&['draft','returned'].includes(old.status),'GOAL_FORBIDDEN');G.fail(typeof input.expectedResult==='string'&&input.expectedResult.trim(),'GOAL_EXPECTED_RESULT_REQUIRED');const plan=G.validatePlan(input,people,(await sharedGoalProfiles()).filter((p:any)=>p.workBlock==='office'&&p.status==='Đang làm'));G.fail(a.isHr||plan.ownerId===a.personId,'GOAL_FORBIDDEN');
 const id=old?.id||crypto.randomUUID(),now=new Date().toISOString(),p={...old,...plan,sample:false,id,status:old?.status||'draft',createdAt:old?.createdAt||now,updatedAt:now,reports:[],submissions:[],attachments:[],events:[...(old?.events||[]),{at:now,actor:a.name,action:'save'}]};return json(await save('goal_projects',id,p,Number(input.revision||0),a,'goal-save'));
 }
 if(path==='action'){const p=await get('goal_projects',input.id);G.fail(p&&G.canSee(p,a),'GOAL_FORBIDDEN');G.fail(!p.sample,'GOAL_SAMPLE_SETUP');if(p.mode==='team'&&['accept','request-evidence'].includes(input.action))G.fail(Array.isArray(input.memberReviews),'GOAL_MEMBER_REVIEW_REQUIRED');if(p.mode==='team'&&input.action==='submit-result')G.fail(Array.isArray(input.memberResults),'GOAL_MEMBER_RESULTS_REQUIRED');if(['approve','approve-result','return-result','return-plan'].includes(input.action))G.fail(a.isOwner||people.some((u:any)=>u.id===a.personId&&u.canApprove),'GOAL_FORBIDDEN');const calendar=await get('goal_settings','calendar'),next=G.transition(p,input,a,calendar),mail=input.action==='send-report-review'?reportReviewMail(next,input.reportId,people.find((u:any)=>u.id===p.reviewerId),url.origin):['submit','accept'].includes(input.action)?approvalMail(next,people.find((u:any)=>u.id===p.approverId),Number(input.revision)+1,url.origin,input.action==='submit'?'registration':'result'):null;if(mail){if(input.action==='send-report-review')next.reports.find((r:any)=>r.id===input.reportId).reviewMailId=mail.id;else next[input.action==='submit'?'approvalMailId':'resultApprovalMailId']=mail.id;}const saved=await save('goal_projects',p.id,next,Number(input.revision),a,'goal-'+input.action,mail);if(mail){try{await deliverGoalApprovalMail(mail.id);}catch{/* Saved atomically; daily maintenance retries queued mail. */}}return json(saved);}
 return json({error:'GOAL_NOT_FOUND'},404);
}
export async function GET(request:Request){try{return await run(request);}catch(e:any){return json({error:(e.message?.startsWith('GOAL_')||e.message?.startsWith('MASTER_'))?e.message:'GOAL_SERVER'},e.message==='GOAL_AUTH'?401:e.message==='GOAL_FORBIDDEN'?403:400);}}
export const POST=GET;
