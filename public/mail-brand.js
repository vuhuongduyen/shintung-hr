// Shared HTML email presentation. Sending and account authorization remain simulated.
let mailPresentationTab='inbox';
function emailTask(m){
 if(/Tổng hợp CAR cần xử lý/i.test(m.subject||'')){const ids=[...new Set((m.body.match(/STC-FR-04-05-\d+(?:-\d+)?/g)||[]).map(value=>state.cars.find(c=>code(c)===value)?.id).filter(id=>id!=null).map(String))];if(ids.length)return {type:'list',id:ids.join(','),label:'MỞ DANH SÁCH CAR CẦN XỬ LÝ'};}
 if(m.batchId)return {type:'reward',id:String(m.batchId),label:'MỞ BẢNG THƯỞNG ĐỂ XEM XÉT'};
 if(m.id?.startsWith('review-design-'))return {type:'review-demo',id:'v1',step:m.reviewKind,label:'MỞ BẢN MẪU THEO VAI TRÒ'};
 if(m.meetingId){
  const signing=['reviewSign','reviewReturn'].includes(m.flowKind),recipient=state.admin.users.find(u=>u.email?.toLowerCase()===m.to?.toLowerCase()),scheduleStep=typeof reviewInvitationFull==='function'&&reviewInvitationFull(recipient)?'meeting':'cars';
  return {type:'review',id:String(m.meetingId),step:m.reviewKind==='schedule'?scheduleStep:m.flowKind==='reviewComplete'?'result':signing?'sign':'meeting',version:signing?String(m.circulationId||''):'',signer:signing||m.reviewKind==='schedule'?m.to||'':'',label:signing?'MỞ BIÊN BẢN REVIEW STC-FR-04-09':'MỞ LỊCH HỌP VÀ DANH SÁCH CAR'};
 }
 if(m.car!=null){const subject=m.subject||'',kind=m.flowKind;
  if(['examinerRequest','assessmentApproval','assessmentReturn','assessmentComplete'].includes(kind))
   return {type:'car',id:String(m.car),step:({assessmentComplete:'assessment-summary',examinerRequest:'assessment-examiner',assessmentApproval:'assessment-director',assessmentReturn:'assessment-supervisor'})[kind],version:String(m.assessmentVersion||''),label:kind==='assessmentComplete'?'MỞ TỔNG KẾT PHIẾU ĐÁNH GIÁ':kind==='examinerRequest'?'MỞ PHIẾU ĐÁNH GIÁ KẾT QUẢ HÀNH ĐỘNG KHẮC PHỤC':'MỞ PHIẾU ĐÁNH GIÁ STC-FR-04-07'};
  if(subject.startsWith('Phương án CAR đã được duyệt'))return {type:'car',id:String(m.car),step:'report',version:String(m.reportVersion||''),label:'MỞ PHIẾU CAR'};
  if(kind==='directorApproval')return {type:'car',id:String(m.car),step:'director',version:String(m.reportVersion||''),label:'開啟報告並簽核'};
  if(kind==='memberSign')return {type:'car',id:String(m.car),step:'sign',version:String(m.reportVersion||''),signer:state.cars.find(c=>c.id===m.car)?.reportSigners?.find(u=>u.email===m.to)?.id||'',label:'MỞ BÁO CÁO CAR ĐỂ KÝ'};
  if(kind==='hrReview')return {type:'car',id:String(m.car),step:'risk',version:String(m.reportVersion||''),label:'HR CHỌN NGƯỜI KHẢO HẠCH'};
  if(/đánh giá|khảo hạch/i.test(subject)&&!subject.includes('rủi ro'))return {type:'car',id:String(m.car),step:/giao lập|yêu cầu lập/i.test(subject)?'assessment-supervisor':'assessment',label:'MỞ PHIẾU ĐÁNH GIÁ STC-FR-04-07'};
  if(['submissionReminder','reportReturn'].includes(kind)||/lập CAR|giao CAR|giao lập|bổ sung|nhắc hạn nộp/i.test(subject))return {type:'car',id:String(m.car),step:'report',label:'MỞ BÁO CÁO CAR STC-FR-04-05'};
  return {type:'car',id:String(m.car),step:'detail',label:'MỞ HỒ SƠ CAR ĐỂ XEM XÉT'};
 }return {type:'inbox',id:'',label:'MỞ DANH SÁCH CÔNG VIỆC'};
}
function emailTaskUrl(t){const base=new URL(location.href);base.hash='';base.search='';if(t.type==='car'&&/^assessment(?:-(?:summary|supervisor|examiner|director))?$/.test(t.step)){
 base.searchParams.set('assessmentCar',t.id);if(t.step==='assessment-summary')base.searchParams.set('section','summary');
 }const route=[t.type,t.id,t.step||'',t.version||'',t.signer||''].map(encodeURIComponent).join('/');
 base.searchParams.set('work',route);
 base.hash='work/'+route;return base.href;}
