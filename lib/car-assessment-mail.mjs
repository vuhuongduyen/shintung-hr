import {hasDirectoryRole} from './user-directory.mjs';
export function isSampleCar(car){
 return car.demo||car.testMode||car.sample||/demo|sample|practice|giả lập|thực hành|minh họa/i.test([car.sourceKey,car.title,car.owner,car.dept].join(' '));
}
function carMailLink(origin,carRoute){
 const route='car/'+carRoute;
 return origin+'/?work='+encodeURIComponent(route)+'#work/'+route;
}
function realAddress(value){
 const email=String(value||'').trim().toLowerCase();
 return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&!/@(?:example\.(?:com|org|net)|[^@]+\.(?:invalid|test))$/i.test(email)?email:'';
}
function assessmentStepNotice(car,origin){
 if(!car||isSampleCar(car)||car.status!==6)return null;
 const a=car.assessment,returned=a?.status==='returned'&&car.workflowReturn?.kind==='assessment'&&car.workflowReturn.status==='open';
 if(!returned&&!(a?.status==='examiner'&&a.signatures?.[0]?.date))return null;
 const version=Number(a.version||1),recipient=realAddress(returned?car.email:car.examinerEmail);
 if(!recipient||!Number.isInteger(version)||version<1)return null;
 const step=returned?'assessment-supervisor':'assessment-examiner',number=car.carNumber||'STC-FR-04-05-'+car.id;
 const subject=returned?'Yêu cầu bổ sung phiếu đánh giá':version>1?'Mời đánh giá lại kết quả hành động khắc phục sau bổ sung':'Mời đánh giá kết quả hành động khắc phục';
 const reason=returned&&car.workflowReturn.reason;
 return {id:'car-assessment-step:'+JSON.stringify([String(car.id),step,version,recipient]),caseId:'car-assessment-step:'+car.id,recipient,
  subject:subject+' · STC-FR-04-07 · '+number,
  body:['Kính gửi '+(returned?'người giám sát':'người khảo hạch')+',',returned?'Vui lòng xem yêu cầu, bổ sung hồ sơ và ký gửi lại người khảo hạch.':'Vui lòng đánh giá kết quả hành động khắc phục và đối chiếu bằng chứng trên phiếu. Có thể ký trình Tổng giám đốc hoặc trả hồ sơ để bổ sung.',
   reason&&'Nội dung yêu cầu bổ sung: '+reason,'Số CAR: '+number,'Phiên bản: '+version,carMailLink(origin,[car.id,step,version].map(encodeURIComponent).join('/'))].filter(Boolean).join('\n')};
}
export function assessmentTransitionNotice(prior,car,actor,origin){
 if(!prior||isSampleCar(prior)||prior.status!==6)return null;
 const job=assessmentStepNotice(car,origin);
 if(!job)return null;
 const previous=prior.assessment,now=car.assessment;
 if(now.status==='returned'){
  const authorized=previous?.status==='examiner'&&realAddress(prior.examinerEmail)===actor.email||previous?.status==='director'&&actor.roles?.includes('director');
  if(!authorized||now.version!==(previous.version||1)+1)return null;
 }else if(![undefined,'draft','returned'].includes(previous?.status)||actor.email!==realAddress(prior.email)||Number(now.version||1)!==Number(previous?.version||1)||realAddress(car.examinerEmail)!==realAddress(prior.examinerEmail))return null;
 return job;
}
export function handoffMailStillDue(row,car){
 if(row.case_id.startsWith('car-assessment-step:')){const job=assessmentStepNotice(car,'');return !!job&&job.id===row.id&&job.recipient===row.recipient;}
 if(!car||realAddress(car.email)!==row.recipient)return false;
 if(row.case_id.startsWith('car-branch:'))return car.isContinuation&&[0,1].includes(Number(car.status))&&!car.reportSubmittedAt&&!car.reportAlreadySubmitted;
 return car.status===6&&!['examiner','director','signed-demo'].includes(car.assessment?.status);
}
// Only a new HR circulation can enqueue a real notification. The saved CAR supplies its recipient.
export function assessmentHandoffMails(old,next,actor,origin){
 if(!old||!(actor.isOwner||actor.roles?.includes('hr')))return [];
 const jobs=[];
 for(const review of next.reviews){
  const prior=old.reviews.find(r=>r.id===review.id);
  const hr=review.resultSignatures?.find(s=>s.role==='Người lập');
  if(review.deliveryMode!=='hr'||review.signingStage!=='members'||prior?.circulationId===review.circulationId||
     !hr?.date||hr.email?.trim().toLowerCase()!==actor.email||review.sourceKey||review.sample||review.testMode)continue;
  for(const [id,h] of Object.entries(review.handedOff||{})){
   if(prior?.handedOff?.[id]||!['evaluate','renew'].includes(h.decision)||review.resultDraft?.[id]?.decision!==h.decision||hr.date!==h.date)continue;
   const before=old.cars.find(c=>String(c.id)===id),car=next.cars.find(c=>String(c.id)===id);
   if(!before||!car||![4,5].includes(Number(before.status))||car.monitoringClosedByReview!==review.id||car.assessmentAssignedAt!==hr.date||car.status!==6)continue;
   if(isSampleCar(before))continue;
   const recipient=realAddress(before.email);
   const number=before.carNumber||'STC-FR-04-05-'+id;
   const due=new Date(hr.date+'T00:00:00Z');due.setUTCDate(due.getUTCDate()+7);
   const deadline=due.toISOString().slice(0,10).split('-').reverse().join('/');
   if(recipient)jobs.push({id:'car-assessment:'+JSON.stringify([review.id,id]),caseId:'car-assessment:'+id,recipient,
    subject:'Yêu cầu lập phiếu đánh giá STC-FR-04-07 · '+number,
    body:['Kính gửi '+(before.owner||recipient)+',',
     'HR đã ký và gửi biên bản review. Vui lòng lập phiếu đánh giá, đính kèm bằng chứng và ký gửi người khảo hạch trong 7 ngày lịch.',
     'Số CAR: '+number,'Biểu mẫu: STC-FR-04-07',
     before.title?'Vấn đề: '+before.title:'',
     before.owner?'Người giám sát: '+before.owner:'',
     'Hạn gửi khảo hạch: '+deadline,origin+'/?assessmentCar='+encodeURIComponent(id)+'&work='+encodeURIComponent('car/'+id+'/assessment-supervisor')+'#work/car/'+encodeURIComponent(id)+'/assessment-supervisor'].filter(Boolean).join('\n')});
   if(h.decision==='renew'){
    const child=next.cars.find(c=>c.id===car.successorId),root=old.cars.find(c=>c.id===(before.rootCarId??before.id));
    if(!child||!root||isSampleCar(root)||isSampleCar(child)||!child.isContinuation||child.sourceReviewId!==review.id||
       child.predecessorId!==car.id||child.rootCarId!==root.id||child.issued!==hr.date||child.received!==hr.date||
       old.cars.some(c=>String(c.id)===String(child.id))||!/^\d{4}-\d{2}-\d{2}$/.test(child.submit))continue;
    const to=realAddress(root.email);
    if(!to||to!==realAddress(child.email))continue;
    jobs.push({
     id:'car-branch:'+JSON.stringify([review.id,id]),caseId:'car-branch:'+child.id,recipient:to,
     subject:'Yêu cầu lập phiếu CAR nhánh STC-FR-04-05 · '+child.carNumber,
     body:['Kính gửi '+(child.owner||to)+',','HR đã ký và gửi biên bản review. Vui lòng lập phiếu CAR nhánh và ký gửi người tham gia như CAR gốc.','Số CAR nhánh: '+child.carNumber,'CAR liền trước: '+number,'Biểu mẫu: STC-FR-04-05','Người giám sát: '+(child.owner||to),'Ngày phát hành: '+child.issued.split('-').reverse().join('/'),'Hạn nộp: '+child.submit.split('-').reverse().join('/'),'Quy trình: Lập phiếu → Người tham gia ký → HR chọn người khảo hạch và ký trình → TỔNG GIÁM ĐỐC ký duyệt → Thực hiện và review → Đánh giá.','Khen thưởng: CAR nhánh không xét khen thưởng.',carMailLink(origin,encodeURIComponent(child.id)+'/report')].join('\n')
    });
   }
  }
 }
 return jobs;
}

