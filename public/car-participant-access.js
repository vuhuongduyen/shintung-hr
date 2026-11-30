// CAR report visibility follows the signed-in account, never the demo ID selector.
// CAR records/signatures remain browser-local simulations; this is UI scoping, not server ACL.
function carAccountEmail(profile){return String(profile?.email||'').trim().toLowerCase();}
function carReportPersonMatches(person,profile,data){
 const email=carAccountEmail(profile);if(!email||!person)return false;
 if(person.email)return carAccountEmail(person)===email;
 const user=(data.admin?.users||[]).find(u=>u.active&&String(u.id)===String(person.id));
 return !!user&&carAccountEmail(user)===email;
}
function carAccountFullView(profile){return !!carAccountEmail(profile)&&([profile?.isOwner,profile?.isAdmin,profile?.isHr,profile?.isCeo].some(value=>value===true)||(Array.isArray(profile?.roles)&&profile.roles.some(role=>['admin','hr','director'].includes(role))));}
function carReportOwner(c,profile){return !!carAccountEmail(profile)&&carAccountEmail({email:c?.email})===carAccountEmail(profile);}
function carReportVisible(c,profile,data){
 if(!c||!carAccountEmail(profile))return false;
 if(carAccountFullView(profile)||carReportOwner(c,profile))return true;
 // Drafts are private to the supervisor until sent. Historical signers do not grant access.
 if(Number(c.status)<=1)return false;
 const ids=c.report?.participantIds;
 return (c.reportSigners||[]).some(s=>!s.supervisor&&(!Array.isArray(ids)||ids.map(String).includes(String(s.id)))&&carReportPersonMatches(s,profile,data));
}
function carReportAccountTask(c,profile,data){
 if(!carReportVisible(c,profile,data))return null;
 const users=(data.admin?.users||[]).filter(u=>u.active&&carAccountEmail(u)===carAccountEmail(profile));
 if(users.length!==1)return null;
 return signInboxTasks(data,users[0].id).find(t=>String(t.id)===String(c.id)&&['report-member','report-hr','report-director'].includes(t.kind))||null;
}
function carVisibleToAccount(c){return carReportVisible(c,accountState?.profile,state);}
function carRowReportAction(c){
 const task=carReportAccountTask(c,accountState?.profile,state);
 return `<button type="button" class="car-compact-report ${task?'primary':''}" onclick="openCarReportFromRow(${c.id})">${task?.kind==='report-hr'?'HR chọn người khảo hạch':task?'Ký phiếu CAR':'Phiếu CAR'}</button>`;
}
function carReportAccessDenied(){toast(accountState?.profile?'Bạn không được phân công tham gia CAR này.':'Chưa tải được tài khoản. Hãy làm mới để kiểm tra quyền xem CAR.');}
function openCarReportFromRow(id){
 const c=state.cars.find(c=>String(c.id)===String(id));if(!carVisibleToAccount(c)){carReportAccessDenied();return;}
 const task=carReportAccountTask(c,accountState?.profile,state);
 if(task){signInboxSetUser(task.personId);openSignInboxTask(task.key);}else editReport(c.id);
 const back=$('#content button[onclick="leaveReport()"]');if(back){back.textContent='Về Danh sách CAR';back.onclick=()=>{reportDraft=null;go('cars');};}
}
function carAccountExportData(){return {cars:state.cars.filter(carVisibleToAccount)};}
const carsBeforeCarAccount=cars;
cars=function(){carsBeforeCarAccount();const description=$('#content .pagehead p');if(description)description.textContent=accountState?.profile?carAccountFullView(accountState.profile)?'Bạn có quyền quản lý: hiển thị toàn bộ CAR. Nút ký chỉ dành cho người được phân công.':'Chỉ hiển thị CAR bạn giám sát hoặc được phân công tham gia. Nhấn Ký phiếu CAR khi đến lượt ký.':'Đang kiểm tra tài khoản. Chưa hiển thị CAR khi chưa xác định được quyền xem.';};
const tableBeforeCarAccount=table;
table=function(rows){return tableBeforeCarAccount(rows.filter(carVisibleToAccount));};
const detailBeforeCarAccount=detail;
detail=function(id){const c=state.cars.find(c=>String(c.id)===String(id));if(!carVisibleToAccount(c)){carReportAccessDenied();return;}return detailBeforeCarAccount(id);};
const editReportBeforeCarAccount=editReport;
editReport=function(id){
 const c=state.cars.find(c=>String(c.id)===String(id));if(!carVisibleToAccount(c)){carReportAccessDenied();return;}
 const task=carReportAccountTask(c,accountState?.profile,state);
 if(task)signInboxSetUser(task.personId);
 const previousReadOnly=directReadOnly;
 // A participant may read the sent report, but cannot edit the supervisor's draft.
 if(!carReportOwner(c,accountState?.profile)&&!task)directReadOnly=true;
 try{return editReportBeforeCarAccount(id);}finally{directReadOnly=previousReadOnly;}
};
const signReportBeforeCarAccount=signReportDemo;
signReportDemo=function(id,signerId){
 const c=state.cars.find(c=>String(c.id)===String(id)),task=carReportAccountTask(c,accountState?.profile,state);
 if(!task||String(task.signerId)!==String(signerId)){carReportAccessDenied();return;}
 signInboxSetUser(task.personId);return signReportBeforeCarAccount(id,signerId);
};
const emailBeforeCarAccount=openEmailTask;
function openAssessmentMail(t){
 if(!carSharedReady)return;
 go('assigned');
 // This list was filtered by the server and includes the assigned examiner.
 const car=state.cars.find(c=>String(c.id)===String(t.id));
 if(!car){modal('STC-FR-04-07','<p>Không tìm thấy CAR '+esc(t.id)+' trong các hồ sơ tài khoản này được xem. / 此帳號無法查看該案件。</p>');return;}
 if(t.step==='assessment'&&car.id===183&&/giả lập/i.test(car.title)&&typeof showAssessmentExampleMenu==='function'){
  showAssessmentExampleMenu();return;
 }
 const expected=t.step==='assessment-summary'?'signed':t.step.split('-')[1];
 const stage=assessmentWorkStage(car);
 if((expected&&expected!==stage)||(t.version&&Number(t.version)!==Number(car.assessment?.version||1))){
  modal('STC-FR-04-07 · '+esc(code(car)), '<p>Phiếu hiện ở bước <b>'+esc(assessmentStageLabel(car))+'</b>.</p><p>Thư này thuộc bước hoặc phiên bản khác. / 此通知的階段或版本與目前案件不同。</p>'+assessmentEvidenceMarkup(car));
  appendAssessmentCar($('#modalBody .modalbody'),car);return;
 }
 openCarWorkspaceAssessment(car.id,false);
}
openEmailTask=function(t){
 if(t.type==='car'&&/^assessment(?:-(?:summary|supervisor|examiner|director))?$/.test(t.step))return openAssessmentMail(t);
 if(t.type==='car'&&t.step==='director'){if(typeof openDirectorCar==='function')return openDirectorCar(t.id,t.version);return;}
 if(t.type==='car'){
 const c=state.cars.find(c=>String(c.id)===String(t.id));if(!carVisibleToAccount(c)){carReportAccessDenied();return;}
 const task=carReportAccountTask(c,accountState?.profile,state);if(task)signInboxSetUser(task.personId);
 }return emailBeforeCarAccount(t);};
