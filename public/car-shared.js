// The server is authoritative. Legacy browser packets are retained only for source cutover.
const carSharedCollections=['cars','reviews','rewards','rewardBatches','rewardHistory','mails'];
let carSharedActionBusy=false, carSharedReadId=0, carSharedReading=false, carSharedNext=null, carSharedEpoch=0;
let carSharedReady=false,carSharedInitialized=false,carSharedActor=null,carSharedBase=null,carSharedRevision=0,carSharedError='',carSharedPending=null,carSharedFlushQueued=false,carSharedChanged=false,carSharedDirectory=[];
let carLegacyPacket=null;try{carLegacyPacket=JSON.parse(localStorage.getItem('st-car-demo-v1')||'null');}catch{}
const carCopy=v=>JSON.parse(JSON.stringify(v)),carSame=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null),carKey=(key,row)=>key==='rewardHistory'?String(row.id)+':'+String(row.version||0):String(row.id);
const carSharedMessages={CAR_DEPARTMENT_IN_USE:'Hãy chuyển hồ sơ nhân viên và người dùng sang bộ phận khác trước khi xóa.',CAR_EXAMINER_REQUIRED:'Hãy chọn người khảo hạch đang hoạt động trong danh mục.',CAR_DIRECTOR_REQUIRED:'Cần đúng một tài khoản Tổng giám đốc đang hoạt động với địa chỉ email hợp lệ để nhận CAR.',CAR_NO_SIGNATURE:'Hãy lưu ảnh chữ ký trong tài khoản rồi chọn bổ sung ảnh trên phiếu.',CAR_AUTH:'Cần đăng nhập để xem CAR dùng chung.',CAR_FORBIDDEN:'Tài khoản không có quyền thực hiện thao tác CAR này.',CAR_CONFLICT:'Hồ sơ đã được người khác cập nhật. Bản sửa của bạn được giữ để đối chiếu; tải lại trước khi tiếp tục.',CAR_ALREADY_INITIALIZED:'Dữ liệu CAR dùng chung đã được khởi tạo. Không ghi đè bằng dữ liệu riêng của trình duyệt.',CAR_NOT_PENDING:'Phiếu đã chuyển bước hoặc không còn chờ bạn ký.',CAR_ALREADY_SIGNED:'Phiếu đã được tài khoản này ký.',CAR_UNINITIALIZED:'Chủ hệ thống chưa chuyển dữ liệu CAR gốc từ ChatGPT.',CAR_SIZE:'Dữ liệu CAR vượt giới hạn của một lần lưu. Bản cũ vẫn được giữ.',CAR_SERVER:'Chưa kết nối được dữ liệu CAR dùng chung. Hãy thử lại.',CAR_DELETE_DISABLED:'Hồ sơ được giữ lại trong dữ liệu chung, không xóa bằng thao tác này.'};
async function carSharedRequest(action,body){const r=await fetch('/api/car/'+action,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});const v=await r.json();if(!r.ok)throw Error(carSharedMessages[v.error]||v.error||carSharedMessages.CAR_SERVER);return v;}
function carSharedExtract(){const data={};for(const key of carSharedCollections)data[key]=carCopy(state[key]||[]);data.admin=carCopy(state.admin||{});if(window.carLegacyDirectoryUsers)data.admin.users=carCopy(window.carLegacyDirectoryUsers);data.fullCarPractice=state.fullCarPractice||null;return carCopy(data);}
function carSharedChanges(before,after){const changes=[];for(const key of carSharedCollections){const old=new Map((before[key]||[]).map(x=>[carKey(key,x),x]));for(const row of after[key]||[]){const id=carKey(key,row),prior=old.get(id)||null;if(!carSame(prior,row))changes.push({collection:key,id,before:prior,after:row});}}
 const a={admin:before.admin,fullCarPractice:before.fullCarPractice||null},b={admin:after.admin,fullCarPractice:after.fullCarPractice||null};if(!carSame(a,b))changes.push({collection:'settings',id:'main',before:a,after:b});return changes;}