export function participantInvitations(car,directory,origin){
 if(!car||isSampleCar(car)||car.status!==2||car.reportFlow!=='signing'||car.workflowReturn?.status==='open'||!Number.isInteger(car.reportVersion)||car.reportVersion<1)return [];
 const ids=new Set((car.report?.participantIds||[]).map(String)),jobs=new Map();
 for(const signer of car.reportSigners||[]){
  const recipient=realAddress(signer.email);
  if(!recipient||signer.supervisor||!ids.has(String(signer.id))||signer.signedAt&&(signer.signedVersion==null||Number(signer.signedVersion)===car.reportVersion))continue;
  if(!directory.some(p=>p.active&&realAddress(p.email)===recipient))continue;
  const number=car.carNumber||'STC-FR-04-05-'+car.id;
  const key='car-sign:'+JSON.stringify([String(car.id),car.reportVersion,recipient]);
  const link=carMailLink(origin,[car.id,'sign',car.reportVersion,signer.id].map(encodeURIComponent).join('/'));
  jobs.set(key,{id:key,caseId:'car-sign:'+car.id,recipient,subject:'Mời ký phiếu CAR '+number+' · Phiên bản '+car.reportVersion,
   body:['Kính gửi '+signer.name+',','Người giám sát '+car.owner+' đã gửi phiếu CAR '+number+' để bạn xem và ký.','Vấn đề: '+car.title,'Phiên bản: '+car.reportVersion,'Mở phiếu và đăng nhập bằng tài khoản được phân công:',link].join('\n')});
 }
 return [...jobs.values()];
}

