// Examples are built in memory. Nothing is inserted into the shared CAR workspace.
const assessmentExamples={
 supervisor:['supervisor','Giao người giám sát lập phiếu đánh giá'],
 examiner:['examiner','Người khảo hạch đánh giá kết quả hành động khắc phục'],
 director:['director','TGĐ xem xét và ký kết quả đánh giá'],
 summary:['signed','HR tổng kết hồ sơ đã đủ chữ ký'],
 'examiner-return':['supervisor','Khảo hạch trả người giám sát bổ sung bằng chứng'],
 'director-return':['supervisor','TGĐ trả người giám sát làm rõ căn cứ đánh giá'],
 resubmitted:['examiner','Đánh giá lại kết quả hành động khắc phục sau bổ sung']
};
// These seven letters link to the same isolated role fixtures as the document viewer.
const assessmentSampleLetters={
 supervisor:['HR','Người giám sát','Yêu cầu lập phiếu đánh giá','HR đã ký gửi biên bản review và giao đánh giá CAR. Vui lòng ghi kết quả thực hiện, đính kèm bằng chứng rồi ký gửi người khảo hạch chậm nhất ngày 05/12/2026.','Mở phiếu để lập đánh giá'],
 examiner:['Người giám sát','Người khảo hạch','Mời đánh giá kết quả hành động khắc phục','Người giám sát đã ký phiếu và đính kèm nhật ký kiểm nhãn. Vui lòng đối chiếu bằng chứng, đánh giá kết quả và chấm rủi ro sau khắc phục. Hạn ký trình Tổng giám đốc là 09/12/2026. Nếu cần làm rõ, chọn “Trả hồ sơ để bổ sung”.','Mở phiếu để đánh giá'],
 director:['考核人','總經理','呈請簽核矯正措施成效評估表','監督人與考核人均已簽署。敬請查閱評估結果、佐證資料及改善前後的風險評分，確認後簽核。如需補件，請將案件退回監督人。','開啟評估表並審核'],
 summary:['Tổng giám đốc','HR','Phiếu đánh giá đã đủ chữ ký – mời HR tổng kết','Tổng giám đốc đã ký kết quả đánh giá. HR vui lòng đối chiếu kết luận, chữ ký và bằng chứng tại phần tổng kết của phiếu.','Mở phần tổng kết của HR'],
 'examiner-return':['Người khảo hạch','Người giám sát','Yêu cầu bổ sung bằng chứng đánh giá','Vui lòng bổ sung ngày kiểm tra của 10 lô hàng vào bảng đối chiếu. Sau khi cập nhật bằng chứng trên phiếu, ký và gửi lại người khảo hạch.','Mở phiếu để bổ sung bằng chứng'],
 'director-return':['Tổng giám đốc','Người giám sát','Yêu cầu làm rõ căn cứ chấm điểm D2','Vui lòng bổ sung bản ghi kiểm tra chéo làm căn cứ chấm D2. Sau khi cập nhật phiếu, ký và gửi lại người khảo hạch để đánh giá trước khi trình Tổng giám đốc.','Mở phiếu để bổ sung căn cứ'],
 resubmitted:['Người giám sát','Người khảo hạch','Mời đánh giá lại kết quả hành động khắc phục sau bổ sung','Người giám sát đã bổ sung bảng đối chiếu ghi ngày kiểm tra của 10 lô hàng. Vui lòng xem bằng chứng mới trên phiên bản 2, đánh giá lại rồi ký trình Tổng giám đốc hoặc trả hồ sơ nếu còn thiếu.','Mở phiên bản đã bổ sung']
};
function assessmentSampleMail(key){
 const [sender,recipient,title,body,action]=assessmentSampleLetters[key],zh=key==='director';
 const version=key.endsWith('-return')||key==='resubmitted'?2:1;
 const subject=title+' · STC-FR-04-07 · CAR-DEMO-07';
 const url=new URL('/',location.origin);url.searchParams.set('assessmentExample',key);
 const rows=[[zh?'案件編號':'Số CAR','CAR-DEMO-07'],[zh?'問題':'Vấn đề',zh?'外箱標籤管控':'Kiểm soát tem nhãn trên thùng hàng'],[zh?'表單及版本':'Biểu mẫu và phiên bản','STC-FR-04-07 · '+version],[zh?'提出人':'Người yêu cầu',sender],[zh?'收件人':'Người nhận',recipient]];
 const cell='border:1px solid #b7cdaa;padding:9px 12px;text-align:left';
 const html='<div lang="'+(zh?'zh-Hant':'vi')+'" style="max-width:720px;margin:auto;border:1px solid #b7cdaa;background:white;color:#203b25;font:16px/1.6 Times New Roman,Times,serif"><div style="background:#295e2e;color:white;padding:16px 22px"><b>SHIN TUNG '+(zh?'越南':'VIỆT NAM')+'</b></div><h2 style="background:#fbe3c4;font-size:21px;margin:0;padding:12px 22px">'+esc(title)+'</h2><div style="padding:20px"><p>'+esc(zh?'總經理您好：':'Kính gửi '+recipient+',')+'</p><p>'+esc(body)+'</p><table style="width:100%;border-collapse:collapse">'+rows.map(([label,value])=>'<tr><th style="'+cell+';background:#f1f7f0">'+esc(label)+'</th><td style="'+cell+'">'+esc(value)+'</td></tr>').join('')+'</table><p><a data-email-action style="display:inline-block;background:#295e2e;color:white;padding:12px 18px;text-decoration:none" href="'+esc(url.href)+'">'+esc(action)+'</a></p><small>'+esc(zh?'示範案件，僅供試用。':'Hồ sơ mẫu dùng để thử thao tác theo vai trò.')+'</small></div></div>';
 return {id:'assessment-design-'+key,sampleTitle:title,sampleSender:sender+' → '+recipient,subject,body,html,url:url.href};
}
const approvalExample={id:'CAR-DEMO-05',carNumber:'CAR-DEMO-05',title:'Kiểm soát nhãn đóng gói',type:'Nội bộ',dept:'Bộ phận mẫu',status:5,owner:'Người giám sát mẫu',email:'supervisor@example.invalid',issued:'2026-11-28',due:'2026-12-28',grade:'B',reportVersion:1,reportFlow:'approved',
 report:{start:'2026-11-28',what:'Hai mã nhãn đặt cạnh nhau tại bàn đóng gói.',why:'Chưa phân khu khay theo mã.',preventive:'Tách khay theo mã và kiểm tra chéo.',monitorMonths:1}};
