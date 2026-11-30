import * as Reminder from '../../lib/hr-director-reminder.mjs';
import * as Stage from '../../lib/car-stage-mail.mjs';
import * as Review from '../../lib/review-workflow.mjs';
import * as SharedCar from '../../lib/car-shared-domain.mjs';
import * as CarMail from '../../lib/car-assessment-mail.mjs';
import * as GoalMail from '../../lib/goal-approval-mail.mjs';
import * as Summaries from '../../lib/employee-goal-summary.mjs';
import * as GR from '../../lib/goal-reporting.mjs';
import * as Links from '../../lib/existing-account-links.mjs';
import * as G from '../../lib/goals-domain.mjs';
import * as S from '../../lib/salary-reminders.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {DatabaseSync} from 'node:sqlite';
import ts from 'typescript';
import * as EM from '../../lib/employee-master.mjs';
import * as H from '../../lib/hr-domain.mjs';
import * as U from '../../lib/user-directory.mjs';
import * as D from '../../lib/hr-mail-delivery.mjs';
import * as M from '../../lib/hr-workflow-mail.mjs';
const rules={weights:[.3,.35,.15,.2],threshold:60,keep:7,conditional:6,beginMonths:1,submitDays:10,hrDays:7,trialBegin:7,trialSubmit:3,trialApproval:0,trialLongLimit:1.5,cutoff:10,offsetEarly:1,offsetLate:2,firstMonths:6,secondMonths:36,maxFixed:2};
const routeSource=fs.readFileSync(new URL('../../app/api/hr/[...action]/route.ts',import.meta.url),'utf8');
const compiled=ts.transpileModule(routeSource,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
function fixture(clock){
 const db=new DatabaseSync(':memory:');db.exec(fs.readFileSync(new URL('../../drizzle/0000_lyrical_mandrill.sql',import.meta.url),'utf8'));
 const queries=[];const prep=(sql,args=[])=>({bind(...values){return prep(sql,values);},async first(){queries.push(sql);return db.prepare(sql).get(...args)||null;},async all(){queries.push(sql);return {results:db.prepare(sql).all(...args)};},async run(){queries.push(sql);const r=db.prepare(sql).run(...args);return {meta:{changes:Number(r.changes)}};}});
 const DB={prepare:prep,async batch(rows){db.exec('BEGIN');try{const values=[];for(const row of rows)values.push(await row.run());db.exec('COMMIT');return values;}catch(e){db.exec('ROLLBACK');throw e;}}};
 const sent=[];let provider='success',profileEmail='hr@example.test';const mailer={async getContext(){return {status:'success',connectors:[{connectorId:'connector_2128aebfecb84f64a069897515042a44',policy:'enabled',tools:[{actionName:'send_email'},{actionName:'get_profile'}]}]};},async invoke(connector,action,input){if(action==='get_profile')return {status:'success',result:{structuredContent:{email:profileEmail}}};sent.push(input);return provider==='success'?{status:'success',result:{structuredContent:{id:'fake-provider-'+sent.length}}}:{status:provider,message:'Simulated failure'};}};
 const runtimeEnv={DB,BUCKET:{},HR_OWNER_EMAIL:'hr@example.test',HR_MAIL_SENDER_EMAIL:'hr@example.test'};const exports={},goalExports={},context={exports,require:name=>name.endsWith('hr-director-reminder.mjs')?Reminder:name==='cloudflare:workers'?{env:runtimeEnv}:name.endsWith('chatgpt-auth')?{chatGPTSignInPath:()=>'/signin'}:name.endsWith('lib/connectors')?{connectorsForRequest:()=>mailer}:name.endsWith('existing-account-links.mjs')?Links:name.endsWith('/goals/[...action]/route')?goalExports:name.endsWith('car-shared-domain.mjs')?SharedCar:name.endsWith('car-stage-mail.mjs')?Stage:name.endsWith('review-workflow.mjs')?Review:name.endsWith('car-assessment-mail.mjs')?CarMail:name.endsWith('goal-approval-mail.mjs')?GoalMail:name.endsWith('employee-goal-summary.mjs')?Summaries:name.endsWith('goal-approval-delivery')?{deliverGoalApprovalMail:async()=>({sent:0})}:name.endsWith('car-assessment-delivery')?{deliverCarAssessmentMail:async()=>({sent:0})}:name.endsWith('goal-reporting.mjs')?GR:name.endsWith('goals-domain.mjs')?G:name.endsWith('salary-reminders.mjs')?{...S,salaryMailWindow:()=>S.salaryMailWindow(new Date(clock||Date.now()))}:name.endsWith('employee-master.mjs')?EM:name.endsWith('hr-domain.mjs')?H:name.endsWith('user-directory.mjs')?U:name.endsWith('hr-mail-delivery.mjs')?D:name.endsWith('hr-workflow-mail.mjs')?M:(()=>{throw Error(name);})(),Date:clock?class extends Date{constructor(...args){super(...(args.length?args:[clock]));}static now(){return new Date(clock).getTime();}}:Date,Request,Response,Headers,URL,crypto,TextEncoder,Uint8Array,File,FormData,structuredClone,console};const goalContext={...context,exports:goalExports};vm.createContext(goalContext);vm.runInContext(ts.transpileModule(fs.readFileSync(new URL('../../app/api/goals/[...action]/route.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,goalContext);vm.createContext(context);vm.runInContext(compiled,context);
 const put=(dataset,id,value)=>db.prepare('INSERT OR REPLACE INTO hr_records VALUES(?,?,?,1,?,?)').run(dataset,id,JSON.stringify({...value,id}),new Date().toISOString(),'fixture');
 const people=Array.from({length:5},(_,i)=>({id:'R'+i,name:'Rater '+i,email:'r'+i+'@example.test',active:true,roles:['evaluator']}));people.push({id:'DG08',name:'HR fixture',email:'hr@example.test',active:true,roles:['hr','evaluator']},{id:'CEO',name:'Director fixture',email:'ceo@example.test',active:true,roles:['director','evaluator']});people.forEach(p=>{put('reviewers',p.id,p);put('signatures','actor-'+p.id,{key:'fixture/'+p.id+'.png'});});
 put('settings','rules',rules);put('settings','mode',{enabled:false,sourceStopped:false});
 const slots=[0,1,2,3,4,5].map((n,i)=>({group:[0,1,1,1,2,3][i],reviewerId:people[n].id}));put('defaults','Line A',{slots});put('defaults','Văn phòng',{slots:[0,1,1,1,2,3].map(group=>({group,reviewerId:''}))});
 const employee=id=>({id,name:'Employee fixture '+id,hire:'2026-10-01',department:id==='EMP2'?'Office':'Line A',title:'Fixture position',contractType:'HĐ thử việc',months:1,status:'Đang làm'});put('employees','EMP1',employee('EMP1'));put('employees','EMP2',employee('EMP2'));
 const request=(path,body,person=people[5])=>new Request('https://fixture.test/api/hr/'+path,{method:body===undefined?'GET':'POST',headers:{'oai-authenticated-user-id':'actor-'+person.id,'oai-authenticated-user-email':person.email,origin:'https://fixture.test','content-type':'application/json'},body:body===undefined?undefined:JSON.stringify({requestId:crypto.randomUUID(),...body})});
 const api=async(path,body,person)=>{const r=await (body===undefined?exports.GET:exports.POST)(request(path,body,person));return {status:r.status,...await r.json()};};
 const record=(dataset,id)=>{const r=db.prepare('SELECT * FROM hr_records WHERE dataset=? AND id=?').get(dataset,id);return r?{...JSON.parse(r.payload),revision:r.revision}:null;};
 const cases=()=>db.prepare("SELECT id FROM hr_records WHERE dataset='cases'").all().map(r=>record('cases',r.id));
 return {runtimeEnv,queries,api,db,sent,people,slots,record,cases,request,exports,put,setSenderEmail:value=>runtimeEnv.HR_MAIL_SENDER_EMAIL=value,setProfileEmail:value=>profileEmail=value,setProvider:value=>provider=value};
}
async function issue(f,c){return f.api('case-action',{id:c.id,revision:c.revision,action:'issue',certified:true,webManaged:true});}
async function submitAll(f,id,score=7){for(const index of [5,0,1,2,3,4]){const c=f.record('cases',id),a=c.assignments[index],p=f.people.find(p=>p.email===a.email),r=await f.api('respond',{id,revision:c.revision,assignmentId:a.id,action:'submit',certified:true,scores:c.criteria[a.group].map(()=>score),notes:[]},p);assert.equal(r.status,200,JSON.stringify(r));}}
test('daily job creates complete and incomplete drafts once, creates HR notices atomically and never sends email',async()=>{const f=fixture();const first=await f.exports.hrMaintenance(f.request('maintenance',{}));const r=await first.json();assert.equal(first.status,200,JSON.stringify(r));assert.equal(r.created.length,2);assert.equal(r.skipped.length,0);assert.equal(f.cases().find(c=>c.employee.id==='EMP2').assignments.filter(a=>!a.email).length,6);assert.equal(f.sent.length,0);assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM hr_outbox').get().n,2);const second=await f.api('due-drafts',{testMode:false});assert.equal(second.created.length,0);assert.equal(second.alreadyExists,2);assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM hr_outbox').get().n,2);assert.equal((await (await f.exports.hrClaimMail(f.request('claim',{}))).json()).messages.length,0);f.put('settings','mode',{enabled:true,sourceStopped:true});const claim=await f.exports.hrClaimMail(f.request('claim',{}));const jobs=(await claim.json()).messages;assert.equal(jobs.length,2);assert.equal((await (await f.exports.hrClaimMail(f.request('claim',{}))).json()).messages.length,0);const receipt=await f.exports.hrMailReceipt(f.request('receipt',{}),{jobId:jobs[0].jobId,status:'sent',providerMessageId:'fixture-gmail-id'});assert.equal(receipt.status,200);assert.equal((await (await f.exports.hrMailReceipt(f.request('receipt',{}),{jobId:jobs[0].jobId,status:'sent',providerMessageId:'fixture-gmail-id'})).json()).alreadyRecorded,true);});
test('complete flow: HR release, actor-specific review, HR summary mail, CEO return/re-sign, approval and actual contract exactly once',async()=>{const f=fixture();await f.api('due-drafts',{testMode:false});let c=f.cases().find(c=>c.employee.id==='EMP1');assert.equal((await issue(f,c)).status,200);assert.equal(f.sent.length,6);assert.equal(new Set(f.sent.map(m=>m.to)).size,6);const outsider={id:'outside',email:'outside@example.test'};assert.equal((await f.api('overview',undefined,outsider)).status,403);assert.equal((await f.api('case-action',{id:c.id,revision:f.record('cases',c.id).revision,action:'ceo-sign',certified:true,decision:'approve'},f.people[6])).status,400);
 await submitAll(f,c.id);c=f.record('cases',c.id);assert.equal(c.state,'hr_review');const raterView=await f.api('overview',undefined,f.people[0]);assert.equal(raterView.cases[0].assignments.length,1);assert.equal(raterView.cases[0].summaryHistory,undefined);
 let signed=await f.api('case-action',{id:c.id,revision:c.revision,action:'hr-sign',recommendation:'Fixture recommendation',certified:true});assert.equal(signed.status,200,JSON.stringify(signed));assert.equal(f.sent.at(-1).to,'ceo@example.test');assert.match(f.sent.at(-1).payload.body.content,/總經理/);c=f.record('cases',c.id);assert.equal(c.ceoEmail,'ceo@example.test');
 const returned=await f.api('case-action',{id:c.id,revision:c.revision,action:'ceo-return',reason:'Fixture correction needed'},f.people[6]);assert.equal(returned.status,200);c=f.record('cases',c.id);assert.equal(c.hrSignature,null);assert.equal(c.summaryHistory.length,1);assert.equal(c.summaryHistory[0].hrSignature.key,'fixture/DG08.png');
 signed=await f.api('case-action',{id:c.id,revision:c.revision,action:'hr-sign',recommendation:'Corrected fixture',certified:true});assert.equal(signed.status,200);c=f.record('cases',c.id);assert.equal((await f.api('case-action',{id:c.id,revision:c.revision,action:'ceo-sign',decision:'approve',certified:true},f.people[6])).status,200);c=f.record('cases',c.id);assert.equal(c.state,'approved');
 const confirmation={id:c.id,revision:c.revision,requestId:crypto.randomUUID(),contractType:c.employee.nextType,months:c.employee.nextMonths,effective:c.employee.nextStart,signedDate:'2026-10-25',certified:true};assert.equal((await f.api('contract-confirm',{...confirmation,signedDate:'2020-01-01',requestId:crypto.randomUUID()})).status,400);assert.equal((await f.api('contract-confirm',confirmation)).status,200);assert.equal((await f.api('contract-confirm',confirmation)).status,200);assert.equal(f.db.prepare("SELECT COUNT(*) AS n FROM hr_records WHERE dataset='contracts'").get().n,1);assert.equal(f.record('employees','EMP1').actualEffective,'2026-11-01');assert.equal(f.record('cases',c.id).state,'contract_confirmed');});
test('incomplete draft persists, rejects release, and may be assigned before issuing; stale period is retained and blocked',async()=>{const f=fixture();await f.api('due-drafts',{testMode:false});let c=f.cases().find(c=>c.employee.id==='EMP2');assert.equal((await issue(f,c)).status,400);assert.equal((await f.api('case-assignments',{id:c.id,revision:c.revision,assignments:f.slots})).status,200);c=f.record('cases',c.id);assert.equal((await issue(f,c)).status,200);const old=f.cases().find(c=>c.employee.id==='EMP1');const e=f.record('employees','EMP1');f.put('employees','EMP1',{...e,months:2});await f.api('due-drafts',{testMode:false});assert.equal(f.record('cases',old.id).state,'superseded');assert.equal((await issue(f,f.record('cases',old.id))).status,400);assert.ok(f.cases().some(c=>c.employee.id==='EMP1'&&c.id!==old.id&&c.state==='draft'));});
test('provider failure preserves approval, reports incomplete delivery and cannot replay uncertain mail',async()=>{const f=fixture();await f.api('due-drafts',{testMode:false});const c=f.cases().find(c=>c.employee.id==='EMP1');f.setProvider('upstream_error');const r=await issue(f,c);assert.equal(r.status,200);assert.equal(r.delivery.sent,0);assert.equal(r.delivery.uncertain,6);assert.equal(f.record('cases',c.id).state,'issued');f.setProvider('success');const count=f.sent.length;const again=await f.api('release-mail',{id:c.id});assert.equal(again.delivery.uncertain,6);assert.equal(f.sent.length,count);});

test('existing source drafts receive the missing HR notice once without changing assignments or issuing',async()=>{const f=fixture();await f.api('due-drafts',{testMode:false});f.db.exec("DELETE FROM hr_outbox; DELETE FROM hr_records WHERE dataset='mailmeta'");const before=f.cases().map(c=>({id:c.id,assignments:c.assignments}));const result=await f.api('due-drafts',{testMode:false});assert.equal(result.noticesBackfilled,2);assert.equal(result.created.length,0);assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM hr_outbox').get().n,2);assert.deepEqual(f.cases().map(c=>({id:c.id,assignments:c.assignments})),before);assert.ok(f.cases().every(c=>c.state==='draft'));assert.equal(f.sent.length,0);assert.equal((await f.api('due-drafts',{testMode:false})).noticesBackfilled,0);assert.equal(f.db.prepare('SELECT COUNT(*) AS n FROM hr_outbox').get().n,2);});
test('HR due notices follow active HR roles rather than a fixed directory ID',async()=>{const f=fixture();const old=f.record('reviewers','DG08');f.put('reviewers','DG08',{...old,roles:['evaluator']});f.put('reviewers','NEW-HR',{name:'New HR',email:'new-hr@example.test',active:true,roles:['hr']});await f.api('due-drafts',{testMode:false});assert.deepEqual(f.db.prepare('SELECT DISTINCT recipient FROM hr_outbox').all().map(x=>x.recipient),['new-hr@example.test']);});

test('a different Gmail sender cannot claim or send messages on the HR click',async()=>{const f=fixture();await f.api('due-drafts',{testMode:false});const c=f.cases().find(c=>c.employee.id==='EMP1');f.setProfileEmail('owner@example.test');const issued=await issue(f,c);assert.equal(issued.status,200);assert.equal(issued.delivery.queued,6);assert.match(issued.delivery.blocked,/hr@example.test/);assert.equal(f.sent.length,0);assert.equal(f.db.prepare("SELECT COUNT(*) AS n FROM hr_outbox WHERE status='sending'").get().n,0);f.setProfileEmail('hr@example.test');const retry=await f.api('release-mail',{id:c.id});assert.equal(retry.delivery.sent,6);assert.equal(f.sent.length,6);});

test('background claims require the configured HR identity and only that claimant may record delivery',async()=>{const f=fixture();await f.api('due-drafts',{testMode:false});f.put('settings','mode',{enabled:true,sourceStopped:true});f.setSenderEmail('sender-hr@example.test');const blocked=await f.exports.hrClaimMail(f.request('claim',{}));assert.equal((await blocked.json()).messages.length,0);assert.equal(f.db.prepare("SELECT COUNT(*) AS n FROM hr_outbox WHERE status='sending'").get().n,0);const hr={id:'MAILHR',email:'sender-hr@example.test',active:true,roles:['hr']};f.put('reviewers',hr.id,hr);const claimed=await f.exports.hrClaimMail(f.request('claim',{},hr));const jobs=(await claimed.json()).messages;assert.equal(jobs.length,2);assert.equal(jobs[0].from,hr.email);const receipt={jobId:jobs[0].jobId,status:'sent',providerMessageId:'fake-provider-id'};assert.equal((await f.exports.hrMailReceipt(f.request('receipt',{}),receipt)).status,403);assert.equal((await f.exports.hrMailReceipt(f.request('receipt',{},hr),receipt)).status,200);});

test('bootstrap returns one consistent actor-scoped snapshot in two read queries after identity registration',async()=>{
 const f=fixture();await f.api('due-drafts',{testMode:false});await issue(f,f.cases().find(c=>c.employee.id==='EMP1'));
 const expected=await f.api('overview');f.queries.length=0;const result=await f.api('bootstrap');assert.equal(result.status,200);assert.deepEqual(result.data.cases,expected.cases);assert.deepEqual(result.data.employees,expected.employees);assert.deepEqual(result.data.rules,expected.rules);assert.equal(result.session.mailSenderEmail,'hr@example.test');assert.equal(f.queries.length,2);assert.ok(f.queries.every(q=>q.startsWith('SELECT')));
 const reviewer=await f.api('bootstrap',undefined,f.people[0]);assert.equal(reviewer.data.employees.length,0);assert.equal(reviewer.data.reviewers.length,0);assert.equal(reviewer.data.rules,null);assert.equal(reviewer.session.imported,null);assert.ok(reviewer.data.cases.every(c=>c.assignments.every(a=>a.email===f.people[0].email)));assert.equal(reviewer.data.signature.key,'fixture/R0.png');assert.equal((await f.api('bootstrap',undefined,{id:'outside',email:'outsider@example.test'})).status,403);
});
test('mail readiness checks actual sender without sending, claiming mail or changing cases',async()=>{
 const f=fixture();await f.api('due-drafts',{testMode:false});const before=f.cases();let result=await f.api('mail-readiness');assert.equal(result.ready,true);assert.equal(result.expectedSender,'hr@example.test');f.setProfileEmail('owner@example.test');result=await f.api('mail-readiness');assert.equal(result.status,'wrong-account');assert.equal(result.ready,false);assert.equal(result.connectedSender,'owner@example.test');assert.deepEqual(f.cases(),before);assert.equal(f.sent.length,0);assert.equal(f.db.prepare("SELECT COUNT(*) AS n FROM hr_outbox WHERE status='sending'").get().n,0);assert.equal((await f.api('mail-readiness',undefined,f.people[0])).status,403);
});

test('evaluator snapshot contains only own forms and no dossier, aggregate, workflow or foreign signatures',async()=>{
 const f=fixture();await f.api('due-drafts',{testMode:false});let c=f.cases().find(c=>c.employee.id==='EMP1');await issue(f,c);c=f.record('cases',c.id);c.releaseSignature={key:'private/hr.png'};c.hrNote='private summary';c.recommendation='private recommendation';c.contract={signedDate:'2026-11-01'};c.assignments[1].signature={key:'private/peer.png'};f.put('cases',c.id,c);
 for(const path of ['bootstrap','overview']){const r=await f.api(path,undefined,f.people[0]);assert.equal(r.status,200);const data=path==='bootstrap'?r.data:r,view=data.cases[0];assert.equal(view.assignments.length,1);assert.equal(view.assignments[0].email,f.people[0].email);for(const key of ['workflow','calculation','hrNote','recommendation','contract','releaseSignature','events','source','summaryHistory','decision'])assert.equal(key in view,false,key);assert.equal(view.criteria[1].length,0);assert.equal(data.employees.length,0);}
 for(const key of ['private/hr.png','private/peer.png']){const r=await f.api('file?case='+encodeURIComponent(c.id)+'&key='+encodeURIComponent(key),undefined,f.people[0]);assert.equal(r.status,403);}
});
test('full dossier remains visible to HR and CEO; admin alone cannot view unrelated cases or unissued drafts',async()=>{
 const f=fixture();await f.api('due-drafts',{testMode:false});for(const p of [f.people[5],f.people[6]]){const r=await f.api('bootstrap',undefined,p);assert.equal(r.status,200);assert.ok(r.data.cases.length);assert.ok(r.data.cases[0].workflow);assert.ok(r.data.cases[0].calculation);}
 const admin={id:'ADMIN',email:'admin@example.test',name:'Admin only',roles:['admin'],active:true};f.put('reviewers',admin.id,admin);const r=await f.api('bootstrap',undefined,admin);assert.equal(r.session.user.isHr,false);assert.equal(r.data.cases.length,0);const evaluator=await f.api('bootstrap',undefined,f.people[0]);assert.equal(evaluator.data.cases.length,0);
});

test('summary sample is idempotent, waits for HR and supports HR-to-CEO workflow without sending real mail',async()=>{
 const f=fixture();f.put('employees','TESTVIDEO001',{...f.record('employees','EMP1'),id:'TESTVIDEO001',name:'Nhân viên Mẫu giả lập'});
 const r=await f.api('case-sample',{stage:'hr_review'});assert.equal(r.status,200);let c=f.record('cases',r.id);assert.equal(c.state,'hr_review');assert.equal(H.caseReady(c),true);assert.equal(c.hrSignature,undefined);assert.equal(c.ceoSignature,undefined);assert.equal(f.db.prepare('SELECT COUNT(*) n FROM hr_outbox').get().n,0);
 const again=await f.api('case-sample',{stage:'hr_review'});assert.equal(again.id,c.id);assert.equal(f.cases().length,1);
 const owner=await f.api('overview');assert.equal(owner.cases[0].calculation.complete,true);assert.ok(Math.abs(owner.cases[0].calculation.total-.815)<1e-9);
 const signed=await f.api('case-action',{id:c.id,revision:c.revision,action:'hr-sign',recommendation:'Đề xuất thử trong fixture',certified:true});assert.equal(signed.status,200);c=f.record('cases',c.id);assert.equal(c.state,'ceo_review');assert.equal(c.ceoEmail,f.people[6].email);assert.equal(f.sent.length,0);
 const inbox=await f.api('notifications',undefined,f.people[6]);assert.ok(inbox.tasks.some(t=>t.kind==='ceo-approval'&&t.caseId===c.id));
});

test('daily salary reminder sends only salary mail once, records receipt, preserves evaluation queue',async()=>{const f=fixture('2028-03-01T01:30:00Z');f.put('employees','SAL',{name:'Salary fixture',hire:'2026-04-30',status:'Đang làm',sharedMaster:true,workBlock:'office',salaryNextReview:'2028-04-01'});const r=await (await f.exports.hrMaintenance(f.request('maintenance',{}))).json();assert.equal(r.salaryReminders.sent,1,JSON.stringify(r));assert.equal(f.sent.length,1);assert.match(f.sent[0].subject,/1\/2/);assert.equal(f.record('settings','lastSalaryCheck').sent,1);await f.exports.hrMaintenance(f.request('maintenance',{}));assert.equal(f.sent.length,1);const row=f.db.prepare("SELECT * FROM hr_outbox WHERE id LIKE 'salary:%'").get();assert.equal(row.status,'sent');assert.ok(row.provider_id);assert.equal(f.db.prepare("SELECT COUNT(*) AS n FROM hr_outbox WHERE id NOT LIKE 'salary:%' AND status='sent'").get().n,0);});
test('salary reminder preserves configured sender; wrong Gmail leaves queued with readable blocker',async()=>{const f=fixture('2028-03-25T01:30:00Z');f.put('employees','SAL',{name:'Salary fixture',hire:'2026-04-01',status:'Đang làm',sharedMaster:true,workBlock:'office',salaryNextReview:'2028-04-01'});f.setProfileEmail('wrong@example.test');const r=await (await f.exports.hrMaintenance(f.request('maintenance',{}))).json();assert.match(r.salaryReminders.blocked,/Gmail HR/);assert.equal(f.sent.length,0);assert.equal(f.db.prepare("SELECT status FROM hr_outbox WHERE id LIKE 'salary:%'").get().status,'queued');f.setProfileEmail('hr@example.test');await f.exports.hrMaintenance(f.request('maintenance',{}));assert.equal(f.sent.length,1);assert.match(f.sent[0].subject,/2\/2/);});

test('due creation and every approval use the same merged employee directory as Admin, with no duplicate periods',async()=>{const f=fixture();f.put('goal_settings','roster',{rows:[{id:'EMP1',name:'Shared name',hire:'2026-09-01',department:'Line A'}]});let r=await f.api('due-drafts',{testMode:false});let c=f.cases().find(c=>c.employee.id==='EMP1');assert.equal(c.employee.hire,'2026-09-01');assert.equal(c.employee.name,'Shared name');assert.equal(c.employee.end,'2026-09-30');assert.equal((await issue(f,c)).status,200);await submitAll(f,c.id);c=f.record('cases',c.id);assert.equal((await f.api('case-action',{id:c.id,revision:c.revision,action:'hr-sign',certified:true,recommendation:'Confirmed'})).status,200);c=f.record('cases',c.id);assert.equal((await f.api('case-action',{id:c.id,revision:c.revision,action:'ceo-sign',certified:true,decision:'approve'},f.people[6])).status,200);c=f.record('cases',c.id);const done=await f.api('contract-confirm',{id:c.id,revision:c.revision,certified:true,contractType:c.employee.nextType,months:c.employee.nextMonths,signedDate:'2026-09-30',effective:c.employee.nextStart});assert.equal(done.status,200,JSON.stringify(done));r=await f.api('due-drafts',{testMode:false});assert.equal(f.cases().filter(x=>x.employee.id==='EMP1'&&x.employee.end==='2026-09-30').length,1);assert.equal(f.record('employees','EMP1').actualEffective,'2026-10-01');});

test('salary date backfill persists once, preserves confirmed dates and contract fields',async()=>{const f=fixture('2026-11-26T00:00:00Z');f.put('employees','SAL',{name:'Salary fixture',hire:'2025-02-27',status:'Đang làm',sharedMaster:true,workBlock:'office',salaryNextReview:'2027-02-01',actualEnd:'2027-05-01'});f.put('employees','KNOWN',{name:'Confirmed',hire:'2020-01-01',status:'Đang làm',sharedMaster:true,salaryNextReview:'2027-03-01',salaryLastReview:'2025-02-01'});let r=await (await f.exports.hrMaintenance(f.request('maintenance',{}))).json();assert.equal(r.salaryReminders.backfilledLastReview,1);assert.equal(f.record('employees','SAL').salaryLastReview,'2025-02-01');assert.equal(f.record('employees','SAL').salaryLastReviewSource,'calculated');assert.equal(f.record('employees','SAL').actualEnd,'2027-05-01');assert.equal(f.record('employees','KNOWN').salaryLastReview,'2025-02-01');r=await (await f.exports.hrMaintenance(f.request('maintenance',{}))).json();assert.equal(r.salaryReminders.backfilledLastReview,0);assert.equal(f.sent.length,0);});

test('authorized one-time account linking uses existing master validation and does not reapply after HR edits',async()=>{const f=fixture('2026-11-26T00:00:00Z');f.put('reviewers','DG02',{name:'Chiêng Ngọc Phương',email:'phuong@example.test',active:true,roles:['participant']});f.put('employees','LINK',{name:'Chiêng Ngọc Phương',hire:'2020-01-01',status:'Đang làm',workBlock:'office',salaryNextReview:'2028-01-01',sharedMaster:true});let r=await (await f.exports.hrMaintenance(f.request('maintenance',{}))).json();assert.equal(r.accountLinks.linked,1,JSON.stringify(r));assert.equal(f.record('employees','LINK').masterUserId,'DG02');assert.equal(f.record('employees','LINK').salaryNextReview,'2028-01-01');f.put('employees','LINK',{...f.record('employees','LINK'),masterUserId:''});await f.exports.hrMaintenance(f.request('maintenance',{}));assert.equal(f.record('employees','LINK').masterUserId,'');});

test('daily Goals writer persists late issues and sends only due unsubmitted reports once',async()=>{const f=fixture('2027-03-24T00:00:00Z');f.put('employees','EMP1',{id:'EMP1',name:'Person',hire:'2020-01-01',status:'Đang làm',workBlock:'office',masterUserId:'R0'});f.put('goal_projects','G1',{id:'G1',title:'Goal test',start:'2027-01-31',approvedAt:'2027-01-30T00:00:00Z',status:'active',members:[{userId:'R0',employeeId:'EMP1',name:'Person'}],reports:[],events:[]});let r=await (await f.exports.hrMaintenance(f.request('maintenance',{}))).json();assert.equal(r.goalReports.sent,1,JSON.stringify(r));assert.equal(r.goalReports.violations,1);assert.equal(f.db.prepare("SELECT COUNT(*) n FROM hr_records WHERE dataset='goal_report_issues'").get().n,1);assert.equal(f.record('settings','lastGoalReportCheck').sent,1);r=await (await f.exports.hrMaintenance(f.request('maintenance',{}))).json();assert.equal(r.goalReports.sent,0);assert.equal(f.sent.filter(m=>m.subject.includes('MỤC TIÊU')).length,1);assert.equal(f.sent.find(m=>m.subject.includes('MỤC TIÊU')).to,'r0@example.test');});

test('a scoped, explicitly requested copy requires a confirmed original and pending signer and has its own single-use receipt',async()=>{
 const f=fixture(),person={id:'p',name:'Person',email:'participant@company.vn',active:true};
 f.put('reviewers',person.id,person);
 const car={id:12,status:2,reportFlow:'signing',reportVersion:1,report:{participantIds:['p']},reportSigners:[person],title:'Pipe & valve',owner:'Supervisor'};
 f.put('car_workspace','main',{cars:[car]});
 const original=CarMail.participantInvitations(car,[person],'https://fixture.test')[0];
 f.db.prepare("INSERT INTO hr_outbox(id,case_id,recipient,subject,body,status,provider_id,created_at) VALUES(?,?,?,?,?,'sent','confirmed','now')").run(original.id,original.caseId,original.recipient,original.subject,original.body);
 f.runtimeEnv.CAR_SIGN_COPY_RECEIPT='confirmed';
 const claim=async()=>(await (await f.exports.hrClaimMail(f.request('claim',{}),'12','car-sign')).json()).messages;
 const [m]=await claim();assert.equal(m.to,person.email);assert.equal(m.payload.mime_type,'text/html');assert.match(m.payload.body.content,/MỞ PHIẾU CAR ĐỂ KÝ/);assert.match(m.payload.body.content,/Pipe &amp; valve/);
 assert.equal((await claim()).length,0);
 await f.exports.hrMailReceipt(f.request('receipt',{}),{jobId:m.jobId,status:'sent',providerMessageId:'copy'});
 assert.equal(f.db.prepare("SELECT provider_id FROM hr_outbox WHERE id=?").get(original.id).provider_id,'confirmed');
 assert.equal(f.db.prepare("SELECT count(*) AS n FROM hr_outbox WHERE provider_id='copy' AND status='sent'").get().n,1);
 car.reportSigners[0].signedAt='now';f.put('car_workspace','main',{cars:[car]});
 assert.equal((await claim()).length,0);
});

test('additional HR Gmail claims only valid HR handoffs and records its own receipt',async()=>{
 const f=fixture(),hr={id:'addhr',email:'second@plant.vn',name:'HR',roles:['hr'],active:true};
 f.put('reviewers',hr.id,hr);
 const signer={id:'m',accountId:'auth-m',email:'member@plant.vn',signedByEmail:'member@plant.vn',signedVersion:1,signedAt:'now'};
 const car={id:12,status:2,reportFlow:'hrReview',reportVersion:1,reportSigners:[signer],title:'Pipe',owner:'Supervisor'};
 f.put('car_workspace','main',{cars:[car]});
 const job=CarMail.hrReviewNotices(car,[hr],'https://plant.test')[0];
 const add=f.db.prepare("INSERT INTO hr_outbox(id,case_id,recipient,subject,body,status,created_at) VALUES(?,?,?,?,?,'queued','now')");
 add.run(job.id,job.caseId,job.recipient,job.subject,job.body);add.run('unrelated','car-director:12',hr.email,'other','other');
 const claim=()=>f.exports.hrClaimMail(f.request('claim',{},hr),'12','car-hr-review');
 assert.equal((await claim()).status,403);
 f.runtimeEnv.CAR_HR_REVIEW_SENDERS=hr.email;
 const [msg]=(await (await claim()).json()).messages;assert.equal(msg.from,hr.email);assert.equal(msg.to,hr.email);
 assert.match(msg.payload.body.content,/MỞ PHIẾU CAR/);assert.equal((await (await claim()).json()).messages.length,0);
 assert.equal((await f.exports.hrMailReceipt(f.request('receipt',{},hr),{jobId:msg.jobId,status:'sent',providerMessageId:'verified'})).status,200);
 assert.equal(f.db.prepare("SELECT status FROM hr_outbox WHERE id='unrelated'").get().status,'queued');
});

test('HR can send a signed CAR to the current director once using an additional HR Gmail',async()=>{
 const f=fixture(),hr={id:'hr2',email:'hrsecond@plant.vn',name:'HR',roles:['hr'],active:true};
 const director={id:'tgd',email:'director@plant.vn',name:'Director',roles:['director'],active:true};
 f.put('reviewers',hr.id,hr);
 f.db.prepare("DELETE FROM hr_records WHERE dataset='reviewers'").run();f.put('reviewers',hr.id,hr);f.put('reviewers',director.id,director);
 const car={id:197,status:3,reportFlow:'leadership',reportVersion:1,hrSubmission:{accountId:hr.id,name:hr.name,version:1},examinerName:'Examiner'};
 f.put('car_workspace','main',{cars:[car]});
 const job=CarMail.directorApprovalNotices(car,[director],'https://fixture.test')[0];
 const add=f.db.prepare("INSERT INTO hr_outbox(id,case_id,recipient,subject,body,status,created_at) VALUES(?,?,?,?,?,'queued','now')");
 add.run(job.id,job.caseId,job.recipient,job.subject,job.body);add.run('other','car-hr-review:197',hr.email,'other','other');
 const claim=()=>f.exports.hrClaimMail(f.request('claim',{},hr),'197','car-director');
 assert.equal((await claim()).status,403);f.runtimeEnv.CAR_HR_REVIEW_SENDERS=hr.email;
 const [msg]=(await (await claim()).json()).messages;
 assert.equal(msg.from,hr.email);assert.equal(msg.to,director.email);assert.match(msg.subject,/總經理/);assert.match(msg.payload.body.content,/#work\/car\/197\/director\/1/);
 assert.equal((await (await claim()).json()).messages.length,0);
 await f.exports.hrMailReceipt(f.request('receipt',{},hr),{jobId:msg.jobId,status:'sent',providerMessageId:'gmail-id'});
 assert.equal(f.db.prepare('SELECT provider_id FROM hr_outbox WHERE id=?').get(job.id).provider_id,'gmail-id');
 assert.equal(f.db.prepare("SELECT status FROM hr_outbox WHERE id='other'").get().status,'queued');
});

test('signed-in director receives outstanding CARs in the bell independently of legacy users',async()=>{
 const f=fixture(),ceo={id:'TGD',name:'Director',email:'director@plant.vn',active:true,roles:['director']};
 f.put('reviewers',ceo.id,ceo);
 f.put('car_workspace','main',{admin:{users:[{id:'old-director',roles:['director']}]},cars:[{id:197,status:3,reportFlow:'leadership',reportVersion:1},{id:198,status:4,grade:'A'}]});
 const profile=async(person)=>{const auth=f.request('profile',{},person);return (await f.exports.accountApi(new Request('https://fixture.test/api/account/profile',{headers:auth.headers}))).json();};
 const view=await profile(ceo);assert.deepEqual(view.directorTasks.map(t=>[t.id,t.version]),[[197,1]]);
 assert.deepEqual((await profile()).directorTasks,[]);
});

test('clearing bell notifications persists only for the signed-in account and does not mutate cases or mail',async()=>{
 const f=fixture();const call=async(action,body,person)=>{const auth=f.request(action,{},person);return f.exports.accountApi(new Request('https://fixture.test/api/account/'+action,{method:body?'POST':'GET',headers:{...Object.fromEntries(auth.headers),origin:'https://fixture.test'},body:body?JSON.stringify(body):undefined}));};
 const before=f.db.prepare("SELECT dataset,id,payload FROM hr_records WHERE dataset!='account_notifications' ORDER BY dataset,id").all(),mailBefore=f.db.prepare('SELECT * FROM hr_outbox').all();
 const saved=await call('dismiss-notifications',{keys:['hr:old-task','car:old-task']});assert.equal(saved.status,200);assert.deepEqual((await saved.json()).keys,['hr:old-task','car:old-task']);
 assert.deepEqual((await (await call('profile')).json()).notificationDismissed,['hr:old-task','car:old-task']);
 assert.deepEqual((await (await call('profile',undefined,f.people[0])).json()).notificationDismissed,[]);
 assert.equal((await call('dismiss-notifications',{keys:[42]})).status,400);
 assert.deepEqual(f.db.prepare("SELECT dataset,id,payload FROM hr_records WHERE dataset!='account_notifications' ORDER BY dataset,id").all(),before);assert.deepEqual(f.db.prepare('SELECT * FROM hr_outbox').all(),mailBefore);
});

test('users directory reuses reviewer lookup and skips audit scan on repeated reads',async()=>{
 const f=fixture();
 f.put('car_workspace','main',{admin:{departments:[{id:'office',name:'Office',active:true}]}});
 assert.equal((await f.api('users',undefined,f.people[0])).status,403);
 const first=await f.api('users');
 assert.equal(first.status,200);
 f.queries.length=0;
 const next=await f.api('users');
 assert.deepEqual(next.users,first.users);
 assert.equal(next.departments[0].name,'Office');
 assert.equal(f.queries.length,4);
 assert.ok(f.queries.every(q=>!q.includes('hr_audit')));
 f.db.prepare("UPDATE hr_records SET payload=json_set(payload,'$.admin.departments[0].name','Planning') WHERE dataset='car_workspace'").run();
 assert.equal((await f.api('users')).departments[0].name,'Planning');
});

test('10h director reminder respects workdays, current submission, verified sender and deduplication',async()=>{
 const signed='2026-11-27T09:00:00Z',date='2026-12-04T03:00:00Z',f=fixture(date);
 const c={state:'ceo_review',workflowOwner:'web',ceoEmail:'director@fixture.example',employee:{id:'NV1',name:'Fixture'},hrSignature:{signedAt:signed},summaryVersion:1};
 f.put('reviewers','CEO',{...f.people[6],email:c.ceoEmail});f.put('cases','C1',c);f.put('car_workspace','main',{admin:{holidays:[{date:'2026-11-30'}]}});
 const run=async()=>await (await f.exports.hrDirectorReminders(f.request('reminders',{}))).json();
 assert.equal(Reminder.directorReminder(c,new Date('2026-12-03T03:00:00Z'),['2026-11-30']),null);
 assert.equal(Reminder.directorReminder(c,new Date('2026-12-04T02:59:00Z'),['2026-11-30']),null);
 f.setProfileEmail('wrong@example.test');assert.equal((await run()).queued,1);assert.equal(f.sent.length,0);
 f.setProfileEmail('hr@example.test');await run();await run();assert.equal(f.sent.length,1);assert.equal(f.sent[0].to,c.ceoEmail);
 for(const change of [{state:'hr_review'},{state:'approved'},{testMode:true}])assert.equal(Reminder.directorReminder({...c,...change},new Date(date)),null);
});
