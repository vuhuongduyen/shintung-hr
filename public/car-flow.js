// These role actions and notices are simulations in browser-local demo data.
function computeMonitoringDeadline(start,months,holidays=effectiveCarHolidays()){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(start||'')||Number.isNaN(Date.parse(start+'T00:00:00Z'))||new Date(start+'T00:00:00Z').toISOString().slice(0,10)!==start||!Number.isInteger(months)||months<1||months>6)return null;
 const nominal=reviewMonthOffset(start,months);if(Number(nominal.slice(0,4))<2026||Number(nominal.slice(0,4))>2027)return null;let due=nominal;const days=new Set(holidays.map(h=>h.date));
 for(let i=0;i<370;i++){if(new Date(due+'T00:00:00Z').getUTCDay()!==0&&!days.has(due))return {nominal,due,holidays:JSON.parse(JSON.stringify(holidays))};due=addDays(due,1);}return null;
}
function reportParticipantFields(c,r,locked){
 const selected=r.participantIds||[],users=locked&&c.reportSigners?c.reportSigners.filter(x=>!x.supervisor):activeUsers().filter(u=>(!window.sharedDirectoryReady||u.roles.includes('participant'))&&u.email.toLowerCase()!==c.email.toLowerCase());
 return `<div class="full participant-field"><label>Người tham gia cần ký *</label><details id="participantPicker" class="participant-picker"><summary><span id="participantSelection">${selected.length?'Đã chọn '+selected.length+' người':'Chọn người tham gia'}</span><span class="picker-chevron" aria-hidden="true">⌄</span></summary><div class="participant-panel"><label for="participantSearch" class="hint">Tìm họ tên, email hoặc bộ phận</label><input type="search" id="participantSearch" placeholder="Tìm người tham gia…" autocomplete="off"><div class="meeting-user-list">${users.map(u=>`<label data-participant-row><input type="checkbox" name="participantIds" value="${u.id}" ${selected.includes(u.id)?'checked':''}><span>${esc(u.name)}<small>${esc(u.email)}${u.departmentId?' · '+esc(departmentName(u.departmentId)):''}</small></span></label>`).join('')||'<p>Chưa có người tham gia trong danh mục. Thêm người dùng đang hoạt động tại Quản trị.</p>'}</div><p id="participantEmpty" class="hint" hidden>Không tìm thấy người phù hợp.</p><div class="participant-foot"><small id="participantCount">Đã chọn ${selected.length} người</small><button type="button" onclick="document.querySelector('#participantPicker').open=false">Xong</button></div></div></details><p id="participantNames" class="hint participant-names"></p>${!selected.length&&c.report?.participants?`<p class="hint">Thành phần ghi nhận trước đây: ${esc(r.participants)}. Hãy tích chọn danh mục khi lập phiên bản mới.</p>`:''}</div>`;
}
function setupParticipantPicker(){
 const picker=$('#participantPicker');if(!picker)return;
 const update=()=>{const selected=[...picker.querySelectorAll('input[name="participantIds"]:checked')];$('#participantSelection').textContent=selected.length?'Đã chọn '+selected.length+' người':'Chọn người tham gia';$('#participantCount').textContent='Đã chọn '+selected.length+' người';const names=selected.map(el=>el.closest('label').querySelector('span').childNodes[0].textContent.trim()).join(', ');$('#participantNames').textContent=names;$('#participantNames').title=names;};
 picker.onchange=update;$('#participantSearch').oninput=()=>{const q=$('#participantSearch').value.trim().toLocaleLowerCase('vi');let visible=0;picker.querySelectorAll('[data-participant-row]').forEach(el=>{el.hidden=!el.textContent.toLocaleLowerCase('vi').includes(q);if(!el.hidden)visible++;});$('#participantEmpty').hidden=visible>0;};update();
}
document.addEventListener('click',e=>{const picker=$('#participantPicker');if(picker?.open&&!picker.contains(e.target))picker.open=false;});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const picker=$('#participantPicker');if(picker?.open){picker.open=false;picker.querySelector('summary').focus();}}});

