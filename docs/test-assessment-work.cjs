const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');const src=fs.readFileSync('public/assessment-work.js','utf8');
const examiner={id:'e1',name:'Người khảo hạch',email:'e@example.com',roles:['examiner']},director={id:'d1',name:'TGĐ demo',email:'d@example.com',roles:['director']};const car={id:1,status:6,owner:'Giám sát',email:'s@example.com',issued:'2026-10-01',report:{start:'2026-10-01',procedureRevision:true},examinerId:'e1',history:[]};const ctx={state:{cars:[car],mails:[],admin:{mail:{hrEmail:'hr@example.com'}}},activeUsers:()=>[examiner,director],today:()=> '2026-11-20',Date,URL,crypto:require('crypto').webcrypto,log:(c,t)=>c.history.push(t),persist(){},render(){},toast(message,kind){assert.equal(kind,'success');assert(message.startsWith('Đã ký'));},assessment(){},code:c=>'STC-FR-04-05-'+c.id};vm.createContext(ctx);
vm.runInContext(src.slice(src.indexOf('const assessmentResults='),src.indexOf('function assessmentPage')),ctx);vm.runInContext(src.slice(src.indexOf('function assessmentExaminer'),src.indexOf('function selectAssessmentExaminer')),ctx);vm.runInContext(src.slice(src.indexOf('function validateAssessmentValues'),src.indexOf('async function saveAssessmentWork')),ctx);vm.runInContext(src.slice(src.indexOf('function assessmentNotice'),src.indexOf('function bindAssessmentReturn')),ctx);
let values={supervisorNote:'Đã sửa quy trình',date:'2026-11-20',completedDate:'2026-11-10',procedureCode:'STC-PR-TEST'};assert.equal(ctx.assessmentWorkStage(car),'supervisor');assert.equal(ctx.validateAssessmentValues(car,values,1,true).length,0);assert(ctx.validateAssessmentValues(car,values,0,false).some(s=>s.includes('bằng chứng')));assert.equal(ctx.assessmentScore({sev:8,prob:2,det:0}),null);assert(ctx.validateAssessmentValues(car,{...values,completedDate:'2026-11-21'},1,true).length);
async function checkWorkflow(){
car.assessment={version:1,status:'examiner',after:{rpn:16},procedureEvidence:{code:'STC-PR-TEST',reference:'STC-FR-05-01 TEST'},signatures:[{name:'Giám sát',date:'2026-11-20'},{name:'Người khảo hạch',date:''},{name:'TGĐ demo',date:''}]};await ctx.signAssessmentReview(1,{sev:'8',prob:'1',det:'2',resultIndex:'0',note:'Đã kiểm tra bằng chứng, đạt.'});assert.equal(car.assessment.status,'director');assert(car.assessment.signatures[1].date);assert.equal(car.assessment.signatures[2].date,'');assert.equal(car.assessmentCompletedAt,undefined);assert.equal(car.status,6);assert.equal(ctx.state.mails[0].to,director.email);await ctx.signAssessmentReview(1,{note:'Đồng ý kết quả (giả lập).'});assert.equal(car.assessment.status,'signed-demo');assert(car.assessmentCompletedAt);assert.equal(car.status,7);assert.equal(car.newRpn,16);assert.equal(car.procedureEvidence.reference,'STC-FR-05-01 TEST');assert.equal(ctx.state.mails[0].to,'hr@example.com');const count=ctx.state.mails.length;await ctx.signAssessmentReview(1,{note:'Ký lại'});assert.equal(ctx.state.mails.length,count);console.log('PASS: required evidence/procedure evidence + dates/RPN; ordered examiner/director signatures; no premature completion; final evidence propagated; notifications routed; duplicate signatures ignored.');
}
async function checkReceiptDeadline(){
 const example={...car,id:9,status:6,assessment:null,assessmentCompletedAt:null,report:{start:'2026-10-01'},assessmentAssignedAt:'2026-11-15',assessmentSupervisorDue:'2026-11-22'};
 ctx.state.cars.push(example);
 const list={children:[],replaceChildren(){this.children=[];},append(item){this.children.push(item);}};
 ctx.document={createElement:()=>({append(...nodes){this.nodes=nodes;}})};
 const input={nextElementSibling:list,files:[]};
 ctx.bindAssessmentFiles(input);
 const photos=['a.png','b.png','remove.png'].map(name=>({name,size:10,type:'image/png',lastModified:1}));
 input.files=photos.slice(0,2);input.onchange();input.files=[photos[1],photos[2]];input.onchange();
 assert.equal(list.children.length,3);list.children[2].nodes[1].onclick();assert.equal(input.assessmentFiles.length,2);
 const form={reportValidity:()=>true,querySelectorAll:()=>[]};
 Object.assign(ctx,{FormData:class{*[Symbol.iterator](){yield* Object.entries({...values,evidenceReference:'Test evidence',evidenceLinks:'https://example.org/one\nhttps://example.org/two\nhttps://example.org/one'});}},$:selector=>selector==='#assessmentWorkForm'?form:selector==='#aw_files'?input:{files:[]},storeAssessmentFiles:async files=>files.map(f=>({name:f.name,kind:'shared-file',id:f.name,purpose:'assessment'})),fmt:s=>s,toast(){},carAssessmentDue:s=>new Date(Date.parse(s)+7*86400000).toISOString().slice(0,10)});
 vm.runInContext(src.slice(src.indexOf('async function saveAssessmentWork'),src.indexOf('function assessmentNotice')),ctx);
 await ctx.saveAssessmentWork(9,false);assert.equal(example.assessment.examinerDue,undefined);
 assert.equal(example.assessment.after.rpn,'');
 assert.equal(example.assessment.evidence.length,5);
 input.assessmentFiles.length=0;
 await ctx.saveAssessmentWork(9,true);assert.equal(example.assessment.examinerReceivedAt,'2026-11-20');assert.equal(example.assessment.examinerDue,'2026-11-27');assert.equal(example.assessmentSupervisorDue,'2026-11-22');
 assert.equal(example.assessment.evidence.length,5);
 ctx.esc=String;vm.runInContext(src.slice(src.indexOf('function assessmentEvidenceLink'),src.indexOf('async function openAssessmentEvidence')),ctx);
 vm.runInContext(src.slice(src.indexOf('function assessmentEvidenceMarkup'),src.indexOf('assessment=function(id)')),ctx);
 const html=ctx.assessmentEvidenceMarkup(JSON.parse(JSON.stringify(example)));
 for(const file of ['a.png','b.png'])assert(html.includes(file));
 for(const url of ['https://example.org/one','https://example.org/two'])assert(html.includes('href="'+url+'"'));
 assert.equal(ctx.validAssessmentLink('javascript:alert(1)'),false);
}
checkWorkflow().then(checkReceiptDeadline).catch(e=>{console.error(e);process.exitCode=1;});
