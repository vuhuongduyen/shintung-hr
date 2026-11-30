import * as Stage from '../lib/car-stage-mail.mjs';
import {test} from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import fs from 'node:fs';import vm from 'node:vm';import ts from 'typescript';import * as Handoff from '../lib/car-assessment-mail.mjs';import * as C from '../lib/car-shared-domain.mjs';import * as U from '../lib/user-directory.mjs';import * as R from '../lib/review-workflow.mjs';
function runtime(){const sql=new DatabaseSync(':memory:');sql.exec(fs.readFileSync('drizzle/0000_lyrical_mandrill.sql','utf8').replaceAll('--> statement-breakpoint',''));
 const prepare=(query)=>{let values=[];return {bind(...args){values=args;return this;},async all(){return {results:sql.prepare(query).all(...values)};},async first(){return sql.prepare(query).get(...values)||null;},async run(){return {meta:{changes:Number(sql.prepare(query).run(...values).changes)}};}};};const DB={prepare,async batch(statements){sql.exec('BEGIN');try{const result=[];for(const s of statements)result.push(await s.run());sql.exec('COMMIT');return result;}catch(e){sql.exec('ROLLBACK');throw e;}}};
 for(const p of [{id:'m',email:'member@test',name:'Member',roles:['participant'],active:true},{id:'x',email:'other@test',name:'Other',roles:['participant'],active:true}])sql.prepare("INSERT INTO hr_records VALUES('reviewers',?,?,1,'now','seed')").run(p.id,JSON.stringify(p));
 const files=new Map(),BUCKET={put:async(key,bytes,meta)=>files.set(key,{bytes,meta}),get:async key=>{const f=files.get(key);return f?{body:f.bytes,httpMetadata:f.meta.httpMetadata}:null;}};
 const module={exports:{}},context=vm.createContext({exports:module.exports,module,Request,Response,Headers,URL,File,FormData,crypto,TextEncoder,console,require:name=>name==='cloudflare:workers'?{env:{DB,BUCKET,HR_OWNER_EMAIL:'owner@test',HR_MAIL_SENDER_EMAIL:'owner@test'}}:name.includes('car-assessment-mail')?Handoff:name.includes('car-assessment-delivery')?{deliverCarAssessmentMail:async()=>({sent:0,blocked:true})}:name.includes('car-shared-domain')?C:name.includes('car-stage-mail')?Stage:name.includes('review-workflow')?R:U});const code=ts.transpileModule(fs.readFileSync('app/api/car/[...action]/route.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;vm.runInContext(code,context);return {api:module.exports.GET,sql};}
const packet=()=>({cars:[{id:193,title:'Gốc ChatGPT',email:'supervisor@test',status:2,reportFlow:'signing',reportVersion:1,report:{participantIds:['m']},reportSigners:[{id:'supervisor',supervisor:true,email:'supervisor@test',signedAt:'now'},{id:'m',email:'member@test',signedAt:null}]}],admin:{users:[],departments:[],logs:[]},reviews:[],mails:[]});
function req(path,email='owner@test',body){return new Request('https://car.test/api/car/'+path,{method:body?'POST':'GET',headers:{'oai-authenticated-user-id':email,'oai-authenticated-user-email':email,origin:'https://car.test',...(body?{'content-type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});}
test('real SQL: source initialization once, common reads, server participant signing and audit',async()=>{const {api,sql}=runtime();let r=await api(req('bootstrap'));assert.equal((await r.json()).initialized,false);r=await api(req('initialize','member@test',{source:'chatgpt',confirmSource:true,data:packet()}));assert.equal(r.status,403);r=await api(req('initialize','owner@test',{source:'chatgpt',confirmSource:true,data:packet()}));assert.equal(r.status,200);assert.equal((await r.json()).revision,1);r=await api(req('initialize','owner@test',{source:'chatgpt',confirmSource:true,data:packet()}));assert.equal(r.status,409);
 const chrome=await (await api(req('bootstrap'))).json(),member=await (await api(req('bootstrap','member@test'))).json(),other=await (await api(req('bootstrap','other@test'))).json();assert.equal(chrome.data.cars[0].title,'Gốc ChatGPT');assert.equal(member.data.cars.length,1);assert.equal(other.data.cars.length,0);
 assert.equal((await api(req('report-action','other@test',{id:193,version:1,action:'sign'}))).status,403);r=await api(req('report-action','member@test',{id:193,version:1,action:'sign'}));assert.equal(r.status,200);assert.equal((await r.json()).data.cars[0].reportFlow,'hrReview');assert.equal((await api(req('report-action','member@test',{id:193,version:1,action:'sign'}))).status,409);const chatgpt=await (await api(req('bootstrap'))).json();assert.equal(chatgpt.data.cars[0].reportSigners[1].signedByEmail,'member@test');assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM hr_audit WHERE dataset='car_workspace'").get().n,2);
 });
test('real SQL: optimistic patch conflicts, cross-origin and unauthenticated access denied',async()=>{const {api}=runtime();await api(req('initialize','owner@test',{source:'chatgpt',confirmSource:true,data:packet()}));const old=(await (await api(req('bootstrap'))).json()).data.cars[0],changes=[{collection:'cars',id:'193',before:old,after:{...old,evidence:'Updated'}}];assert.equal((await api(req('save','owner@test',{changes}))).status,200);assert.equal((await api(req('save','owner@test',{changes}))).status,409);assert.equal((await api(new Request('https://car.test/api/car/bootstrap'))).status,401);const cross=req('save','owner@test',{changes});cross.headers.set('origin','https://attacker.test');assert.equal((await api(cross)).status,403);});
test('shared evidence is readable across sessions, and another account cannot read or upload it',async()=>{const {api}=runtime();await api(req('initialize','owner@test',{source:'chatgpt',confirmSource:true,data:packet()}));const form=new FormData();form.set('carId','193');form.set('file',new File(['evidence-content'],'evidence.pdf',{type:'application/pdf'}));const upload=new Request('https://car.test/api/car/upload',{method:'POST',headers:{origin:'https://car.test','oai-authenticated-user-id':'owner@test','oai-authenticated-user-email':'owner@test'},body:form});const response=await api(upload);assert.equal(response.status,200);const file=await response.json();const allowed=await api(req('file?id='+file.id,'member@test'));assert.equal(allowed.status,200);assert.equal(await allowed.text(),'evidence-content');assert.equal((await api(req('file?id='+file.id,'other@test'))).status,403);const blocked=new Request('https://car.test/api/car/upload',{method:'POST',headers:{origin:'https://car.test','oai-authenticated-user-id':'other@test','oai-authenticated-user-email':'other@test'},body:form});assert.equal((await api(blocked)).status,403);});
test('CAR signature uses the authenticated image at signing, or a dated supplement by the signer',async()=>{
 for(const hadImage of [true,false]){
  const {api,sql}=runtime(),member='member@test';
  const image=(name)=>({id:member,key:'hr-signatures/'+member+'/'+name+'.png'});
  const storeImage=(name,when)=>{
   const value=JSON.stringify(image(name));
   sql.prepare("INSERT OR REPLACE INTO hr_records VALUES('signatures',?,?,1,?,?)").run(member,value,when,name);
   sql.prepare("INSERT INTO hr_audit VALUES(?,'signatures',?,?,?,'save',NULL,?,?)").run(name,member,member,member,value,when);
  };
  if(hadImage)storeImage('first','2020-01-01T00:00:00.000Z');
  await api(req('initialize','owner@test',{source:'chatgpt',confirmSource:true,data:packet()}));
  await api(req('report-action',member,{id:193,version:1,action:'sign'}));
  storeImage('later','2099-01-01T00:00:00.000Z');
  const path='report-signature?car=193&version=1&signer=m';
  assert.equal((await api(req(path,'other@test'))).status,403);
  assert.equal((await api(req(path,'owner@test',{}))).status,403);
  const result=await (await api(req(path,member))).json();
  assert.equal(result.hasImage,hadImage);assert.equal(result.canAttach,!hadImage);
  assert.equal((await api(req(path,member,{}))).status,200);
  const after=await (await api(req(path,'owner@test'))).json();
  assert.equal(after.hasImage,true);assert.equal(Boolean(after.attachedAt),!hadImage);
  const stored=sql.prepare("SELECT payload FROM hr_records WHERE dataset='car_signature_attachments'").get();
  assert.equal(stored?JSON.parse(stored.payload).key:null,hadImage?null:image('later').key);
 }
});
function reviewFixture(sql,email){
 const people=[{id:'test-hr',email,name:'HR',active:true,roles:['hr']},{id:'test-reviewer',email:'reviewer@factory.vn',name:'Reviewer',active:true,roles:['supervisor','leadership']},{id:'test-ceo',email:'ceo@factory.vn',name:'CEO',active:true,roles:['director']}];
 for(const p of people)sql.prepare("INSERT OR REPLACE INTO hr_records VALUES('reviewers',?,?,1,'now','seed')").run(p.id,JSON.stringify(p));
 sql.prepare("INSERT INTO hr_records VALUES('signatures',?,?,1,'now','seed')").run(email,JSON.stringify({key:'hr-signatures/'+email+'/saved.png'}));
 return [{role:'Người lập',name:'HR',email},{role:'Người tham gia',name:'Reviewer',email:'reviewer@factory.vn'},{role:'TỔNG GIÁM ĐỐC',name:'CEO',email:'ceo@factory.vn'}];
}
const reviewDate=()=>new Date(Date.now()+7*3600000).toISOString().slice(0,10);
test('HR circulation saves an assessment email with the work link and calendar deadline once',async()=>{
 const {api,sql}=runtime(),data=packet(),hr='owner@test',resultSigners=reviewFixture(sql,hr);
 data.cars[0]={id:193,title:'CAR inspection',owner:'Owner',email:'supervisor@factory.vn',status:5};
 data.reviews=[{id:'monthly',rows:[{id:193}],meetingStatus:'scheduled'}];
 await api(req('initialize',hr,{source:'chatgpt',confirmSource:true,data}));
 const car={...data.cars[0],status:6,monitoringClosedByReview:'monthly',assessmentAssignedAt:reviewDate()};
 const review={...data.reviews[0],circulationId:'A',deliveryMode:'hr',signingStage:'members',resultSigners,resultDraft:{193:{decision:'evaluate'}},resultSignatures:[{role:'Người lập',email:hr,date:reviewDate()}],handedOff:{193:{decision:'evaluate',date:reviewDate()}}};
 const changes=[{collection:'cars',id:'193',before:data.cars[0],after:car},{collection:'reviews',id:'monthly',before:data.reviews[0],after:review}];
 const saved=await api(req('save',hr,{changes}));assert.equal(saved.status,200);
 const rows=sql.prepare("SELECT * FROM hr_outbox WHERE case_id LIKE 'car-assessment:%'").all();assert.equal(rows.length,1);assert.equal(rows[0].recipient,'supervisor@factory.vn');assert(rows[0].body.includes(new Date(Date.parse(reviewDate()+'T00:00:00Z')+7*86400000).toISOString().slice(0,10).split('-').reverse().join('/')));assert.match(rows[0].body,/#work\/car\/193\/assessment/);
 assert.equal((await api(req('save',hr,{changes}))).status,409);assert.equal(sql.prepare("SELECT count(*) AS n FROM hr_outbox WHERE case_id LIKE 'car-assessment:%'").get().n,1);
 const simulated=structuredClone(data);simulated.cars[0].demo=true;
 assert.deepEqual(Handoff.assessmentHandoffMails(simulated,{cars:[car],reviews:[review]},{email:hr,isOwner:true},'https://car.test'),[]);
});
test('renew emails the assessed CAR supervisor and the inherited branch supervisor separately',async()=>{
 const {api,sql}=runtime(),data=packet(),hr='owner@test',resultSigners=reviewFixture(sql,hr);
 const root={id:170,status:6,email:'root@factory.vn'},previous={id:-1,rootCarId:170,carNumber:'STC-FR-04-05-170-01',status:5,email:'current@factory.vn'};
 data.cars=[root,previous];const scheduled={id:'renewal',rows:[{id:-1}],meetingStatus:'scheduled'};data.reviews=[scheduled];
 await api(req('initialize',hr,{source:'chatgpt',confirmSource:true,data}));
 const date=reviewDate(),final={...previous,status:6,monitoringClosedByReview:'renewal',assessmentAssignedAt:date,successorId:-2};
 const branch={id:-2,isContinuation:true,sourceReviewId:'renewal',rootCarId:170,predecessorId:-1,carNumber:'STC-FR-04-05-170-02',issued:date,received:date,submit:'2027-01-28',status:0,email:root.email};
 const review={...scheduled,circulationId:'A',deliveryMode:'hr',signingStage:'members',resultSigners,resultDraft:{'-1':{decision:'renew'}},resultSignatures:[{role:'Người lập',email:hr,date}],handedOff:{'-1':{decision:'renew',date}}};
 const changes=[{collection:'cars',id:'-1',before:previous,after:final},{collection:'cars',id:'-2',before:null,after:branch},{collection:'reviews',id:'renewal',before:scheduled,after:review}];
 assert.equal((await api(req('save',hr,{changes}))).status,200);
 const rows=sql.prepare("SELECT * FROM hr_outbox WHERE case_id NOT LIKE 'car-review:%' ORDER BY id").all();assert.equal(rows.length,2);
 assert.equal(rows[0].recipient,previous.email);assert.match(rows[0].body,/#work\/car\/-1\/assessment/);
 assert.equal(rows[1].recipient,branch.email);assert.match(rows[1].body,/28\/01\/2027/);assert.match(rows[1].body,/#work\/car\/-2\/report/);
 assert.equal(Handoff.handoffMailStillDue(rows[1],branch),true);assert.equal(Handoff.handoffMailStillDue(rows[1],{...branch,reportSubmittedAt:date}),false);
 const closed={...review,signingStage:'completed'};
 assert.deepEqual(Handoff.assessmentHandoffMails({cars:[root,final,branch],reviews:[review]},{cars:[root,final,branch],reviews:[closed]},{email:hr,isOwner:true},'https://car.test'),[]);
});
test('real signing invitation and recovery share one job per eligible recipient and version',async()=>{
 const {api,sql}=runtime(),data=packet(),owner='owner@test',member='signer@company.vn';
 const p={id:'m',email:member,name:'Người ký',roles:['participant'],active:true};
 sql.prepare("UPDATE hr_records SET payload=? WHERE dataset='reviewers' AND id='m'").run(JSON.stringify(p));
 const draft={...data.cars[0],status:1,reportVersion:0,reportSigners:[],reportFlow:'draft'};
 data.cars=[draft];await api(req('initialize',owner,{source:'chatgpt',confirmSource:true,data}));
 const car={...draft,status:2,reportFlow:'signing',reportVersion:1,reportSigners:[{id:'m',email:member,name:'Người ký'}]};
 const saved=await api(req('save',owner,{changes:[{collection:'cars',id:'193',before:draft,after:car}]}));
 assert.equal(saved.status,200);
 const job=sql.prepare('SELECT * FROM hr_outbox').get();assert.equal(job.recipient,member);assert.equal(job.status,'queued');assert.match(job.body,/#work\/car\/193\/sign\/1\/m/);
 const args={car:193,version:1,to:member};
 assert.equal((await api(req('send-sign-mail','other@test',args))).status,403);
 assert.equal((await api(req('send-sign-mail',owner,args))).status,200);
 assert.equal(sql.prepare('SELECT count(*) AS n FROM hr_outbox').get().n,1);
 assert.equal((await (await api(req('sign-mail-status',member))).json())[0].confirmed,false);
 assert.deepEqual(await (await api(req('sign-mail-status','other@test'))).json(),[]);
 assert.equal((await api(req('send-sign-mail',owner,{...args,version:2}))).status,409);
 assert.equal((await api(req('report-action',member,{id:193,version:1,action:'sign'}))).status,200);
 assert.equal((await api(req('send-sign-mail',owner,args))).status,409);
});

test('last authenticated signature queues one HR review per active HR; recovery is scoped to self and version',async()=>{
 const {api,sql}=runtime(),member='member@company.vn',hr='reviewer@company.vn';
 const put=p=>sql.prepare("INSERT OR REPLACE INTO hr_records VALUES('reviewers',?,?,1,'now','seed')").run(p.id,JSON.stringify(p));
 put({id:'m',name:'Member',email:member,active:true,roles:['participant']});
 put({id:'hr',name:'HR',email:hr,active:true,roles:['hr']});
 put({id:'inactive',email:'inactive@company.vn',active:false,roles:['hr']});
 const data=packet();data.cars[0].reportSigners[1].email=member;
 await api(req('initialize','owner@test',{source:'chatgpt',confirmSource:true,data}));
 const args={car:193,version:1};
 assert.equal((await api(req('recover-hr-review-mail',hr,args))).status,409);
 assert.equal((await api(req('report-action',member,{id:193,version:1,action:'sign'}))).status,200);
 const rows=()=>sql.prepare("SELECT * FROM hr_outbox WHERE case_id='car-hr-review:193'").all();
 assert.equal(rows().length,1);assert.equal(rows()[0].recipient,hr);assert.match(rows()[0].body,/#work\/car\/193\/risk\/1/);
 assert.equal((await api(req('recover-hr-review-mail',member,args))).status,403);
 assert.equal((await api(req('recover-hr-review-mail',hr,{...args,version:2}))).status,409);
 assert.equal((await api(req('recover-hr-review-mail',hr,args))).status,200);assert.equal(rows().length,1);
});

test('HR submits the signed version once to the active director in Traditional Chinese',async()=>{
 const {api,sql}=runtime(),data=packet(),member='member@plant.vn',hr='hr@plant.vn',director='director@plant.vn';
 const put=(id,email,roles)=>sql.prepare("INSERT OR REPLACE INTO hr_records VALUES('reviewers',?,?,1,'now','seed')").run(id,JSON.stringify({id,email,roles,name:id,active:true}));
 put('m',member,['participant']);put('hr',hr,['hr','examiner']);data.cars[0].reportSigners[1].email=member;
 await api(req('initialize','owner@test',{source:'chatgpt',confirmSource:true,data}));
 const signed=await (await api(req('report-action',member,{id:193,version:1,action:'sign'}))).json();
 const before=signed.data.cars[0],after={...before,status:3,reportFlow:'leadership',examinerId:'hr',examinerEmail:hr,examinerName:'hr'};
 const submit=who=>api(req('save',who,{changes:[{collection:'cars',id:'193',before,after}]}));
 const count=()=>sql.prepare("SELECT count(*) n FROM hr_outbox WHERE case_id='car-director:193'").get().n;
 assert.equal((await submit('owner@test')).status,403);
 assert.equal((await (await submit(hr)).json()).error,'CAR_NO_SIGNATURE');
 sql.prepare("INSERT INTO hr_records VALUES('signatures',?,?,1,'now','seed')").run(hr,JSON.stringify({key:'hr-signatures/'+hr+'/hr.png'}));
 assert.equal((await (await submit(hr)).json()).error,'CAR_DIRECTOR_REQUIRED');assert.equal(count(),0);
 put('director',director,['director']);
 const result=await submit(hr);assert.equal(result.status,200);const saved=(await result.json()).data.cars[0];
 assert.equal(saved.hrSubmission.email,hr);assert.equal(saved.hrSubmission.version,1);assert.ok(Date.parse(saved.hrSubmission.signedAt));
 const job=sql.prepare("SELECT * FROM hr_outbox WHERE case_id='car-director:193'").get();
 const image=sql.prepare("SELECT payload FROM hr_records WHERE dataset='car_hr_signatures'").get();assert.equal(JSON.parse(image.payload).actor,hr);
 assert.equal((await api(req('hr-signature-image?car=193&version=1','other@test'))).status,403);
 assert.equal(job.recipient,director);assert.equal(job.status,'queued');assert.match(job.subject,/呈請總經理/);
 const {notificationPayload}=await import('../lib/notification-email.mjs');
 const html=notificationPayload(job).body.content;
 for(const word of ['zh-Hant','開啟報告並簽核','總經理您好','人事部','案件編號','送審版本','#work/car/193/director/1'])assert.ok(html.includes(word),word);
 assert.doesNotMatch(html,/Kính gửi|MỞ |VIỆT NAM/);assert.equal((await submit(hr)).status,409);assert.equal(count(),1);
 const people=[{active:true,roles:['director'],email:director}];
 assert.equal(Handoff.directorApprovalNotices({...saved,status:4},people,'').length,0);
 assert.equal(Handoff.directorApprovalNotices({...saved,reportVersion:2},people,'').length,0);
 assert.equal(Handoff.directorApprovalNotices(saved,[],'').length,0);
});

test('director sees a pending version and signs exactly one grade with their saved image',async()=>{
 const {api,sql}=runtime(),data=packet(),director='director@plant.vn';
 const put=(dataset,id,p)=>sql.prepare("INSERT OR REPLACE INTO hr_records VALUES(?,?,?,1,'now','seed')").run(dataset,id,JSON.stringify(p));
 put('reviewers','tgd',{id:'tgd',email:director,name:'Director',roles:['director'],active:true});
 for(const [id,role] of [['owner','supervisor'],['hr','hr'],['watch','participant']])put('reviewers',id,{id,active:true,email:id+'@plant.vn',roles:[role]});
 const car=data.cars[0];Object.assign(car,{email:'owner@plant.vn',status:3,reportFlow:'leadership',grade:'',hrSubmission:{version:1}});
 await api(req('initialize','owner@test',{source:'chatgpt',confirmSource:true,data}));
 const args={car:car.id,version:1,grade:'C',note:'Reviewed'};
 const sign=(by,patch={})=>api(req('director-approve',by,{...args,...patch}));
 assert.equal(C.directorBellTasks([car])[0].id,car.id);
 assert.equal((await sign('owner@test')).status,403);
 assert.equal((await sign(director,{version:0})).status,409);
 assert.equal((await sign(director,{grade:'X'})).status,400);
 assert.equal((await (await sign(director)).json()).error,'CAR_NO_SIGNATURE');
 put('signatures',director,{key:'hr-signatures/'+director+'/img.png'});
 const response=await sign(director);assert.equal(response.status,200);const saved=(await response.json()).data.cars[0];
 assert.equal(saved.grade,'C');assert.equal(saved.status,5);assert.equal(saved.approvalSignature.email,director);
 assert.equal(saved.approvalSignature.reportVersion,1);assert.deepEqual(C.directorBellTasks([saved]),[]);
 assert.equal((await sign(director)).status,409);
 const notice=sql.prepare("SELECT recipient,body FROM hr_outbox WHERE case_id='car-stage:193' ORDER BY recipient").all();assert.deepEqual(notice.map(r=>r.recipient),['hr@plant.vn','owner@plant.vn']);for(const n of notice)assert.match(n.body,/report%2F1/);assert.equal(saved.actionCompletedDate,undefined);
 assert.equal(sql.prepare("SELECT count(*) n FROM hr_records WHERE dataset='car_director_signatures'").get().n,1);
});
test('HR reward sign-off checks the role, assessment, revision and signature, then records one decision',async()=>{
 const {api,sql}=runtime(),source=packet(),car=source.cars[0],email='hr@test';
 Object.assign(car,{assessmentCompletedAt:'2026-11-26',assessment:{status:'signed-demo',version:2,signatures:[1,2,3].map(()=>({date:'2026-11-26'}))}});
 source.rewards=[{id:'proposal',carId:car.id,total:500000,people:[{amount:500000}],reasons:[],version:1,confirmed:false}];
 sql.prepare("INSERT INTO hr_records VALUES('reviewers',?,?,1,'now','seed')").run('hr',JSON.stringify({id:'hr',email,name:'HR thử',roles:['hr'],active:true}));
 await api(req('initialize','owner@test',{source:'chatgpt',confirmSource:true,data:source}));
 const body={car:car.id,assessmentVersion:2,rewardId:'proposal',revision:1,result:'none',note:'HR ghi nhận không thưởng.'};
 const sign=(email,data)=>api(req('sign-reward-summary',email,data));
 assert.equal((await sign('member@test',body)).status,403);
 assert.equal((await sign(email,{...body,assessmentVersion:1})).status,409);
 assert.equal((await sign(email,{...body,revision:2})).status,409);
 assert.equal((await (await sign(email,body)).json()).error,'CAR_NO_SIGNATURE');
 sql.prepare("INSERT INTO hr_records VALUES('signatures',?,?,1,'now','seed')").run(email,JSON.stringify({key:'hr-signatures/'+email+'/saved.png'}));
 const response=await sign(email,body),result=await response.json();
 assert.equal(response.status,200,JSON.stringify(result));
 const signed=result.data.rewards[0];
 assert.equal(signed.total,0);assert.equal(signed.people[0].amount,0);assert.equal(signed.note,body.note);
 assert.equal(signed.hrSignature.accountId,email);assert.equal(signed.confirmedBy,'HR thử');
 assert.equal((await sign(email,body)).status,409);
 assert.equal(sql.prepare("SELECT count(*) n FROM hr_records WHERE dataset='car_reward_signatures'").get().n,1);
});

test('04-07 return and resubmission save the reason, evidence and one current role-specific notification per transition',async()=>{
 const {api,sql}=runtime();
 const supervisor='lead@factory.vn',examiner='examiner@factory.vn';
 const people=[{id:'s',email:supervisor,name:'Supervisor A',roles:['supervisor'],active:true},{id:'e',email:examiner,name:'Examiner B',roles:['examiner'],active:true}];
 for(const p of people)sql.prepare("INSERT INTO hr_records VALUES('reviewers',?,?,1,'now','seed')").run(p.id,JSON.stringify(p));
 const initial={id:193,status:6,title:'Label inspection',owner:'Supervisor A',email:supervisor,examinerName:'Examiner B',examinerEmail:examiner,history:[],assessmentPending:true,
  assessment:{version:1,status:'examiner',evidence:[{name:'A1'}],after:{},signatures:[{name:'Supervisor A',date:'2026-11-26'},{name:'Examiner B',date:''},{name:'Director',date:''}]}};
 const data={...packet(),cars:[initial]};assert.equal((await api(req('initialize','owner@test',{source:'chatgpt',confirmSource:true,data}))).status,200);
 const returned=structuredClone(initial),ctx=vm.createContext({returned,data,Date});
 vm.runInContext(fs.readFileSync('public/car-return-core.js','utf8'),ctx);
 vm.runInContext("applyCarReturn('assessment',returned,data,'examiner','Bổ sung ảnh lô 12','2026-11-28','return-1')",ctx);
 returned.history.push('Trả phiếu đánh giá về người giám sát');
 const save=(account,changes)=>api(req('save',account,{changes}));
 const patch=(before,after)=>({collection:'cars',id:'193',before,after});
 const changes=[patch(initial,returned),{collection:'mails',id:'m1',before:null,after:{id:'m1',car:193,flowKind:'assessmentReturn',to:supervisor,assessmentVersion:2}}];
 assert.equal((await save('other@test',changes)).status,403);
 assert.equal((await save(examiner,changes)).status,200);
 assert.equal((await save(examiner,changes)).status,409);
 const out=()=>sql.prepare('SELECT * FROM hr_outbox ORDER BY rowid').all();
 assert.equal(out().length,1);
 const [notice]=out();assert.equal(notice.recipient,supervisor);assert.match(notice.body,/Bổ sung ảnh lô 12/);
 assert.doesNotMatch(notice.body,/Examiner B|examiner@factory/);assert.match(notice.body,/#work\/car\/193\/assessment-supervisor\/2$/);
 assert.equal(Handoff.handoffMailStillDue(notice,returned),true);
 assert.equal(returned.assessmentVersions[0].signatures[0].date,'2026-11-26');
 assert.ok(returned.assessment.signatures.every(s=>!s.date));
 const next=structuredClone(returned);next.assessment.status='examiner';next.assessment.signatures[0].date='2026-11-28';next.assessment.evidence.push({name:'Ảnh lô 12'});
 next.workflowReturn={...next.workflowReturn,status:'resolved',resolvedAt:'2026-11-28'};next.history.push('Ký gửi lại khảo hạch');
 assert.equal((await save(supervisor,[patch(returned,next)])).status,200);
 const rows=out();assert.equal(rows.length,2);assert.equal(rows[1].recipient,examiner);assert.match(rows[1].body,/#work\/car\/193\/assessment-examiner\/2$/);
 assert.equal(Handoff.handoffMailStillDue(notice,next),false);assert.equal(Handoff.handoffMailStillDue(rows[1],next),true);
 assert.equal((await save(supervisor,[patch(returned,next)])).status,409);assert.equal(out().length,2);
 const current=await (await api(req('bootstrap',examiner))).json();assert.deepEqual(current.data.cars[0].assessment.evidence,next.assessment.evidence);
});

test('live review: HR handoff, account signatures, final member queues director once, director queues original HR once',async()=>{
 const {api,sql}=runtime(),hr='owner@test',roster=reviewFixture(sql,hr),member='reviewer@factory.vn',ceo='ceo@factory.vn';
 const image=email=>sql.prepare("INSERT OR REPLACE INTO hr_records VALUES('signatures',?,?,1,'now','seed')").run(email,JSON.stringify({key:'hr-signatures/'+email+'/saved.png'}));image(member);image(ceo);
 const root={id:193,title:'Packaging label control',owner:'Reviewer',email:member,status:5,monitoringEnd:'2020-01-01'},data={...packet(),cars:[root]};
 assert.equal((await api(req('initialize',hr,{source:'chatgpt',confirmSource:true,data}))).status,200);
 const scheduled={id:'real-review',month:reviewDate().slice(0,7),date:reviewDate(),time:'09:00',location:'Meeting room',rows:[root],recipients:[member],meetingStatus:'scheduled'};
 assert.equal((await api(req('save',hr,{changes:[{collection:'reviews',id:scheduled.id,before:null,after:scheduled}]}))).status,200);
 let current=(await (await api(req('bootstrap',hr))).json()).data,r=current.reviews[0];assert.equal(r.deliveryMode,'hr');
 assert.equal(sql.prepare("SELECT count(*) n FROM hr_outbox WHERE case_id LIKE 'car-review:%'").get().n,1);
 const date=reviewDate(),child={id:-1,isContinuation:true,rewardExcluded:true,rootCarId:193,predecessorId:193,sourceReviewId:r.id,carNumber:'STC-FR-04-05-193-01',issued:date,received:date,submit:'2027-01-28',status:0,email:member,owner:'Reviewer',title:root.title};
 const closed={...root,status:6,monitoringClosedAt:date,monitoringClosedByReview:r.id,assessmentAssignedAt:date,successorId:-1};
 const circulated={...r,circulationId:'live-v1',deliveryMode:'hr',signingStage:'members',meetingStatus:'pendingApproval',resultSigners:roster,resultSignatures:[{...roster[0],date}],resultDraft:{193:{decision:'renew',note:'Follow up'}},handedOff:{193:{decision:'renew',date}}};
 const changes=[{collection:'cars',id:'193',before:root,after:closed},{collection:'cars',id:'-1',before:null,after:child},{collection:'reviews',id:r.id,before:r,after:circulated}];
 let response=await api(req('save',hr,{changes}));assert.equal(response.status,200,await response.clone().text());
 r=(await response.json()).data.reviews[0];assert.equal(r.resultSignatures[0].accountId,hr);
 assert.equal(sql.prepare("SELECT count(*) n FROM hr_outbox WHERE case_id LIKE 'car-assessment:%' OR case_id LIKE 'car-branch:%'").get().n,2);
 const sign=email=>api(req('review-sign',email,{id:r.id,version:'live-v1'}));
 assert.equal((await sign(ceo)).status,403);
 assert.equal((await api(req('review-sign',member,{id:r.id,version:'old'}))).status,409);
 const fake={...r,signingStage:'completed',approvedAt:'forged'};
 assert.notEqual((await api(req('save',hr,{changes:[{collection:'reviews',id:r.id,before:r,after:fake}]}))).status,200);
 response=await sign(member);assert.equal(response.status,200,await response.clone().text());
 // A supervisor sees only their assigned CARs, but the server retains the full signed review.
 assert.equal((await response.json()).data.reviews[0].signingStage,'director');
 assert.notEqual((await sign(member)).status,200);
 let jobs=sql.prepare("SELECT * FROM hr_outbox WHERE case_id LIKE 'car-review:%'").all();assert.equal(jobs.filter(j=>j.subject.includes('呈請總經理')).length,1);
 response=await sign(ceo);assert.equal(response.status,200,await response.clone().text());
 const result=(await response.json()).data;assert.equal(result.reviews[0].signingStage,'completed');assert.equal(result.cars.filter(c=>c.isContinuation).length,1);
 assert.equal(sql.prepare("SELECT count(*) n FROM hr_records WHERE dataset='car_review_signatures'").get().n,3);
 assert.notEqual((await sign(ceo)).status,200);
 jobs=sql.prepare("SELECT * FROM hr_outbox WHERE case_id LIKE 'car-review:%'").all();assert.equal(jobs.filter(j=>j.subject.startsWith('TỔNG GIÁM ĐỐC đã ký')).length,1);
 assert.equal(jobs.every(j=>j.status==='queued'&&!j.provider_id),true);
});

test('continuation follows the original report signing, HR review and director approval workflow',async()=>{
 const {api,sql}=runtime(),hr='owner@test',roster=reviewFixture(sql,hr),supervisor='reviewer@factory.vn',member='member@factory.vn',ceo='ceo@factory.vn',examiner='examiner@factory.vn';
 for(const p of [{id:'branch-hr',name:'HR delivery',email:'hr@factory.vn',roles:['hr'],active:true},{id:'bm',name:'Member',email:member,roles:['participant'],active:true},{id:'be',name:'Examiner',email:examiner,roles:['examiner'],active:true}])sql.prepare("INSERT OR REPLACE INTO hr_records VALUES('reviewers',?,?,1,'now','seed')").run(p.id,JSON.stringify(p));
 const branch={id:-1,carNumber:'STC-FR-04-05-193-01',rootCarId:193,predecessorId:193,isContinuation:true,rewardExcluded:true,title:'Packaging control',owner:'Reviewer',email:supervisor,status:0,history:[]};
 assert.equal((await api(req('initialize',hr,{source:'chatgpt',confirmSource:true,data:{...packet(),cars:[branch]}}))).status,200);
 const submitted={...branch,status:2,reportVersion:1,reportFlow:'signing',report:{participantIds:['bm']},signedReportSnapshot:{participantIds:['bm']},reportSigners:[{id:'supervisor',supervisor:true,name:'Reviewer',email:supervisor,signedAt:'now'},{id:'bm',name:'Member',email:member}]};
 let response=await api(req('save',supervisor,{changes:[{collection:'cars',id:'-1',before:branch,after:submitted}]}));assert.equal(response.status,200,await response.clone().text());
 assert.equal(sql.prepare("SELECT count(*) n FROM hr_outbox WHERE case_id='car-sign:-1'").get().n,1);
 response=await api(req('report-action',member,{id:-1,version:1,action:'sign'}));assert.equal(response.status,200,await response.clone().text());
 let car=(await (await api(req('bootstrap',hr))).json()).data.cars[0];assert.equal(car.reportFlow,'hrReview');
 assert.equal(sql.prepare("SELECT count(*) n FROM hr_outbox WHERE case_id='car-hr-review:-1'").get().n,1);
 const leadership={...car,status:3,reportFlow:'leadership',examinerEmail:examiner};
 response=await api(req('save',hr,{changes:[{collection:'cars',id:'-1',before:car,after:leadership}]}));assert.equal(response.status,200,await response.clone().text());
 assert.equal(sql.prepare("SELECT count(*) n FROM hr_outbox WHERE case_id='car-director:-1'").get().n,1);
 sql.prepare("INSERT INTO hr_records VALUES('signatures',?,?,1,'now','seed')").run(ceo,JSON.stringify({key:'hr-signatures/'+ceo+'/image.png'}));
 response=await api(req('director-approve',ceo,{car:-1,version:1,grade:'B'}));assert.equal(response.status,200,await response.clone().text());
 car=(await response.json()).data.cars[0];assert.equal(car.status,5);assert.equal(car.reportFlow,'approved');assert.equal(car.isContinuation,true);assert.equal(car.rewardExcluded,true);
});
test('HR can correct CAR 177 once per edit version without revising a circulated report',async()=>{
 const {api,sql}=runtime(),staff=[
  {id:'hr',email:'hr@test',name:'HR',roles:['hr']},
  {id:'old',email:'old@test',name:'Original',roles:['supervisor']},
  {id:'new',email:'new@test',name:'New supervisor',roles:['supervisor']}
 ];
 for(const person of staff)sql.prepare("INSERT INTO hr_records VALUES('reviewers',?,?,1,'now','seed')").run(person.id,JSON.stringify({...person,active:true}));
 const data=packet(),c=data.cars[0];
 Object.assign(c,{id:177,dept:'Chưa xác nhận',issued:'2026-11-01',owner:'Original',email:'old@test',signedReportSnapshot:{problem:'original'}});
 data.admin.departments=[{name:'QC',active:true}];
 await api(req('initialize','owner@test',{source:'chatgpt',confirmSource:true,data}));
 const body={id:177,version:0,changes:{dept:'QC',email:'new@test'}};
 for(const user of ['old@test','owner@test','member@test'])assert.equal((await api(req('edit-issuance',user,body))).status,403);
 for(const changes of [{owner:'Fake'},{email:'member@test'},{dept:'Unknown'},{received:'2026-02-30'},{received:'2026-11-02'},{issued:'2020-01-01'}])assert.equal((await api(req('edit-issuance','hr@test',{...body,changes}))).status,400);
 const response=await api(req('edit-issuance','hr@test',body));assert.equal(response.status,200);
 const updated=(await response.json()).data.cars[0];
 assert.equal(updated.dept,'QC');assert.equal(updated.owner,'New supervisor');assert.equal(updated.signedIssueHeaders[1].dept,'Chưa xác nhận');
 assert.deepEqual(updated.signedReportSnapshot,c.signedReportSnapshot);assert.deepEqual(updated.reportSigners,c.reportSigners);assert.equal(updated.issueCorrections[0].actor,'hr@test');
 assert.equal((await api(req('edit-issuance','hr@test',body))).status,409);
 assert.equal((await (await api(req('bootstrap','old@test'))).json()).data.cars.length,0);
 assert.equal((await (await api(req('bootstrap','new@test'))).json()).data.cars.length,1);
 const bypass=[{collection:'cars',id:'177',before:updated,after:{...updated,dept:'bypass'}}];
 assert.equal((await api(req('save','owner@test',{changes:bypass}))).status,403);
 assert.equal(sql.prepare('SELECT COUNT(*) n FROM hr_outbox').get().n,0);
});