// A real participant signature completes the handoff. Browser demo signatures do not enqueue mail.
export function hrReviewNotices(car,people,origin){
 if(!car||isSampleCar(car)||car.status!==2||car.reportFlow!=='hrReview'||car.workflowReturn?.status==='open')return [];
 const version=Number(car.reportVersion),signers=car.reportSigners||[];
 if(!Number.isInteger(version)||version<1||!signers.length||!signers.every(s=>s.signedAt&&(s.signedVersion==null||Number(s.signedVersion)===version)))return [];
 const members=signers.filter(s=>!s.supervisor);
 if(!members.length||!members.every(s=>s.accountId&&realAddress(s.email)&&realAddress(s.signedByEmail)===realAddress(s.email)&&Number(s.signedVersion)===version))return [];
 const number=car.carNumber||'STC-FR-04-05-'+car.id,jobs=new Map();
 for(const person of people){
  const recipient=realAddress(person.email);
  if(!recipient||!person.active||!person.roles?.includes('hr'))continue;
  const id='car-hr-review:'+JSON.stringify([String(car.id),version,recipient]);
  jobs.set(id,{id,caseId:'car-hr-review:'+car.id,recipient,subject:number+' · Đủ chữ ký – HR chọn người khảo hạch và trình TỔNG GIÁM ĐỐC ký duyệt',
   body:['Kính gửi '+person.name+',','Người tham gia đã ký đủ. Vui lòng chọn người khảo hạch STC-FR-04-07 và trình TỔNG GIÁM ĐỐC ký duyệt.','Số CAR: '+number,'Vấn đề: '+car.title,'Người giám sát: '+car.owner,'Phiên bản: '+version,carMailLink(origin,encodeURIComponent(car.id)+'/risk/'+version)].join('\n')});
 }
 return [...jobs.values()];
}

