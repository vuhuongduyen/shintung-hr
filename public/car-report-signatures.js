// Show the signed report independently of the task inbox, including after it moves to HR.
function carSignaturePath(car,signer){
 const query=new URLSearchParams({car:String(car.id),version:String(car.reportVersion),signer:String(signer.id)});
 return 'report-signature?'+query;
}
function carSignatureTime(value){
 return new Date(value).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'});
}
function mountCarReportSignatures(car,form,readOnly=false,version=car.reportVersion||0){
 const signers=reportActiveSigners(car);
 const panel=document.createElement('section');
 panel.className='car-signature-panel panel';
 if(!readOnly)panel.id='reportSectionSignatures';
 panel.innerHTML='<div class="panelhead"><h2>Chữ ký trên phiếu CAR / 簽核紀錄</h2></div><div class="panelbody car-signature-list"></div>';
 if(readOnly)form.replaceChildren(panel);
 else form.after(panel);
 function group(title){
  const section=document.createElement('section'),heading=document.createElement('h3'),body=document.createElement('div');
  section.className='car-signature-group';heading.textContent=title;section.append(heading,body);
  panel.lastElementChild.append(section);return body;
 }
 const supervisor=group('Người giám sát / 監督人');
 const participants=group('Người tham gia / 參與人員');
 const hrGroup=group('HR / 人事部');
 const director=group('Tổng giám đốc / 總經理');
 const isSupervisor=s=>s.supervisor||s.id==='supervisor';
 if(!signers.some(isSupervisor))supervisor.textContent=[car.owner,'Chưa ký / 尚未簽署'].filter(Boolean).join(' · ');
 if(!signers.some(s=>!isSupervisor(s)))participants.textContent='Chưa có người tham gia ký / 尚無會簽人員';
 if(car.hrSubmission&&Number(car.hrSubmission.version)===Number(car.reportVersion)){
  const hr=document.createElement('div');hr.innerHTML='<b>'+esc(car.hrSubmission.name)+'</b><div>HR đã ký trình Tổng giám đốc</div><small>'+esc(carSignatureTime(car.hrSubmission.signedAt))+'</small>';const image=new Image();image.src='/api/car/hr-signature-image?car='+encodeURIComponent(car.id)+'&version='+encodeURIComponent(car.reportVersion);image.alt='Chữ ký HR';image.style.cssText='display:block;max-width:144px;height:52px;object-fit:contain';hr.append(image);hrGroup.append(hr);
 }else hrGroup.textContent=car.reportFlow==='hrReview'?'Chờ HR ký trình / 待人事部簽呈':'Chưa ký / 尚未簽署';
 mountDirectorApproval(car,director,version,readOnly);
 const signedTime=s=>Date.parse(s.signedAt)||Infinity;
 for(const signer of signers.sort((a,b)=>signedTime(a)-signedTime(b))){
  const card=document.createElement('div');
  card.innerHTML='<b translate="no">'+esc(signer.name)+'</b><div>'+esc(reportSignatureLabel(car,signer))+'</div>';
  (isSupervisor(signer)?supervisor:participants).append(card);
  if(!signer.signedAt)continue;
  const time=document.createElement('small');
  time.textContent=carSignatureTime(signer.signedAt);card.append(time);
  const detail=document.createElement('div');card.append(detail);
  if(!signer.accountId){detail.textContent='Lần ký mô phỏng không có ảnh.';continue;}
  showImage();
  async function showImage(){
   const path=carSignaturePath(car,signer);
   try{
    const result=await carSharedRequest(path);
    if(!card.isConnected)return;
    detail.replaceChildren();
    if(result.hasImage){
     const img=new Image();
     img.alt='Chữ ký của '+signer.name;
     img.style.cssText='display:block;width:auto;max-width:100%;height:56px;object-fit:contain';
     img.onerror=()=>{detail.textContent='Không tải được ảnh chữ ký.';};
     img.src='/api/car/'+path+'&image=1';detail.append(img);
     if(result.attachedAt){const label=document.createElement('small');label.innerHTML='<span>Ảnh bổ sung sau khi ký</span> · '+esc(carSignatureTime(result.attachedAt));detail.append(label);}
    }else{
     const note=document.createElement('small');note.textContent='Chưa có ảnh tại thời điểm ký.';detail.append(note);
     if(result.canAttach&&!readOnly){
      const button=document.createElement('button');button.type='button';button.textContent='Bổ sung ảnh chữ ký của tôi';
      button.onclick=async()=>{button.disabled=true;try{await carSharedRequest(path,{});await showImage();}catch(error){toast(error.message);button.disabled=false;if(error.message===carSharedMessages.CAR_NO_SIGNATURE)openSharedAccount();}};
      detail.append(button);
     }
    }
   }catch{detail.textContent='Không tải được ảnh chữ ký.';}
  }
 }
}
