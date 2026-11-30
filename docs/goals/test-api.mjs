import * as EmpSummary from '../../lib/employee-goal-summary.mjs';
import * as GR from '../../lib/goal-reporting.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import {DatabaseSync} from 'node:sqlite';import ts from 'typescript';import * as G from '../../lib/goals-domain.mjs';import * as M from '../../lib/employee-master.mjs';import * as U from '../../lib/user-directory.mjs';
const compiled=ts.transpileModule(fs.readFileSync(new URL('../../app/api/goals/[...action]/route.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
function fixture(){const sql=new DatabaseSync(':memory:');sql.exec(fs.readFileSync(new URL('../../drizzle/0000_lyrical_mandrill.sql',import.meta.url),'utf8'));const prepare=(s,args=[])=>({bind(...a){return prepare(s,a);},async first(){return sql.prepare(s).get(...args)||null;},async all(){return {results:sql.prepare(s).all(...args)};},async run(){return {meta:{changes:Number(sql.prepare(s).run(...args).changes)}};}});const DB={prepare,async batch(items){sql.exec('BEGIN');try{const out=[];for(const item of items)out.push(await item.run());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}}};const files=new Map(),BUCKET={async put(k,b){files.set(k,b);},async get(k){return files.has(k)?{body:files.get(k)}:null;},async delete(k){files.delete(k);}};
const put=(dataset,id,value)=>sql.prepare('INSERT INTO hr_records VALUES(?,?,?,1,?,?)').run(dataset,id,JSON.stringify({...value,id}),'2026-01-01','seed');
put('car_workspace','main',{admin:{departments:[{id:'office',name:'Office',active:true},{id:'qc',name:'Updated QC',active:true}]}});
for(const [id,roles]of [['hr',['hr']],['u',['participant']],['v',['participant']],['r',['evaluator']],['DG01',['director']],['otherDirector',['director']],['x',['participant']]])put('reviewers',id,{name:id,email:id+'@test.example',active:true,roles});put('employees','E1',{name:'Person 1',hire:'2020-01-01',department:'Office',workBlock:'office',status:'Đang làm'});put('employees','E2',{name:'Person 2',hire:'2021-01-01',department:'Office',workBlock:'office',status:'Đang làm'});
const exports={};const context={exports,require:n=>n==='cloudflare:workers'?{env:{DB,BUCKET,HR_OWNER_EMAIL:'owner@test.example'}}:n.includes('employee-goal-summary')?EmpSummary:n.includes('goal-reporting')?GR:n.includes('goals-domain')?G:n.includes('employee-master')?M:U,Response,Request,URL,crypto,TextEncoder,File,FormData,Date,console};vm.createContext(context);vm.runInContext(compiled,context);
const api=async(path,data,user='hr',origin='https://goals.test')=>{const req=new Request('https://goals.test/api/goals/'+path,{method:data?'POST':'GET',headers:{...(user?{'oai-authenticated-user-id':'id-'+user,'oai-authenticated-user-email':user+'@test.example'}:{}),origin,'content-type':'application/json'},body:data?JSON.stringify(data):undefined});const r=await exports[data?'POST':'GET'](req);return {httpStatus:r.status,status:r.status,...await r.json()};};const raw=async(path,data,user='u')=>exports[data?'POST':'GET'](new Request('https://goals.test/api/goals/'+path,{method:data?'POST':'GET',headers:{'oai-authenticated-user-id':'id-'+user,'oai-authenticated-user-email':user+'@test.example',origin:'https://goals.test'},body:data}));return {sql,api,raw,files};}
test('authenticated end-to-end workflow persists scores and blocks unauthorized / stale writes',async()=>{const f=fixture();assert.equal((await f.api('bootstrap',null,'')).status,401);assert.equal((await f.api('profile',{id:'E1',userId:'u'},'u')).status,403);assert.equal((await f.api('profile',{id:'E1',userId:'u',cycle:{start:'2026-01-01',end:'2028-01-01'}})).status,200);assert.equal((await f.api('profile',{id:'E2',userId:'v'})).status,200);assert.equal((await f.api('profile',{id:'E2',userId:'u',revision:1})).error,'GOAL_LINK_DUPLICATE');
let p=await f.api('save',{title:'Test',goal:'Improve',measure:'Count',kind:'ai',mode:'team',ownerId:'u',reviewerId:'r',approverId:'DG01',start:'2026-01-01',due:'2026-06-01',members:[{employeeId:'E1',work:'Lead'},{employeeId:'E2',work:'Do'}]},'u');assert.equal(p.status,'draft');const id=p.id;const action=async(action,user,extra={})=>{const r=await f.api('action',{id,revision:p.revision,action,...extra},user);if(!r.error)p=r;return r;};assert.equal((await f.api('bootstrap',null,'x')).projects.length,0);assert.equal((await f.api('action',{id,revision:p.revision,action:'submit'},'x')).status,403);await action('submit','u');assert.equal((await action('approve','u',{points:2})).status,403);await action('approve','DG01',{points:2});assert.equal(p.status,'active');assert.equal(p.members[1].approvedPoints,1);assert.equal((await f.api('action',{id,revision:1,action:'report',month:'2026-11',done:'A',next:'B'},'u')).error,'GOAL_CONFLICT');await action('report','u',{month:'2026-11',done:'A',next:'B'});await action('feedback','r',{reportId:p.reports[0].id,note:'Checked'});await action('submit-result','u',{result:'Done',evidence:'Record'});await action('accept','r',{passed:['E1','E2'],note:'Verified'});assert.equal(p.status,'completed');const boot=await f.api('bootstrap',null,'u');assert.equal(boot.profiles.length,1);assert.equal(boot.profiles[0].summary.earned,2);assert.equal(boot.profiles[0].joined,'2020-01-01');assert.equal((await action('accept','r',{passed:['E1'],note:'Replay'})).status,403);assert.equal((await f.api('bootstrap',null,'u')).profiles[0].summary.earned,2);assert.equal(f.sql.prepare("SELECT COUNT(*) AS n FROM hr_records WHERE dataset='cases'").get().n,0);assert.ok(f.sql.prepare("SELECT COUNT(*) AS n FROM hr_audit WHERE dataset='goal_projects'").get().n>=7);assert.equal((await f.api('calendar',{confirmed:true,workdays:[1],holidays:[]},'hr','https://other.test')).status,403);
const profile=(await f.api('bootstrap')).profiles.find(x=>x.id==='E1');assert.equal((await f.api('cycle',{id:'E1',revision:profile.revision,action:'reassess',date:'2028-02-01',note:'Improve next task'})).httpStatus,200);const after=(await f.api('bootstrap',null,'u')).profiles[0];assert.equal(after.summary.earned,2);assert.equal(after.cycle.nextReview,'2028-02-01');});

test('attachments enforce permissions and stale uploads do not leave orphan files; promotion keeps history',async()=>{
 const f=fixture();await f.api('profile',{id:'E1',userId:'u',cycle:{start:'2026-01-01',end:'2028-01-01'}});
 let p=await f.api('save',{title:'Evidence test',goal:'Improve',measure:'Count',kind:'ai',mode:'individual',ownerId:'u',reviewerId:'r',approverId:'DG01',start:'2026-01-01',due:'2026-03-01',members:[{employeeId:'E1',work:'Do'}]},'u');
 const action=async(action,user,extra={})=>p=await f.api('action',{id:p.id,revision:p.revision,action,...extra},user);
 await action('submit','u');await action('approve','DG01',{points:1});
 const form=(revision=p.revision,type='text/plain')=>{const x=new FormData();x.set('project',p.id);x.set('revision',String(revision));x.set('file',new File(['test evidence'],'proof.txt',{type}));return x;};
 assert.equal((await f.raw('upload',form(),'x')).status,403);assert.equal(f.files.size,0);
 const uploaded=await f.raw('upload',form());assert.equal(uploaded.status,200);p=(await uploaded.json()).project;assert.equal(f.files.size,1);
 const url='file?project='+p.id+'&id='+p.attachments[0].id;
 assert.equal((await f.raw(url,null,'x')).status,403);const download=await f.raw(url,null,'r');assert.equal(download.status,200);assert.equal(download.headers.get('x-content-type-options'),'nosniff');assert.equal(await download.text(),'test evidence');
 assert.equal((await (await f.raw('upload',form(1))).json()).error,'GOAL_CONFLICT');assert.equal(f.files.size,1);
 assert.equal((await (await f.raw('upload',form(p.revision,'text/html'))).json()).error,'GOAL_FILE_INVALID');
 await action('submit-result','u',{result:'Done'});await action('accept','r',{passed:['E1'],note:'Checked evidence'});
 let profile=(await f.api('bootstrap')).profiles[0];assert.equal(profile.summary.earned,1);
 const day=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Ho_Chi_Minh'});
 const promoted=await f.api('cycle',{id:'E1',revision:profile.revision,action:'promote',confirmed:true,date:day,note:'Test only confirmed human decision'});assert.equal(promoted.error,undefined);
 profile=(await f.api('bootstrap',null,'u')).profiles[0];assert.equal(profile.summary.earned,0);assert.equal(profile.summary.target,10);assert.equal(profile.history.length,1);assert.equal(profile.history[0].summary.earned,1);assert.equal(profile.cycle.lastReview,day);assert.equal(profile.cycle.nextReview,'2030-01-01');assert.equal(profile.cycle.start,'2028-01-01');
});

test('only the designated general director is eligible to approve goals',async()=>{const f=fixture();const boot=await f.api('bootstrap');assert.deepEqual(boot.contacts.filter(p=>p.canApprove).map(p=>p.id),['DG01']);});
test('sample creation is HR-only, repeat-safe, and cannot submit or award points until real members are linked',async()=>{
 const f=fixture();assert.equal((await f.api('samples',{},'u')).status,403);
 const created=await f.api('samples',{});assert.equal(created.ids.length,2);await f.api('samples',{});
 const boot=await f.api('bootstrap');boot.projects=boot.projects.filter(p=>!p.resultDemo);assert.equal(boot.projects.length,2);assert.equal(boot.profiles.length,2);assert.ok(boot.profiles.every(p=>p.summary.earned===0));
 for(const p of boot.projects){assert.equal(p.status,'draft');assert.equal(p.sample,true);assert.equal(p.approverId,'DG01');assert.equal(G.awards(p).length,0);assert.equal((await f.api('action',{id:p.id,revision:p.revision,action:'submit'})).error,'GOAL_SAMPLE_SETUP');}
 assert.deepEqual(boot.projects.map(p=>p.mode).sort(),['individual','team']);assert.equal(f.sql.prepare("SELECT COUNT(*) AS n FROM hr_records WHERE dataset='employees'").get().n,2);
});
test('simulated report and approval progression is repeat-safe and isolated from real scores and authority',async()=>{
 const f=fixture();await f.api('samples',{});assert.equal((await f.api('sample-progress',{},'u')).status,403);assert.equal((await f.api('sample-progress',{})).status,200);
 let boot=await f.api('bootstrap'),team=boot.projects.find(p=>p.mode==='team'),individual=boot.projects.find(p=>p.mode==='individual');assert.equal(individual.status,'completed');assert.equal(individual.sampleAwards[0].points,1);assert.equal(team.status,'submitted');assert.deepEqual(team.sampleAwards.map(a=>a.points),[1.2,.6,.6]);assert.equal(G.awards(individual).length,0);assert.equal(G.awards(team).length,0);assert.equal(boot.profiles.length,2);assert.ok(boot.profiles.every(p=>p.summary.earned===0));const rev=team.revision;await f.api('sample-progress',{});assert.equal((await f.api('bootstrap')).projects.find(p=>p.id===team.id).revision,rev);
 assert.equal((await f.api('sample-action',{id:team.id,revision:rev,action:'accept',passed:team.members.map(m=>m.employeeId),note:'test'},'DG01')).status,403);
 let result=await f.api('sample-action',{id:team.id,revision:rev,action:'request-evidence',note:'Test evidence request',due:'2027-07-05'});assert.equal(result.status,'changes');
 result=await f.api('sample-action',{id:team.id,revision:result.revision,action:'report',sampleUser:team.members[1].userId,month:'2027-07',done:'Test',next:'Finish'});assert.equal(result.reports.at(-1).userId,team.members[1].userId);assert.equal(result.reports.at(-1).responseDue,'2027-07-08');
 result=await f.api('sample-action',{id:team.id,revision:result.revision,action:'submit-result',stageId:team.stages[1].id,result:'Complete',evidence:'Test'});assert.equal(result.status,'submitted');
 result=await f.api('sample-action',{id:team.id,revision:result.revision,action:'accept',passed:[team.members[0].employeeId,team.members[1].employeeId],note:'Two members passed'});assert.equal(result.status,'completed');
 team=(await f.api('bootstrap')).projects.find(p=>p.mode==='team');const scores=team.members.map(m=>team.sampleAwards.filter(a=>a.employeeId===m.employeeId).reduce((n,a)=>n+a.points,0));assert.deepEqual(scores,[3,1.5,.6]);assert.equal(G.awards(team).length,0);
 assert.equal((await f.api('sample-action',{id:team.id,revision:team.revision,action:'accept',passed:[team.members[0].employeeId],note:'Replay'})).status,403);
});
test('employee overview is full for HR and restricted to linked self for ordinary users',async()=>{const f=fixture();assert.equal((await f.api('bootstrap')).employeeGoals.length,2);assert.equal((await f.api('bootstrap',null,'u')).employeeGoals.length,0);await f.api('profile',{id:'E1',userId:'u',cycle:{start:'2027-01-01',end:'2028-01-01'}});const own=await f.api('bootstrap',null,'u');assert.deepEqual(own.employeeGoals.map(e=>e.id),['E1']);assert.equal(own.employees.length,0);assert.equal(own.sampleEmployees.length,0);assert.equal((await f.api('bootstrap',null,'x')).employeeGoals.length,0);});

test('HR salary roster is atomic, private, repeat-safe and separate from contracts',async()=>{
 const f=fixture(),packet={programStart:'2027-01-01',sourceName:'HR.xlsx',initialDayPolicy:'exempt',rows:[{id:'E1',name:'Person 1',hire:'2020-01-01',nextReview:'2027-01-01',workBlock:'office'},{id:'NEW',name:'New person',hire:'2012-03-30',nextReview:'2028-04-01',workBlock:'office'}]};
 assert.equal((await f.api('roster',packet,'u')).status,403);
 assert.equal((await f.api('roster',packet)).revision,1);
 const hr=await f.api('bootstrap');assert.equal(hr.employeeGoals.length,3);assert.equal(hr.employeeGoals.find(r=>r.id==='NEW').summary.target,5*14/12);assert.equal(hr.employeeGoals.find(r=>r.id==='NEW').followingReview,'2030-03-01');assert.equal(hr.employeeGoals.find(r=>r.id==='E1').summary.target,5);assert.equal(hr.employeeGoals.find(r=>r.id==='E1').cycle.initialDayPolicy,null);
 assert.equal((await f.api('bootstrap',null,'x')).employeeGoals.length,0);assert.equal((await f.api('bootstrap',null,'x')).roster,null);
 assert.equal(f.sql.prepare("SELECT count(*) n FROM hr_records WHERE dataset='employees'").get().n,2);
 assert.equal((await f.api('roster',packet)).error,'GOAL_CONFLICT');
 assert.equal((await f.api('roster',{...packet,revision:1,rows:[packet.rows[0],packet.rows[0]]})).error,'GOAL_DATE_INVALID');
 const p=hr.profiles.find(p=>p.id==='NEW');assert.equal((await f.api('profile',{id:'NEW',userId:'u',cycle:p.cycle,revision:0})).status,200);assert.equal((await f.api('bootstrap',null,'u')).employeeGoals[0].summary.target,5*14/12);
 const first=hr.profiles.find(p=>p.id==='E1');assert.equal((await f.api('profile',{id:'E1',userId:'v',cycle:first.cycle,revision:0})).status,200);assert.equal((await f.api('bootstrap',null,'v')).employeeGoals[0].cycle.initialDayPolicy,null);
});

test('guided employee simulation shows both return loops without real awards or employee writes',async()=>{
 const f=fixture();assert.equal((await f.api('walkthrough',{action:'open'},'u')).status,403);
 let p=await f.api('walkthrough',{action:'open'});assert.equal(p.status,'draft');assert.equal(p.demoStep,0);assert.equal((await f.api('walkthrough',{action:'open'})).revision,p.revision);
 const states=['pending','returned','draft','pending','active','active','active','submitted','changes','submitted','completed'];
 for(let i=0;i<states.length;i++){p=await f.api('walkthrough',{action:'next',revision:p.revision});assert.equal(p.status,states[i]);assert.equal(p.demoStep,i+1);assert.equal(G.awards(p).length,0);if(i===8)assert.equal(p.submissions[0].returned.due,'2027-03-25');}
 assert.equal(G.awards(p,true)[0].points,1);assert.equal(p.events.filter(e=>['return-plan','request-evidence'].includes(e.action)).length,2);assert.ok(p.reports[0].feedback.at.slice(0,10)<=p.reports[0].responseDue);
 assert.equal((await f.api('walkthrough',{action:'next',revision:p.revision})).error,'GOAL_SAMPLE_SETUP');
 assert.equal((await f.api('sample-action',{id:p.id,revision:p.revision,action:'report'})).error,'GOAL_SAMPLE_SETUP');
 assert.equal((await f.api('bootstrap',null,'x')).sampleEmployees.length,0);assert.equal(f.sql.prepare("SELECT COUNT(*) n FROM hr_records WHERE dataset='goal_profiles'").get().n,0);assert.equal(f.sql.prepare("SELECT COUNT(*) n FROM hr_records WHERE dataset='employees'").get().n,2);
 assert.equal((await f.api('walkthrough',{action:'reset',revision:1})).error,'GOAL_CONFLICT');p=await f.api('walkthrough',{action:'reset',revision:p.revision});assert.equal(p.demoStep,0);assert.equal(p.status,'draft');assert.equal(p.events.length,0);
});
test('HR shared leave preserves legacy periods, audits edits, blocks old endpoint and stale/non-HR writes',async()=>{
 const f=fixture(),periods=[{kind:'maternity',start:'2027-02-01',end:'2027-07-31'}];
 await f.api('profile',{id:'E1',userId:'u',cycle:{start:'2027-01-01',end:'2029-01-01'}});
 f.sql.prepare("UPDATE hr_records SET payload=json_set(payload,'$.leavePeriods',json(?)) WHERE dataset='goal_profiles' AND id='E1'").run(JSON.stringify(periods));
 const m=(await f.api('master')).employees.find(e=>e.id==='E1');assert.deepEqual(m.leavePeriods,periods);
 const input={id:'E1',revision:m.revision,periods:[{...periods[0],end:'2027-08-31'}],reason:'Extended confirmed leave'};
 assert.equal((await f.api('master-leave',input,'u')).httpStatus,403);assert.equal((await f.api('leave',input)).error,'GOAL_NOT_FOUND');
 assert.equal((await f.api('master-leave',{...input,reason:''})).error,'GOAL_NOTE_REQUIRED');
 assert.equal((await f.api('master-leave',{...input,periods:[{...periods[0],end:'2027-01-31'}]})).error,'GOAL_LEAVE_INVALID');
 const p=await f.api('master-leave',input);assert.equal(p.revision,m.revision+1);assert.deepEqual(p.leavePeriods,input.periods);
 assert.equal((await f.api('master-leave',input)).error,'GOAL_CONFLICT');
 const b=await f.api('bootstrap');assert.deepEqual(b.profiles[0].leavePeriods,input.periods);assert.equal(b.profiles[0].cycle.nextReview,'2029-01-01');assert.equal(b.profiles[0].reviewCheck.deadline,'2028-12-15');assert.ok(b.profiles[0].summary.target<10);
 const removed=await f.api('master-leave',{...input,revision:p.revision,periods:[],reason:'Corrected entry'});assert.equal(removed.leavePeriods.length,0);assert.equal((await f.api('bootstrap')).profiles[0].leavePeriods.length,0);
 assert.equal(f.sql.prepare("SELECT count(*) n FROM hr_audit WHERE operation='shared-employee-leave-update'").get().n,2);
 assert.equal(f.sql.prepare("SELECT json_extract(payload,'$.leavePeriods[0].end') old FROM hr_records WHERE dataset='goal_profiles' AND id='E1'").get().old,'2027-07-31');
});
test('shared leave is available to production master and survives general employee edits',async()=>{
 const f=fixture(),e=(await f.api('master')).employees.find(e=>e.id==='E2');const saved=await f.api('master-save',{value:{...e,workBlock:'production'},revision:e.revision});
 const leave=await f.api('master-leave',{id:e.id,revision:saved.revision,periods:[{kind:'long-term',start:'2027-01-01',end:'2027-02-01'}],reason:'Confirmed'});assert.equal(leave.httpStatus,200);
 const current=(await f.api('master')).employees.find(x=>x.id===e.id);const updated=await f.api('master-save',{value:{...current,name:'Changed'},revision:current.revision});assert.deepEqual(updated.leavePeriods,leave.leavePeriods);assert.ok(!(await f.api('bootstrap')).employees.some(x=>x.id===e.id));
});
test('shared master is HR-only, preserves fields, scopes Goals to office and rejects stale writes',async()=>{const f=fixture();assert.equal((await f.api('master',null,'u')).httpStatus,403);const a=(await f.api('master')).employees.find(e=>e.id==='E1');const value={...a,name:'Updated employee',workBlock:'production',salaryNextReview:'2028-01-01'};assert.equal((await f.api('master-save',{value,revision:a.revision},'u')).httpStatus,403);const saved=await f.api('master-save',{value,revision:a.revision});assert.equal(saved.httpStatus,200);assert.equal((await f.api('master-save',{value,revision:a.revision})).error,'GOAL_CONFLICT');assert.ok(!(await f.api('bootstrap')).employees.some(e=>e.id==='E1'));assert.equal((await f.api('master')).employees.find(e=>e.id==='E1').name,value.name);const back=await f.api('master-save',{value:{...value,workBlock:'office'},revision:saved.revision});assert.equal(back.httpStatus,200);assert.ok((await f.api('bootstrap')).employees.some(e=>e.id==='E1'));});

test('admin shared employee save validates and previews HR contract dates including fractional trial',async()=>{const f=fixture(),rules={weights:[.3,.35,.15,.2],threshold:60,keep:7,conditional:6,beginMonths:1,submitDays:10,hrDays:7,trialBegin:7,trialSubmit:3,trialApproval:0,trialLongLimit:1.5,cutoff:10,offsetEarly:1,offsetLate:2,firstMonths:6,secondMonths:36,maxFixed:2};f.sql.prepare('INSERT INTO hr_records VALUES(?,?,?,1,?,?)').run('settings','rules',JSON.stringify(rules),'2026-11-26','fixture');let e=(await f.api('master')).employees.find(e=>e.id==='E1');let r=await f.api('master-save',{value:{...e,contractType:'HĐ thử việc',months:2.5,actualIteration:0,actualEffective:'2026-09-01',actualEnd:'2026-11-15'},revision:e.revision});assert.equal(r.httpStatus,200,JSON.stringify(r));e=(await f.api('master')).employees.find(e=>e.id==='E1');assert.equal(e.assessment.end,'2026-11-15');assert.equal(e.assessment.begin,'2026-10-15');assert.equal(e.assessment.submitDue,'2026-11-05');r=await f.api('master-save',{value:{...e,actualEnd:'2010-01-01'},revision:e.revision});assert.equal(r.error,'MASTER_CONTRACT_INVALID');});

test('link-only saves existing account without requiring or changing block and contract details',async()=>{const f=fixture();f.sql.prepare("UPDATE hr_records SET payload=json_set(payload,'$.workBlock','unclassified') WHERE dataset='employees' AND id='E1'").run();const e=(await f.api('master')).employees.find(x=>x.id==='E1');const r=await f.api('master-save',{linkOnly:true,value:{id:e.id,masterUserId:'u',name:'Unrequested change',workBlock:'office'},revision:e.revision});assert.equal(r.httpStatus,200);assert.equal(r.name,e.name);assert.equal(r.workBlock,'unclassified');assert.equal(r.masterUserId,'u');assert.equal((await f.api('master-save',{linkOnly:true,value:{id:'E2',masterUserId:'u'},revision:1})).error,'GOAL_LINK_DUPLICATE');});

test('saving an office employee through the master editor updates tracking and the linked member list',async()=>{
 const f=fixture();
 const initial=(await f.api('master')).employees.find(e=>e.id==='E1');
 const value={...initial,name:'Updated employee',hire:'2014-03-20',departmentId:'qc',department:'Updated QC',workBlock:'office',status:'Đang làm',masterUserId:'u',salaryLastReview:'2026-03-01',salaryNextReview:'2028-03-01',contractType:'HĐ không xác định thời hạn',months:'',conditionalMonths:'',actualIteration:'',actualEffective:'',actualEnd:''};
 const saved=await f.api('master-save',{revision:initial.revision,value});
 assert.equal(saved.httpStatus,200,JSON.stringify(saved));
 const master=(await f.api('master')).employees.find(e=>e.id==='E1');
 const goals=await f.api('bootstrap');
 for(const row of [goals.employeeGoals,goals.members,goals.profiles].map(rows=>rows.find(e=>e.id==='E1'))){
  assert.equal(row.name,master.name);
  assert.equal(row.department,master.department);
 }
 assert.equal(goals.employeeGoals.find(e=>e.id==='E1').cycle.nextReview,master.salaryNextReview);
 const retired=await f.api('master-save',{revision:saved.revision,value:{...value,status:'Đã nghỉ'}});
 assert.equal(retired.httpStatus,200);
 assert.ok(!(await f.api('bootstrap')).employeeGoals.some(e=>e.id==='E1'));
});

test('cancel keeps the master record, delete removes raw and imported rows without deleting the account',async()=>{
 const f=fixture(),row={id:'E1',name:'Person 1',hire:'2020-01-01',nextReview:'2028-01-01',workBlock:'office'};
 assert.equal((await f.api('roster',{programStart:'2027-01-01',rows:[row]})).httpStatus,200);
 const getRow=async()=> (await f.api('master')).employees.find(e=>e.id===row.id);
 const before=await getRow(),args={id:before.id,name:before.name,revision:before.revision};
 assert.equal((await f.api('master-delete',args,'u')).httpStatus,403);
 assert.equal((await f.api('master-cancel',args)).cancelled,true);
 assert.equal((await getRow()).profileCancelled,true);
 assert.ok(!(await f.api('bootstrap')).employeeGoals.some(e=>e.id===row.id));
 assert.equal((await f.api('master-delete',args)).error,'GOAL_CONFLICT');
 const updated={...args,revision:(await getRow()).revision};
 assert.equal((await f.api('master-delete',updated)).removed,true);
 assert.equal(await getRow(),undefined);
 assert.equal((await f.api('master-delete',updated)).removed,true);
 assert.ok(f.sql.prepare("SELECT id FROM hr_records WHERE dataset='reviewers' AND id='u'").get());
 assert.ok((await f.api('master')).employees.some(e=>e.id==='E2'));
});

test('master department comes from the CAR directory and follows a rename for linked and legacy rows',async()=>{
 const f=fixture();
 let person=(await f.api('master')).employees.find(e=>e.id==='E1');
 assert.equal(person.departmentId,'office');
 const base={...person,workBlock:'office'};
 const invalid=await f.api('master-save',{value:{...base,departmentId:'missing'},revision:person.revision});
 assert.equal(invalid.error,'MASTER_DEPARTMENT_INVALID');
 const saved=await f.api('master-save',{value:{...base,departmentId:'qc'},revision:person.revision});
 assert.equal(saved.department,'Updated QC');
 f.sql.prepare("UPDATE hr_records SET payload=json_set(payload,'$.admin.departments[0].name','Administration','$.admin.departments[0].previousNames',json_array('Office'),'$.admin.departments[1].name','Quality') WHERE dataset='car_workspace'").run();
 const result=await f.api('master');
 assert.equal(result.employees.find(e=>e.id==='E1').department,'Quality');
 assert.equal(result.employees.find(e=>e.id==='E2').department,'Administration');
});

test('old department text stays available to HR while every list reads the current directory',async()=>{
 const f=fixture();
 const update=(path,value)=>f.sql.prepare("UPDATE hr_records SET payload=json_set(payload,?,?) WHERE dataset='car_workspace'").run(path,value);
 f.sql.prepare("UPDATE hr_records SET payload=json_set(payload,'$.department','Former unit') WHERE dataset='employees' AND id='E2'").run();
 const read=async()=> (await f.api('master')).employees.find(row=>row.id==='E2');
 const old=await read();
 assert.equal(old.department,'');
 assert.equal(old.legacyDepartment,'Former unit');
 assert.equal(old.departmentUnlinked,true);
 const kept=await f.api('master-save',{value:{...old,departmentId:'__keep__'},revision:old.revision});
 assert.equal(kept.department,'Former unit');
 update('$.admin.departments[0].name','Former unit');
 assert.equal((await read()).departmentId,'office');
 const user={id:'test-user',department:'Stale'};
 update('$.admin.departments[0].name','Operations');
 f.sql.prepare("UPDATE hr_records SET payload=json_set(payload,'$.admin.departments[0].previousNames',json_array('Former unit')) WHERE dataset='car_workspace'").run();
 const master=await f.api('master'),employee=master.employees.find(e=>e.id==='E2');
 assert.equal(employee.department,'Operations');
 assert.equal(M.userDepartments([user],[{...employee,masterUserId:user.id}],master.departments)[0].department,'Operations');
 assert.equal(M.userDepartments([user],[],master.departments)[0].department,'');
 assert.equal((await f.api('bootstrap')).employees.find(e=>e.id==='E2').department,'Operations');
});

test('batch promotion calls preserve per-person revisions, reject stale review dates and prevent duplicate history',async()=>{
 const f=fixture();
 for(const [id,userId]of [['E1','u'],['E2','v']]){
  const result=await f.api('profile',{id,userId,cycle:{start:'2024-11-01',end:'2026-11-01',nextReview:'2026-11-01',target:10}});assert.equal(result.httpStatus,200);
 }
 const input=id=>({id,revision:1,action:'promote',date:'2026-11-10',note:'Official decision',confirmed:true,expectedReview:'2026-11-01'});
 assert.equal((await f.api('cycle',{...input('E1'),expectedReview:'2026-12-01'})).error,'GOAL_CONFLICT');
 assert.equal((await f.api('cycle',input('E1'),'u')).httpStatus,403);
 for(const id of ['E1','E2'])assert.equal((await f.api('cycle',input(id))).httpStatus,200);
 assert.equal((await f.api('cycle',input('E1'))).error,'GOAL_CONFLICT');
 for(const id of ['E1','E2']){const p=JSON.parse(f.sql.prepare("SELECT payload FROM hr_records WHERE dataset='goal_profiles' AND id=?").get(id).payload);assert.equal(p.history.length,1);assert.equal(p.cycle.nextReview,'2028-11-01');}
});
