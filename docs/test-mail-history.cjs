const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');const context={state:{cars:[],mails:[],reviews:[],rewardBatches:[],admin:{users:[],mail:{hrEmail:'hr@example.com'}}},Date,JSON,Math,Number,Set,Map,crypto:require('crypto').webcrypto,today:()=> '2026-11-20',persist(){},code:c=>'STC-FR-04-05-'+c.id,fmt:x=>x,hrSender:()=>({from:'hr@example.com',replyTo:'hr@example.com'}),emailSender:()=>({name:'HR',department:'Nhân sự',from:'hr@example.com'}),emailPresentation:()=>({rows:[]}),showBrandedMail(){},mailDesignSamples:()=>[],mailPage(){},render(){},rulePages:[],ruleGroups:()=>[{id:'documents',pages:[]}],navs:[['mail','icon','Email']],monitoringDeadline:c=>c.monitoringEnd,reviewMonthOffset:(date,n)=>{const [y,m,d]=date.split('-').map(Number),x=new Date(Date.UTC(y,m-1+n,1));x.setUTCDate(Math.min(d,new Date(Date.UTC(x.getUTCFullYear(),x.getUTCMonth()+1,0)).getUTCDate()));return x.toISOString().slice(0,10)},addDays:(date,n)=>{const x=new Date(date+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)}};vm.createContext(context);vm.runInContext(fs.readFileSync('public/continuation-core.js','utf8'),context);vm.runInContext(fs.readFileSync('public/mail-history.js','utf8').replace(/render\(\);\s*$/,''),context);const run=s=>vm.runInContext(s,context);const c={id:170,status:5,monitoringEnd:'2026-12-20',email:'owner@example.com',owner:'Giám sát',title:'CAR test'};context.state.cars=[c];assert.equal(run("monitoringReminderEvents(state.cars[0],'2026-11-19').length"),0);assert.equal(run("checkMonitoringReminders('2026-11-20')"),1);assert.equal(context.state.mails[0].flowKind,'monitorMonth');assert.equal(context.state.mails[0].from,'hr@example.com');assert.equal(context.state.mails[0].cc[0],'hr@example.com');assert.equal(run("checkMonitoringReminders('2026-11-21')"),0);assert.equal(run("checkMonitoringReminders('2026-12-13')"),1);assert.equal(context.state.mails[0].flowKind,'monitorWeek');assert.equal(run("checkMonitoringReminders('2026-12-20')"),0);assert.equal(run("checkMonitoringReminders('2026-12-21')"),1);assert.equal(run("checkMonitoringReminders('2026-12-22')"),0);c.monitoringClosedAt='2026-12-22';c.monitoringEnd='2027-01-22';assert.equal(run("checkMonitoringReminders('2027-01-22')"),0);const late={...c,id:171,monitoringClosedAt:null,monitoringEnd:'2026-12-20',monitoringReminderKeys:[]};context.state.cars.push(late);assert.equal(run("checkMonitoringReminders('2026-12-15')"),1);assert.equal(context.state.mails[0].flowKind,'monitorWeek');assert.equal(context.state.mails.filter(m=>m.car===171).length,1);assert.equal(run("reviewMonthOffset('2027-03-31',-1)"),'2027-02-28');run('recordMailHistoryMetadata()');assert.equal(context.state.mails[0].history.mode,'simulation');const oldSender=context.state.mails[0].history.sender.name;context.emailSender=()=>({name:'Changed'});run('recordMailHistoryMetadata()');assert.equal(context.state.mails[0].history.sender.name,oldSender);context.sample={meetingId:'r',subject:'Trình ký kết quả review'};assert.equal(run('mailHistoryKind(sample)'),'reviewSign');context.sample={car:170,flowKind:'memberSign',subject:'Ký báo cáo'};assert.equal(run('mailHistoryKind(sample)'),'memberSign');context.sample={batchId:'b',subject:'Đề nghị Thủ quỹ chi thưởng'};assert.equal(run('mailHistoryKind(sample)'),'payment');context.sample={date:'14:30:00 20/11/2026'};assert.equal(run('mailHistoryDate(sample)'),'2026-11-20');run("mailHistoryFilter.type='monitorWeek'");assert.equal(run('filteredMailHistory().length'),2);run("mailHistoryFilter.car='171'");assert.equal(run('filteredMailHistory().length'),1);run("mailHistoryFilter.from='2099-01-01'");assert.equal(run('filteredMailHistory().length'),0);assert(context.state.cars.every(c=>!c.successorId));console.log('PASS: month/week/overdue boundaries, no duplicates, no catch-up flood, closed stop, unchanged CAR decisions, per-type/CAR/date filters, sender snapshot, demo status.');

