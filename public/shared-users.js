// Canonical users live on the server; CAR receives an in-memory contact/role projection only.
let sharedUsersData=null,sharedUsersQuery='',sharedUsersRole='all',sharedUsersStatus='all',sharedDirectoryPromise=null;
const sharedUserRoleNames=[['admin','Quản trị hệ thống'],['hr','HR / ĐDLĐ'],['evaluator','Người đánh giá nhân viên'],['supervisor','Người giám sát CAR'],['participant','Người tham gia CAR'],['examiner','Người khảo hạch CAR'],['leadership','Ban lãnh đạo'],['director','TỔNG GIÁM ĐỐC']];
function sharedRoleName(key){return sharedUserRoleNames.find(([id])=>id===key)?.[1]||key;}
function sharedRoleDisplay(roles){return `<details class="shared-roles"><summary><span>${roles.length} vai trò</span><span class="shared-role-chevron" aria-hidden="true">⌄</span></summary><ul>${roles.map(role=>`<li>${esc(sharedRoleName(role))}</li>`).join('')}</ul></details>`;}
function sharedUserRows(){const users=sharedUsersData.users.filter(p=>[p.employeeCode,p.name,p.email,p.department].join(' ').toLocaleLowerCase('vi').includes(sharedUsersQuery.toLocaleLowerCase('vi'))&&(sharedUsersRole==='all'||p.roles.includes(sharedUsersRole))&&(sharedUsersStatus==='all'||p.active===(sharedUsersStatus==='active')));return `<table><thead><tr><th>Người dùng / Email</th><th>Bộ phận / Chức vụ</th><th>Vai trò</th><th>Trạng thái</th><th></th></tr></thead><tbody>${users.map(p=>`<tr><td><div class="shared-user-identity"><b translate="no">${esc(p.name)}</b><small${p.employeeCode?' translate="no"':''}>${esc(p.employeeCode||'Chưa liên kết hồ sơ cá nhân')}</small></div><span>${esc(p.email)}</span></td><td>${p.departmentId?esc(p.department):gt('trackingDepartmentUnlinked')}<span>${esc(p.title||'')}</span></td><td>${sharedRoleDisplay(p.roles)}</td><td>${p.active?'Đang hoạt động':'Ngừng hoạt động'}</td><td><button type="button" data-shared-user="${esc(p.id)}">Sửa</button></td></tr>`).join('')||'<tr><td colspan="5" class="empty">Không có người dùng phù hợp.</td></tr>'}</tbody></table>`;}
function bindSharedUsersTable(){document.querySelectorAll('[data-shared-user]').forEach(b=>b.onclick=()=>editSharedUser(b.dataset.sharedUser));}
let sharedUsersPending=null,sharedUsersVersion=0,sharedUsersLoadedAt=0;
function invalidateSharedUsers(){
 sharedUsersVersion++;
 sharedUsersPending=null;
 sharedUsersLoadedAt=0;
 sharedUsersData=null;
 if(page==='admin'&&adminTab==='users'&&$('#sharedUsersTable')){
  $('#adminPanel').innerHTML='<div class="hr-loading" role="status">Đang tải người dùng và vai trò…</div>';
 }
}
async function loadSharedUsersAdmin({background=false}={}){
 const version=sharedUsersVersion;
 try{
  if(!sharedUsersPending){
   const pending=hrApi('users').finally(()=>{if(sharedUsersPending===pending)sharedUsersPending=null;});
   sharedUsersPending=pending;
  }
  const data=await sharedUsersPending;
  if(version!==sharedUsersVersion||page!=='admin'||adminTab!=='users')return;
  if(window.hrAccountIdentity&&data.actorId!==window.hrAccountIdentity){const error=Error('Tài khoản đã thay đổi. Hãy tải lại trang để kiểm tra quyền.');error.status=403;throw error;}
  if(background&&siteRefreshBlocked()&&$('#sharedUsersTable'))return;
  const changed=JSON.stringify(sharedUsersData)!==JSON.stringify(data);
  sharedUsersData=data;
  sharedUsersLoadedAt=Date.now();
  if(!$('#sharedUsersTable'))renderSharedUsersAdmin(data);
  else if(changed)sitePreserveView(()=>{$('#sharedUsersTable').innerHTML=sharedUserRows();bindSharedUsersTable();});
  siteRefreshNotice('');
 }catch(error){
  if(version!==sharedUsersVersion)return;
  const denied=error.status===401||error.status===403;
  if(denied)invalidateSharedUsers();
  if(page!=='admin'||adminTab!=='users')return;
  if(background&&!denied&&$('#sharedUsersTable')){siteRefreshNotice(gt('autoRefreshError'));return;}
  $('#adminPanel').innerHTML=`<div class="hr-error" role="alert">${esc(error.message)}</div><button type="button" onclick="loadSharedUsersAdmin()">Tải lại danh sách</button>`;
 }
}
function renderSharedUsersAdmin(data){
 $('#adminPanel').innerHTML=`<div class="hr-module"><section class="hr-card"><div class="shared-users-toolbar"><input type="search" id="sharedUsersSearch" aria-label="Tìm người dùng" placeholder="Tìm tên, email, mã hoặc bộ phận" value="${esc(sharedUsersQuery)}"><select id="sharedUsersRole" aria-label="Lọc vai trò"><option value="all">Tất cả vai trò</option>${data.roles.map(([key,label])=>`<option value="${key}" ${sharedUsersRole===key?'selected':''}>${esc(label)}</option>`).join('')}</select><select id="sharedUsersStatus" aria-label="Lọc trạng thái"><option value="all">Tất cả trạng thái</option><option value="active" ${sharedUsersStatus==='active'?'selected':''}>Đang hoạt động</option><option value="inactive" ${sharedUsersStatus==='inactive'?'selected':''}>Ngừng hoạt động</option></select><button type="button" class="primary" id="sharedAddUser">Thêm người dùng</button></div><p class="hint">Bấm mũi tên ở cột Vai trò để xem chi tiết. Người có vai trò “Người đánh giá nhân viên” sẽ xuất hiện khi phân công đánh giá.</p><div class="tablewrap" id="sharedUsersTable">${sharedUserRows()}</div></section></div>`;
 const update=()=>{$('#sharedUsersTable').innerHTML=sharedUserRows();bindSharedUsersTable();};$('#sharedUsersSearch').oninput=e=>{sharedUsersQuery=e.target.value;update();};$('#sharedUsersRole').onchange=e=>{sharedUsersRole=e.target.value;update();};$('#sharedUsersStatus').onchange=e=>{sharedUsersStatus=e.target.value;update();};$('#sharedAddUser').onclick=()=>editSharedUser();bindSharedUsersTable();
}
function directoryDepartmentField(record,departments,required=false,linked=false){
 const options=(departments||[]).filter(d=>d.active||d.id===record.departmentId);
 const legacy=record.legacyDepartment;
 return `<label>Bộ phận<select name="departmentId" ${required?'required':''} ${linked?'disabled':''}>
 <option value="">Chọn bộ phận</option>
 ${legacy?`<option value="__keep__" selected>${gt('trackingDepartmentUnlinked')}</option>`:''}
 ${options.map(d=>`<option value="${esc(d.id)}" ${d.id===record.departmentId?'selected':''}>${esc(d.name)}</option>`).join('')}
 </select>${legacy?`<small>${gt('importedDepartment')}: ${esc(legacy)}</small>`:''}${linked?`<small>${gt('linkedDepartmentHint')}</small>`:''}</label>`;
}
async function editSharedUser(id){
 try{if(!sharedUsersData)sharedUsersData=await hrApi('users');const p=sharedUsersData.users.find(p=>p.id===id)||{id:'',name:'',email:'',department:'',title:'',active:true,roles:['participant']},restricted=!sharedUsersData.canManageSensitiveRoles;
 modal(id?'Sửa người dùng':'Thêm người dùng',`<form id="sharedUserForm"><div class="hr-grid">${id?`<label>Mã NV<input readonly value="${esc(p.employeeCode||'')}" placeholder="Chưa liên kết hồ sơ cá nhân"></label>`:hrField('id','Mã người dùng','','text',true)}${hrField('name','Họ tên',p.name,'text',true)}${hrField('email','Email đăng nhập',p.email,'email',true)}${directoryDepartmentField(p,sharedUsersData.departments,false,!!p.employeeCode)}${hrField('title','Chức vụ',p.title)}${hrOptions('active','Trạng thái',[['true','Đang hoạt động'],['false','Ngừng hoạt động']],String(p.active))}</div><details class="shared-role-picker"><summary><span>Vai trò <span class="hr-required">*</span> · <span id="sharedRoleCount">${p.roles.length}</span> đã chọn</span><span class="shared-role-chevron" aria-hidden="true">⌄</span></summary><div class="shared-role-options">${sharedUsersData.roles.map(([key,label])=>`<label><input type="checkbox" name="roles" value="${key}" ${p.roles.includes(key)?'checked':''} ${restricted&&['admin','hr','director'].includes(key)?'disabled':''}><span>${esc(label)}</span></label>`).join('')}</div></details><p class="hint">Một người có thể vừa đánh giá nhân viên vừa tham gia hoặc giám sát CAR. Chức vụ chỉ là thông tin mô tả; quyền xử lý lấy theo vai trò đã chọn. Quyền truy cập website vẫn theo danh sách được chia sẻ.</p>${restricted?'<p class="hint">Vai trò Quản trị, HR và TỔNG GIÁM ĐỐC do quản trị hệ thống thay đổi.</p>':''}<div class="formfoot"><button type="button" onclick="document.querySelector('#modal').close()">Hủy</button><button class="primary" type="submit">Lưu người dùng</button></div></form>`);
 const form=$('#sharedUserForm');form.querySelectorAll('[name=roles]').forEach(box=>box.onchange=()=>$('#sharedRoleCount').textContent=form.querySelectorAll('[name=roles]:checked').length);
 form.onsubmit=async event=>{event.preventDefault();const fields=new FormData(form),roles=[...form.querySelectorAll('[name=roles]:checked')].map(box=>box.value);if(!roles.length){hrError('Chọn ít nhất một vai trò.');form.querySelector('.shared-role-picker').open=true;return;}const button=form.querySelector('[type=submit]');button.disabled=true;
 try{await hrApi('save',{dataset:'users',value:{id:p.id||String(fields.get('id')).trim(),name:String(fields.get('name')).trim(),email:String(fields.get('email')).trim().toLowerCase(),departmentId:fields.get('departmentId')||'',title:String(fields.get('title')).trim(),active:fields.get('active')==='true',roles},revision:p.revision||0});$('#modal').close();invalidateSharedUsers();await Promise.all([refreshSharedDirectory(true),refreshAccountHeader(true),page==='admin'&&adminTab==='users'?loadSharedUsersAdmin():page==='employeeEvaluation'?hrLoad():null]);toast('Đã lưu người dùng và vai trò dùng chung.','success');}catch(error){hrError(error.message);}finally{button.disabled=false;}};
 }catch(error){hrError(error.message);}
}
window.editSharedUser=editSharedUser;
function projectSharedDirectory(users){
 if(!window.carLegacyDirectoryUsers)window.carLegacyDirectoryUsers=JSON.parse(JSON.stringify(state.admin.users));
 for(const u of state.admin.users)if(!u.sharedDirectoryId&&!window.carLegacyDirectoryUsers.some(old=>old.id===u.id))window.carLegacyDirectoryUsers.push(u);const originals=window.carLegacyDirectoryUsers,projected=users.map(p=>{const old=originals.find(u=>String(u.email||'').toLowerCase()===p.email.toLowerCase()),department=state.admin.departments.find(d=>p.departmentId?d.id===p.departmentId:d.name.trim()===String(p.department||'').trim());return {id:old?.id||'shared-user:'+p.id,name:p.name,email:p.email,departmentId:department?.id||'',departmentName:p.department,roles:[...p.roles],active:p.active,sharedDirectoryId:p.id};});
 state.admin.users=projected;window.sharedDirectoryReady=true;
}
async function refreshSharedDirectory(force=false){if(sharedDirectoryPromise)return sharedDirectoryPromise;if(window.sharedDirectoryReady&&!force)return;sharedDirectoryPromise=(async()=>{try{const data=await accountRequest('directory');if(typeof carSharedDirectory!=='undefined')carSharedDirectory=data.users;projectSharedDirectory(data.users);}catch(error){if(force)throw error;}})().finally(()=>sharedDirectoryPromise=null);return sharedDirectoryPromise;}
window.refreshSharedDirectory=refreshSharedDirectory;
const nativeUsersBeforeAdmin=adminUsers;adminUsers=function(){
 const cached=sharedUsersData?.actorId&&sharedUsersData.actorId===window.hrAccountIdentity&&Date.now()-sharedUsersLoadedAt<60000;
 if(cached)renderSharedUsersAdmin(sharedUsersData);
 else $('#adminPanel').innerHTML='<div class="hr-loading" role="status">Đang tải người dùng và vai trò…</div>';
 loadSharedUsersAdmin({background:!!cached});
};
const editLocalUserBeforeShared=editAdminUser;editAdminUser=function(id){const p=sharedUsersData?.users.find(p=>p.id===id)||sharedUsersData?.users.find(p=>p.email.toLowerCase()===state.admin.users.find(u=>u.id===id)?.email?.toLowerCase());editSharedUser(p?.id||id);};
const adminBeforeSharedDirectory=admin;admin=function(){if(adminTab==='hrReviewers')adminTab='users';document.body.classList.add('hr-directory-workspace');adminBeforeSharedDirectory();};
const roleNameBeforeSharedDirectory=roleName;roleName=function(id){return sharedUserRoleNames.find(([key])=>key===id)?.[1]||roleNameBeforeSharedDirectory(id);};
refreshSharedDirectory();

