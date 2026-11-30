const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');let target=null;const c={id:177,title:'Lẫn hộp',owner:'Nhi',email:'nhi@example.com',dept:'R&D',issued:'2026-11-07',submit:'2026-12-07',reportFlow:'hrReview',reportVersion:2,reportSigners:[{id:'person1',email:'p@example.com'}]};const ctx={state:{cars:[c],rewards:[],rewardBatches:[{id:'batch1',number:'KT-01',parties:{},year:'2026',records:[],total:100}],reviews:[{month:'legacy-no-id'},{id:'review1',month:'11',rows:[]}],admin:{mail:{hrEmail:'hr@example.com'},users:[]}},location:{href:'https://demo.example.test/',hash:''},URL,render(){},rulePages:[],window:{addEventListener(){}},esc:s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x])),fmt:s=>s,code:c=>'STC-FR-04-05-'+c.id,currency:n=>n+'đ',rewardPeople:()=>[],modal:(a,b)=>target={type:'modal',a,b},editReport:id=>target={type:'report',id},hrRiskForm:id=>target={type:'risk',id},reviewDetail:id=>target={type:'review',id},rewardBatchDetail:id=>target={type:'reward',id},detail:id=>target={type:'detail',id},go:id=>target={type:'page',id},$:()=>({open:false}),toast(){},table:rows=>JSON.stringify(rows),document:{createElement(){return{};}}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('public/mail-brand.js','utf8'),ctx);
let m={car:177,to:c.email,subject:'Giao lập CAR 177',body:'<script>bad()</script>'};ctx.m=m;assert.equal(vm.runInContext('emailPresentation(m).title',ctx),'PHÁT HÀNH VÀ GIAO LẬP CAR');let html=vm.runInContext('brandedEmailHtml(m)',ctx);assert(html.includes('PHÒNG NHÂN SỰ'));assert(html.includes('SHIN TUNG VIỆT NAM'));assert(html.includes('&lt;script&gt;'));assert(!html.includes('<script>'));assert(html.includes('#work/car/177/report/'));vm.runInContext("openEmailTask({type:'car',id:'177',step:'report'})",ctx);assert.equal(target.type,'report');assert.equal(target.id,177);vm.runInContext("openEmailTask({type:'car',id:'177',step:'risk'})",ctx);assert.equal(target.type,'risk');vm.runInContext("openEmailTask({type:'review',id:'review1'})",ctx);assert.equal(target.type,'review');assert.equal(target.id,1);vm.runInContext("openEmailTask({type:'reward',id:'batch1'})",ctx);assert.equal(target.type,'reward');vm.runInContext("openEmailTask({type:'car',id:'missing',step:'report'})",ctx);assert.equal(target.type,'modal');assert(target.a.includes('Không tìm thấy'));ctx.m={subject:'Tổng hợp CAR cần xử lý',body:'STC-FR-04-05-177: Test\nSTC-FR-04-05-178: Test2'};assert.equal(vm.runInContext('emailTask(m).type',ctx),'list');ctx.m={car:177,flowKind:'memberSign',to:'p@example.com',reportVersion:2,subject:'Yêu cầu ký',body:'Nội dung'};assert.equal(vm.runInContext('emailTask(m).signer',ctx),'person1');console.log('PASS: shared HR header, correct no-review fallback, escaped HTML, CAR report/risk, review/batch deep links, missing target, digest list and signer/version binding.');

ctx.departmentName=id=>'Sản xuất B';ctx.state.admin.users.push({id:'owner',name:'Nhi',email:'nhi@example.com',departmentId:'depB'});ctx.m={car:177,flowKind:'memberSign',to:'p@example.com',subject:'Yêu cầu ký',body:'Mẫu thành viên ký'};assert.equal(vm.runInContext('emailSender(m).header',ctx),'NGƯỜI GIÁM SÁT CAR');assert.equal(vm.runInContext('emailSender(m).department',ctx),'Sản xuất B');assert.equal(vm.runInContext('emailSender(m).replyTo',ctx),'nhi@example.com');assert.equal(vm.runInContext('emailSender(m).from',ctx),'hr@example.com');const participantHtml=vm.runInContext('brandedEmailHtml(m)',ctx);assert(participantHtml.includes('Người yêu cầu:'));assert(participantHtml.includes('BỘ PHẬN: Sản xuất B'));assert(!participantHtml.includes('>PHÒNG NHÂN SỰ</div>'));ctx.m.flowKind='submissionReminder';assert.equal(vm.runInContext('emailSender(m).header',ctx),'PHÒNG NHÂN SỰ');ctx.m.flowKind='hrReview';assert.equal(vm.runInContext('emailSender(m).name',ctx),'Nhi');console.log('PASS: supervisor name / department / reply-to; shared system sender disclosed; HR reminder unchanged.');

