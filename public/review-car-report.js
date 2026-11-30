// Read-only report opened above the meeting. All fields come from the saved CAR.
function mountMeetingCarReport(dialog,car,urls){
 if(car.status>1)car={...car,...car.signedIssueHeaders?.[car.reportVersion||0]};
 const r=car.report||car.signedReportSnapshot||{};
 const body=dialog.querySelector('.meeting-document-body');
 const flow=carCurrentFlow(car,state).current;
 const signers=reportActiveSigners(car);
 const participantNames=(r.participantIds||[]).map(id=>state.admin.users.find(u=>String(u.id)===String(id))?.name||signers.find(s=>String(s.id)===String(id))?.name).filter(Boolean);
 const hasValue=v=>v!=null&&String(v).trim()!=='';
 const field=(label,value,icon='file',span='')=>`<div class="review-report-field ${span}"><dt>${reportDesignIcon(icon)}<span>${esc(label)}</span></dt><dd>${esc(hasValue(value)?value:'—')}</dd></div>`;
 const date=v=>v?fmt(v):'';
 const section=(key,title,en,fields,extra='')=>`<section data-sheet="${key}"><h3>${esc(title)} <small lang="en" translate="no">/ ${en}</small></h3><dl>${fields}</dl>${extra}</section>`;
 const tabs=[['info','Thông tin','Information','file'],['analysis','Phân tích nguyên nhân','Root Cause Analysis','search'],['actions','Hành động','Actions','check'],['docs','Chứng từ','Attachments','attach']];
 const optionalFields=[
  ['customer','Khách hàng'],['itemName','Tên sản phẩm'],['customerItem','Mã sản phẩm khách hàng'],['po','PO No.'],['stcItem','Mã sản phẩm STC'],['orderQty','Số lượng đặt hàng'],['deliveryQty','Số lượng giao hàng'],['remainingQty','Số lượng chưa giao'],['deliveryDate','Ngày giao hàng'],['oqc','Mã phiếu OQC'],['recallCause','Nguyên nhân thu hồi'],
  ['supplier','Nhà cung cấp'],['partName','Tên linh kiện'],['partNo','Mã linh kiện'],['lot','Số lô'],['supplierOrderQty','Số lượng đặt hàng'],['supplierDeliveryQty','Số lượng giao hàng'],['inputQty','Số lượng thực nhận'],['rejectQty','Số lượng trả'],['supplierDeliveryDate','Ngày giao hàng'],['rejectCause','Nguyên nhân trả hàng']
 ];
 const optional=optionalFields.filter(([key])=>hasValue(r[key])).map(([key,label])=>field(label,key.toLowerCase().endsWith('date')?date(r[key]):r[key])).join('');
 const info=field('Số CAR',code(car),'tag')+field('Phân loại',car.type,'layers')+field('Ngày tiếp nhận',date(car.received),'calendar')+field('Ngày bắt đầu CAR',date(r.start||car.issued),'calendar')+
  field('Người giám sát',car.owner,'user')+field('Người lập',r.prepared||car.owner,'user')+field('Người tham gia',participantNames.join(', ')||r.participants||signers.filter(s=>!s.supervisor).map(s=>s.name).join(', '),'user','wide');
 const optionalBlock=optional?`<details class="review-report-optional"><summary>Thông tin khách hàng / nhà cung cấp</summary><dl>${optional}</dl></details>`:'';
 const causes=[['man','Man — Con người'],['process','Process — Quy trình'],['method','Method — Phương pháp'],['machine','Machine — Máy móc'],['material','Material — Vật liệu'],['environment','Environment — Môi trường']];
 const analysis=field('WHO? — Ai / Đối tượng liên quan',r.who,'user')+field('WHERE? — Vị trí phát sinh',r.where,'pin')+field('WHEN? — Thời điểm phát sinh',r.when,'calendar')+
  field('WHAT? — Mô tả vấn đề',r.what||car.description||car.title,'file','full')+field('HOW? — Nguyên nhân lọt lỗi',r.how,'warning','half')+field('WHY? — Nguyên nhân gốc rễ phát sinh lỗi',r.why||car.cause,'target','half')+
  causes.filter(([key])=>hasValue(r[key])).map(([key,label])=>field(label,r[key],'layers')).join('');
 const actions=field('Hành động tạm thời cho nguyên nhân lọt lỗi',r.temporary,'tool','wide')+field('Hành động khắc phục / ngăn ngừa',r.preventive||car.action,'target','wide')+
  field('Thời gian giám sát (tháng)',r.monitorMonths,'calendar','wide')+field('Hạn hoàn thành',date(monitoringDeadline(car)),'calendar','wide');
 const documents=reportDocumentKeys(r).map(key=>r[key]);
 const procedure=carProcedureEvidence(car);
 const docs=field('Chứng từ đính kèm',documents.join('\n')||car.evidence,'attach','wide')+field('Lập hồ sơ đào tạo',({yes:'Có',no:'Không'})[r.training]||r.training,'training')+field('Nội dung / hồ sơ đào tạo liên quan',r.trainingNote,'file')+
  field('Sửa quy trình',procedure.revision?'Có':'Không','file')+(procedure.revision?field('Quy trình đã sửa',procedure.code)+field('Bằng chứng sửa quy trình',procedure.reference,'attach','wide'):'')+
  (car.hrRisk||hasValue(car.rpn)?field('RPN ban đầu',car.hrRisk?.rpn??car.rpn,'target'):'');
 const signerList=(signers.length||car.hrSubmission||car.approvalSignature)?`<details data-report-signatures class="review-report-optional"><summary>Chữ ký trên phiếu CAR</summary><div data-signature-anchor></div></details>`:'';
 dialog.classList.add('review-car-reader');
 body.innerHTML=`<div class="review-report-meta"><strong>${esc(car.title)}</strong><span>${esc(flow?.label||'Đã kết thúc hồ sơ')}</span><button type="button" data-show-pdf>Xem PDF bản đã lưu</button></div>
 <nav class="review-report-tabs" aria-label="Phiếu CAR">${tabs.map(([key,vi,en,icon],index)=>`<button type="button" data-go="${key}" aria-current="${index===0?'location':'false'}">${reportDesignIcon(icon)}<span>${vi}<small lang="en" translate="no">${en}</small></span></button>`).join('')}</nav>
 <div class="review-report-scroll">${section('info','Thông tin CAR','CAR Information',info,optionalBlock)}${section('analysis','Mô tả & phân tích nguyên nhân','Description & Root Cause Analysis',analysis)}${section('actions','Hành động & thời hạn','Actions & Timeline',actions)}${section('docs','Chứng từ & đào tạo','Attachments & Training',docs,signerList)}</div>`;
 const signed=body.querySelector('[data-report-signatures]');
 if(signed)signed.addEventListener('toggle',()=>{if(signed.open)mountCarReportSignatures(car,signed.querySelector('[data-signature-anchor]'),true);},{once:true});
 const scroller=body.querySelector('.review-report-scroll');
 const sections=[...scroller.querySelectorAll('[data-sheet]')];
 const buttons=[...body.querySelectorAll('[data-go]')];
 const select=key=>buttons.forEach(b=>b.setAttribute('aria-current',b.dataset.go===key?'location':'false'));
 for(const button of buttons)button.onclick=()=>{
  const target=sections.find(s=>s.dataset.sheet===button.dataset.go);
  if(dialog.matches('.assessment-car-attachment')&&document.documentElement.classList.contains('mail-document'))target.scrollIntoView({block:'start'});
  else scroller.scrollTop+=target.getBoundingClientRect().top-scroller.getBoundingClientRect().top;
  select(button.dataset.go);
 };
 scroller.onscroll=()=>{
  const end=scroller.scrollHeight-scroller.scrollTop-scroller.clientHeight<2;
  const active=end?sections.at(-1):sections.filter(s=>s.getBoundingClientRect().top<=scroller.getBoundingClientRect().top+3).at(-1)||sections[0];
  select(active.dataset.sheet);
 };
 const pdf=body.querySelector('[data-show-pdf]');
 pdf.onclick=async()=>{
  if(!(car.id===null&&car.sourceKey==='assessment-mail-example')&&!carVisibleToAccount(car)&&!(carSharedReady&&state.cars.some(c=>String(c.id)===String(car.id)&&c.status===6&&assessmentActorCan(c,'examiner')))){carReportAccessDenied();return;}
  const tab=window.open('about:blank','_blank');if(tab){tab.opener=null;tab.document.body.textContent='Đang tạo PDF…';}
  pdf.disabled=true;
  try{
   const pages=await buildCarReportImages({...car,report:r});
   const url=URL.createObjectURL(pdfFromRewardImages(pages));
   if(tab){tab.location.replace(url);setTimeout(()=>URL.revokeObjectURL(url),120000);}
   else if(dialog.open||dialog.isConnected){urls.push(url);setTimeout(()=>URL.revokeObjectURL(url),120000);const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener';link.textContent=pdf.textContent;pdf.replaceWith(link);}
   else URL.revokeObjectURL(url);
  }catch(error){tab?.close();toast('Chưa mở được PDF: '+error.message);}finally{pdf.disabled=false;}
 };
}