const adminPermissionsBeforeShared=adminPermissions;adminPermissions=function(){
 const descriptions={admin:'Quản lý người dùng và các vai trò có quyền quản lý. Chủ hệ thống luôn giữ quyền quản trị.',hr:'Thiết lập đánh giá, phân công, tổng hợp, trình ký và xác nhận hợp đồng thực tế.',evaluator:'Được chọn khi phân công đánh giá nhân viên; chỉ đánh giá và ký phiếu được giao.',supervisor:'Được chọn làm người giám sát CAR và tham gia lịch review.',participant:'Được chọn tham gia xử lý và ký hồ sơ CAR; không tham gia lịch review.',examiner:'Được chọn khảo hạch / đánh giá CAR.',leadership:'Vai trò ban lãnh đạo trong lưu trình CAR.',director:'Xem xét, ký hoặc trả hồ sơ đang trình TỔNG GIÁM ĐỐC.'};
 $('#adminPanel').innerHTML=`<div class="hr-module"><section class="hr-card">${sharedUserRoleNames.map(([key,label])=>`<details class="shared-role-guide"><summary>${esc(label)} <span class="shared-role-chevron" aria-hidden="true">⌄</span></summary><p>${esc(descriptions[key])}</p></details>`).join('')}<p class="hint">Quyền vào website do danh sách chia sẻ quyết định. Phần đánh giá nhân viên kiểm tra quyền theo tài khoản và vai trò trên máy chủ; lưu trình CAR hiện vẫn là mô phỏng.</p><button type="button" onclick="openAdminSection('users')">Mở Người dùng</button></section></div>`;
};