vm.runInContext(fs.readFileSync('public/mail-director-zh.js','utf8'),ctx);ctx.state.admin.users.push({id:'director',name:'TỔNG GIÁM ĐỐC',email:'director@example.com',roles:['director']});ctx.m={car:177,to:'director@example.com',subject:'Trình phê duyệt phương án CAR',body:'Kính gửi TỔNG GIÁM ĐỐC'};let bilingual=vm.runInContext('emailPresentation(m)',ctx);assert(!bilingual.subject.includes('Trình'));assert(bilingual.title.includes('呈請總經理核准'));let zhHtml=vm.runInContext('brandedEmailHtml(m)',ctx);for(const word of ['lang="zh-Hant"','總經理','CAR 編號','人事部','開啟 CAR'])assert(zhHtml.includes(word));assert(zhHtml.includes('#work/car/177/detail/'));ctx.m.to='nhi@example.com';assert.equal(vm.runInContext('emailPresentation(m).bilingual',ctx),undefined);ctx.m={batchId:'batch1',to:'director@example.com',subject:'Trình bảng thưởng',body:'Mẫu'};assert(vm.runInContext('emailPresentation(m).zh.body',ctx).includes('董事會'));ctx.m={meetingId:'review1',to:'director@example.com',subject:'Lịch review CAR',body:'Mẫu'};assert(vm.runInContext('emailPresentation(m).zh.body',ctx).includes('會議'));console.log('PASS: director-recipient bilingual subjects / headers / labels / copy / CTA; CAR, review and reward; other recipients unchanged.');

const assessmentLink=ctx.emailTaskUrl({type:'car',id:'183',step:'assessment'});
assert.equal(new URL(assessmentLink).searchParams.get('assessmentCar'),'183');
ctx.location.href=assessmentLink.split('#')[0];
ctx.location.hash='';
assert.equal(ctx.assessmentMailTarget().id,'183');
assert.equal(ctx.assessmentMailTarget().step,'assessment');
ctx.location.href='https://demo.example.test/';
ctx.location.hash='#work/car/-1/assessment';
assert.equal(ctx.assessmentMailTarget().id,'-1');
const summary=ctx.emailTask({car:183,flowKind:'assessmentComplete',subject:'STC-FR-04-07'});
assert.equal(summary.step,'assessment-summary');
ctx.location.href=ctx.emailTaskUrl(summary).split('#')[0];
ctx.location.hash='';
assert.equal(ctx.assessmentMailTarget().step,'assessment-summary');
for(const mail of [
 {car:177,flowKind:'memberSign',reportVersion:2,to:'p@example.com'},
 {car:177,flowKind:'hrReview',reportVersion:2},{car:177,flowKind:'directorApproval',reportVersion:2},
 ...['examinerRequest','assessmentReturn','assessmentApproval','assessmentComplete','submissionReminder','monitorWeek'].map(flowKind=>({car:177,flowKind})),
 {meetingId:'review1'},{batchId:'batch1'},{subject:'Tổng hợp CAR cần xử lý',body:'STC-FR-04-05-177'}
]){
 const t=ctx.emailTask(mail),url=new URL(ctx.emailTaskUrl(t));
 ctx.location.href=url.origin+url.pathname+url.search;ctx.location.hash='';
 const resolved=ctx.workMailTarget();
 for(const key of ['type','id','step','version','signer'])assert.equal(resolved[key]||'',t[key]||'');
}

for(const [kind,expected] of Object.entries({examinerRequest:'assessment-examiner',assessmentApproval:'assessment-director',assessmentReturn:'assessment-supervisor',assessmentComplete:'assessment-summary'})){
 const task=ctx.emailTask({car:183,flowKind:kind,assessmentVersion:2});
 const url=new URL(ctx.emailTaskUrl(task));
 assert.equal(task.step,expected);assert.equal(task.version,'2');
 for(const hash of [url.hash,'']){
  ctx.location.href=url.origin+url.search+hash;ctx.location.hash=hash;
  const routed=ctx.workMailTarget();
  assert.deepEqual([routed.id,routed.step,routed.version],['183',expected,'2']);
 }
}
