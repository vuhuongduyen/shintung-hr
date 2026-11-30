import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';import ts from 'typescript';import {DatabaseSync} from 'node:sqlite';
import * as R from '../lib/review-workflow.mjs';import * as H from '../lib/car-assessment-mail.mjs';import * as S from '../lib/car-stage-mail.mjs';import * as D from '../lib/hr-mail-delivery.mjs';
function setup(){
 const sql=new DatabaseSync(':memory:');sql.exec(fs.readFileSync('drizzle/0000_lyrical_mandrill.sql','utf8').replaceAll('--> statement-breakpoint',''));
 const prepare=q=>{let v=[];return {bind(...values){v=values;return this;},async all(){return {results:sql.prepare(q).all(...v)};},async first(){return sql.prepare(q).get(...v)||null;},async run(){return {meta:{changes:Number(sql.prepare(q).run(...v).changes)}};}};};const DB={prepare,async batch(statements){sql.exec('BEGIN');try{const out=[];for(const s of statements)out.push(await s.run());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}}};
 let sender='other@factory.vn';const sent=[];
 const mailer={async getContext(){return {connectors:[{connectorId:'connector_2128aebfecb84f64a069897515042a44',policy:'enabled'}]};},async invoke(_id,action,args){if(action==='get_profile')return {status:'success',result:{emailAddress:sender}};sent.push(args);return {status:'success',result:{id:'gmail-fixture-'+sent.length}};}};
 const module={exports:{}},context={exports:module.exports,module,crypto,URL,Date,console,require:name=>name==='cloudflare:workers'?{env:{DB,HR_MAIL_SENDER_EMAIL:'hr@factory.vn'}}:name.endsWith('/connectors')?{connectorsForRequest:()=>mailer}:name.includes('car-assessment-mail')?H:name.includes('car-stage-mail')?S:name.includes('review-workflow')?R:D};vm.createContext(context);vm.runInContext(ts.transpileModule(fs.readFileSync('lib/car-assessment-delivery.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,context);
 const put=(dataset,id,data)=>sql.prepare("INSERT OR REPLACE INTO hr_records VALUES(?,?,?,1,'now','seed')").run(dataset,id,JSON.stringify(data));
 const queue=job=>sql.prepare("INSERT INTO hr_outbox(id,case_id,recipient,subject,body,status,created_at) VALUES(?,?,?,?,?,'queued','now')").run(job.id,job.caseId,job.recipient,job.subject,job.body);
 return {sql,sent,put,queue,setSender:s=>sender=s,deliver:module.exports.deliverCarAssessmentMail};
}
test('real delivery path preserves HR sender, renders the shared role-scoped review table, skips stale work and never sends twice',async()=>{
 const f=setup(),people=[{id:'h',active:true,roles:['hr'],name:'HR',email:'hr@factory.vn'},{id:'s',active:true,roles:['supervisor'],name:'Supervisor',email:'s@factory.vn'}];people.forEach(p=>f.put('reviewers',p.id,p));
 const r={id:'meeting',deliveryMode:'hr',meetingStatus:'scheduled',month:'2026-12',date:'2026-12-02',time:'09:00',recipients:['s@factory.vn'],rows:[{id:-1,email:'s@factory.vn',carNumber:'STC-FR-04-05-193-01',title:'Own CAR'},{id:2,email:'other@factory.vn',title:'Private CAR'}]};
 const data={cars:r.rows,reviews:[r]},job=R.reviewJobs(r,people,'https://car.test')[0];f.put('car_workspace','main',data);f.queue(job);
 assert.equal((await f.deliver([job.id],'hr@factory.vn')).blocked,true);assert.equal(f.sent.length,0);assert.equal(f.sql.prepare('SELECT status FROM hr_outbox').get().status,'queued');
 f.setSender('hr@factory.vn');assert.equal((await f.deliver([job.id],'hr@factory.vn')).sent,1);
 const mail=f.sent[0];assert.equal(mail.to,'s@factory.vn');assert.match(mail.payload.body.content,/<table/);assert.match(mail.payload.body.content,/STC-FR-04-05-193-01/);assert.doesNotMatch(mail.payload.body.content,/Private CAR/);assert.match(mail.payload.body.content,/review%2Fmeeting%2Fcars/);
 assert.equal(f.sql.prepare('SELECT provider_id FROM hr_outbox').get().provider_id,'gmail-fixture-1');await f.deliver([job.id]);assert.equal(f.sent.length,1);
 const obsolete={...job,id:job.id+'-old'};f.queue(obsolete);await f.deliver([obsolete.id]);assert.equal(f.sent.length,1);assert.equal(f.sql.prepare('SELECT status FROM hr_outbox WHERE id=?').get(obsolete.id).status,'skipped');
});
test('browser previews and server delivery use identical review email layouts',()=>{
 const browser=fs.readFileSync('public/review-email-core.js','utf8');assert.equal(fs.readFileSync('lib/review-email-core.mjs','utf8'),browser+'\nexport {reviewWorkflowEmail,reviewInvitationRows,reviewInvitationFull};\n');
});
test('original and continuation CARs receive the same approval, director assessment and HR completion jobs',()=>{
 const people=[{name:'Supervisor',active:true,email:'s@factory.vn',roles:['supervisor']},{name:'Director',active:true,email:'d@factory.vn',roles:['director']},{name:'HR',active:true,email:'h@factory.vn',roles:['hr']}];
 for(const id of [193,-1]){
  const c={id,isContinuation:id<0,carNumber:id<0?'STC-FR-04-05-193-01':'STC-FR-04-05-193',email:people[0].email,status:4,reportFlow:'approved',reportVersion:1,approvalSignature:{accountId:'ceo'},grade:'B'};
  const approval=S.carStageJobs(c,people,'https://car.test');assert.deepEqual(approval.map(j=>j.recipient),['s@factory.vn','h@factory.vn']);assert.match(approval[0].body,/report%2F1/);assert.equal(S.carStageJobs({...c,status:5},[...people,{...people[2],email:people[0].email}], 'https://car.test').length,2);assert.deepEqual(S.carStageTransitionJobs(c,{...c,status:5},people[1],people,'https://car.test'),[]);
  const director={...c,status:6,assessment:{version:1,status:'director',signatures:[{date:'now'},{date:'now'}]}};const jobs=S.carStageJobs(director,people,'https://car.test');assert.equal(jobs.length,1);assert.equal(jobs[0].recipient,people[1].email);assert.match(jobs[0].body,/assessment-director/);assert.doesNotMatch(jobs[0].subject,/[A-Za-z]{5}/);
  const done={...director,status:7,assessmentCompletedAt:'now',assessment:{...director.assessment,status:'signed-demo',signatures:[{date:'now'},{date:'now'},{date:'now'}]}};const hr=S.carStageJobs(done,people,'https://car.test');assert.equal(hr.length,1);assert.equal(hr[0].recipient,people[2].email);assert.match(hr[0].body,/assessment-summary/);if(id<0)assert.match(hr[0].body,/không xét khen thưởng/);
  assert.equal(S.carStageJobs({...c,demo:true},people,'https://car.test').length,0);
 }
});

test('a supervisor without any CAR in the review cannot block signing or receive a stale assignment email',()=>{
 const people=[{id:'h',active:true,roles:['hr'],email:'hr@factory.vn'},{id:'s',active:true,roles:['supervisor'],email:'s@factory.vn'},{id:'d',active:true,roles:['director'],email:'d@factory.vn'}];
 const r={id:'meeting',month:'2026-12',date:'2026-12-02',deliveryMode:'hr',meetingStatus:'scheduled',rows:[{id:193,email:'s@factory.vn'}],recipients:['s@factory.vn']},job=R.reviewJobs(r,people,'https://car.test')[0];
 assert.equal(R.reviewMailPayload({id:job.id,case_id:job.caseId,recipient:job.recipient},{reviews:[r],cars:[{id:193,email:'other@factory.vn'}]},people,'https://car.test'),null);
 const at='2026-12-02T02:00:00Z',circulation={...r,signingStage:'members',resultSigners:[{role:'Người lập',email:people[0].email},{role:'Người tham gia',email:people[1].email},{role:'TỔNG GIÁM ĐỐC',email:people[2].email}],resultSignatures:[{role:'Người lập',date:'2026-12-02'}],rows:[{id:193,email:'other@factory.vn'}]};
 assert.throws(()=>R.stampReviewStart(circulation,{roles:['hr'],email:people[0].email,id:'h'},people,at),/CAR_REVIEW_ROSTER/);
});