// Shared records can predate the optional history snapshot. Opening the tab is read-only.
const legacy={car:170,flowKind:'memberSign',subject:'Legacy invitation',cc:'cc@example.com'};
const partial={id:'partial',subject:'Partial snapshot',history:{kind:'correction'}};
context.state.mails=[legacy,partial];
const before=JSON.stringify(context.state.mails);
const nodes=new Map();
context.$=selector=>{
 if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',querySelectorAll:()=>[]});
 return nodes.get(selector);
};
Object.assign(context,{esc:String,head:()=>'',mailPresentationTab:'inbox',persist(){throw Error('unexpected write');}});
run("recordMailHistoryMetadata=()=>{};resetMailHistoryFilters()");
assert.match(nodes.get('#content').innerHTML,/Mời thành viên ký CAR \(1\)/);
assert.match(nodes.get('#mailHistoryResults').innerHTML,/Legacy invitation/);
assert.match(nodes.get('#mailHistoryResults').innerHTML,/Partial snapshot/);
assert.equal(run("mailHistoryFilter.search='stc-fr-04-05-170';filteredMailHistory().length"),1);
assert.equal(run("mailHistoryFilter.search='';mailHistoryFilter.type='correction';filteredMailHistory()[0].m.id"),'partial');
assert.equal(JSON.stringify(context.state.mails),before);
console.log('PASS: shared history renders, counts and filters legacy and incomplete records without modifying them');
context.state.mails=[{id:'unknown'},{id:'old',date:'08:15:05 27/11/2026'},{id:'recent',date:'2026-11-27T03:00:00Z'},{id:'middle',date:'27/11/2026, 09:18:05'}];
run("mailHistoryFilter.type='all';mailHistoryFilter.search='';mailHistoryFilter.car='';mailHistoryFilter.from=''");
assert.equal(run("filteredMailHistory().map(x=>x.m.id).join(',')"),'recent,middle,old,unknown');
assert.equal(run("mailHistoryDate({createdAt:'2026-11-26T20:00:00Z'})"),'2026-11-27');
console.log('PASS: shared mail timestamps sort before pagination in Vietnam time');

// Recipients can receive a separate, confirmed copy after the original workflow notice.
context.state.mails=[{id:'bigger',car:199,createdAt:'2026-11-27T05:00:00Z'},
 {id:'first',car:170,flowKind:'memberSign',reportVersion:1,to:'p@example.com',createdAt:'2026-11-26T05:00:00Z'}];
const originalKey='car-sign:'+JSON.stringify(['170',1,'p@example.com']);
const receipt={key:originalKey,caseId:'car-sign:170',to:'p@example.com',subject:'Mời ký',body:'',status:'sent',confirmed:true,at:'2026-11-26T05:00:00Z',sentAt:'2026-11-27T04:00:00Z'};
context.receipts=[receipt,{...receipt,key:'car-sign-copy:unique',sentAt:'2026-11-27T07:00:00Z'}];
run("signingReceiptsMap=new Map(receipts.map(r=>[r.key,r]))");
assert.deepEqual(Array.from(run('filteredMailHistory()'),x=>x.m.receiptKey||x.m.id),['car-sign-copy:unique','first','bigger']);
assert.equal(context.state.mails.length,2);
run('renderMailHistoryTable()');
assert.match(nodes.get('#mailHistoryResults').innerHTML,/3 \/ 3 thông báo/);
context.receipts.push({...receipt,key:'car-sign-copy:higher',caseId:'car-sign:199',sentAt:'2026-11-27T06:00:00Z'});
run("signingReceiptsMap=new Map(receipts.map(r=>[r.key,r]))");
assert.deepEqual(Array.from(run('filteredMailHistory()'),x=>x.m.receiptKey||x.m.id),['car-sign-copy:unique','car-sign-copy:higher','first','bigger']);
