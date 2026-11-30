const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');const ctx={state:{reviews:[]},reviews(){},newReview(){},render(){},modal(){},rulePages:[],code:c=>'CAR-'+c.id,page:'other'};vm.createContext(ctx);vm.runInContext(fs.readFileSync('public/car-current-flow.js','utf8'),ctx);vm.runInContext(fs.readFileSync('public/continuation-core.js','utf8'),ctx);const reviewSource=fs.readFileSync('public/review.js','utf8');vm.runInContext(reviewSource.slice(reviewSource.indexOf('function reviewIsFinal'),reviewSource.indexOf('function reviews()')),ctx);vm.runInContext(fs.readFileSync('public/monthly-period.js','utf8'),ctx);const run=s=>vm.runInContext(s,ctx);for(let i=1;i<=10;i++)ctx.state.reviews.push({id:'r'+i,month:'2026-11',date:'2026-11-03',rows:[{id:i}],resultDocument:{snapshot:{rows:[{id:i,note:'saved'+i}]}}});const original=JSON.stringify(ctx.state.reviews);assert.equal(run('groupReviewPeriods().length'),1);assert.equal(run('reviewPeriodRows(groupReviewPeriods()[0]).length'),10);assert.equal(run('reviewPeriodRows(groupReviewPeriods()[0],true).length'),10);assert.equal(JSON.stringify(ctx.state.reviews),original);ctx.state.reviews.unshift({id:'latest',month:'2026-11',date:'2026-11-19',rows:[{id:1}],resultDocument:{snapshot:{rows:[{id:1,note:'latest'}]}}});assert.equal(run('reviewPeriodRows(groupReviewPeriods()[0],true).find(x=>x.row.id===1).row.note'),'latest');ctx.state.reviews.unshift({id:'draft',month:'2026-11',date:'2026-11-20',rows:[{id:1,note:'draft'}]});assert.equal(run('reviewPeriodRows(groupReviewPeriods()[0],true).find(x=>x.row.id===1).row.note'),'latest');ctx.state.reviews.push({month:'2026-12',date:'2026-12-01',rows:Array.from({length:10},(_,i)=>({id:i+1}))});assert.equal(run('groupReviewPeriods().length'),2);assert.equal(run('reviewPeriodRows(groupReviewPeriods()[0]).length'),10);console.log('PASS: one monthly group, 10 distinct CAR, latest saved outcome, drafts do not replace saved results, immutable source records.');

// Minutes include all 10 CAR even before a PDF snapshot exists.
ctx.reviewLabel=d=>d==='continue'?'Tiếp tục theo dõi':d||'';ctx.reviewIsFinal=r=>r.meetingStatus==='completed';ctx.state.reviews=[{id:'pending10',month:'2026-10',date:'2026-10-20',meetingStatus:'pendingApproval',rows:Array.from({length:10},(_,i)=>({id:i+1,title:'CAR '+i,owner:'Owner',issued:'2026-09-20',type:'Nội bộ'})),resultDraft:Object.fromEntries(Array.from({length:10},(_,i)=>[i+1,{decision:'continue',note:'Kết luận '+(i+1),next:'2026-11-20',remark:'Ghi chú'}]))}];
const beforeMinutes=JSON.stringify(ctx.state.reviews);assert.equal(run('reviewPeriodMinutesRows(groupReviewPeriods()[0]).length'),10);assert.equal(run('reviewPeriodMinutesRows(groupReviewPeriods()[0])[0].row.note'),'Tiếp tục theo dõi. Kết luận 10');assert.equal(JSON.stringify(ctx.state.reviews),beforeMinutes);
let html='';Object.assign(ctx,{esc:s=>String(s??''),fmt:s=>s||'',assessmentSummaryMarkup:()=>'',badge:()=>'',reviewCurrentProgress:()=>({items:[],car:null}),$:()=>({classList:{add(){},remove(){}}})});run('modal=function(title,body){capturedBody=body}');run("reviewPeriodDetail('2026-10')");html=run('capturedBody');assert(html.includes('Kết quả cuộc họp · 10 CAR'));assert(html.indexOf('period-results')<html.indexOf('period-live'));assert(html.includes('Kết luận 10'));assert(!html.includes('review-signing-panel'));assert(html.includes('Trình ký / Xem chữ ký'));
ctx.state.reviews[0].resultDraft=null;assert.equal(run('reviewPeriodMinutesRows(groupReviewPeriods()[0]).length'),10);assert.equal(run('reviewPeriodMinutesRows(groupReviewPeriods()[0]).filter(x=>x.hasResult).length'),0);run("reviewPeriodDetail('2026-10')");assert(run('capturedBody').includes('Chưa ghi kết quả cuộc họp'));
console.log('PASS: 10 CAR visible with saved, pending or absent results; conclusions displayed before progress; signing separate; no data mutation.');

ctx.state.cars=Array.from({length:8},(_,status)=>({id:status,status}));
const scheduled={month:'2026-12',meetingStatus:'scheduled',rows:ctx.state.cars.map(c=>({...c}))};
ctx.period={records:[scheduled]};
assert.deepEqual(Array.from(run('reviewPeriodRows(period)'),x=>x.row.id),[6,5,4,3,2]);
ctx.state.cars[4].status=7;
assert.deepEqual(Array.from(run('reviewPeriodMinutesRows(period)'),x=>x.row.id),[6,5,3,2]);
assert.equal(scheduled.rows.length,8);
scheduled.signingStage='members';
assert.equal(run('reviewPeriodRows(period)').length,8);
console.log('PASS: editable roster follows live CAR status; circulated rosters and original selections are preserved.');

