const adminRoles=[['admin','Quản trị hệ thống'],['hr','HR / ĐDLĐ'],['supervisor','Người giám sát CAR'],['participant','Người tham gia'],['examiner','Người khảo hạch'],['leadership','Ban lãnh đạo'],['director','TỔNG GIÁM ĐỐC']];
const permissionDefs=[['view','Xem và tra cứu CAR'],['issue','Phát hành CAR'],['report','Lập báo cáo CAR'],['review','Tổ chức review'],['assess','Lập phiếu đánh giá'],['examine','Khảo hạch'],['approve','Phê duyệt đánh giá'],['reviewSign','Duyệt kết quả định kỳ'],['reward','Xác nhận tổng kết thưởng'],['settings','Quản lý thiết lập']];
function seedAdmin(){
 const departments=[...new Set(['Nhân sự','Ban lãnh đạo','R&D',...state.cars.map(c=>c.dept)])].map((name,i)=>({id:'dept-'+i,name,code:'BP'+String(i+1).padStart(2,'0'),active:true}));
 const dep=name=>departments.find(d=>d.name===name)?.id||departments[0].id;
 const users=[{id:'admin-demo',name:'Quản trị demo',email:'admin@example.com',departmentId:dep('Nhân sự'),roles:['admin'],active:true},{id:'hr-demo',name:'HR / ĐDLĐ (demo)',email:'hr@example.com',departmentId:dep('Nhân sự'),roles:['hr'],active:true},{id:'examiner-demo',name:'Người khảo hạch (demo)',email:'khaohach@example.com',departmentId:dep('R&D'),roles:['examiner','participant'],active:true},{id:'director-demo',name:'TỔNG GIÁM ĐỐC (demo)',email:'director@example.com',departmentId:dep('Ban lãnh đạo'),roles:['director','leadership'],active:true}];
 for(let c of state.cars)if(!users.some(u=>u.email===c.email))users.push({id:'user-'+c.id,name:c.owner,email:c.email,departmentId:dep(c.dept),roles:['supervisor','participant'],active:true});
 const defaults={admin:permissionDefs.map(p=>p[0]),hr:['view','issue','review','reward'],supervisor:['view','report','assess'],participant:['view'],examiner:['view','examine'],leadership:['view','approve'],director:['view','reviewSign']};
 return {departments,users,permissions:defaults,scopes:Object.fromEntries(adminRoles.map(([r])=>[r,['admin','hr','leadership','director'].includes(r)?'all':'assigned'])),mail:{senderName:'SHIN TUNG · Quản lý CAR',senderEmail:'car@example.com',replyTo:'hr@example.com',hrEmail:'hr@example.com',remindDays:'7,3,0',repeatDays:3,events:{issue:true,memberSign:true,meeting:true,assessment:true,examiner:true,approval:true,reward:true}},logs:[]};
}
if(!state.admin){state.admin=seedAdmin();persist()}
let adminTab='users';
function adminLog(action){state.admin.logs.unshift({time:new Date().toLocaleString('vi-VN'),actor:'Quản trị demo',action});persist()}
function roleName(id){return adminRoles.find(r=>r[0]===id)?.[1]||id}
function departmentName(id){return state.admin.departments.find(d=>d.id===id)?.name||'Chưa gán'}
const activeUsers=()=>state.admin.users.filter(u=>u.active&&(!window.sharedDirectoryReady||u.sharedDirectoryId)&&(u.sharedDirectoryId||state.admin.departments.some(d=>d.id===u.departmentId&&d.active)));
const adminSectionDescriptions={
 users:'Quản lý tài khoản và vai trò dùng chung cho toàn hệ thống.',
 departments:'Danh mục bộ phận dùng chung cho hồ sơ cá nhân, người dùng và CAR.',
 permissions:'Gán vai trò tại Quản trị → Người dùng. Một người có thể có nhiều vai trò.',
 email:'Địa chỉ liên hệ, người nhận và cấu hình nhắc hạn dự kiến.',
 history:'Xem thời điểm, người thao tác và nội dung thay đổi.',
 systemBackup:'Toàn bộ hệ thống HR / 人資系統完整備份',
 holidays:'Lịch nghỉ dùng tính hạn CAR'
};
function admin(){
 const [,title]=adminNavigationItems.find(([id])=>id===adminTab);
 $('#content').innerHTML=head(title,adminSectionDescriptions[adminTab])+`<div id="adminPanel"></div>`;
 ({users:adminUsers,departments:adminDepartments,permissions:adminPermissions,email:adminEmail,history:adminHistory,holidays:adminHolidays,systemBackup:adminSystemBackup})[adminTab]();
}
function adminUsers(){
 $('#adminPanel').innerHTML=`<div class="panel"><div class="panelhead admin-panel-actions"><button class="primary" onclick="editAdminUser()">＋ Thêm người dùng</button></div><div class="panelbody"><div class="filters"><input id="userSearch" placeholder="Tìm họ tên, email hoặc bộ phận" aria-label="Tìm người dùng"><select id="userStatus" aria-label="Lọc trạng thái người dùng"><option value="all">Tất cả trạng thái</option><option value="active">Đang hoạt động</option><option value="inactive">Tạm ngưng</option></select></div><div id="userTable"></div></div></div>`;
 function list(){let q=$('#userSearch').value.toLocaleLowerCase('vi'),s=$('#userStatus').value,rows=state.admin.users.filter(u=>(u.name+' '+u.email+' '+departmentName(u.departmentId)).toLocaleLowerCase('vi').includes(q)&&(s==='all'||(s==='active')===u.active));$('#userTable').innerHTML=`<div class="tablewrap"><table><thead><tr><th>NGƯỜI DÙNG / EMAIL</th><th>BỘ PHẬN</th><th>VAI TRÒ</th><th>TRẠNG THÁI</th><th>THAO TÁC</th></tr></thead><tbody>${rows.map(u=>`<tr><td><b>${esc(u.name)}</b><span class="secondary">${esc(u.email)}</span></td><td>${esc(departmentName(u.departmentId))}</td><td>${u.roles.map(r=>`<span class="badge">${roleName(r)}</span>`).join(' ')}</td><td><span class="badge ${u.active?'green':''}">${u.active?'Đang hoạt động':'Tạm ngưng'}</span></td><td><button onclick="editAdminUser('${u.id}')">Sửa</button></td></tr>`).join('')||'<tr><td colspan="5" class="empty">Không tìm thấy người dùng.</td></tr>'}</tbody></table></div>`}
 $('#userSearch').oninput=list;$('#userStatus').onchange=list;list();
}
function editAdminUser(id){
 let u=state.admin.users.find(x=>x.id===id)||{id:null,name:'',email:'',departmentId:'',roles:['participant'],active:true};
 modal(u.id?'Chỉnh sửa người dùng':'Thêm người dùng',`<form id="userEditor"><div class="formgrid"><div><label for="uName">Họ tên *</label><input id="uName" name="name" required maxlength="100" value="${esc(u.name)}"></div><div><label for="uEmail">Email *</label><input id="uEmail" name="email" type="email" required value="${esc(u.email)}"></div><div><label for="uDepartment">Bộ phận *</label><select id="uDepartment" name="departmentId" required><option value="">Chọn bộ phận</option>${state.admin.departments.filter(d=>d.active||d.id===u.departmentId).map(d=>`<option value="${d.id}" ${d.id===u.departmentId?'selected':''}>${esc(d.name)}${d.active?'':' (tạm ngưng)'}</option>`).join('')}</select></div><div><label for="uActive">Trạng thái</label><select id="uActive" name="active"><option value="true" ${u.active?'selected':''}>Đang hoạt động</option><option value="false" ${u.active?'':'selected'}>Tạm ngưng</option></select></div><div class="full"><label>Vai trò (có thể chọn nhiều) *</label><div class="role-choices">${adminRoles.map(([r,name])=>`<label><input type="checkbox" name="roles" value="${r}" ${u.roles.includes(r)?'checked':''}>${name}</label>`).join('')}</div></div></div><p class="hint">Tạm ngưng sẽ loại người này khỏi danh sách giao việc mới; hồ sơ CAR cũ giữ thông tin đã ghi nhận. Demo không tạo tài khoản đăng nhập hoặc gửi lời mời thật.</p><div class="formfoot"><button type="button" onclick="document.querySelector('#modal').close()">Hủy</button><button class="primary">Lưu người dùng</button></div></form>`);
 $('#userEditor').onsubmit=e=>{e.preventDefault();let f=new FormData(e.target),name=f.get('name').trim(),email=f.get('email').trim().toLowerCase(),roles=f.getAll('roles'),active=f.get('active')==='true',departmentId=f.get('departmentId');if(!name||!roles.length){toast('Nhập họ tên và chọn ít nhất một vai trò.');return}if(state.admin.users.some(x=>x.id!==u.id&&x.email.toLowerCase()===email)){toast('Email này đã được dùng cho một người khác.');return}if(active&&!state.admin.departments.find(d=>d.id===departmentId)?.active){toast('Chọn bộ phận đang hoạt động cho người dùng đang hoạt động.');return}if(u.roles.includes('admin')&&u.active&&(!roles.includes('admin')||!active)&&!state.admin.users.some(x=>x.id!==u.id&&x.active&&x.roles.includes('admin'))){toast('Cần giữ ít nhất một người quản trị đang hoạt động.');return}
 let next={id:u.id||crypto.randomUUID(),name,email,roles,active,departmentId};if(u.id)Object.assign(u,next);else state.admin.users.push(next);adminLog((u.id?'Cập nhật người dùng: ':'Thêm người dùng: ')+name);$('#modal').close();admin();toast('Đã lưu người dùng.');};
}
function adminDepartments(){
 $('#adminPanel').innerHTML=`<div class="panel"><div class="panelhead admin-panel-actions"><button class="primary" onclick="editDepartment()">＋ Thêm bộ phận</button></div><div class="tablewrap"><table><thead><tr><th>MÃ</th><th>TÊN BỘ PHẬN</th><th>NGƯỜI DÙNG</th><th>TRẠNG THÁI</th><th>THAO TÁC</th></tr></thead><tbody>${state.admin.departments.map(d=>`<tr><td>${esc(d.code)}</td><td><b>${esc(d.name)}</b></td><td>${state.admin.users.filter(u=>u.departmentId===d.id).length}</td><td><span class="badge ${d.active?'green':''}">${d.active?'Đang hoạt động':'Tạm ngưng'}</span></td><td><button onclick="editDepartment('${d.id}')">Sửa</button> <button type="button" class="danger" data-department="${esc(d.id)}" onclick="confirmDepartmentDeletion(this.dataset.department)">Xóa</button></td></tr>`).join('')}</tbody></table></div></div>`;
}
function canSuspendDepartment(id){
 if(!state.admin.users.some(user=>user.departmentId===id&&user.active))return true;
 toast('Bộ phận còn người dùng đang hoạt động. Hãy chuyển hoặc tạm ngưng họ trước.');
 return false;
}
function confirmDepartmentDeletion(id){
 const department=state.admin.departments.find(item=>item.id===id);
 if(!department)return;
 if(state.admin.users.some(user=>user.departmentId===id)){toast(carSharedMessages.CAR_DEPARTMENT_IN_USE);return;}
 modal('Xóa bộ phận',`<p><strong>${esc(department.code)} · ${esc(department.name)}</strong></p>
 <p>Bộ phận sẽ bị xóa vĩnh viễn khỏi danh mục. Hồ sơ CAR đã lập vẫn giữ tên bộ phận.</p>
 <div class="formfoot"><button type="button" autofocus onclick="document.querySelector('#modal').close()">Quay lại</button><button type="button" class="danger" id="confirmDeptButton">Xác nhận xóa</button></div>`);
 const button=$('#confirmDeptButton');
 button.onclick=async()=>{
  if(carSharedActionBusy)return;
  button.disabled=true;
  carSharedActionBusy=true;
  try{
   await carSharedFlush();
   if(carSharedError)throw Error(carSharedError);
   const result=await carSharedRequest('delete-department',{id,code:department.code,name:department.name});
   carSharedApply(result);
   $('#modal').close();
   admin();
   toast('Đã xóa bộ phận.');
  }catch(error){toast(error.message);}
  finally{button.disabled=false;carSharedActionBusy=false;carSharedBanner();}
 };
}
function editDepartment(id){
 let d=state.admin.departments.find(x=>x.id===id)||{id:null,code:'',name:'',active:true};modal(d.id?'Chỉnh sửa bộ phận':'Thêm bộ phận',`<form id="departmentEditor"><div class="formgrid"><div><label for="dCode">Mã bộ phận *</label><input id="dCode" name="code" required value="${esc(d.code)}" maxlength="30"></div><div><label for="dName">Tên bộ phận *</label><input id="dName" name="name" required value="${esc(d.name)}" maxlength="100"></div><div><label for="dActive">Trạng thái</label><select id="dActive" name="active"><option value="true" ${d.active?'selected':''}>Đang hoạt động</option><option value="false" ${d.active?'':'selected'}>Tạm ngưng</option></select></div></div><p class="hint">Trước khi tạm ngưng bộ phận, cần chuyển hoặc tạm ngưng những người dùng đang hoạt động thuộc bộ phận này.</p><div class="formfoot"><button type="button" onclick="document.querySelector('#modal').close()">Hủy</button><button class="primary">Lưu bộ phận</button></div></form>`);
 $('#departmentEditor').onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target),code=f.get('code').trim().toUpperCase(),name=f.get('name').trim(),active=f.get('active')==='true';if(!code||!name){toast('Nhập mã và tên bộ phận.');return}if(state.admin.departments.some(x=>x.id!==d.id&&(x.code.toUpperCase()===code||x.name.toLocaleLowerCase('vi')===name.toLocaleLowerCase('vi')))){toast('Mã hoặc tên bộ phận đã tồn tại.');return}if(!active&&!canSuspendDepartment(d.id))return;if(!carSharedReady||carSharedError){toast(carSharedError||carSharedMessages.CAR_SERVER);return;}
 const form=e.target,submit=form.querySelector('button.primary');submit.disabled=true;
 if(d.id&&name!==d.name)d.previousNames=[...new Set([...(d.previousNames||[]),d.name])];if(d.id)Object.assign(d,{code,name,active});else state.admin.departments.push({id:crypto.randomUUID(),code,name,active});adminLog('Lưu bộ phận: '+name);
 try{
  do{await carSharedFlush();}while(carSharedReady&&!carSharedError&&(carSharedPending||carSharedChanged));
  if(carSharedError||!carSharedReady){toast(carSharedError||carSharedMessages.CAR_SERVER);return;}
  if(form.isConnected&&$('#modal').open){$('#modal').close();admin();}
  toast('Đã lưu bộ phận.');
 }finally{submit.disabled=false;}};
}
function adminPermissions(){
 $('#adminPanel').innerHTML=`<div class="panel"><div class="panelhead admin-panel-actions"><button class="primary" onclick="savePermissions()">Lưu ma trận quyền demo</button></div><div class="panelbody"><div class="note" style="margin-bottom:18px">Đây là ma trận để thiết kế và xem xét quyền. Demo chưa giới hạn các nút theo tài khoản hoặc kiểm tra quyền trên máy chủ.</div><form id="permissionEditor"><div class="tablewrap"><table class="permission-table"><thead><tr><th>CHỨC NĂNG</th>${adminRoles.map(([,name])=>`<th>${name}</th>`).join('')}</tr></thead><tbody>${permissionDefs.map(([p,name])=>`<tr><td>${name}</td>${adminRoles.map(([r,role])=>`<td><input type="checkbox" name="${r}:${p}" aria-label="${role}: ${name}" ${(state.admin.permissions[r]||[]).includes(p)?'checked':''} ${r==='admin'?'disabled':''}></td>`).join('')}</tr>`).join('')}<tr><td><b>Phạm vi xem dữ liệu</b></td>${adminRoles.map(([r,role])=>`<td><select name="scope:${r}" aria-label="Phạm vi ${role}" ${r==='admin'?'disabled':''}>${[['assigned','Được giao'],['department','Bộ phận'],['all','Toàn bộ']].map(([v,t])=>`<option value="${v}" ${state.admin.scopes[r]===v?'selected':''}>${t}</option>`).join('')}</select></td>`).join('')}</tr></tbody></table></div></form></div></div>`;
}
function savePermissions(){let f=new FormData($('#permissionEditor'));for(let [r] of adminRoles){if(r==='admin')continue;state.admin.permissions[r]=permissionDefs.filter(([p])=>f.has(r+':'+p)).map(([p])=>p);state.admin.scopes[r]=f.get('scope:'+r)}adminLog('Cập nhật ma trận quyền và phạm vi dữ liệu (demo)');toast('Đã lưu cấu hình quyền demo.');}
function adminEmail(){
 let m=state.admin.mail;const events=[['issue','Phát hành CAR'],['memberSign','Yêu cầu thành viên ký'],['meeting','Lịch họp / ký kết quả review'],['assessment','Yêu cầu lập phiếu đánh giá'],['examiner','Yêu cầu khảo hạch'],['approval','Trình BLĐ / TỔNG GIÁM ĐỐC'],['reward','HR xác nhận tổng kết thưởng']];
 $('#adminPanel').innerHTML=`<div class="panel"><div class="panelbody"><form id="mailEditor"><div class="formgrid"><div><label for="mName">Tên hiển thị người gửi *</label><input id="mName" name="senderName" required value="${esc(m.senderName)}"></div><div><label for="mSender">Email gửi dự kiến *</label><input id="mSender" name="senderEmail" type="email" required value="${esc(m.senderEmail)}"></div><div><label for="mReply">Email nhận phản hồi *</label><input id="mReply" name="replyTo" type="email" required value="${esc(m.replyTo)}"></div><div><label for="mHr">Email HR / ĐDLĐ *</label><input id="mHr" name="hrEmail" type="email" required value="${esc(m.hrEmail)}"></div><div><label for="mDays">Các mốc nhắc trước hạn (ngày)</label><input id="mDays" name="remindDays" required value="${esc(m.remindDays)}"><p class="hint">Ví dụ 7,3,0: trước 7 ngày, 3 ngày và đúng hạn.</p></div><div><label for="mRepeat">Quá hạn: nhắc lại sau mỗi (ngày)</label><input id="mRepeat" name="repeatDays" type="number" min="1" max="30" required value="${m.repeatDays}"></div><div class="full"><label>Nhóm thông báo dự kiến sử dụng</label><div class="role-choices">${events.map(([key,name])=>`<label><input type="checkbox" name="event:${key}" ${m.events[key]?'checked':''}>${name}</label>`).join('')}</div></div></div><div class="note" style="margin-top:20px">Cấu hình này chưa kết nối dịch vụ gửi thư, chưa bật lịch chạy nền và chưa thay đổi cơ chế email mô phỏng hiện tại. Không nhập mật khẩu hoặc khóa dịch vụ vào demo.</div><div class="formfoot"><button type="button" onclick="previewAdminMail()">Xem thư mẫu</button><button class="primary">Lưu cấu hình email</button></div></form></div></div>`;
 $('#mailEditor').onsubmit=e=>{e.preventDefault();let f=new FormData(e.target),days=String(f.get('remindDays')).split(',').map(x=>x.trim());if(days.some(x=>!/^\d+$/.test(x)||Number(x)>365)){toast('Nhập các mốc ngày nguyên từ 0–365, phân cách bằng dấu phẩy.');return}state.admin.mail={senderName:f.get('senderName').trim(),senderEmail:f.get('senderEmail').trim().toLowerCase(),replyTo:f.get('replyTo').trim().toLowerCase(),hrEmail:f.get('hrEmail').trim().toLowerCase(),remindDays:[...new Set(days.map(Number))].sort((a,b)=>b-a).join(','),repeatDays:Number(f.get('repeatDays')),events:Object.fromEntries(events.map(([key])=>[key,f.has('event:'+key)]))};adminLog('Cập nhật cấu hình email dự kiến');toast('Đã lưu cấu hình email demo.');};
}
function previewAdminMail(){let f=new FormData($('#mailEditor'));modal('Xem thư mẫu · Không gửi email',`<span class="badge blue">Chỉ xem trước</span><p class="hint">Người gửi dự kiến: ${esc(f.get('senderName'))} &lt;${esc(f.get('senderEmail'))}&gt;<br>Phản hồi về: ${esc(f.get('replyTo'))}</p><h2>Nhắc xử lý CAR · STC-FR-04-05-166</h2><p>CAR đang chờ hoàn thiện phiếu STC-FR-04-07. Vui lòng xem công việc được giao và cập nhật trước hạn.</p><p class="hint">Đây là nội dung minh họa; chưa tạo hay gửi thư thật.</p>`)}
function adminHistory(){
 $('#adminPanel').innerHTML=`<div class="panel">${state.admin.logs.length?`<div class="tablewrap"><table><thead><tr><th>THỜI ĐIỂM</th><th>NGƯỜI THAO TÁC</th><th>NỘI DUNG</th></tr></thead><tbody>${state.admin.logs.map(l=>`<tr><td>${esc(l.time)}</td><td>${esc(l.actor)}</td><td>${esc(l.action)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Chưa có thay đổi thiết lập.</div>'}</div>`;
}
// Use the administration directories in the existing CAR issue form.
const manualNewCar=newCar;
newCar=function(){
 manualNewCar();const form=$('#newForm'),owner=form.querySelector('[name="owner"]'),dept=form.querySelector('[name="dept"]'),email=form.querySelector('[name="email"]');let users=activeUsers().filter(u=>u.roles.includes('supervisor')),depts=state.admin.departments.filter(d=>d.active);
 const picker=document.createElement('select');picker.id='ownerPicker';picker.required=true;picker.innerHTML='<option value="">Chọn người giám sát</option>'+users.map(u=>`<option value="${u.id}">${esc(u.name)} · ${esc(u.email)}</option>`).join('');owner.before(picker);owner.type='hidden';owner.required=false;owner.parentElement.querySelector('label').htmlFor='ownerPicker';email.readOnly=true;email.value='';email.placeholder='Tự lấy từ người giám sát';
 const deptPicker=document.createElement('select');deptPicker.name='dept';deptPicker.id='departmentPicker';deptPicker.required=true;deptPicker.innerHTML='<option value="">Chọn bộ phận</option>'+depts.map(d=>`<option value="${esc(d.name)}" data-id="${d.id}">${esc(d.name)}</option>`).join('');dept.replaceWith(deptPicker);deptPicker.parentElement.querySelector('label').htmlFor='departmentPicker';
 picker.onchange=()=>{let u=users.find(x=>x.id===picker.value);owner.value=u?.name||'';email.value=u?.email||'';if(u){let d=state.admin.departments.find(x=>x.id===u.departmentId);if(d?.active)deptPicker.value=d.name}};
 const note=document.createElement('p');note.className='hint';note.textContent='Danh sách lấy từ Quản trị. Chỉ người giám sát và bộ phận đang hoạt động được chọn giao việc mới.';picker.after(note);
 const submit=form.onsubmit;form.onsubmit=e=>{if(!picker.value){e.preventDefault();toast('Chọn người giám sát từ danh mục.');return}let u=activeUsers().find(x=>x.id===picker.value);if(!u?.active){e.preventDefault();toast('Người giám sát không còn hoạt động.');return}submit(e);};
}
// The meeting roster uses user records so names and email addresses stay paired.
const manualNewReview=newReview;
newReview=function(){
 manualNewReview();const form=$('#scheduleReviewForm');if(!form)return;const people=$('#reviewPeople'),emails=$('#reviewEmails'),users=activeUsers().filter(u=>u.roles.some(r=>['hr','director','leadership','supervisor'].includes(r)));const block=document.createElement('div');block.className='full';block.innerHTML=`<label>Chọn người tham gia từ danh mục (nhiều người)</label><div class="meeting-user-list">${users.map(u=>`<label><input type="checkbox" value="${u.id}" class="meeting-user"><span>${esc(u.name)}<small>${esc(u.email)} · ${esc(departmentName(u.departmentId))}</small></span></label>`).join('')}</div><p class="hint">Chỉ chọn người giám sát CAR và các vai trò tổ chức, duyệt review: HR / ĐDLĐ, Ban lãnh đạo, TỔNG GIÁM ĐỐC. Vai trò Người tham gia CAR không được nhận lịch review. Danh sách nhận lịch chưa phải chữ ký xác nhận.</p>`;people.parentElement.before(block);
 const selected=()=>[...form.querySelectorAll('.meeting-user:checked')].map(x=>users.find(u=>u.id===x.value));block.onchange=()=>{let rows=selected();people.value=rows.map(u=>u.name).join(', ');emails.value=rows.map(u=>u.email).join(', ')};
 people.readOnly=true;emails.readOnly=true;people.value='';emails.value='';const submitReview=form.onsubmit;form.onsubmit=event=>{const rows=selected(),current=activeUsers();if(!rows.length||rows.some(u=>!current.some(v=>v.id===u.id&&v.roles.some(role=>['hr','director','leadership','supervisor'].includes(role))))){event.preventDefault();toast('Chọn người nhận lịch review đúng vai trò đang hoạt động.');return;}people.value=rows.map(u=>u.name).join(', ');emails.value=rows.map(u=>u.email).join(', ');submitReview(event);};
}
const renderBeforeAdmin=render;
render=function(){if(!state.admin)state.admin=seedAdmin();renderBeforeAdmin()};
render();
