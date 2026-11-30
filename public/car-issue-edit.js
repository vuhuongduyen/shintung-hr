Object.assign(carSharedMessages,{
 CAR_ISSUE_DATE:'Ngày tiếp nhận phải hợp lệ và không sau ngày phát hành.',
 CAR_ISSUE_DEPARTMENT:'Hãy chọn một bộ phận đang hoạt động.',
 CAR_ISSUE_SUPERVISOR:'Hãy chọn một người giám sát CAR đang hoạt động.',
 CAR_ISSUE_TEXT:'Kiểm tra độ dài nội dung và bỏ ký tự < hoặc >.'
});
function openCarIssueEdit(){
 const car=state.cars.find(row=>String(row.id)===String(selectedFlowCarId));
 if(!carSharedReady||!carSharedActor?.canEditIssuance||!car||carSharedActionBusy)return;
 const version=car.issueCorrections?.length||0;
 const option=(value,label,selected)=>`<option value="${esc(value)}"${selected?' selected':''}>${esc(label)}</option>`;
 const choices=(current,items)=>[...new Map([[current,current],...items]).entries()].map(([v,label])=>option(v,label,v===current)).join('');
 const departments=state.admin.departments.filter(d=>d.active).map(d=>[d.name,d.name]);
 const supervisors=state.admin.users.filter(u=>u.active&&u.roles?.includes('supervisor')).map(u=>[u.email,u.name]);
 const field=(label,control)=>`<label>${label}${control}</label>`;
 const flags=[['isInternalAudit','CAR liên quan Đánh giá nội bộ (ĐGNB)'],['isTargetRelated','CAR liên quan mục tiêu']];
 modal('Điều chỉnh thông tin phát hành',`<form id="carIssueEditor"><h3>${esc(code(car))}</h3><div class="formgrid">
 ${field('Nội dung vấn đề',`<input name="title" required maxlength="180" value="${esc(car.title)}">`)}
 ${field('Phân loại',`<select name="type">${choices(car.type||'',types.map(t=>[t,t]))}</select>`)}
 ${field('Bộ phận liên quan',`<select name="dept">${choices(car.dept||'',departments)}</select>`)}
 ${field('Ngày tiếp nhận vấn đề',`<input type="date" name="received" max="${esc(car.issued||today())}" value="${esc(car.received)}">`)}
 ${field('Người giám sát CAR',`<select name="email">${option(car.email||'',car.owner||supervisors.find(([email])=>email===car.email)?.[1]||'Chưa gán',true)}${supervisors.filter(([v])=>v!==car.email).map(([v,label])=>option(v,label,false)).join('')}</select>`)}
 ${field('Mô tả / yêu cầu xử lý',`<textarea name="description" maxlength="5000">${esc(car.description)}</textarea>`)}
 ${flags.map(([key,label])=>`<label><input type="checkbox" name="${key}"${car[key]?' checked':''}> ${label}</label>`).join('')}
 </div><p class="hint">Thay đổi người giám sát sẽ chuyển quyền phụ trách CAR ngay khi lưu.</p>
 <p role="alert" id="issueEditError"></p><div class="formfoot"><button type="button" onclick="document.querySelector('#modal').close()">Hủy</button><button class="primary" type="submit">Lưu thay đổi</button></div></form>`);
 const form=$('#carIssueEditor');
 form.onsubmit=async event=>{
  event.preventDefault();if(carSharedActionBusy)return;
  const changes={};
  for(const key of ['title','type','dept','received','email','description',...flags.map(([key])=>key)]){
   const control=form.elements.namedItem(key),checkbox=control.type==='checkbox';
   const value=checkbox?control.checked:control.value.trim();
   if(value!==(checkbox?!!car[key]:String(car[key]??'')))changes[key]=value;
  }
  if(!Object.keys(changes).length){$('#modal').close();return;}
  const button=form.querySelector('[type="submit"]');
  button.disabled=true;carSharedActionBusy=true;
  try{
   await carSharedFlush();if(carSharedError)throw Error(carSharedError);
   const result=await carSharedRequest('edit-issuance',{id:car.id,version,changes});
   carSharedApply(result);$('#modal').close();render();toast('Đã lưu thông tin phát hành CAR.');
  }catch(error){form.querySelector('[role="alert"]').textContent=error.message;}
  finally{button.disabled=false;carSharedActionBusy=false;carSharedBanner();}
 };
}
