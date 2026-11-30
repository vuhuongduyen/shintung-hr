// One account and signature profile per authenticated Site user, shared by every menu.
let accountState=null,accountTasks=[],accountLoadError='',accountHrError='',accountPending=null,accountUpdated=0;
async function accountRequest(path,body){const r=await fetch('/api/account/'+path,{method:body?'POST':'GET',body,credentials:'same-origin',cache:'no-store'}),v=await r.json();if(!r.ok)throw Error(v.error||'Không tải được tài khoản.');return v;}
function accountNoticeKey(source,t){return JSON.stringify([source,t.key||[t.caseId,t.assignmentId,t.kind].join(':'),t.label,t.due||'']);}
function accountNoticeVisible(source,t){return !(accountState?.notificationDismissed||[]).includes(accountNoticeKey(source,t));}
function accountCarTasks(){
 const profile=accountState?.profile;if(!profile)return [];
 const people=(state.admin?.users||[]).filter(u=>u.active&&String(u.email||'').toLowerCase()===profile.email.toLowerCase());
 const other=people.length===1?signInboxTasks(state,people[0].id).filter(t=>t.kind!=='report-director'):[];
 return [...(accountState.directorTasks||[]),...other];
}
function renderAccountHeader(){
 const header=$('main>header');if(!header)return;let host=$('#commonAccountHeader');if(!host){host=document.createElement('div');host.id='commonAccountHeader';header.append(host);}document.body.classList.add('shared-account-header');
 const profile=accountState?.profile,car=accountCarTasks().filter(t=>accountNoticeVisible('car',t)),hr=accountTasks.filter(t=>accountNoticeVisible('hr',t)),count=hr.length+car.length,opened=host.querySelector('#commonNotifications')?.hidden===false;
 const markup=`<button type="button" id="commonBell" class="common-bell" aria-label="Thông báo công việc" title="Thông báo công việc" aria-expanded="false" aria-controls="commonNotifications"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0v6l2 3H4l2-3V9m4 12h4" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>${count?`<span class="common-bell-count">${count}</span>`:''}</button><button type="button" id="commonProfile" title="Thông tin tài khoản và chữ ký"><span class="common-avatar">${esc((profile?.name||'TK').slice(0,2).toUpperCase())}</span><span>${esc(profile?.name||'Tài khoản & chữ ký')}</span><span aria-hidden="true">⌄</span></button><section id="commonNotifications" hidden aria-label="Thông báo theo tài khoản đăng nhập"><div class="common-notice-head"><b>Công việc cần xử lý</b>${count?'<button type="button" id="commonClearNotices">Xóa thông báo hiện có</button>':''}</div>${profile?`<p class="common-notice-account">${esc(profile.email)}</p>`:''}${accountLoadError?`<p class="common-notice-error">${esc(accountLoadError)}</p>`:''}${accountHrError?`<p class="common-notice-error">${esc(accountHrError)}</p>`:''}<b class="common-notice-section">Đánh giá nhân viên · ${hr.length}</b>${hr.map((t,i)=>`<button type="button" class="common-task" data-account-hr-task="${i}"><b>${esc(t.employeeId)} · ${esc(t.name)}</b><span>${esc(t.label)}</span><small>Hạn: ${hrDay(t.due)}${t.testMode?' · Hồ sơ thử':''}</small></button>`).join('')||'<p>Không có hồ sơ đánh giá đang chờ tài khoản này.</p>'}${car.length?`<b class="common-notice-section">CAR · Công việc theo tài khoản</b>${car.map((t,i)=>`<button type="button" class="common-task" data-account-car-task="${i}"><b>${esc(t.number||signInboxCode(t))}</b><span>${esc(t.label)}</span></button>`).join('')}`:''}<button type="button" class="common-view-list" id="commonEvaluationList">Mở Danh sách đánh giá</button></section>`;
 const signature=JSON.stringify([markup,car.map(t=>t.key),accountTasks.map(t=>[t.caseId,t.assignmentId,t.kind])]);
 if(host._viewSignature===signature)return;
 host._viewSignature=signature;host.innerHTML=markup;
 if(opened){$('#commonNotifications').hidden=false;$('#commonBell').setAttribute('aria-expanded','true');}
 const clear=$('#commonClearNotices');if(clear)clear.onclick=async()=>{clear.disabled=true;const actorId=accountState?.profile.id,keys=[...hr.map(t=>accountNoticeKey('hr',t)),...car.map(t=>accountNoticeKey('car',t))];try{const result=await accountRequest('dismiss-notifications',JSON.stringify({keys}));if(accountState?.profile.id!==actorId)return;accountState.notificationDismissed=result.keys;renderAccountHeader();toast('Đã xóa các thông báo hiện có. Hồ sơ và công việc vẫn được giữ.','success');}catch(error){toast(error.message);clear.disabled=false;}};
 $('#commonBell').onclick=()=>{const box=$('#commonNotifications');box.hidden=!box.hidden;$('#commonBell').setAttribute('aria-expanded',String(!box.hidden));if(!box.hidden)refreshAccountHeader(true);};$('#commonProfile').onclick=openSharedAccount;$('#commonEvaluationList').onclick=()=>{closeAccountNotifications();openEmployeeEvaluation('cases');};
 host.querySelectorAll('[data-account-hr-task]').forEach(b=>b.onclick=()=>{const task=hr[Number(b.dataset.accountHrTask)];closeAccountNotifications();if(task)hrOpenTask(task);});
 host.querySelectorAll('[data-account-car-task]').forEach(b=>b.onclick=()=>{const task=car[Number(b.dataset.accountCarTask)];closeAccountNotifications();if(task?.kind==='report-director')openDirectorCar(task.id,task.version);else if(task){signInboxSetUser(task.personId);openSignInboxTask(task.key);}});
}
function closeAccountNotifications(){const box=$('#commonNotifications');if(box)box.hidden=true;$('#commonBell')?.setAttribute('aria-expanded','false');}
async function refreshAccountHeader(force=false){
 if(accountPending)return accountPending;if(!force&&Date.now()-accountUpdated<20000){renderAccountHeader();return;}
 accountPending=(async()=>{const results=await Promise.allSettled([accountRequest('profile'),hrApi('notifications')]);
 if(results[0].status==='fulfilled'){accountState=results[0].value;window.hrObserveAccount?.(accountState.profile.id);accountLoadError='';if(hrData&&hrSession?.user.id===accountState.profile.id)hrData.signature=accountState.signature;}else{accountState=null;accountTasks=[];accountLoadError='Chưa tải được thông tin tài khoản. Hệ thống sẽ tự thử lại.';}
 if(results[1].status==='fulfilled'&&results[1].value.user.id===accountState?.profile?.id){accountTasks=results[1].value.tasks;accountHrError='';}else if(results[1].status==='fulfilled'){accountTasks=[];accountHrError='Tài khoản đã thay đổi. Hệ thống đang cập nhật công việc.';}else if(/FORBIDDEN/.test(results[1].reason.message)){accountTasks=[];accountHrError='';}else accountHrError=accountTasks.length?'Đang hiển thị thông báo lần tải gần nhất. Chưa kiểm tra được thay đổi mới.':'Chưa tải được thông báo đánh giá. Hệ thống sẽ tự thử lại.';
 accountUpdated=Date.now();renderAccountHeader();})().finally(()=>accountPending=null);return accountPending;
}
window.refreshAccountHeader=refreshAccountHeader;
async function openSharedAccount(){
 closeAccountNotifications();try{await refreshAccountHeader(true);if(!accountState)throw Error('Cần đăng nhập để mở thông tin tài khoản.');const {profile:p,signature:s}=accountState;
 modal('Thông tin tài khoản & chữ ký',`<section class="shared-profile"><dl><dt>Họ tên</dt><dd>${esc(p.name)}</dd><dt>Email đăng nhập</dt><dd>${esc(p.email)}</dd><dt>Bộ phận / Chức vụ</dt><dd>${esc([p.department,p.title].filter(Boolean).join(' · ')||'Chưa cập nhật trong danh mục')}</dd></dl><p>Thông tin và chữ ký được dùng chung theo tài khoản đăng nhập trên toàn hệ thống. Bạn chỉ cần lưu chữ ký một lần.</p>${s?.key?`<div class="hr-signed"><img src="/api/account/file?key=${encodeURIComponent(s.key)}" alt="Chữ ký đã lưu của tài khoản"><small>Cập nhật ${esc(new Date(s.updatedAt).toLocaleString('vi-VN'))}</small></div>`:'<p>Chưa lưu chữ ký. Hãy lưu ở đây trước khi ký phiếu.</p>'}<form id="sharedSignatureForm"><label>Ảnh chữ ký PNG / JPEG, tối đa 1,5 MB <span class="hr-required">*</span><input type="file" name="file" accept="image/png,image/jpeg" required></label><p class="hint">Thay chữ ký chỉ áp dụng cho lần ký tiếp theo. Ảnh và thông tin của các lần ký trước được giữ trong hồ sơ.</p><div class="formfoot"><button type="submit" class="primary">${s?'Thay chữ ký đã lưu':'Lưu chữ ký dùng chung'}</button></div></form></section>`);
 $('#sharedSignatureForm').onsubmit=async event=>{event.preventDefault();const button=event.target.querySelector('button[type=submit]');button.disabled=true;try{await accountRequest('signature',new FormData(event.target));await refreshAccountHeader(true);if(hrData)hrData.signature=accountState.signature;$('#modal').close();toast('Đã lưu chữ ký dùng chung cho tài khoản.','success');}catch(error){hrError(error.message);}finally{button.disabled=false;}};
 }catch(error){hrError(error.message);}
}
window.openSharedAccount=openSharedAccount;

const renderBeforeSharedAccount=render;render=function(){const result=renderBeforeSharedAccount();renderAccountHeader();return result;};
document.addEventListener('click',event=>{if(!event.target.closest('#commonAccountHeader'))closeAccountNotifications();},true);
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeAccountNotifications();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshAccountHeader();});
window.addEventListener('focus',()=>refreshAccountHeader());setInterval(()=>{if(document.visibilityState==='visible')refreshAccountHeader(true);},60000);
renderAccountHeader();refreshAccountHeader(true);
