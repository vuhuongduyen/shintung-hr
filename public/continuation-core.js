function formatCarCode(c){return c?.carNumber||'STC-FR-04-05-'+c?.id;}
// Compare the printed CAR numbers. Continuations have independent internal IDs.
const carNumberCollator=new Intl.Collator('vi',{numeric:true,sensitivity:'base'});
function compareCarCodes(left,right){
 const number=code=>String(code??'').trim().replace(/^STC-FR-04-05-/i,'');
 const a=number(left),b=number(right);
 if(!a||!b)return Number(!a)-Number(!b);
 return carNumberCollator.compare(b,a);
}
function compareCarNumbers(a,b){return compareCarCodes(formatCarCode(a),formatCarCode(b));}
function isContinuationCar(c){return !!c&&(c.isContinuation===true||c.predecessorId!=null||Number(c.continuationIndex)>0||/^STC-FR-04-05-\d+-\d+$/.test(c.carNumber||''));}
function monitoringDeadline(c){return c.monitoringEnd||c.initialMonitoringEnd||c.report?.submittedDue||c.due||'';}
function monitoringOverdue(c,date=today()){return !!monitoringDeadline(c)&&date>monitoringDeadline(c)&&!c.monitoringClosedAt;}
function carHasPendingWork(c){return c.status<7||!!(c.monitoringClosedAt&&(!c.assessmentCompletedAt||!(state.rewards||[]).some(r=>r.carId===c.id&&r.confirmed)));}
function carHrSummaryConfirmed(c){
 return (state.rewards||[]).some(r=>String(r.carId)===String(c.id)&&r.confirmed===true);
}
function outstandingSubmissionDue(c){
 if(!c||![0,1].includes(Number(c.status)))return '';
 if(c.reportSubmittedAt||c.reportAlreadySubmitted||c.signedReportSnapshot||c.reportSigners?.some(s=>s.supervisor&&s.signedAt)||c.reportVersions?.length)return '';
 if(['signing','hrReview','director','revision'].includes(c.reportFlow)||c.returnHistory?.some(e=>e.kind==='report'))return '';
 return c.submit||(c.issued?carSubmissionDue(c.issued):'');
}
function missingSubmissionAt(c,date){
 const due=outstandingSubmissionDue(c);
 return !!due&&(date||today())>due;
}
function reviewReportAwaitingApproval(c){
 const status=Number(c.status);
 return status===2||status===3||(status===1&&(c.reportReady||c.reportSavedAt&&c.report||c.reportFlow==='revision'&&c.report));
}
function reviewAutoInclude(c,date){
 return missingSubmissionAt(c,date)||reviewReportAwaitingApproval(c)||['draft','returned','examiner','director'].includes(c.assessment?.status);
}
function carNeedsReview(c,date){
 if(!c||carHrSummaryConfirmed(c)||Number(c.status)===7)return false;
 return [4,5,6].includes(Number(c.status))||reviewAutoInclude(c,date);
}
const meetingDecisionLabels={
 continue:'Tiếp tục theo dõi',
 evaluate:'Kết thúc theo dõi – Đánh giá',
 renew:'Kết thúc theo dõi – Đánh giá – Mở CAR mới',
 missingReport:'Quá hạn nộp phiếu CAR – Chưa lập CAR',
 pendingReport:'Theo dõi ký duyệt phiếu CAR',
 assessmentFollowup:'Theo dõi hoàn tất phiếu đánh giá'
};
function reviewLabel(value){return meetingDecisionLabels[normalizedReviewDecision(value)]||'';}
function carReviewChoices(c,date=today()){
 if(!c||carHrSummaryConfirmed(c))return [];
 let keys;
 if(missingSubmissionAt(c,date))keys=['missingReport'];
 else if(reviewReportAwaitingApproval(c))keys=['pendingReport'];
 else if(Number(c.status)===6||c.monitoringClosedAt||['draft','returned','examiner','director'].includes(c.assessment?.status))keys=['assessmentFollowup'];
 else if(![4,5].includes(Number(c.status)))keys=[];
 else keys=monitoringOverdue(c,date)?['evaluate','renew']:['continue','evaluate'];
 return keys.map(key=>[key,meetingDecisionLabels[key]]);
}
function normalizedReviewDecision(value){return value==='close'?'evaluate':value;}
function validCarReviewDecision(c,value,date=today()){
 const choices=carReviewChoices(c,date),key=normalizedReviewDecision(value);
 // Older assessment follow-ups were stored with the same key as continued monitoring.
 return choices.some(([v])=>v===key||(key==='continue'&&v==='assessmentFollowup'));
}
function continuationRoot(c){let root=c,seen=new Set();if(c.rootCarId!=null){const known=state.cars.find(x=>x.id===c.rootCarId);if(known)return known;}
 while(root.predecessorId!=null&&!seen.has(root.id)){seen.add(root.id);const prior=state.cars.find(x=>x.id===root.predecessorId);if(!prior)break;root=prior;}return root;}