const asOf='2026-12-05';
const late={id:71,status:0,submit:'2026-12-04'};
const draft={id:72,status:1,report:{cause:'draft'},submit:'2026-12-04'};
const sent={...draft,id:73,reportSubmittedAt:'2026-12-01'};
const returned={...draft,id:74,reportFlow:'revision'};
const dueToday={...late,id:75,submit:asOf};
const confirmed={...late,id:76};
ctx.state.rewards=[{carId:'76',confirmed:true},{carId:72,confirmed:false}];
ctx.state.cars=[late,draft,sent,returned,dueToday,confirmed,{id:77,status:7,submit:'2026-12-01'},{id:78,status:4}];
const planned={meetingStatus:'scheduled',rows:[{id:78,status:4}],date:asOf};
assert.deepEqual(Array.from(ctx.meetingRows(planned),c=>c.id),[78,74,72,71]);
assert.equal(ctx.carNeedsReview(dueToday,'2026-12-06'),true);
assert.deepEqual(Array.from(ctx.carReviewChoices(draft,asOf),x=>x[0]),['missingReport']);
assert.equal(ctx.validCarReviewDecision(draft,'renew',asOf),false);
assert.equal(ctx.meetingRows(planned,[]).length,0);
ctx.state.rewards.push({carId:78,confirmed:true,total:0});
assert.deepEqual(Array.from(ctx.meetingRows(planned),c=>c.id),[74,72,71]);
draft.reportSubmittedAt=asOf;
assert.deepEqual(Array.from(ctx.meetingRows(planned),c=>c.id),[74,71]);
planned.signingStage='members';
assert.deepEqual(Array.from(ctx.meetingRows(planned),c=>c.id),[78]);
console.log('PASS: missed first submission enters open meetings, deadlines are exclusive, confirmed zero reward is terminal, drafts/snapshots and returns handled.');

const awaiting={id:79,status:2,reportFlow:'signing',reportSigners:[{id:'p',name:'Signer'}]};
ctx.state.cars.push(awaiting);
assert(ctx.carNeedsReview(awaiting,asOf));
assert.equal(ctx.carReviewChoices(awaiting,asOf)[0][0],'pendingReport');
assert(!ctx.validCarReviewDecision(awaiting,'evaluate',asOf));
ctx.state.rewards.push({carId:79,confirmed:true});
assert(!ctx.carNeedsReview(awaiting,asOf));

// A factual status is included in FormData but does not ask the chair to choose a decision.
vm.runInContext(reviewSource.slice(reviewSource.indexOf('function meetingDecisionCell'),reviewSource.indexOf('function meetingResultRow')),ctx);
const renderDecision=(car,prior='')=>ctx.meetingDecisionCell(car,asOf,prior,String(car.id));
const missed=renderDecision(late);
assert(missed.includes('value="missingReport"')&&missed.includes('Quá hạn nộp phiếu CAR – Chưa lập CAR'));
assert(!missed.includes('type="radio"'));
const monitoringCar={id:111,status:5,monitoringEnd:'2026-12-04'};
const pastDue=renderDecision(monitoringCar);
assert.equal((pastDue.match(/type="radio"/g)||[]).length,2);
assert(!pastDue.includes('checked'));
assert(pastDue.includes('Kết thúc theo dõi – Đánh giá</span>')&&pastDue.includes('Kết thúc theo dõi – Đánh giá – Mở CAR mới'));
assert(renderDecision(monitoringCar,'close').includes('value="evaluate" required checked'));
for(const status of [4,5]){
 for(const monitoringEnd of [asOf,'2027-01-20']){
  const car={...monitoringCar,status,monitoringEnd};
  assert.deepEqual(Array.from(ctx.carReviewChoices(car,asOf),choice=>choice[0]),['continue','evaluate']);
  const cell=renderDecision(car,'renew');
  assert.equal((cell.match(/type="radio"/g)||[]).length,2);
  assert(cell.includes('value="continue"')&&cell.includes('value="evaluate"')&&!cell.includes('checked')&&!cell.includes('Mở CAR mới'));
  assert(renderDecision(car,'evaluate').includes('value="evaluate" required checked'));
  assert(ctx.validCarReviewDecision(car,'evaluate',asOf));
  assert(!ctx.validCarReviewDecision(car,'renew',asOf));
 }
}
assert(renderDecision({id:80,status:6}).includes('value="assessmentFollowup"'));
console.log('PASS: unfiled CAR recorded automatically, monitoring choices depend on meeting date, assessment follow-up retains its own label.');

const closed={id:'closed',date:'2026-10-01',meetingStatus:'completed',rows:[{id:'101'}]};
const unused={id:'unused',date:'2026-11-01',meetingStatus:'scheduled',rows:[{id:101}]};
const meeting={id:'meeting',date:'2026-12-05',meetingStatus:'scheduled',rows:[{id:101},{id:102}]};
const later={id:'later',date:'2027-01-05',meetingStatus:'completed',rows:[{id:101}]};
ctx.state.reviews=[later,meeting,unused,closed];
assert.equal(ctx.meetingCarRound(meeting,{id:101}),2);
assert.equal(ctx.meetingCarRound(meeting,{id:102}),1);
assert(ctx.latestClosedReviewMarkup({id:101}).includes(later.date));
assert(ctx.latestClosedReviewMarkup({id:102}).includes('Chưa có lần review đã chốt'));
meeting.resultDocument={snapshot:{rows:[{id:101,reviewRound:2}]}};
meeting.signingStage='members';
assert.equal(ctx.meetingCarRound(meeting,{id:101}),2);
assert.equal(ctx.meetingCarRound(later,{id:101}),3);
console.log('PASS: each CAR has its own meeting ordinal; latest confirmed date is independent of the selected meeting.');
