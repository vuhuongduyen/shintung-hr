// Mail and bell both open the same signed report, scoped to its submitted version.
let directorOpenSequence=0;
async function openDirectorCar(id,version){
 const sequence=++directorOpenSequence;
 try{
  if(carSharedPending)await carSharedPending;
  if(carSharedChanged)await carSharedFlush();
  if(carSharedError||carSharedChanged)throw Error(carSharedError||'CAR đang lưu, vui lòng mở lại.');
  const [workspace]=await Promise.all([carSharedRequest('bootstrap'),refreshAccountHeader()]);
  if(sequence!==directorOpenSequence)return;
  carSharedApply(workspace);
  const c=state.cars.find(row=>String(row.id)===String(id));
  if(!c||!carVisibleToAccount(c)){carReportAccessDenied();return;}
  editReport(c.id,Number(version));
  window.scrollTo({top:0,behavior:'instant'});
 }catch(error){toast(error.message);}
}
function directorGradeChoices(editable,selected){
 const options=['A','B','C','D'].map(grade=>
  '<label><input type="radio" name="grade" value="'+grade+'" '+(editable?'required':'disabled')+(selected===grade?' checked':'')+'><span>'+grade+'</span></label>'
 );
 return '<fieldset class="director-grades"><legend>Cấp độ CAR / 案件等級</legend><div>'+options.join('')+'</div></fieldset>';
}
function mountDirectorApproval(c,section,version,readOnly=false){
 const pending=c.status===3&&!c.approvalSignature&&c.workflowReturn?.status!=='open'&&(!c.reportFlow||c.reportFlow==='leadership');
 const signature=c.approvalSignature,profile=accountState?.profile,current=(c.reportVersion||0)===version;
 const actor=carSharedActor?.actor;
 const canSign=!readOnly&&pending&&current&&carSharedActor?.canApproveDirector===true;
 section.classList.add('car-director-content');
 if(!readOnly)section.id='carDirectorSection';
 const grades=directorGradeChoices(canSign,signature&&(signature.grade||c.grade));
 const profileMatches=!!actor&&profile?.id===actor.id;
 const accountImage=profileMatches&&accountState?.signature?.key;
 const input=accountImage?'<img alt="Chữ ký Tổng giám đốc / 總經理簽名" style="height:52px;max-width:180px;object-fit:contain" src="/api/account/file?key='+encodeURIComponent(accountImage)+'">':'<label>Thêm chữ ký / 上傳簽名（PNG、JPEG）<input type="file" name="file" accept="image/png,image/jpeg" '+(profileMatches?'required':'')+'></label>';
 const status=signature?'Đã ký / 已簽核 · '+esc(signature.name)+(signature.signedAt?' · '+esc(carSignatureTime(signature.signedAt)):''):!current?'Liên kết thuộc phiên bản cũ / 此連結屬於舊版本':pending?'Chờ ký duyệt / 待簽核':'Chưa ký / 尚未簽署';
 const waitingControls=!readOnly&&pending&&current?grades+'<div class="formfoot"><button type="button" disabled>Ký duyệt CAR / 簽核</button></div><small>Chỉ TGĐ được ký / 僅限總經理簽核</small>':'';
 section.innerHTML='<div class="panelbody">'+(canSign?'<form id="directorCarApprovalForm"><div><b>'+esc(actor.name)+'</b><br>'+input+'</div><details><summary>Nhận xét (nếu có) / 備註（選填）</summary><textarea name="note" aria-label="備註"></textarea></details>'+grades+'<div class="formfoot"><button type="submit" class="primary">Ký duyệt CAR / 簽核</button></div><output aria-live="polite"></output></form>':'<p>'+status+'</p>'+(signature?grades:waitingControls))+'</div>';
 if(!canSign){
  if(signature?.accountId){const img=new Image();img.alt='Chữ ký Tổng giám đốc';img.style.cssText='max-width:160px;height:52px;object-fit:contain';img.src='/api/car/director-signature-image?car='+encodeURIComponent(c.id)+'&version='+encodeURIComponent(signature.reportVersion);section.lastElementChild.append(img);}
  return;
 }
 const form=section.querySelector('form'),submit=form.querySelector('[type=submit]');
 const person=carReturnActors('report',c,state).find(actor=>actor.key==='director');
 if(person){const back=makeCarReturnButton('report',c,person);form.querySelector('.formfoot').prepend(back);}
 form.onsubmit=async event=>{
  event.preventDefault();if(submit.disabled||!form.reportValidity())return;submit.disabled=true;
  try{
   const data=new FormData(form),file=data.get('file');
   if(file?.size){const upload=new FormData();upload.append('file',file);await accountRequest('signature',upload);}
   const result=await carSharedRequest('director-approve',{car:c.id,version,grade:data.get('grade'),note:data.get('note')||''});
   carSharedApply(result);editReport(c.id);await refreshAccountHeader(true);toast('Đã ký duyệt CAR / 已完成簽核','success');
  }catch(error){form.querySelector('output').textContent=error.message;submit.disabled=false;}
 };
}