const otherCarSampleMails=mailDesignSamples;
mailDesignSamples=function(){
 const approval=['Người giám sát','HR'].map(role=>({approvalRole:role,sampleSender:'Thông báo đến '+role,sampleTitle:'CAR tự chuyển sang giám sát',subject:'Phương án CAR đã được duyệt · '+approvalExample.carNumber,html:' '}));
 return [...Object.keys(assessmentSampleLetters).map(assessmentSampleMail),...otherCarSampleMails(),...approval];
};
const showOtherMailDesign=showMailDesign;
showMailDesign=async function(index){
 const sample=mailDesignSamples()[index];if(!sample?.approvalRole)return showOtherMailDesign(index);
 try{
  const [{carApprovedNotice},{notificationPayload}]=await Promise.all([import('./car-approved-notice.mjs'),import('./notification-email.mjs')]);
  const url=new URL('/',location.origin);url.searchParams.set('approvedCarExample','1');
  const mail=carApprovedNotice(approvalExample,sample.approvalRole,url.href);
  const html=notificationPayload({...mail,caseId:'car-stage:'+approvalExample.id}).body.content;
  modal(mail.subject,html);
 }catch{toast('Chưa tải được mẫu mail. Vui lòng mở lại.');}
};

function showAssessmentExampleMenu(){
 modal('STC-FR-04-07 · Chọn tình huống mẫu','<p>Link mẫu cũ dùng chung CAR 183. Chọn bước cần xem.</p><div class="actions">'+Object.entries(assessmentExamples).map(([key,[,label]])=>'<a class="button" href="?assessmentExample='+key+'">'+esc(label)+'</a>').join('')+'</div>');
}
function openAssessmentExample(key){
 if(!Object.hasOwn(assessmentExamples,key)){showAssessmentExampleMenu();return;}
 const [stage,label]=assessmentExamples[key],scored=['signed','director'].includes(stage);
 const returned=key.endsWith('-return'),submitted=stage!=='supervisor'||returned;
 const issue=key==='examiner-return'?'Bổ sung ngày kiểm tra của 10 lô hàng.':key==='director-return'?'Bổ sung bản ghi kiểm tra chéo để làm rõ căn cứ chấm D2.':'';
 const owner='Người giám sát mẫu',examiner='Người khảo hạch mẫu';
 const before={sev:8,prob:3,det:4,rpn:96};
 const after=scored?{sev:8,prob:1,det:2,rpn:16,scoredBy:'examiner'}:{};
 const evidence=submitted?[{name:'Nhật ký kiểm nhãn minh họa (PDF)',file:'forms/Bang_chung_danh_gia_CAR_gia_lap.pdf',description:'Tài liệu mẫu đính kèm phiếu đánh giá.'}]:[];
 if(key==='resubmitted')evidence.push({name:'Bảng đối chiếu bổ sung · 10 lô đã ghi ngày kiểm tra',kind:'reference'});
 const c={id:null,carNumber:'CAR-DEMO-07',sourceKey:'assessment-mail-example',title:'Kiểm soát tem nhãn trên thùng hàng',
  owner,dept:'Bộ phận mẫu',type:'Nội bộ',issued:'2026-08-03',received:'2026-08-03',due:'2026-11-03',status:stage==='signed'?7:6,
  examinerName:examiner,examinerEmail:'examiner@example.invalid',rpn:96,hrRisk:before,reportVersion:1,reportFlow:'approved',
  report:{start:'2026-08-03',prepared:owner,who:'Nhóm đóng gói',where:'Khu đóng gói',what:'Nhầm nhãn quy cách trên thùng hàng',
   why:'Khay nhãn của hai quy cách đặt cạnh nhau.',preventive:'Tách khay theo quy cách và kiểm tra chéo trước khi xuất hàng.',monitorMonths:3},
  reportSigners:[{id:'supervisor',name:owner,supervisor:true,signedAt:'2026-08-05T02:00:00Z'},{id:'member',name:'Người tham gia mẫu',signedAt:'2026-08-05T03:00:00Z'}],
  assessmentSupervisorDue:'2026-12-05',actionCompletedDate:'2026-10-30',
  assessment:{formCode:'STC-FR-04-07',version:(returned||key==='resubmitted')?2:1,
   status:stage==='signed'?'signed-demo':returned?'returned':stage==='supervisor'?'draft':stage,
   before,after,evidence,examinerDue:stage==='examiner'?'2026-12-09':'',date:'2026-11-28',completedDate:'2026-10-30',monitoringPeriod:'03/08/2026 – 30/10/2026',participants:[owner,'Người tham gia mẫu'],
   returnReason:issue,supervisorNote:submitted?'Đã tách khay nhãn và bổ sung bước kiểm tra chéo trước khi xuất hàng.':'',
   resultIndex:scored?0:null,result:scored?assessmentResults[0]:'Chờ khảo hạch',examinerNote:scored?'Đối chiếu nhật ký kiểm tra. Sau khắc phục, RPN giảm từ 96 xuống 16.':'',
   directorNote:stage==='signed'?'Đồng ý kết quả đánh giá.':'',disclaimer:'Tình huống minh họa.',
   signatures:[{role:'Người giám sát',name:owner,date:submitted&&!returned?'2026-12-02':''},{role:'Người khảo hạch',name:examiner,date:scored?'2026-12-03':''},{role:'Tổng giám đốc',name:'TGĐ mẫu',date:stage==='signed'?'2026-12-04':''}]}
 };
 if(stage==='signed'){
  openHrAssessmentSummary(c,true);
 }else renderAssessmentWork(c,stage,true);
 const notice=document.createElement('p');notice.className='note';
 notice.textContent='Mẫu · '+label+' · Phiên bản '+c.assessment.version+'. '+(stage==='signed'?'Hồ sơ minh họa đã đủ chữ ký.':'Có thể nhập và ký thử. Kết quả chỉ hiển thị trong lần mở này.');
 $('#modalBody .modalbody').prepend(notice);
}
function setMailDocumentLayout(active){
 document.documentElement.classList.toggle('mail-document',active);
}
const mailDocumentOpenTask=openEmailTask;
openEmailTask=async function(task){
 setMailDocumentLayout(true);
 if($('#modal').matches(':modal'))$('#modal').close();
 try{
  await mailDocumentOpenTask(task);
  if(!$('#modal').open&&page==='overview')modal('Hồ sơ từ email','<p>Chưa mở được hồ sơ bằng tài khoản hiện tại. Vui lòng kiểm tra tài khoản và quyền xem.</p>');
 }finally{finishMailOpening();}
};
function readMailDocumentLocation(){
 const query=new URLSearchParams(location.search);
 const example=query.get('assessmentExample'),target=workMailTarget();
 if(query.get('approvedCarExample')==='1'){go('cars');setMailDocumentLayout(true);mountReviewMailReport(approvalExample);finishMailOpening();return;}
 if(query.has('mailSamples')&&!target&&example===null){mailPresentationTab='samples';go('mail');return;}
 if((example!==null||target?.type==='car'&&/^assessment(?:-|$)/.test(target.step))&&page!=='assigned')go('assigned');
 setMailDocumentLayout(!!workMailTarget()||['assessmentExample','goal','goals','hrCase','hr'].some(key=>query.has(key)));
 if(example!==null){openAssessmentExample(example);finishMailOpening();}
 else if(workMailTarget()?.type==='review-demo'){openReviewEmailSample(workMailTarget().step);finishMailOpening();}
 else if($('#modal').open)finishMailOpening();
 else if(query.has('hrCase')||query.has('hr')||query.has('goal')){
  // Both modules render their own loading and access messages once their deep route starts.
  if(page==='employeeEvaluation'||page==='goals')finishMailOpening();
 }
}
function finishMailOpening(){document.documentElement.classList.remove('mail-opening');}
document.querySelector('aside').addEventListener('click',event=>{
 if(!event.target.closest('button,a')||!document.documentElement.matches('.mail-document,.assessment-workspace'))return;
 document.querySelectorAll('body>dialog[open]').forEach(dialog=>dialog.close());
 setMailDocumentLayout(false);finishMailOpening();
 const url=new URL(location.href);
 for(const key of ['work','assessmentCar','assessmentExample','section','goal','hrCase','hr'])url.searchParams.delete(key);
 if(url.hash.startsWith('#work/'))url.hash='';
 history.replaceState(history.state,'',url);
},true);
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&document.documentElement.matches('.mail-document,.assessment-workspace')){
  const dialogs=document.querySelectorAll('body>dialog[open]');
  if(dialogs.length&&!dialogs[dialogs.length-1].matches(':modal'))dialogs[dialogs.length-1].close();
 }
});
window.addEventListener('hashchange',readMailDocumentLocation);
readMailDocumentLocation();
