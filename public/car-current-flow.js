// Read-only projection of the recorded workflow, never a second status field.
function carFlowPerson(users,role){return (users||[]).find(u=>u.active&&u.roles?.includes(role))?.name||'';}
// Number actual review records in chronological order, including the pending round.
// A returned/resubmitted version of the same record keeps its round number.
function carReviewRounds(c,data,meeting){
 const seen=new Set(), entries=[];
 for(const review of data.reviews||[]){
  if(review.id!=null&&seen.has(review.id))continue;
  const current=review===meeting||(meeting?.id!=null&&review.id===meeting.id);
  const recorded=review.approvedAt||!review.meetingStatus||review.meetingStatus==='completed'||review.resultDocument||review.resultDraft||['members','director'].includes(review.signingStage)||review.workflowReturn;
  const containsCar=rows=>rows?.some(row=>String(row.id)===String(c.id));
  if(!current&&!(recorded&&(containsCar(review.rows)||containsCar(review.resultDocument?.snapshot?.rows))))continue;
  if(review.id!=null)seen.add(review.id);
  entries.push({review,index:entries.length});
 }
 if(meeting&&!entries.some(x=>x.review===meeting||(meeting.id!=null&&x.review.id===meeting.id)))entries.push({review:meeting,index:entries.length});
 return entries.sort((a,b)=>String(a.review.date||a.review.month||'').localeCompare(String(b.review.date||b.review.month||''))||String(a.review.time||'').localeCompare(String(b.review.time||''))||a.index-b.index).map((entry,index)=>({...entry,round:index+1}));
}
function meetingCarRound(r,c){
 const saved=r.resultDocument?.snapshot?.rows?.find(row=>String(row.id)===String(c.id))?.reviewRound;
 return saved||carReviewRounds(c,state,r).find(x=>x.review===r||(r.id!=null&&x.review.id===r.id)).round;
}
function meetingRoundMarkup(r,c){
 return '<span class="secondary">Review lần '+meetingCarRound(r,c)+' · '+esc(fmt(r.date))+'</span>';
}
function latestClosedReviewMarkup(c){
 const last=carReviewRounds(c,state).filter(x=>x.review.approvedAt||reviewIsFinal(x.review)).at(-1);
 return last?'<span class="secondary">Lần đã chốt gần nhất</span>'+meetingRoundMarkup(last.review,c):'<span class="secondary">Chưa có lần review đã chốt</span>';
}
function supervisorReadingAssessment(c){
 const email=typeof carSharedActor!=='undefined'&&carSharedActor?.actor?.email;
 return !!email&&String(email).trim().toLowerCase()===String(c?.email||'').trim().toLowerCase();
}
function assessmentHistoryText(c,line){
 if(!supervisorReadingAssessment(c)||!/khảo hạch|STC-FR-04-07|trả phiếu đánh giá/i.test(line))return line;
 for(const identifier of [c.examinerEmail,c.examinerName])if(identifier)line=line.split(identifier).join('Người khảo hạch');
 return line;
}
function supervisorReturnNotice(event){
 return event?.kind==='assessment'&&event.fromRole==='Người khảo hạch'?{...event,fromName:'',fromEmail:''}:event;
}
function assessmentDisplayData(c){
 if(!supervisorReadingAssessment(c)||!c.assessment)return c;
 const mask=a=>({...a,signatures:(a.signatures||[]).map((s,i)=>i===1?{...s,name:'Người khảo hạch'}:s),after:a.after?.scoredBy?{...a.after,scoredBy:'Người khảo hạch'}:a.after});
 return {...c,examinerName:'',examinerEmail:'',examinerId:null,assessment:mask(c.assessment),assessmentVersions:(c.assessmentVersions||[]).map(mask)};
}
function carCurrentFlow(c,data){if(typeof reportActiveSigners==='function')c=reportSignatureView(c);const users=data.admin?.users||[],hr=carFlowPerson(users,'hr'),director=carFlowPerson(users,'director'),assessment=c.assessment,confirmed=(data.rewards||[]).some(r=>String(r.carId)===String(c.id)&&r.confirmed),assessed=!!c.assessmentCompletedAt||assessment?.status==='signed-demo';let current;
 const step=(key,label,role,people,todo,form='STC-FR-04-05')=>({key,label,role,people:people||'',todo,form});
 if(assessed){current=confirmed?null:step('hr-summary','HR xác nhận tổng kết','HR / ĐDLĐ',hr,'Kiểm tra điều kiện, bằng chứng, phân bổ thưởng và xác nhận tổng kết, kể cả trường hợp không thưởng.','STC-FR-04-07');}
 else if(c.status===6||c.assessmentPending||c.monitoringClosedAt||['examiner','director','returned','draft'].includes(assessment?.status)){
  if(assessment?.status==='examiner')current=step('assessment-examiner','Khảo hạch phiếu đánh giá','Người khảo hạch',c.examinerName||users.find(u=>u.id===c.examinerId)?.name,'Đối chiếu bằng chứng, chấm lại S/P/D, ghi căn cứ và ký hoặc trả hồ sơ bổ sung.','STC-FR-04-07');
  else if(assessment?.status==='director')current=step('assessment-director','TỔNG GIÁM ĐỐC ký phiếu đánh giá','TỔNG GIÁM ĐỐC',director,'Xem xét kết quả đánh giá và ký phiếu STC-FR-04-07.','STC-FR-04-07');
  else current=step('assessment-supervisor',assessment?.status==='returned'?'Bổ sung phiếu đánh giá':'Lập phiếu đánh giá kết quả CAR','Người giám sát',c.owner,'Ghi nhận kết quả, đính kèm ảnh hoặc liên kết bằng chứng và ký gửi người khảo hạch.','STC-FR-04-07');
 }else if(c.status===7)current=null;
 else if(c.status===0)current=step('receive','Tiếp nhận CAR','Người giám sát',c.owner,'Tiếp nhận hồ sơ được HR phát hành và bắt đầu lập báo cáo CAR.');
 else if(c.status===1)current=step(c.reportFlow==='revision'?'report-revision':'report',c.reportFlow==='revision'?'Bổ sung báo cáo CAR':c.reportReady?'Ký và gửi báo cáo CAR':'Lập báo cáo CAR','Người giám sát',c.owner,c.reportFlow==='revision'?'Bổ sung nội dung theo yêu cầu, kiểm tra phiên bản và gửi ký lại.':c.reportReady?'Kiểm tra báo cáo đã lập, ký và gửi người tham gia.':'Điền báo cáo STC-FR-04-05, chọn người tham gia, hành động và thời gian giám sát.');
 else if(c.status===2&&c.reportFlow==='signing'){const pending=(c.reportSigners||[]).filter(s=>!s.signedAt);current=step('report-members','Người tham gia ký báo cáo CAR','Người tham gia',pending.map(s=>s.name).filter(Boolean).join(', '),'Sau chữ ký cuối cùng, HR nhận phiếu để chỉ định người khảo hạch.');}
 else if(c.status===2)current=step('hr-review','HR chọn người khảo hạch','HR / ĐDLĐ',hr,'Chọn người khảo hạch STC-FR-04-07 và ký trình TỔNG GIÁM ĐỐC ký duyệt phiếu CAR.');
 else if(c.status===3)current=step('report-director','TỔNG GIÁM ĐỐC phê duyệt CAR','TỔNG GIÁM ĐỐC',director,'Chọn cấp độ A/B/C/D và ký phê duyệt phương án CAR.');
 else if([4,5].includes(c.status))current=step('monitor','Giám sát hiệu quả và review','Người giám sát',c.owner,'Theo dõi hiệu quả, cập nhật dữ liệu và báo cáo tại kỳ review; chờ quyết định đã được duyệt.');
 else current=step('check','Cần kiểm tra trạng thái hồ sơ','HR / ĐDLĐ',hr,'Kiểm tra dữ liệu CAR để xác định bước cần xử lý.');
 const rounds=carReviewRounds(c,data),related=[];for(const r of data.reviews||[]){if(r.approvedAt||r.meetingStatus==='completed'||!r.rows?.some(row=>String(row.id)===String(c.id)))continue;if(!['members','director'].includes(r.signingStage)&&r.meetingStatus!=='pendingApproval'&&r.workflowReturn?.status!=='open')continue;let role='HR / ĐDLĐ',people=hr,label=r.workflowReturn?.status==='open'?'Review bị trả · Chờ HR chỉnh sửa và gửi lại':'Chuẩn bị trình ký kết quả review';if(r.signingStage==='members'){role='Người tham gia';label='HR đã ký · Chờ người tham gia ký kết quả review';people=(r.resultSigners||[]).filter(s=>s.role==='Người tham gia'&&!(r.resultSignatures||[]).some(x=>x.role==='Người tham gia'&&x.date&&(s.email?x.email===s.email:x.name===s.name))).map(s=>s.name).join(', ');}else if(r.signingStage==='director'){role='TỔNG GIÁM ĐỐC';label='Đủ chữ ký thành viên · Chờ TỔNG GIÁM ĐỐC ký kết quả review';people=director;}const round=rounds.find(x=>x.review===r)?.round||1;label=r.workflowReturn?.status==='open'?`Review lần ${round} bị trả · Chờ HR gửi lại`:r.signingStage==='members'?`Chờ ký review lần ${round} · Người tham gia`:r.signingStage==='director'?`Chờ ký review lần ${round} · TỔNG GIÁM ĐỐC`:`Review lần ${round} · Chờ HR trình ký`;related.push({...step('review-signing',label,role,people,'Biên bản review đang chờ hoàn tất trình ký.','STC-FR-04-09'),month:r.month,reviewId:r.id,round,pendingApproval:true});}
 if(current){const k=current.key,pending=(c.reportSigners||[]).filter(s=>!s.signedAt),total=(c.reportSigners||[]).length;
 const labels={receive:'HR đã phát hành · Chờ giám sát tiếp nhận',report:c.reportReady?'Đã lập CAR · Chờ gửi người tham gia':c.report?'Đang lập CAR · Chưa gửi người tham gia':'Chờ giám sát lập báo cáo CAR','report-revision':'Bổ sung báo cáo CAR · Chờ giám sát gửi lại','report-members':total?`Đã gửi người tham gia · Chờ ký (${total-pending.length}/${total})`:'Chờ người tham gia ký báo cáo','hr-review':total&&pending.length===0?'Đủ chữ ký · Chờ HR chọn người khảo hạch':'Chờ HR chọn người khảo hạch','report-director':'Đã trình CAR · Chờ TỔNG GIÁM ĐỐC ký',monitor:'Đang giám sát hiệu quả · Chờ review','assessment-supervisor':assessment?.status==='returned'?'Bổ sung phiếu đánh giá · Chờ giám sát gửi lại':assessment?.status==='draft'?'Đang lập đánh giá · Chưa gửi khảo hạch':'Đã kết thúc theo dõi · Chờ lập phiếu đánh giá','assessment-examiner':'Giám sát đã ký · Chờ người khảo hạch ký','assessment-director':'Khảo hạch đã ký · Chờ TỔNG GIÁM ĐỐC ký đánh giá','hr-summary':'Đã hoàn tất đánh giá · Chờ HR xác nhận tổng kết'};
 current.label=labels[k]||current.label;
 const hideExaminer=k==='assessment-examiner'&&supervisorReadingAssessment(c);if(hideExaminer)current.people=current.role;
 const kind={'report-members':'memberSign','hr-review':'hrReview','assessment-examiner':'examinerRequest','assessment-director':'assessmentApproval','hr-summary':'assessmentComplete'}[k];
 if(kind){const entries=(data.mails||[]).filter(m=>String(m.car)===String(c.id)&&m.flowKind===kind&&(kind==='memberSign'||kind==='hrReview'?m.reportVersion===c.reportVersion:m.assessmentVersion===assessment?.version));current.mailRecorded=entries.length>0;current.mailRecipients=hideExaminer?[]:[...new Set(entries.map(m=>m.to).filter(Boolean))];}
 }
 for(const step of related){const review=(data.reviews||[]).find(r=>r.id===step.reviewId&&r.rows?.some(row=>String(row.id)===String(c.id))&&!r.approvedAt&&['members','director'].includes(r.signingStage));if(review)step.mailRecorded=(data.mails||[]).some(m=>m.meetingId===review.id&&m.flowKind==='reviewSign'&&m.circulationId===review.circulationId&&(review.signingStage!=='director'||m.to===(review.resultSigners||[]).find(s=>s.role==='TỔNG GIÁM ĐỐC')?.email));}
 return {current,related,closed:!current};
}
// Six milestones plus a separate reverse route for each open return.
function carWorkflowOverview(c,data){if(typeof reportSignatureView==='function')c=reportSignatureView(c);
 const flow=carCurrentFlow(c,data),key=flow.current?.key||'',position=key==='hr-summary'?5:key.startsWith('assessment-')?4:key==='monitor'?3:key==='check'?-1:flow.closed?6:1;
 const approved=(data.reviews||[]).filter(r=>(r.approvedAt||r.meetingStatus==='completed')&&r.rows?.some(row=>String(row.id)===String(c.id))).sort((a,b)=>String(a.date).localeCompare(String(b.date))),last=approved.at(-1),lastRow=last?.resultDocument?.snapshot?.rows?.find(row=>String(row.id)===String(c.id))||last?.rows?.find(row=>String(row.id)===String(c.id));
 const stages=['Phát hành CAR','CAR được giao','Bắt đầu giám sát','Review định kỳ','Phiếu đánh giá','HR tổng kết'].map((label,i)=>({label,state:position<0?(i===0?'done':'unknown'):i<position?'done':i===position?'current':'future'}));
 const returns=[];if(c.workflowReturn?.status==='open')returns.push(supervisorReadingAssessment(c)?supervisorReturnNotice(c.workflowReturn):c.workflowReturn);
 if(!returns.length&&(c.reportFlow==='revision'||c.assessment?.status==='returned'))returns.push({kind:c.assessment?.status==='returned'?'assessment':'report',fromRole:'Người xem xét',fromName:'',toRole:'Người giám sát',toName:c.owner,reason:c.assessment?.returnReason||'',status:'open'});
 for(const r of data.reviews||[])if(r.workflowReturn?.status==='open'&&r.rows?.some(row=>String(row.id)===String(c.id)))returns.push({...r.workflowReturn,month:r.month});
 for(const r of returns){const index=Number.isInteger(r.toStep)&&r.toStep>=0&&r.toStep<6?r.toStep:r.kind==='report'?1:r.kind==='assessment'?4:3;stages[index].state='returned';}
 if(flow.related.length&&position!==3&&stages[3].state!=='returned')stages[3].state='parallel';
 const approvedRounds=carReviewRounds(c,data).filter(x=>x.review.approvedAt||x.review.meetingStatus==='completed'),lastApprovedRound=approvedRounds.at(-1)?.round||approved.length,reviewStepLabel=flow.related[0]?.label||(approved.length?(position===3?`Đang theo dõi sau review lần ${lastApprovedRound}`:`Đã chốt review lần ${lastApprovedRound}`):'');
 const reportSigners=c.reportSigners||[],signed=reportSigners.filter(s=>s.signedAt).length;
 return {...flow,stages,position,returns,reviewStepLabel,lastApprovedRound,reviewCount:approved.length,lastReviewDate:last?.date||'',lastConclusion:lastRow?.note||'',reportSignatureCount:key==='report-members'?`${signed}/${reportSigners.length}`:'',successorId:c.successorId||null};
}