function carSharedOverlay(data,changes){const next=carCopy(data);for(const change of changes){if(change.collection==='settings'){next.admin=change.after.admin;next.fullCarPractice=change.after.fullCarPractice;continue;}const rows=next[change.collection],i=rows.findIndex(x=>carKey(change.collection,x)===String(change.id));if(i<0)rows.push(change.after);else rows[i]=change.after;}return next;}
function carSharedApply(v,pending=[]){
 carSharedNext=null;carSharedEpoch++;
 if(v.assessmentMail)toast(v.assessmentMail.blocked?'Đã lưu giao việc. Email đang chờ kết nối đúng Gmail của HR.':v.assessmentMail.sent?'Gmail HR đã xác nhận gửi thư.':'Đã lưu giao việc. Xem tình trạng gửi trong lịch sử email HR.');
 carSharedActor=v;carSharedInitialized=v.initialized;carSharedRevision=v.revision;carSharedReady=!!v.initialized;
 if(!v.data)return;
 if(carSharedBase&&!carSame(carSharedBase.admin?.departments,v.data.admin?.departments)){
  if(page!=='admin'||adminTab!=='employees')masterEmployees=null;
  invalidateSharedUsers();
  if(page==='admin'&&adminTab==='users')loadSharedUsersAdmin();
  if(page!=='goals')goalData=null;
 }
 carSharedBase=carCopy(v.data);const data=carSharedOverlay(v.data,pending);for(const key of carSharedCollections)state[key]=data[key]||[];state.last=v.data.last;state.minCarId=v.minCarId||0;state.admin=data.admin;state.fullCarPractice=data.fullCarPractice;
 window.carLegacyDirectoryUsers=carCopy(state.admin.users||[]);projectSharedDirectory(carSharedDirectory);
 carSharedChanged=pending.length>0;refreshSignInbox();
}
function carSharedBanner(){
 const demo=$('.demobar');if(demo)demo.style.display=carWorkspaceRoutes.includes(page)?'none':'';
 let host=$('#carSharedStatus');if(!host){host=document.createElement('div');host.id='carSharedStatus';host.className='note';host.style.cssText='display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:12px 0';const content=$('#content');content?.before(host);}if(!host)return;
 host.toggleAttribute?.('data-floating',carSharedReady);host.hidden=(!carWorkspaceRoutes.includes(page)&&page!=='admin')||(carSharedReady&&!carSharedError&&!carSharedPending&&!carSharedActionBusy&&!carSharedChanged);host.style.display=host.hidden?'none':'flex';if(host.hidden)return;
 const text=carSharedError||(!carSharedActor?'Đang kết nối dữ liệu CAR dùng chung…':!carSharedInitialized?'CAR dùng chung chưa khởi tạo. Chỉ lấy dữ liệu đang mở trong ChatGPT làm gốc.':(carSharedPending||carSharedActionBusy)?'Đang lưu CAR lên dữ liệu chung…':carSharedChanged?'CAR có thay đổi chưa được máy chủ xác nhận.':'CAR dùng chung · Dữ liệu lấy từ máy chủ');
 host.replaceChildren();const label=document.createElement('span');label.textContent=text;host.append(label);
 if(carSharedError){const refresh=document.createElement('button');refresh.type='button';refresh.textContent='Tải lại CAR';refresh.onclick=()=>carSharedReload(true);host.append(refresh);}if(carSharedError&&carSharedChanged){const download=document.createElement('button');download.type='button';download.textContent='Tải bản sửa chưa lưu';download.onclick=()=>{const blob=new Blob([localStorage.getItem('st-car-shared-unsaved:'+carSharedActor?.actor?.id)||'{}'],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='CAR-ban-sua-chua-luu.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};host.append(download);}
 if(!carSharedInitialized&&carSharedActor?.canInitialize){const init=document.createElement('button');init.type='button';init.className='primary';init.textContent='Chuyển dữ liệu gốc từ ChatGPT';init.onclick=carSharedInitialize;host.append(init);}
}
function carSharedRecovery(){try{localStorage.setItem('st-car-shared-unsaved:'+carSharedActor?.actor?.id,JSON.stringify({at:new Date().toISOString(),revision:carSharedRevision,changes:carSharedBase?carSharedChanges(carSharedBase,carSharedExtract()):[]}));}catch{}}
function carSharedPersist(){
 if(!carSharedReady)return;
 if(!carSharedChanged && !carSharedPending && !carSharedChanges(carSharedBase,carSharedExtract()).length)return;
 carSharedChanged=true;carSharedRecovery();carSharedBanner();if(carSharedFlushQueued||carSharedError)return;carSharedFlushQueued=true;queueMicrotask(()=>{carSharedFlushQueued=false;carSharedFlush();});
}
async function carSharedFlush(){
 if(carSharedPending||!carSharedReady||carSharedError)return carSharedPending;
 const submitted=carSharedExtract(),changes=carSharedChanges(carSharedBase,submitted);if(!changes.length){carSharedChanged=false;carSharedBanner();return;}
 carSharedPending=(async()=>{try{const v=await carSharedRequest('save',{changes}),later=carSharedChanges(submitted,carSharedExtract());carSharedApply(v,later);if(!later.length){try{localStorage.removeItem('st-car-shared-unsaved:'+carSharedActor.actor.id);}catch{}}}catch(error){carSharedError=error.message;carSharedRecovery();toast(error.message);}})().finally(()=>{carSharedPending=null;carSharedBanner();if(carSharedChanged&&!carSharedError)queueMicrotask(carSharedFlush);});carSharedBanner();return carSharedPending;
}
// Adopt a background result at navigation, before the next screen binds its row actions.
function carSharedUseLatest(){
 if(carSharedNext && !carSharedChanged && !carSharedPending && !carSharedActionBusy)carSharedApply(carSharedNext);
}
function carSharedAccessChanged(v){
 if(!carSharedActor || !carSame(v.actor,carSharedActor.actor) || v.manager!==carSharedActor.manager ||
    v.canReleaseAssessment!==carSharedActor.canReleaseAssessment || v.initialized!==carSharedInitialized)return true;
 if(v.manager || !v.data || !carSharedBase)return false;
 return carSharedCollections.some(key=>{
   const allowed=new Set((v.data[key]||[]).map(row=>carKey(key,row)));
   return (carSharedBase[key]||[]).some(row=>!allowed.has(carKey(key,row)));
 });
}
async function carSharedReload(manual=false){
 if(carSharedPending || carSharedReading && !manual || carSharedActionBusy)return;
 if(carSharedReady && !manual && ($('#fullReportForm') || $('#modal')?.open || carSharedChanged))return;
 if(manual && (carSharedChanged||reportDraft?.changed) && !confirm('Bản sửa chưa lưu được sẽ được giữ trong bản dự phòng trên trình duyệt. Tải lại phiên bản hiện tại từ máy chủ để tiếp tục?'))return;
 const epoch=carSharedEpoch,readId=++carSharedReadId;carSharedReading=true;
 try{
   const v=await carSharedRequest('bootstrap');
   if(!carSharedDirectory.length)try{carSharedDirectory=(await accountRequest('directory')).users;}catch{}
   if(readId!==carSharedReadId || epoch!==carSharedEpoch || !manual && (carSharedChanged || carSharedPending || carSharedActionBusy))return;
   const wasReady=carSharedReady,accessChanged=carSharedAccessChanged(v);
   carSharedError='';
   if(wasReady && !manual && !accessChanged){
     if(v.revision===carSharedRevision){carSharedNext=null;return;}
     carSharedNext=v;
     if(!carWorkspaceRoutes.includes(page) && !$('#modal')?.open)carSharedUseLatest();
     return;
   }
   carSharedApply(v);
   if(!wasReady && carSharedReady && workMailTarget() && workMailTarget().type!=='review-demo'){
    await refreshAccountHeader();
    followEmailHash();return;
   }
   if(!carSharedReady&&typeof workMailTarget==='function'&&workMailTarget()&&workMailTarget().type!=='review-demo'){
    modal('Hồ sơ từ email','<p>Dữ liệu CAR dùng chung chưa sẵn sàng. / 共用案件資料尚未就緒。</p>');
    window.finishMailOpening?.();return;
   }
   if(accessChanged && wasReady && !manual){$('#modal')?.close?.();if($('#fullReportForm'))reportDraft=null;}
   if(carWorkspaceRoutes.includes(page) && page!=='rules' && (accessChanged || !$('#fullReportForm')&&!$('#modal')?.open))render();
 }catch(error){if(readId===carSharedReadId && epoch===carSharedEpoch){
  carSharedError=error.message;
  const target=workMailTarget();
  if(target&&target.type!=='review-demo'&&!carSharedReady){
   const returnTo=new URL(emailTaskUrl(target)).search;
   const login=error.message===carSharedMessages.CAR_AUTH?'<p><a href="/signin-with-chatgpt?return_to='+encodeURIComponent('/'+returnTo)+'">Đăng nhập để mở phiếu / 登入開啟評估表</a></p>':'';
   modal('Hồ sơ từ email / 郵件案件 · '+esc(target.id),'<p>'+esc(error.message)+'</p>'+login);window.finishMailOpening?.();
  }
 }}
 finally{if(readId===carSharedReadId){carSharedReading=false;carSharedBanner();}}
}
function carSharedInitialize(){
 if(!carLegacyPacket?.cars?.length){toast('Cửa sổ này không có dữ liệu CAR gốc. Hãy thực hiện trong khung web CAR của ChatGPT.');return;}
 modal('Chuyển dữ liệu CAR gốc từ ChatGPT',`<p>Sẽ lưu ${carLegacyPacket.cars.length} CAR cùng các báo cáo, review, lịch sử và phân công đang có trên cửa sổ này vào dữ liệu chung. Dữ liệu riêng của Chrome không được tự động nhập đè.</p><p>Bản dữ liệu gốc được giữ trên trình duyệt và trong nhật ký chuyển đổi của máy chủ. Chữ ký và email CAR vẫn là mô phỏng.</p><label><input type="checkbox" id="carConfirmChatGPT"> Tôi đang mở khung CAR trong ChatGPT và đây là dữ liệu gốc đã chọn.</label><div class="formfoot"><button type="button" id="carInitializeCancel">Hủy</button><button type="button" class="primary" id="carInitializeNow">Chuyển sang dữ liệu chung</button></div>`);
 $('#carInitializeCancel').onclick=()=>$('#modal').close();$('#carInitializeNow').onclick=async()=>{if(!$('#carConfirmChatGPT').checked){toast('Xác nhận đúng cửa sổ dữ liệu gốc trong ChatGPT.');return;}const button=$('#carInitializeNow');button.disabled=true;
 try{const v=await carSharedRequest('initialize',{source:'chatgpt',confirmSource:true,data:carLegacyPacket});carSharedError='';carSharedApply(v);const files=await carSharedMigrateFiles(carLegacyPacket);$('#modal').close();go('cars');toast('Đã chuyển dữ liệu CAR gốc sang dữ liệu dùng chung.'+(files.missing?' Có '+files.missing+' tệp cũ chưa tìm thấy trong cửa sổ nguồn.':''));}catch(error){toast(error.message);carSharedError=error.message;}finally{button.disabled=false;carSharedBanner();}};
}
async function carSharedReportAction(id,action,reason=''){
 if(carSharedActionBusy)return;
 if(!carSharedReady||carSharedError){toast(carSharedError||'Chưa tải dữ liệu CAR dùng chung.');return;}
 await carSharedFlush();if(carSharedError)return;const c=state.cars.find(c=>String(c.id)===String(id));if(!c)return;
 carSharedActionBusy=true;carSharedBanner();try{const v=await carSharedRequest('report-action',{id,version:c.reportVersion,action,reason});carSharedApply(v);$('#modal')?.close();render();if(state.cars.some(c=>String(c.id)===String(id)))editReport(id);else go('cars');toast(action==='sign'?'Đã ghi nhận chữ ký mô phỏng trên dữ liệu chung.':'Đã trả hồ sơ trên dữ liệu chung.');}catch(error){toast(error.message);await carSharedReload();}finally{carSharedActionBusy=false;carSharedBanner();}
}
// Signing uses the authenticated account and current server version, including for managers.
signReportDemo=function(id){return carSharedReportAction(id,'sign');};
const carReturnBeforeShared=openCarReturn;
openCarReturn=function(kind,id,actorKey){carReturnBeforeShared(kind,id,actorKey);if(kind!=='report')return;const form=$('#carReturnForm');if(form)form.onsubmit=event=>{event.preventDefault();carSharedReportAction(id,'return',$('#carReturnReason').value);};};
const carVisibilityBeforeShared=carVisibleToAccount;
carVisibleToAccount=function(c){return carSharedReady&&!!c&&state.cars.some(row=>String(row.id)===String(c.id));};
// Rendering a shared workspace must not generate a different demo dataset in each browser.
ensureAssessmentSample=()=>{};ensureCarReturnExample=()=>false;ensureRewardWorkflowDemos=()=>{};ensureMultiCarReviewDemo=()=>{};loadCar177Sample=()=>false;completeCar177Report=()=>{};initializeSubmissionRules=()=>{};checkSubmissionReminders=()=>{};checkMonitoringReminders=()=>{};recordMailHistoryMetadata=()=>{};migrateRewardBoardPolicy=()=>{};
const renderBeforeSharedCar=render;
render=function(){const result=renderBeforeSharedCar();if(!carSharedReady&&carWorkspaceRoutes.includes(page)&&page!=='rules')$('#content').innerHTML=head('CAR dùng chung','Dữ liệu CAR cũ vẫn được giữ. Chưa hiển thị danh sách chung khi chưa chuyển dữ liệu gốc từ ChatGPT.');carSharedBanner();return result;};
// Gate local editing while waiting for the explicit source cutover.
for(const key of carSharedCollections)state[key]=[];state.last=0;
const nativeCarEdit=editReport;
editReport=function(id,version){
 if(!reportDraft?.changed)carSharedUseLatest();
 if(!carSharedReady||carSharedError){toast(carSharedError||'Chưa kết nối dữ liệu CAR dùng chung.');return;}
 const car=state.cars.find(c=>c.id===id),directorView=car&&(car.status===3||car.approvalSignature||version!==undefined);
 const previous=directReadOnly;
 if(directorView&&car.status===3)directReadOnly=true;
 try{
  const result=nativeCarEdit(id),form=$('#fullReportForm');
  if(form&&car&&reportDraft?.id===id){
   mountCarReportSignatures(car,form,false,version??(car.reportVersion||0));
  }
  return result;
 }finally{directReadOnly=previous;}
};
const nativeCarNew=newCar;newCar=function(){if(!carSharedReady||carSharedError||!carSharedActor?.manager){toast(carSharedError||'Chỉ tài khoản quản lý được phát hành CAR trên dữ liệu chung.');return;}return nativeCarNew();};
// Stop presentation of browser-local record counts and notifications during startup.
if(carWorkspaceRoutes.includes(page))render();refreshSignInbox();carSharedReload();
window.addEventListener('focus',()=>carSharedReload());document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')carSharedReload();});setInterval(()=>{if(document.visibilityState==='visible'&&!carSharedChanged&&!$('#fullReportForm')&&!$('#modal')?.open)carSharedReload();},15000);
rulePages.push({id:'sharedCarWorkspace',title:'Dữ liệu CAR dùng chung giữa ChatGPT và Chrome',summary:'Một nguồn dữ liệu CAR trên máy chủ, phân quyền theo tài khoản và kiểm tra xung đột khi lưu.',body:()=>ruleTable(['Nội dung','Cách hoạt động'],[
 ['Dữ liệu gốc','Chủ hệ thống chọn dữ liệu CAR đang mở trong ChatGPT làm gốc. Mở CAR tại chính cửa sổ ChatGPT, nhấn Chuyển dữ liệu gốc từ ChatGPT, kiểm tra số hồ sơ và xác nhận chuyển. Chỉ khởi tạo một lần khi dữ liệu chung còn trống. Không nhập đè dữ liệu riêng của Chrome. Bản gốc vẫn được giữ.'],
 ['Mở và lưu','ChatGPT và Chrome đều tải cùng CAR, báo cáo, người tham gia, review và lịch sử từ máy chủ. Trạng thái Đang lưu chưa phải lưu thành công. Nếu mất kết nối hoặc có xung đột, bản sửa được giữ trong bản dự phòng trên trình duyệt; không tự ghi đè phiên bản người khác vừa lưu. Bấm Tải lại CAR để tiếp tục với bản hiện hành.'],
 ['CAR mẫu và tài khoản / 範例與帳號','CAR 177 là hồ sơ mẫu được giữ lại sau khi dọn dữ liệu. CAR thật hiển thị theo quyền ở mọi số. Danh sách phân công dùng người trong danh mục chung. / 清理範例資料後保留第 177 號案件。正式案件依權限顯示，工作指派使用正式使用者名冊。'],
 ['Quyền và ký','Máy chủ kiểm tra tài khoản: chủ hệ thống, Quản trị, HR và TỔNG GIÁM ĐỐC xem toàn bộ; người khác chỉ nhận hồ sơ có quyền. Người tham gia ký hoặc trả đúng báo cáo và phiên bản đang chờ mình. Công việc và chữ ký dùng tài khoản thực đang đăng nhập.'],
 ['Phiếu ký thử','Phiếu mẫu đã tạo được mở từ Danh sách CAR như hồ sơ thông thường. Nút tạo / mở phiếu ký thử không còn hiển thị trên trang. Người tham gia nhấn Ký phiếu CAR ngay tại dòng được giao.'],
 ['Cập nhật','Danh sách tự kiểm tra dữ liệu mới mỗi 15 giây khi đang mở và khi quay lại cửa sổ. Khi đang đọc, dữ liệu mới được tải ngầm. Danh sách đang xem giữ nguyên vị trí cuộn, trang và bộ lọc. Mở lại mục hoặc mở phiếu CAR để dùng dữ liệu mới nhất đã tải. Khi quyền truy cập thay đổi, hệ thống cập nhật phạm vi được xem. Đang nhập phiếu thì không tự thay nội dung form; trước khi lưu máy chủ kiểm tra phiên bản. Chỉ hiện nút Tải lại CAR khi có lỗi kết nối hoặc xung đột cần xử lý. Khi hoạt động bình thường không hiển thị dải thông tin dữ liệu chung hoặc nút thử nghiệm. Thời gian lịch sử lưu theo thời điểm máy chủ, hiển thị giờ Việt Nam.'],
 ['Giới hạn','Nhắc hạn CAR tự động từ trình duyệt đã dừng để tránh tạo trùng thông báo; chưa kích hoạt lịch nhắc CAR trên máy chủ. Mở Phiếu CAR để xem người ký, ngày giờ và ảnh chữ ký đã lưu tại thời điểm ký. Nếu trước đây chưa có ảnh, chính người ký có thể bổ sung ảnh từ tài khoản; hệ thống ghi riêng thời điểm bổ sung. Thư mời ký phiếu CAR được chuyển vào hàng chờ Gmail HR khi gửi hồ sơ cho người tham gia có email đang hoạt động. Phiếu thực hành và tài khoản minh họa chỉ nhận thông báo trên web. Các nghiệp vụ Mục tiêu và Đánh giá nhân viên giữ dữ liệu và lịch vận hành riêng.']
 ])});

async function carSharedUploadFiles(files,purpose,carId,legacyId=''){
 const results=[];for(const file of files){const form=new FormData();form.set('carId',String(carId));form.set('purpose',purpose);form.set('file',file,file.name||'bang-chung');if(legacyId)form.set('legacyId',legacyId);const response=await fetch('/api/car/upload',{method:'POST',credentials:'same-origin',body:form}),value=await response.json();if(!response.ok)throw Error(carSharedMessages[value.error]||'Chưa tải được tệp bằng chứng lên dữ liệu chung.');results.push(value);}return results;
}
async function carSharedMigrateFiles(packet){
 const refs=new Map(),walk=(value,carId)=>{if(!value||typeof value!=='object')return;if(value.kind==='local-file'&&value.id)refs.set(value.id,{...value,carId});for(const child of Object.values(value))if(child&&typeof child==='object')walk(child,carId);};for(const c of packet.cars||[])walk(c,c.id);
 const result={uploaded:0,missing:0};if(!refs.size)return result;let db;try{db=await evidenceDatabase();for(const e of refs.values()){const record=await new Promise((resolve,reject)=>{const request=db.transaction('files').objectStore('files').get(e.id);request.onsuccess=()=>resolve(request.result);request.onerror=reject;});if(!record?.file){result.missing++;continue;}await carSharedUploadFiles([record.file],e.purpose||'assessment',e.carId,e.id);result.uploaded++;}}catch{result.missing=refs.size-result.uploaded;}finally{db?.close();}if(result.missing)localStorage.setItem('st-car-shared-missing-files',JSON.stringify({at:new Date().toISOString(),...result}));return result;
}

async function carSharedSample(){if(!carSharedReady||carSharedError)return;await carSharedFlush();if(carSharedError)return;try{const v=await carSharedRequest('sample',{});carSharedApply(v);go('cars');const input=$('#search');if(input){input.value=String(v.sampleId);input.dispatchEvent(new Event('input',{bubbles:true}));}toast('Đã mở dòng phiếu CAR ký thử. Nhấn Ký phiếu CAR để xem toàn bộ phiếu.');}catch(error){toast(error.message);}carSharedBanner();}