export function directorApprovalNotices(car,people,origin){
 if(!car||isSampleCar(car)||car.status!==3||car.reportFlow!=='leadership'||car.workflowReturn?.status==='open')return [];
 const signature=car.hrSubmission,version=car.reportVersion;
 if(!signature?.accountId||signature.version!==version||!Number.isInteger(version)||version<1)return [];
 const directors=people.filter(p=>hasDirectoryRole(p,'director'));
 if(directors.length!==1)return [];
 const recipient=realAddress(directors[0].email);
 if(!recipient)return [];
 const number=car.carNumber||'STC-FR-04-05-'+car.id;
 return [{id:'car-director:'+JSON.stringify([String(car.id),version,recipient]),caseId:'car-director:'+car.id,recipient,
  subject:'呈請總經理簽核矯正與預防措施報告（'+number+'）',
  body:['總經理您好：','參與人員已完成簽署，人事部已指定考核人員並簽署送審。敬請查閱改善措施與監督期限，選定案件等級（A／B／C／D），並核准或退回補正。',
   '案件編號：'+number,'送審版本：'+version,'人事部簽署人：'+signature.name,'考核人員：'+car.examinerName,
   '請使用您的總經理帳號登入後簽核。',carMailLink(origin,encodeURIComponent(car.id)+'/director/'+version)].join('\n')}];
}

export function isAdditionalCarHrSender(address, additionalSenders){
 const candidate=realAddress(address);
 return !!candidate&&String(additionalSenders||'').split(',').some(value=>realAddress(value)===candidate);
}

// A director can also be assigned as supervisor, HR reviewer or participant.
export function localizeCarJobs(jobs,directory,cars){
 const instructions={
  'car-sign':['敬請以參與成員身分簽核 CAR 報告','請查閱監督人送交的報告，以指定帳號登入並簽署。'],
  'car-hr-review':['請指定考核人員並送審','參與人員已完成簽署。請以人事身分指定考核人員，並將報告送交總經理。'],
  'car-assessment':['請建立 CAR 成效評估表 STC-FR-04-07','人事部已簽署並發送審查紀錄。請於七個日曆日內填寫評估表、附上證據並簽送考核人員。'],
  'car-branch':['請建立後續 CAR 報告 STC-FR-04-05','請依審查結論填寫後續案件報告並於期限內提交。']
 };
 for(const job of jobs){
  const [kind,id]=job.caseId.split(':');
  const returned=job.subject.startsWith('Yêu cầu bổ sung'),copy=kind==='car-assessment-step'?(returned?['請補充成效評估表 STC-FR-04-07','請依退回意見補充資料，再簽送考核人員。']:['請評估矯正措施成效 STC-FR-04-07','請核對改善成效及證據，簽送總經理或退回補正。']):instructions[kind];
  if(!copy||!directory.some(p=>hasDirectoryRole(p,'director')&&realAddress(p.email)===job.recipient))continue;
  const car=cars.find(c=>String(c.id)===id);
  if(!car)continue;
  const number=car.carNumber||'STC-FR-04-05-'+id,link=job.body.split('\n').at(-1);
  job.subject=copy[0]+' · '+number;
  const due=kind==='car-assessment'?job.body.match(/Hạn gửi khảo hạch: ([0-9/]+)/)?.[1]:kind==='car-branch'?car.submit:'';
  job.body=['總經理您好：',copy[1],kind==='car-assessment-step'&&returned&&car.workflowReturn?.reason&&'補正事項：'+car.workflowReturn.reason,'案件編號：'+number,car.title&&'問題內容：'+car.title,due&&'期限：'+due,link].filter(Boolean).join('\n');
 }
 return jobs;
}