// Re-render once account/directory identity is available, without flashing the full list.
let carAccountScopeKey='',carAccountRefreshQueued=false;
function refreshCarAccountScope(){
 const key=carAccountEmail(accountState?.profile)+'|'+String(carAccountFullView(accountState?.profile))+'|'+String(!!window.sharedDirectoryReady);
 if(key===carAccountScopeKey)return;carAccountScopeKey=key;
 if(!['cars','assigned'].includes(page)||$('#fullReportForm')||carAccountRefreshQueued)return;
 carAccountRefreshQueued=true;queueMicrotask(()=>{carAccountRefreshQueued=false;if(['cars','assigned'].includes(page)&&!$('#fullReportForm'))render();});
}
const accountHeaderBeforeCarScope=renderAccountHeader;
renderAccountHeader=function(){const result=accountHeaderBeforeCarScope();refreshCarAccountScope();return result;};
refreshSharedDirectory().then(refreshCarAccountScope);
rulePages.push({id:'carParticipantRowSigning',title:'Người tham gia mở và ký phiếu CAR',summary:'Quyền quản lý xem toàn bộ CAR; người tham gia chỉ xem hồ sơ được phân công và ký tại dòng CAR.',body:()=>ruleTable(['Nội dung','Cách hoạt động'],[
 ['Hồ sơ được xem','Chủ hệ thống, Quản trị, HR và TỔNG GIÁM ĐỐC được xem toàn bộ CAR theo quyền tài khoản do máy chủ xác nhận. Người dùng thông thường chỉ thấy CAR mình giám sát hoặc được phân công tham gia trên phiên bản hiện tại; không thấy bản nháp chưa gửi của người khác. Quyền xem toàn bộ không cho phép ký thay người tham gia. ID mô phỏng không cấp quyền quản lý.'],
 ['Mở và ký','Vào CAR → Danh sách CAR. Khi còn chờ bạn ký, nhấn Ký phiếu CAR tại dòng hồ sơ để mở toàn bộ báo cáo STC-FR-04-05 do người giám sát lập. Đọc nội dung rồi ký hoặc trả hồ sơ. Nút dùng cùng luồng xử lý với liên kết mail và chuông báo. Đây là chữ ký người tham gia CAR, tách với đánh giá kết quả STC-FR-04-07.'],
 ['Sau khi ký / gửi lại','Đã ký hoặc chưa đến lượt thì hiển thị Phiếu CAR để xem. Nếu hồ sơ được bổ sung và gửi lại phiên bản mới, người được yêu cầu ký lại sẽ thấy Ký phiếu CAR. Hệ thống kiểm tra lại người ký và bước hiện tại trước khi ký.'],
 ['Không thấy hồ sơ','Làm mới trang để tải tài khoản và danh mục người dùng; nhờ người giám sát kiểm tra đúng email và phân công, đã ký gửi người tham gia chưa. Không có tài khoản hợp lệ thì không hiển thị hồ sơ.'],
 ['Trạng thái vận hành','CAR đọc và lưu trên máy chủ sau khi chủ hệ thống chuyển dữ liệu gốc từ ChatGPT. Máy chủ kiểm tra quyền và phiên bản trước khi ghi nhận ký hoặc trả báo cáo CAR. Chữ ký và email vẫn mô phỏng; chưa kích hoạt gửi mail thật.']
 ])});
if(['cars','assigned'].includes(page)&&!$('#fullReportForm'))render();