function emailSender(m){
 const c=m.car!=null?state.cars.find(c=>c.id===m.car):null;
 if(c&&['memberSign','hrReview','examinerRequest'].includes(m.flowKind)){
  const supervisor=state.admin.users.find(u=>u.email.toLowerCase()===String(c.email).toLowerCase());
  const department=supervisor?.departmentId?departmentName(supervisor.departmentId):c.dept;
  return {header:'NGƯỜI GIÁM SÁT CAR',department:department||'Chưa xác nhận bộ phận',name:c.owner,replyTo:c.email,from:state.admin.mail.hrEmail,displayName:c.owner+' - '+(department||'Người giám sát CAR'),intro:m.flowKind==='hrReview'?'Người giám sát chuyển báo cáo đã đủ chữ ký để HR chọn người khảo hạch và trình Tổng giám đốc.':m.flowKind==='examinerRequest'?'Người giám sát '+c.owner+' gửi phiếu đánh giá STC-FR-04-07 kèm bằng chứng để anh/chị đánh giá kết quả hành động khắc phục và ký trình Tổng giám đốc.':'Người giám sát '+c.owner+' đề nghị anh/chị xem xét và xác nhận ký báo cáo CAR dưới đây.'};
 }
 return {header:'PHÒNG NHÂN SỰ',department:'Nhân sự',name:'PHÒNG NHÂN SỰ',replyTo:state.admin.mail.hrEmail,from:state.admin.mail.hrEmail,displayName:'Phòng Nhân sự - SHIN TUNG Việt Nam',intro:'Phòng Nhân sự gửi anh/chị thông tin công việc cần xem xét dưới đây.'};
}
function emailPresentation(m){const c=m.car!=null?state.cars.find(c=>c.id===m.car):null,b=m.batchId?state.rewardBatches.find(b=>b.id===m.batchId):null,r=m.meetingId?state.reviews.find(r=>r.id===m.meetingId):null,task=emailTask(m),user=state.admin.users.find(u=>u.email.toLowerCase()===String(m.to).toLowerCase());let title='THÔNG BÁO CÔNG VIỆC CAR',rows=[];
 if(c){rows=[['Số CAR',code(c)],['Nội dung',c.title],['Người giám sát',c.owner],['Bộ phận liên quan',c.dept]];if(task.step==='report')rows.push(['Ngày HR phát hành',fmt(c.issued)],['Hạn nộp báo cáo',fmt(c.submit)]);else if(m.reportVersion)rows.push(['Phiên bản cần xem',String(m.reportVersion)]);
  title=m.flowKind==='examinerRequest'?'ĐÁNH GIÁ KẾT QUẢ HÀNH ĐỘNG KHẮC PHỤC':task.step==='sign'?'YÊU CẦU KÝ BÁO CÁO CAR':task.step==='risk'?'HR XEM XÉT BÁO CÁO CAR':task.step?.startsWith('assessment')?'YÊU CẦU ĐÁNH GIÁ HIỆU LỰC CAR':m.flowKind==='submissionReminder'||/nhắc hạn/i.test(m.subject)?'NHẮC HẠN NỘP BÁO CÁO CAR':/bổ sung/i.test(m.subject)?'YÊU CẦU BỔ SUNG BÁO CÁO CAR':/lập CAR|giao CAR|giao lập/i.test(m.subject)?'PHÁT HÀNH VÀ GIAO LẬP CAR':'THÔNG BÁO XỬ LÝ CAR';
 }
 if(task.type==='list'){title='TỔNG HỢP CAR CẦN XỬ LÝ';rows=[['Số CAR cần xem',String(task.id.split(',').length)],['Các hồ sơ',task.id.split(',').map(id=>code(state.cars.find(c=>String(c.id)===id)||{id})).join(', ')]];}
 if(r){title='MỜI HỌP REVIEW CAR ĐỊNH KỲ';rows=[['Kỳ review',r.month],['Ngày và giờ họp',fmt(r.date)+' '+(r.time||'')],['Địa điểm / liên kết họp',r.location||'Sẽ thông báo sau'],['Số CAR trong lịch',String(r.rows.length)],['Thành phần',r.people]];}
 if(b){title=/HỘI ĐỒNG QUẢN TRỊ phê duyệt/.test(m.subject)?'TRÌNH HỘI ĐỒNG QUẢN TRỊ PHÊ DUYỆT':/đề nghị.*chi|Thủ quỹ/i.test(m.subject)?'ĐỀ NGHỊ THỦ QUỸ CHI THƯỞNG CAR':'TRÌNH TỔNG GIÁM ĐỐC KÝ BẢNG THƯỞNG';rows=[['Số bảng tổng hợp',b.number],['Năm tổng kết',b.year],['Số CAR / số người',b.records.length+' CAR / '+rewardPeople(b.records).length+' người'],['Tổng số tiền',currency(b.total)],['Lưu trình ký','HR → TỔNG GIÁM ĐỐC → HỘI ĐỒNG QUẢN TRỊ']];}
 const sender=emailSender(m);if(sender.header!=='PHÒNG NHÂN SỰ')rows=rows.filter(([label])=>label!=='Người giám sát'&&label!=='Bộ phận liên quan');
 return {title,rows,task,sender,toName:user?.name||m.owner||m.to,from:sender.from,subject:m.subject,body:m.body,url:emailTaskUrl(task)};
}
function brandedEmailHtml(m){const p=emailPresentation(m);return `<div style="margin:0;padding:16px;background:#f2f6f1;font-family:'Times New Roman',Times,serif;color:#203b25"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:720px;margin:0 auto;background:#fff;border:1px solid #b7cdaa;border-radius:8px;overflow:hidden"><tr><td style="padding:24px;background:#2b602f;color:#fff"><div style="font-size:19px;font-weight:bold;line-height:1.5">${esc(p.sender.header)}${p.sender.header!=='PHÒNG NHÂN SỰ'?`<br><span style="font-size:17px">BỘ PHẬN: ${esc(p.sender.department)}</span>`:''}</div><div style="font-size:29px;font-weight:bold;line-height:1.4">SHIN TUNG VIỆT NAM</div>${p.sender.header!=='PHÒNG NHÂN SỰ'?`<div style="font-size:19px;line-height:1.5;margin-top:8px">Người yêu cầu: <strong>${esc(p.sender.name)}</strong></div>`:''}</td></tr><tr><td style="background:#fce4c5;padding:18px 24px;font-size:21px;line-height:1.45;font-weight:bold;color:#5b3e17">${esc(p.title)}</td></tr><tr><td style="padding:25px 24px;font-size:16px;line-height:1.65"><p style="margin:0 0 18px">Kính gửi <strong>${esc(p.toName)}</strong>,</p><p style="margin:0 0 18px">${esc(p.sender.intro)}</p><table width="100%" cellspacing="0" cellpadding="11" style="border-collapse:collapse;font-size:16px;line-height:1.55">${p.rows.map(([label,value])=>`<tr><th align="left" valign="top" width="35%" style="background:#f2f6ec;border:1px solid #b7cdaa;font-weight:bold;font-size:16px;letter-spacing:normal;text-transform:none">${esc(label)}</th><td style="border:1px solid #b7cdaa;font-size:16px">${esc(value)}</td></tr>`).join('')}</table><div style="margin:20px 0;white-space:pre-line">${esc(p.body)}</div>${m.superseded?'<p style="padding:12px;background:#fff0d8;color:#7e3f10"><strong>Thông báo cũ:</strong> Bảng đã đổi lưu trình. Vui lòng xem phiên bản hiện tại, chờ đủ ba cấp ký trước khi chuyển chi.</p>':''}<table role="presentation" align="center" cellspacing="0" cellpadding="0" style="margin:26px auto"><tr><td align="center" bgcolor="#2b602f" style="border-radius:5px"><a data-email-action href="${esc(p.url)}" style="display:inline-block;padding:17px 24px;color:#fff;text-decoration:none;font-size:17px;font-weight:bold;line-height:1.5">${esc(p.task.label)}</a></td></tr></table><p style="margin:22px 0 0">Trân trọng,<br><strong>${esc(p.sender.name)} - SHIN TUNG VIỆT NAM</strong><br><span style="font-size:14px">Phản hồi: ${esc(p.sender.replyTo)}</span></p></td></tr><tr><td style="padding:15px 24px;background:#f2f6ec;border-top:1px solid #cbd9c5;font-size:13px;color:#52634c">Mở hồ sơ để xem trạng thái hiện tại và thao tác theo quyền được phân công.</td></tr></table></div>`;}
function showBrandedMail(m){const sender=emailSender(m);modal('Email công việc CAR',`<p class="hint">Người yêu cầu: <b>${esc(sender.displayName)}</b><br>Gửi qua hệ thống: &lt;${esc(sender.from)}&gt; · Phản hồi: ${esc(sender.replyTo)}<br>Đến: ${esc(m.to)} · ${esc(m.date||'Mẫu trình bày')}<br>Tiêu đề: ${esc(m.html?m.subject:emailPresentation(m).subject)}</p><div id="brandedEmail">${brandedEmailHtml(m)}</div>`);$('#brandedEmail [data-email-action]').onclick=e=>{e.preventDefault();openEmailTask(emailTask(m));};}
showMail=function(i){const m=state.mails[i];if(m?.html){modal(m.subject,m.html);return;}if(m)showBrandedMail(m);};
function openEmailTask(t){
 if($('#modal').open)$('#modal').close();
 if(t.type==='car'){
  const c=state.cars.find(c=>String(c.id)===String(t.id));if(!c){emailMissingTarget();return;}
  if(t.step==='report'){editReport(c.id);return;}
  if(t.step==='risk'&&c.reportFlow==='hrReview'){hrRiskForm(c.id);return;}
  if(t.step==='assessment'&&c.status===6){assessment(c.id);return;}
  detail(c.id);
  if(t.step==='sign'){
   const notice=document.createElement('div');notice.className='note';const signer=c.reportSigners?.find(s=>s.id===t.signer);
   notice.textContent=t.version&&Number(t.version)!==Number(c.reportVersion)?'Yêu cầu ký thuộc phiên bản cũ. Vui lòng xem phiên bản hiện tại và lịch sử; không ký lại từ email cũ.':signer?'Yêu cầu xác nhận ký của '+signer.name+'. Vui lòng xem nội dung và dùng nút xác nhận tương ứng trong luồng demo.':'Vui lòng xem báo cáo và danh sách chữ ký hiện tại. Demo chưa xác thực người nhận email.';$('#modalBody .modalbody').prepend(notice);
  }else if(t.step==='risk')toast('Bước HR này đã được xử lý hoặc chưa đến lượt. Đang mở đúng hồ sơ CAR.');
  return;
 }
 if(t.type==='list'){const ids=t.id.split(','),rows=state.cars.filter(c=>ids.includes(String(c.id)));if(!rows.length){emailMissingTarget();return;}modal('CAR cần xử lý trong email',table(rows));return;}
 if(t.type==='review'){const i=state.reviews.findIndex(r=>r.id===t.id);if(i<0){emailMissingTarget();return;}const r=state.reviews[i];document.documentElement?.classList.add('mail-document');if(t.step==='sign'){
 const email=typeof accountState!=='undefined'?accountState?.profile?.email?.toLowerCase():'',versionOk=!t.version||t.version===r.circulationId,recipientOk=!t.signer||email===t.signer.toLowerCase();
 if(!versionOk||!recipientOk){reviewDetail(i);toast(!versionOk?'Yêu cầu ký thuộc phiên bản cũ. Vui lòng xem biên bản hiện tại.':'Không đúng tài khoản nhận yêu cầu ký. Đang mở biên bản để xem.');return;}
 reviewPeriodSigning(r.month);if(typeof restrictReviewEmailActions==='function')restrictReviewEmailActions(r,email);return;}reviewDetail(i);return;}
 if(t.type==='reward'){if(state.rewardBatches.some(b=>b.id===t.id)){rewardBatchDetail(t.id);return;}emailMissingTarget();return;}
 go('mail');
}
function emailMissingTarget(){modal('Không tìm thấy hồ sơ trên trình duyệt này',`<p>Liên kết đang trỏ đến một hồ sơ cụ thể nhưng dữ liệu demo chưa có trên trình duyệt này. Vui lòng mở trên trình duyệt đã tạo hồ sơ.</p><p class="hint">Bản áp dụng chính thức cần dữ liệu dùng chung và kiểm tra quyền sau đăng nhập. Hệ thống không mở thay sang một CAR khác.</p><button class="primary" onclick="document.querySelector('#modal').close();go('mail')">Về email demo</button>`);}
function mailDesignSamples(){const c=state.cars.find(c=>c.id===177)||state.cars[0],rows=[];if(c){rows.push({id:'design-issue',car:c.id,to:c.email,owner:c.owner,subject:'[PHÒNG NHÂN SỰ - SHIN TUNG] Giao lập '+code(c),body:`HR giao anh/chị lập báo cáo cho ${code(c)} về vấn đề “${c.title}”. Vui lòng ghi nguyên nhân, hành động khắc phục, người phụ trách và bằng chứng trên STC-FR-04-05. Chọn người tham gia, ký và gửi báo cáo trước hạn ${fmt(c.submit)}.`},{id:'design-reminder',car:c.id,to:c.email,owner:c.owner,flowKind:'submissionReminder',subject:'[PHÒNG NHÂN SỰ - SHIN TUNG] Nhắc hạn nộp '+code(c),body:`Còn 7 ngày đến hạn nộp báo cáo ${code(c)} (ngày ${fmt(c.submit)}). Vui lòng kiểm tra các mục còn thiếu và bằng chứng, sau đó ký gửi báo cáo cho người tham gia.`});}const sampleCar=state.cars.find(x=>x.rewardDemo)||c;const recipient=state.admin.users.find(u=>sampleCar?.report?.participantIds?.includes(u.id));if(sampleCar&&recipient)rows.push({id:'design-member-sign',car:sampleCar.id,to:recipient.email,flowKind:'memberSign',reportVersion:sampleCar.reportVersion,subject:'[SHIN TUNG - '+sampleCar.owner+'] Yêu cầu ký '+code(sampleCar),body:`Người giám sát mời anh/chị ký báo cáo STC-FR-04-05 của ${code(sampleCar)}. Vui lòng đối chiếu nguyên nhân, hành động và phần việc được giao, sau đó xác nhận tại ô chữ ký của mình. Khi đủ chữ ký người tham gia, hồ sơ được chuyển HR xem xét.`});const b=state.rewardBatches[0];if(b)rows.push({id:'design-reward',batchId:b.id,to:b.parties.board?.email||b.parties.director.email,subject:'[PHÒNG NHÂN SỰ - SHIN TUNG] Trình HỘI ĐỒNG QUẢN TRỊ phê duyệt '+b.number,body:`Kính trình Hội đồng quản trị xem xét bảng thưởng ${b.number}, tổng đề nghị ${currency(b.total)}. Vui lòng đối chiếu số tiền theo từng CAR và người nhận rồi ký duyệt. Sau khi đủ chữ ký HR, Tổng giám đốc và Hội đồng quản trị, bảng được chuyển Thủ quỹ.`});return rows;}
function mailSampleRow(m,i){
 const p=m.html?null:emailPresentation(m);
 const sender=m.sampleSender||emailSender(m).displayName;
 return `<button class="mail-branded-row" onclick="showMailDesign(${i})"><span class="mail-brand-from">${esc(sender)}</span><b>${esc(m.html?m.subject:p.subject)}</b><span>${esc(m.sampleTitle||p?.title||'STC-FR-04-09')}</span></button>`;
}
function showMailDesign(i){const m=mailDesignSamples()[i];if(m?.html){modal(m.subject,m.html);return;}if(m)showBrandedMail(m);}
mailPage=function(){const samples=mailDesignSamples();$('#content').innerHTML=head('Email công việc CAR','Đầu thư nhận diện đúng người yêu cầu, bộ phận và nội dung cần xử lý.',`<button class="primary" onclick="reminders()">Chạy thử kiểm tra hạn</button>`)+`<div class="note">Email dùng bố cục chung; tên người yêu cầu và bộ phận thay đổi theo từng bước. HR phát hành / nhắc hạn hiển thị Phòng Nhân sự; người giám sát mời thành viên ký hiển thị họ tên và bộ phận của người giám sát. Mở một mẫu để xem nội dung và thử liên kết theo vai trò. Nút dẫn tới đúng CAR, kỳ review hoặc bảng thưởng; không tự thực hiện ký hay phê duyệt.</div><div class="reward-tabs"><button class="${mailPresentationTab==='inbox'?'selected':''}" onclick="mailPresentationTab='inbox';mailPage()">Email đã tạo (${state.mails.length})</button><button class="${mailPresentationTab==='samples'?'selected':''}" onclick="mailPresentationTab='samples';mailPage()">Xem mẫu giao diện email</button></div>${mailPresentationTab==='samples'?`<div class="panel"><div class="panelbody"><h2>Mẫu email có nút thao tác</h2><p class="hint">Chọn thư theo bước xử lý. Các mẫu STC-FR-04-07 và STC-FR-04-09 mở phiếu minh họa riêng cho từng vai trò.</p>${samples.map(mailSampleRow).join('')}</div></div>`:`<div class="panel">${state.mails.map((m,i)=>`<button class="mail-branded-row" onclick="showMail(${i})"><span class="mail-brand-from">${esc(emailSender(m).displayName)}${emailSender(m).header==='PHÒNG NHÂN SỰ'?'':' · SHIN TUNG VIỆT NAM'}</span><b>${esc(m.html?m.subject:emailPresentation(m).subject)}</b><span>Đến: ${esc(m.to)} · ${esc(m.date)}</span><small>${esc(m.body.slice(0,140))}</small></button>`).join('')||'<div class="empty">Chưa có email. Bấm Xem mẫu giao diện email để xem mẫu.</div>'}</div>`}`;};
function assessmentMailTarget(){
 const query=new URL(location.href).searchParams;
 const match=/^#work\/car\/(-?\d+)\/(assessment(?:-summary)?)(?:\/|$)/.exec(location.hash);
 if(match)return {type:'car',id:match[1],step:match[2]};
 const id=query.get('assessmentCar');
 if(!location.hash&&/^-?\d+$/.test(id||''))return {type:'car',id,step:query.get('section')==='summary'?'assessment-summary':'assessment'};
 return null;
}
function workMailTarget(){
 const route=location.hash.startsWith('#work/')?location.hash.slice(6):!location.hash&&new URL(location.href).searchParams.get('work');
 if(!route)return assessmentMailTarget();
 try{
  const [type,id,step,version,signer]=route.split('/').map(decodeURIComponent);
  return ['car','list','review','review-demo','reward','inbox'].includes(type)?{type,id,step,version,signer}:null;
 }catch{return null;}
}
function followEmailHash(){
 const target=workMailTarget();
 if(!target||typeof carSharedReady==='undefined'||!carSharedReady)return;
 openEmailTask(target);
}
window.addEventListener('hashchange',followEmailHash);
rulePages.push({id:'emailPresentation',title:'Nhận diện email & nút xử lý',summary:'Đúng người yêu cầu, đúng bộ phận và đúng hồ sơ cần xử lý.',body:()=>ruleTable(['Thành phần','Quy định trình bày'],[['Người yêu cầu và hộp thư gửi','HR phát hành / nhắc hạn hiển thị Phòng Nhân sự. Thư mời thành viên ký hoặc chuyển HR sau đủ chữ ký hiển thị người giám sát, họ tên và bộ phận. Demo dùng hộp thư hệ thống HR, không giả nhận đã gửi từ email cá nhân; địa chỉ phản hồi là người yêu cầu. Bản thật phải cấu hình và xác thực quyền gửi / Reply-To.'],['Đầu thư','Ghi lớn PHÒNG NHÂN SỰ, SHIN TUNG VIỆT NAM trên nền xanh; dải tiêu đề công việc nền cam nhạt; nội dung và bảng thông tin rõ ràng.'],['Nút thao tác','Liên kết trong email mở thẳng hồ sơ ở vùng bên phải và giữ menu bên trái. Nút ký nằm ở cuối màn hình khi đến lượt người được giao. Thư khảo hạch mở phần chấm S/P/D, thư trình TGĐ mở kết quả khảo hạch và phần duyệt. Nếu hồ sơ đã chuyển bước, hệ thống hiển thị trạng thái để đối chiếu. Không tự ký hoặc duyệt khi bấm liên kết. Hồ sơ đã xử lý hiển thị trạng thái hiện tại; email cũ không được dùng ký lại phiên bản cũ.'],['Phiếu STC-FR-04-07 / 成效評估表','Nút trong thư mở phiếu của đúng số CAR sau khi đăng nhập. Phiếu hiển thị bước hiện tại và mở quyền xử lý theo người được giao. Thư chuyển HR tổng kết mở phần tổng kết khi phiếu đã đủ chữ ký. / 登入後直接開啟對應案件的評估表，依目前進度及使用者權限辦理；簽核完成後的人事部通知直接開啟總結。'],['Phạm vi demo','Có mẫu giao diện và liên kết sâu. Dữ liệu chỉ lưu trong trình duyệt đã tạo; nếu không có hồ sơ thì thông báo không tìm thấy, không tự mở một CAR khác. Áp dụng thật cần đăng nhập, phân quyền và dữ liệu dùng chung.']])});
render();followEmailHash();