function reportRiskSummary(c){
 if(c.status<=1)return '';
 const risk=signedInitialRisk(c);
 return '<div class="car-rpn-summary"><b>RPN ban đầu</b> '+(risk?'S '+esc(risk.sev)+' × P '+esc(risk.prob)+' × D '+esc(risk.det)+' = <strong>'+esc(risk.rpn)+'</strong>'+(risk.source==='signed-report-calculation'?' · Tính từ phiếu đã ký':''):'<span>Chưa ghi nhận trên phiếu đã ký</span>')+'</div>';
}
function flowNotice(c,to,subject,body,kind){if(kind==='memberSign'){const returned=[...(c.returnHistory||[])].reverse().find(r=>r.kind==='report'&&Number(r.sourceVersion||0)<Number(c.reportVersion));if(returned){subject='Yêu cầu ký lại STC-FR-04-05 · Phiên bản '+c.reportVersion;body='CAR '+code(c)+' — '+c.title+'\nHồ sơ đã điều chỉnh sau yêu cầu của '+returned.fromName+' ('+returned.fromRole+').\nNội dung yêu cầu: '+(returned.reason||'Không ghi lý do')+'\nNgười giám sát đã bổ sung và gửi lại phiên bản '+c.reportVersion+'. Đề nghị anh/chị xem nội dung mới và ký lại.\nChữ ký trước thuộc phiên bản cũ và được giữ trong lịch sử, không thay thế chữ ký trên bản đã điều chỉnh.\n\n'+body;}}state.mails.unshift({id:crypto.randomUUID(),car:c.id,to,subject:subject+' · '+code(c),body,date:new Date().toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}),createdAt:new Date().toISOString(),flowKind:kind,reportVersion:c.reportVersion});}
function startReportSigning(c,computed){
 if(c.reportSigners?.length){c.reportVersions=c.reportVersions||[];c.reportVersions.push({version:c.reportVersion,signers:JSON.parse(JSON.stringify(c.reportSigners)),snapshot:c.signedReportSnapshot,hrRisk:c.hrRisk||null,grade:c.grade||'',approvalSignature:c.approvalSignature||null});}
 c.grade='';c.approvedBy='';c.approvalSignature=null;c.reportVersion=(c.reportVersion||0)+1;c.reportFlow='signing';c.status=2;c.hrNotifiedVersion=null;c.hrRisk=null;c.rpn='';
 c.monitoringEnd=computed.due;if(!c.initialMonitoringEnd)c.initialMonitoringEnd=computed.due;
 c.deadlineCalculation={start:c.report.start,months:Number(c.report.monitorMonths),nominal:computed.nominal,due:computed.due,holidays:computed.holidays};
 c.signedReportSnapshot=JSON.parse(JSON.stringify(c.report));
 c.reportSigners=[{id:'supervisor',name:c.owner,email:c.email,supervisor:true,signedAt:new Date().toISOString()},...c.report.participantIds.map(id=>{let u=state.admin.users.find(u=>u.id===id);return {id:u.id,name:u.name,email:u.email,signedAt:null};})];
 log(c,'Người giám sát ký (mô phỏng) và gửi thành viên ký STC-FR-04-05 phiên bản '+c.reportVersion);
 for(const u of c.reportSigners.filter(u=>!u.signedAt))flowNotice(c,u.email,'Yêu cầu ký STC-FR-04-05',`Kính gửi ${u.name}, vui lòng xem CAR và xác nhận ký phiên bản ${c.reportVersion}. Sau khi đủ chữ ký, HR chọn người khảo hạch. Mở hồ sơ để xem phiên bản được giao.`,'memberSign');
}
function signReportDemo(id,signerId){
 const c=state.cars.find(c=>c.id===id);if(c?.reportFlow!=='signing'&&!(c?.status===2&&c.reportFlow==='hrReview'&&typeof reportActiveSigners==='function'&&reportActiveSigners(c).some(s=>!s.signedAt)))return;const signer=c.reportSigners.find(s=>s.id===signerId);if(!signer)return;const active=typeof reportActiveSigners==='function'?reportActiveSigners(c).find(s=>s.id===signerId):signer;if(active?.signedAt)return;const user=typeof signInboxUser==='function'?signInboxUser():null;if(user&&String(user.id)!==String(signer.id)){toast('ID hiện tại không phải người được yêu cầu ký.');return;}
 signer.signedAt=new Date().toISOString();signer.signedVersion=c.reportVersion;signer.signedById=signer.id;c.signatureEvents=c.signatureEvents||[];c.signatureEvents.push({kind:'report',version:c.reportVersion,signerId:signer.id,actorId:user?.id||signer.id,at:signer.signedAt});log(c,signer.name+' ký STC-FR-04-05 phiên bản '+c.reportVersion+' (mô phỏng)');
 if((typeof reportActiveSigners==='function'?reportActiveSigners(c):c.reportSigners).every(s=>s.signedAt)){
  c.reportFlow='hrReview';
  if(c.hrNotifiedVersion!==c.reportVersion){flowNotice(c,state.admin.mail.hrEmail,'CAR đã đủ chữ ký — HR chọn người khảo hạch',`CAR ${code(c)} đã đủ ${c.reportSigners.length}/${c.reportSigners.length} chữ ký mô phỏng. Vui lòng chọn người khảo hạch và trình TỔNG GIÁM ĐỐC ký duyệt. Phiên bản ${c.reportVersion}.`,'hrReview');c.hrNotifiedVersion=c.reportVersion;}
 }
 persist();render();detail(id);toast('Đã ký và gửi báo cáo CAR thành công. '+(c.reportFlow==='hrReview'?'Đã đủ chữ ký. Chờ HR chọn người khảo hạch.':'Đang chờ những người tham gia còn lại ký.'),'success');
}
function carHrCanSubmit(c){
 return c?.status===2&&c.reportFlow==='hrReview'&&typeof accountState!=='undefined'&&accountState?.profile?.roles?.includes('hr');
}
function openHrSubmission(id){
 const car=state.cars.find(c=>c.id===id);if(!carHrCanSubmit(car))return;
 const inline=document.querySelector('#content #hrRiskForm');
 if(inline){inline.scrollIntoView({block:'center'});inline.querySelector('select')?.focus();return;}
 directRiskBase(id);
}
function hrRiskForm(id){
 const c=state.cars.find(c=>c.id===id);if(c.reportFlow!=='hrReview'||!(typeof reportActiveSigners==='function'?reportActiveSigners(c):c.reportSigners)?.every(s=>s.signedAt)){toast('CAR phải đủ chữ ký trước khi HR chỉ định người khảo hạch.');return;}
 const staff=activeUsers().filter(u=>u.roles.includes('examiner'));
 modal('HR / ĐDLĐ · Chỉ định người khảo hạch',`<form id="hrRiskForm" class="car-hr-handoff"><p><b>${esc(code(c))}</b> · Phiên bản ${esc(c.reportVersion)} · Đã đủ chữ ký</p>${reportRiskSummary(c)}
 <label for="risk_examiner">Người khảo hạch STC-FR-04-07 *</label><select id="risk_examiner" required><option value="">Chọn người khảo hạch</option>${staff.map(u=>`<option value="${esc(u.id)}" ${c.examinerId===u.id?'selected':''}>${esc(u.name)} · ${esc(u.email)}</option>`).join('')}</select>
 ${carHrCanSubmit(c)?`<div class="note"><b>Chữ ký HR / ĐDLĐ</b><div>${esc(accountState.profile.name)} · ${esc(accountState.profile.email)}</div>${accountState.signature?.key?`<img style="display:block;max-width:150px;height:52px;object-fit:contain;background:white" alt="Chữ ký HR sẽ dùng để ký trình" src="/api/account/file?key=${encodeURIComponent(accountState.signature.key)}">`:'<label>Thêm ảnh chữ ký của bạn (PNG/JPEG)<input name="file" type="file" accept="image/png,image/jpeg" required></label>'}</div>`:''}
 <div class="formfoot"><button type="submit" class="primary">Trình TỔNG GIÁM ĐỐC ký duyệt</button></div><output aria-live="polite"></output></form>`);
 const form=$('#hrRiskForm');
 form.onsubmit=async e=>{e.preventDefault();const examiner=staff.find(u=>u.id===form.querySelector('#risk_examiner').value);
  if(!examiner){toast('Chọn người khảo hạch STC-FR-04-07.');return;}
  const shared=typeof carSharedReady!=='undefined'&&carSharedReady;
  const next=shared?carCopy(c):c;
  next.examinerId=examiner.id;next.examinerName=examiner.name;next.examinerEmail=examiner.email;
  const risk=signedInitialRisk(c);if(risk&&!next.hrRisk){next.hrRisk=risk;next.rpn=risk.rpn;}
  next.reportFlow='leadership';next.status=3;log(next,'HR ký và trình TỔNG GIÁM ĐỐC ký duyệt');
  if(!shared){persist();render();detail(id);return;}
  if(carSharedActionBusy)return;
  const button=form.querySelector('[type="submit"]');button.disabled=true;carSharedActionBusy=true;
  try{
   await carSharedFlush();if(carSharedError)throw Error(carSharedError);
   const file=form.querySelector('[type="file"]')?.files[0];
   if(file){const upload=new FormData();upload.append('file',file);await accountRequest('signature',upload);await refreshAccountHeader(true);}
   const result=await carSharedRequest('save',{changes:[{collection:'cars',id:String(id),before:c,after:next}]});
   carSharedApply(result);$('#modal')?.close();render();detail(id);
   toast(result.assessmentMail?.sent?'HR đã ký. Gmail đã xác nhận gửi thư cho Tổng giám đốc.':'HR đã ký và trình TỔNG GIÁM ĐỐC ký duyệt. Xem trạng thái thư trong Email & lịch sử.');
  }catch(error){form.querySelector('output').textContent=error.message;button.disabled=false;}
  finally{carSharedActionBusy=false;carSharedBanner();}
 };
}
const detailBeforeReportFlow=detail;
detail=function(id){
 detailBeforeReportFlow(id);const original=state.cars.find(c=>c.id===id),c=typeof reportSignatureView==='function'&&original?reportSignatureView(original):original;if(!c?.reportFlow)return;
 const actions=$('#modalBody .actions');if(c.status===2){actions?.querySelector(`button[onclick="advance(${id})"]`)?.remove();if(c.reportFlow==='signing')actions?.querySelector(`button[onclick="returnReport(${id})"]`)?.remove();}
 if(!c.evaluate){for(const el of $('#modalBody').querySelectorAll('.kv>div'))if(el.querySelector('small')?.textContent==='Ngày đánh giá hiệu lực')el.remove();}
 if(!c.hrRisk){for(const el of $('#modalBody').querySelectorAll('.kv>div'))if(el.querySelector('small')?.textContent==='RPN ban đầu / Sau đánh giá')el.remove();}
 const block=document.createElement('section');block.className='note flow-signatures';block.innerHTML=`<h3>STC-FR-04-05 · Phiên bản ${c.reportVersion} · ${c.reportSigners.filter(s=>s.signedAt).length}/${c.reportSigners.length} xác nhận ký</h3><p class="hint">Các nút dưới đây mô phỏng từng người, chưa phải chữ ký cá nhân đã xác thực.</p>${c.reportSigners.map(s=>`<p><b>${esc(s.name)}</b> · ${s.signedAt?'Đã ký (mô phỏng)':'Chờ ký'}${!s.signedAt&&c.reportFlow==='signing'?` <button onclick="signReportDemo(${id},'${s.id}')">Mô phỏng ký: ${esc(s.name)}</button>`:''}</p>`).join('')}${c.reportFlow==='signing'?'<p>Chưa gửi HR: đang chờ người tham gia ký.</p>':''}${c.reportFlow==='hrReview'?`<p>Đã đủ chữ ký; chờ HR chọn người khảo hạch.</p><button class="primary" onclick="hrRiskForm(${id})">HR chọn người khảo hạch</button>`:''}${reportRiskSummary(c)}`;
 actions?.before(block);
};
const advanceBeforeReportFlow=advance;
advance=function(id){const c=state.cars.find(c=>c.id===id);if(c?.reportFlow&&c.status===2){if(c.reportFlow==='hrReview')hrRiskForm(id);else toast('Chờ đủ người tham gia ký.');return;}if(c?.reportFlow&&c.status===5){toast('Chuyển sang đánh giá khi kết quả review được duyệt.');return;}advanceBeforeReportFlow(id);};
// Extend administration with the explicit company holiday calendar; do not assume Tet dates.
const adminBeforeCalendar=admin;
admin=function(){adminBeforeCalendar();};
function adminHolidays(){
 const rows=state.admin.holidays||[];$('#adminPanel').innerHTML=`<div class="panel"><div class="panelbody"><p>Chủ nhật tự động nghỉ; thứ Bảy thông thường làm việc. Đã nạp lịch lễ Việt Nam và các đợt nghỉ theo công bố Nhà nước cho năm 2026–2027. HR không cần nhập lại ngày lễ. Danh sách bên dưới chỉ để thêm ngày nghỉ riêng của công ty.</p><p class="note">Tính theo tháng lịch, sau đó dời hạn sang ngày làm việc kế tiếp nếu hạn trùng ngày nghỉ. Lưu lịch mới không đổi hạn của CAR đã gửi ký; CAR đó giữ lịch dùng tại thời điểm gửi.</p>${nationalHolidayTable()}<form id="holidayEditor"><label for="holidayLines">Ngày nghỉ bổ sung (tùy chọn) · mỗi dòng YYYY-MM-DD | Tên ngày nghỉ</label><textarea id="holidayLines" rows="12" placeholder="2027-01-01 | Nghỉ Tết Dương lịch">${esc(rows.map(h=>h.date+' | '+h.name).join('\n'))}</textarea><div class="formfoot"><button class="primary">Lưu lịch nghỉ</button></div></form></div></div>`;
 $('#holidayEditor').onsubmit=e=>{e.preventDefault();const next=[];for(const line of $('#holidayLines').value.split('\n').map(l=>l.trim()).filter(Boolean)){const [date,...rest]=line.split('|').map(x=>x.trim());if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date+'T00:00:00Z'))||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date){toast('Ngày không hợp lệ: '+date);return;}if(next.some(h=>h.date===date)){toast('Trùng ngày nghỉ: '+date);return;}next.push({date,name:rest.join(' | ')||'Ngày nghỉ công ty'});}state.admin.holidays=next.sort((a,b)=>a.date.localeCompare(b.date));adminLog('Cập nhật lịch nghỉ tính hạn CAR');toast('Đã lưu lịch nghỉ.');};
}

const returnBeforeReportFlow=returnReport;
returnReport=function(id){const c=state.cars.find(x=>x.id===id);if(!c?.reportFlow){returnBeforeReportFlow(id);return;}if(c.reportFlow==='signing'){toast('Chờ thành viên ký đủ để HR chọn người khảo hạch.');return;}modal('HR yêu cầu bổ sung · STC-FR-04-05',`<form id="revisionForm"><label for="revisionReason">Nội dung cần bổ sung *</label><textarea id="revisionReason" required></textarea><p class="hint">Báo cáo sửa đổi sẽ tạo phiên bản mới, người giám sát và thành viên cần ký lại. Xác nhận cũ được giữ trong lịch sử.</p><div class="formfoot"><button class="primary">Gửi yêu cầu bổ sung (demo)</button></div></form>`);$('#revisionForm').onsubmit=e=>{e.preventDefault();c.status=1;c.reportFlow='revision';log(c,'HR yêu cầu sửa phiên bản '+c.reportVersion+': '+$('#revisionReason').value);mail(c,'Yêu cầu bổ sung · '+code(c),$('#revisionReason').value);persist();render();detail(id);};};