function carAssessmentDue(date){return addDays(date,7);}
function reviewHrDate(review){
 const signature=(review.resultSignatures||[]).find(s=>s.role==='Người lập'&&s.name&&s.date);
 return signature?.date||'';
}
function issueContinuation(c,review,decision){
 if(c.successorId!=null){const existing=state.cars.find(x=>x.id===c.successorId);if(!existing)throw Error('Liên kết CAR tiếp theo chưa hợp lệ');return existing;}
 const signedDate=reviewHrDate(review);
 if(!signedDate)throw Error('Chưa có ngày HR ký và gửi biên bản review.');
 const root=continuationRoot(c),related=state.cars.filter(x=>isContinuationCar(x)&&continuationRoot(x).id===root.id);
 const sequence=Math.max(root.lastContinuationSequence||0,related.length,...related.map(x=>Number(x.continuationIndex)||0))+1;
 const base=formatCarCode(root).replace(/-\d{2,}$/,(match,offset)=>offset>String('STC-FR-04-05').length&&isContinuationCar(root)?'':match);
 const number=base+'-'+String(sequence).padStart(2,'0');if(state.cars.some(x=>formatCarCode(x)===number))throw Error('Số CAR tiếp theo đã tồn tại');
 const id=Math.min(state.minCarId||0,...state.cars.map(x=>Number(x.id)).filter(Number.isFinite))-1;
 const followup='Theo dõi tiếp từ '+formatCarCode(c)+'. Kết luận review: '+(decision.note||'Tiếp tục xử lý phần chưa hoàn thành')+(decision.remark?' — '+decision.remark:'')+'. CAR tiếp theo không thuộc diện khen thưởng.';
 const next={
  id,carNumber:number,rootCarId:root.id,continuationIndex:sequence,isContinuation:true,rewardExcluded:true,predecessorId:c.id,sourceReviewId:review.id,
  title:root.title,type:root.type,dept:root.dept,owner:root.owner,email:root.email,
  isInternalAudit:root.isInternalAudit===true,isTargetRelated:root.isTargetRelated===true,
  description:[root.description,followup].filter(Boolean).join('\n'),
  received:signedDate,issued:signedDate,issuedAt:new Date().toISOString(),submit:carSubmissionDue(signedDate),
  due:'',evaluate:'',status:0,rpn:'',cause:'',action:'',evidence:'',history:[]
 };
 root.lastContinuationSequence=sequence;c.successorId=id;state.cars.unshift(next);log(next,'Phát hành '+number+' khi HR ký và gửi STC-FR-04-09; không xét khen thưởng.');
 mail(next,'Yêu cầu lập CAR tiếp theo · '+number,'Bạn được giao '+number+' theo dõi tiếp từ '+formatCarCode(c)+'. Hạn nộp STC-FR-04-05: '+fmt(next.submit)+'. CAR cũ vẫn phải hoàn tất STC-FR-04-07. CAR tiếp theo không xét khen thưởng, kể cả khi đạt yêu cầu.');return next;
}
function validMeetingDecision(review,car,value){
 const released=review.handedOff?.[car?.id];
 return released?released.decision===normalizedReviewDecision(value):!!car&&validCarReviewDecision(car,value,review.date);
}
function applyCarReviewDecision(c,decision,review){
 const choice=normalizedReviewDecision(decision.decision);
 if(review.handedOff?.[c.id]?.decision===choice)return choice;
 if(!validCarReviewDecision(c,choice,review.date))throw Error('Kết luận không phù hợp với hạn giám sát hoặc việc đang chờ.');
 if(choice==='evaluate'||choice==='renew'){
  const closureDate=reviewHrDate(review);
  if(!closureDate)throw Error('Chưa có ngày HR ký và gửi biên bản review.');
  c.monitoringClosedAt=closureDate;c.monitoringClosedByReview=review.id;c.closeMode=choice;c.closureNote=decision.note||decision.remark||'';c.assessmentPending=true;c.status=6;
  c.assessmentAssignedAt=closureDate;c.assessmentSupervisorDue=carAssessmentDue(closureDate);c.evaluate=c.assessmentSupervisorDue;
  mail(c,'Yêu cầu lập phiếu đánh giá STC-FR-04-07 · '+formatCarCode(c),'HR đã ký và gửi biên bản STC-FR-04-09: '+(choice==='renew'?'kết thúc theo dõi, đánh giá CAR hiện tại và mở CAR tiếp theo.':'kết thúc theo dõi và đánh giá, không mở CAR mới.')+' Vui lòng lập, ký và gửi STC-FR-04-07 tới người khảo hạch chậm nhất ngày '+fmt(c.assessmentSupervisorDue)+'.');
  if(choice==='renew')issueContinuation(c,review,decision);
  review.handedOff=review.handedOff||{};
  review.handedOff[c.id]={decision:choice,date:closureDate};
 }
 if(decision.next)c.reviewNext=decision.next;else delete c.reviewNext;
 return choice;
}
