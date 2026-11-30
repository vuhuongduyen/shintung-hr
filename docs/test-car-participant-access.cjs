const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const users=[{id:'a',name:'Member',email:'a@test',active:true,roles:['participant']},{id:'b',name:'Member',email:'b@test',active:true,roles:['participant']}];
const car={id:10,email:'owner@test',owner:'Owner',status:2,reportFlow:'signing',reportVersion:1,report:{participantIds:['a']},reportSigners:[{id:'a',name:'Member',email:'a@test',signedAt:null}]};
let opened=[],signed=[],denied=0,selected='b';
const ctx=vm.createContext({state:{cars:[car],admin:{users},reviews:[],rewards:[]},accountState:{profile:{email:' A@TEST '}},page:'overview',window:{sharedDirectoryReady:true},$(){return null;},cars(){},table:rows=>rows,detail:id=>opened.push(['detail',id]),editReport:id=>opened.push(['report',id]),signReportDemo:(id,signer)=>signed.push([id,signer]),openEmailTask:t=>opened.push(['email',t.id]),renderAccountHeader(){},refreshSharedDirectory:async()=>{},rulePages:[],ruleTable(){},render(){},toast(){denied++;},signInboxSetUser:id=>{selected=id;},openSignInboxTask:key=>opened.push(['task',key]),directReadOnly:false,esc:String,queueMicrotask,reportDraft:null,go(){}});
vm.runInContext(fs.readFileSync('public/sign-inbox-core.js','utf8'),ctx);
vm.runInContext(fs.readFileSync('public/car-participant-access.js','utf8'),ctx);
const profile=email=>({email}),visible=p=>ctx.carReportVisible(car,p,ctx.state);
assert(visible(profile('a@test')));assert(visible(profile('owner@test')));assert(!visible(profile('b@test')),'same name never grants access');assert(!visible(null));
assert.equal(ctx.table([car,{id:11,email:'other@test'}]).length,1);assert.equal(ctx.carAccountExportData().cars.length,1);assert.deepEqual(Object.keys(ctx.carAccountExportData()),['cars']);
const before=JSON.stringify(ctx.state);ctx.openCarReportFromRow(10);assert.equal(selected,'a');assert.equal(opened[0][0],'task');assert.equal(JSON.stringify(ctx.state),before,'viewing must not sign or change report');
assert.match(ctx.carRowReportAction(car),/Ký phiếu CAR/);ctx.signReportDemo(10,'b');assert.equal(signed.length,0);ctx.signReportDemo(10,'a');assert.equal(signed.length,1);
car.reportSigners[0].signedAt='now';assert.doesNotMatch(ctx.carRowReportAction(car),/Ký phiếu CAR/);ctx.signReportDemo(10,'a');assert.equal(signed.length,1,'signed task cannot sign twice');assert(visible(profile('a@test')),'signed participant retains view');
car.reportVersion=2;car.reportSigners[0].signedAt=null;assert.match(ctx.carRowReportAction(car),/Ký phiếu CAR/);
ctx.accountState.profile=profile('b@test');opened=[];ctx.openCarReportFromRow(10);ctx.editReport(10);ctx.detail(10);ctx.openEmailTask({type:'car',id:10});assert.equal(opened.length,0,'row, detail, direct form and email all reject an unrelated account');assert.equal(ctx.table([car]).length,0);
car.report.participantIds=[];assert(!visible(profile('a@test')),'removed participant and historical signer cannot view');
car.report.participantIds=['a'];car.status=1;assert(!visible(profile('a@test')),'unsent drafts remain with supervisor');assert(visible(profile('owner@test')));
car.status=2;ctx.accountState.profile=profile('a@test');ctx.state.admin.users.push({...users[0],id:'duplicate'});assert.equal(ctx.carReportAccountTask(car,ctx.accountState.profile,ctx.state),null,'ambiguous account mapping cannot sign');
ctx.accountState=null;assert.equal(ctx.table([car]).length,0,'account loading/failure never flashes all records');assert(denied>=5);
console.log('PASS account-only CAR visibility; per-row signing routing; wrong-account and stale signing blocked; signed/resubmitted/removed participants; drafts; email/form guards; ambiguous/missing identity.');

for(const flag of ['isOwner','isAdmin','isHr','isCeo']){
 const manager={email:'manager@test',[flag]:true};ctx.accountState={profile:manager};
 assert(ctx.carReportVisible(car,manager,ctx.state),flag+' sees existing CAR');
 assert(ctx.carReportVisible({...car,status:1},manager,ctx.state),flag+' sees drafts');
 assert.equal(ctx.table([car,{id:11,email:'other@test'}]).length,2);
 assert.equal(ctx.carReportAccountTask(car,manager,ctx.state),null,'full-view rights do not allow signing another member');
 const previous=signed.length;ctx.signReportDemo(10,'a');assert.equal(signed.length,previous);
}
assert(!ctx.carAccountFullView({email:'other@test',isOwner:'true'}),'only verified boolean permission flags count');
for(const role of ['admin','hr','director']){const manager={email:'manager@test',roles:[role]};ctx.accountState={profile:manager};assert(ctx.carAccountFullView(manager),'server profile role '+role);assert.equal(ctx.table([car,{id:11,email:'other@test'}]).length,2);assert.equal(ctx.carReportAccountTask(car,manager,ctx.state),null);}
assert(!ctx.carAccountFullView({email:'a@test',roles:['participant']}));
ctx.accountState={profile:{email:'b@test',roles:['participant']}};assert.equal(ctx.table([car]).length,0,'demo directory role does not grant account permission');
console.log('PASS owner/admin/HR/director retain full CAR visibility, including drafts, without signing on behalf of members.');
