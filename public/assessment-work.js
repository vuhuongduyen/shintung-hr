// Browser-local STC-FR-04-07 workflow. Every signature and email is explicitly simulated.
const assessmentResults=['Có dữ liệu đạt yêu cầu (theo báo cáo HĐKP) và giải quyết được vấn đề','Có dữ liệu đạt yêu cầu (theo báo cáo HĐKP), nhưng chưa giải quyết được vấn đề','Có dữ liệu nhưng không phù hợp với yêu cầu đánh giá','Không có dữ liệu đánh giá'];
function assessmentWorkStage(c){if(c?.assessment?.status==='signed-demo')return 'signed';if(c?.assessment?.status==='examiner')return 'examiner';if(c?.assessment?.status==='director')return 'director';return c?.status===6?'supervisor':'unavailable';}
function assessmentStageLabel(c){return {signed:(state.rewards||[]).some(r=>r.carId===c.id&&r.confirmed)?'Đã đủ chữ ký · HR đã tổng kết':'Đã đủ chữ ký · Chờ HR tổng kết',examiner:'Chờ người khảo hạch xem xét & ký',director:'Chờ TỔNG GIÁM ĐỐC xem xét & ký',supervisor:c.assessment?'Đang lập / bổ sung phiếu':'Cần lập phiếu đánh giá',unavailable:'Chưa đến bước lập phiếu đánh giá'}[assessmentWorkStage(c)];}
const assessmentFactors={sev:'S · Mức độ nghiêm trọng / 嚴重度',prob:'P · Khả năng xảy ra / 發生度',det:'D · Khả năng phát hiện / 檢出度'};
function assessmentScore(values){
 const scores={};
 for(const key of Object.keys(assessmentFactors)){
  const value=Number(values[key]);
  if(!Number.isInteger(value)||value<1||value>10)return null;
  scores[key]=value;
 }
 return {...scores,rpn:scores.sev*scores.prob*scores.det};
}
function assessmentBaseline(c){
 const saved=c.assessment?.before,source=(typeof signedInitialRisk==='function'&&signedInitialRisk(c))||c.hrRisk||{};
 const values={};
 for(const key of ['sev','prob','det','rpn'])values[key]=saved?.[key]||source[key]||(key==='rpn'?c.rpn:'')||'';
 return values;
}
function assessmentRiskLine(label,risk){
 return `<div class="full assessment-risk-line"><b>${esc(label)}</b><span>S ${esc(risk.sev||'—')} × P ${esc(risk.prob||'—')} × D ${esc(risk.det||'—')} = <strong>${esc(risk.rpn||'—')}</strong></span></div>`;
}
function assessmentInitialMarkup(before){return assessmentRiskLine('RPN ban đầu',before);}
function assessmentScoreInputs(after){
 const fields=Object.entries(assessmentFactors).map(([key,label])=>{
  const letter=label.split(' · ')[0];
  return `<label title="${esc(label)}"><span>${letter}</span><input type="number" required step="1" min="1" max="10" id="aw_${key}" name="${key}" aria-label="${esc(label)}" value="${esc(after[key]||'')}"></label>`;
 }).join('');
 return `<fieldset class="assessment-risk-input"><legend>RPN sau khắc phục</legend><div>${fields}<label><span>RPN</span><input id="aw_rpn" aria-label="RPN = S × P × D" readonly value="${esc(assessmentScore(after)?.rpn||'')}"></label></div></fieldset>`;
}
function assessmentRoleFrame(title,person,content,active,signature){
 return `<section class="assessment-role-frame${active?' is-current':''}"><header><h3>${esc(title)}</h3><span>${esc(person||'')}${signature?.date?' · '+esc(fmt(signature.date)):''}</span></header><div class="assessment-role-body">${content}</div></section>`;
}
function assessmentActorCan(c,stage){
 if(typeof carSharedActor==='undefined')return true;
 if(!carSharedReady||!carSharedActor?.actor?.email)return false;
 const email=carSharedActor.actor.email.toLowerCase();
 if(stage==='director')return !!carSharedActor.canApproveDirector;
 return email===String(stage==='examiner'?(c.examinerEmail||assessmentExaminer(c)?.email):c.email).trim().toLowerCase();
}
function bindAssessmentFiles(input){
 if(!input)return;
 const files=[],list=input.nextElementSibling;
 input.assessmentFiles=files;
 function draw(){
  list.replaceChildren();
  files.forEach((file,i)=>{
   const item=document.createElement('div'),remove=document.createElement('button');
   remove.type='button';remove.textContent='Bỏ / 移除';
   remove.onclick=()=>{files.splice(i,1);draw();};
   item.append(file.name+' ',remove);list.append(item);
  });
 }
 input.onchange=()=>{
  for(const file of input.files){
   if(!files.some(old=>old.name===file.name&&old.size===file.size&&old.lastModified===file.lastModified))files.push(file);
  }
  input.value='';draw();
 };
}
function assessmentReferences(text){
 return [...new Set(String(text||'').split(/\r?\n/).map(line=>line.trim()).filter(Boolean))];
}
function validAssessmentLink(link){
 try{return /^https?:\/\//i.test(link)&&!(/\s/.test(link))&&!!new URL(link).hostname;}catch{return false;}
}
async function confirmAssessmentSave(){
 if(typeof carSharedReady==='undefined'||!carSharedReady)return;
 while(carSharedPending||carSharedChanges(carSharedBase,carSharedExtract()).length){
  if(carSharedError)throw Error(carSharedError);
  await carSharedFlush();
 }
 if(carSharedError)throw Error(carSharedError);
}
function assessmentPage(){
 $('#content').innerHTML=head('Phiếu đánh giá STC-FR-04-07','Lập phiếu đánh giá kết quả hoàn thành của CAR: người giám sát lập phiếu và gửi bằng chứng. Người khảo hạch đánh giá kết quả hành động khắc phục trên bằng chứng, chọn kết luận, chấm lại S, P, D và ký trình Tổng giám đốc.')+`<div class="note" style="margin-bottom:18px">Người giám sát nhận email giao lập STC-FR-04-07 khi HR ký và gửi biên bản. Trong 7 ngày lịch kể từ ngày tiếp theo, người giám sát phải lập, ký và gửi phiếu tới người khảo hạch.</div><div class="filters"><input id="assessmentSearch" aria-label="Tìm phiếu đánh giá" placeholder="Tìm số CAR, vấn đề hoặc người giám sát…"><select id="assessmentFilter" aria-label="Lọc phiếu đánh giá"><option value="open">Cần lập / đang trình ký</option><option value="signed">Đã đủ chữ ký</option><option value="all">Tất cả CAR</option></select></div><div id="assessmentWorkList"></div>`;
 const update=()=>{const q=$('#assessmentSearch').value.toLocaleLowerCase('vi-VN'),filter=$('#assessmentFilter').value,rows=state.cars.filter(c=>(code(c)+' '+c.title+' '+c.owner).toLocaleLowerCase('vi-VN').includes(q)&&(filter==='all'||filter==='signed'?filter==='all'||assessmentWorkStage(c)==='signed':['supervisor','examiner','director'].includes(assessmentWorkStage(c)))).sort(compareCarNumbers);$('#assessmentWorkList').innerHTML=rows.map(c=>`<article class="assessment-work-card"><h3>${esc(code(c))} · ${esc(c.title)}</h3><p class="hint">Người giám sát: ${esc(c.owner)} · Bộ phận: ${esc(c.dept)}</p><span class="badge ${assessmentWorkStage(c)==='signed'?'green':'amber'}">${esc(assessmentStageLabel(c))}</span><div class="actions">${assessmentWorkStage(c)!=='unavailable'?`<button class="primary" onclick="assessment(${c.id})">${assessmentWorkStage(c)==='signed'?'Xem phiếu đánh giá':assessmentWorkStage(c)==='supervisor'?'Lập phiếu đánh giá':assessmentWorkStage(c)==='examiner'?'Người khảo hạch: Xem xét & ký':'TỔNG GIÁM ĐỐC: Xem xét & ký'}</button>`:'<span class="hint">Chờ kết quả review cho phép lập phiếu.</span>'}<button onclick="detail(${c.id})">Hồ sơ CAR</button></div></article>`).join('')||'<div class="empty">Chưa có CAR thuộc bộ lọc này. CAR được phép đánh giá sẽ tự xuất hiện tại đây.</div>';};$('#assessmentSearch').oninput=update;$('#assessmentFilter').onchange=update;update();
}
function assessmentExaminer(c){
 const assigned=activeUsers().find(u=>(u.id===c.examinerId||c.examinerEmail&&u.email?.toLowerCase()===c.examinerEmail.toLowerCase())&&u.roles.includes('examiner'));
 return assigned||(c.examinerEmail?{name:c.examinerName||c.examinerEmail,email:c.examinerEmail}:null);
}
function selectAssessmentExaminer(id){
 if(typeof carSharedActor!=='undefined'&&!carSharedActor?.canSignReward){toast('Hồ sơ đang chờ HR phân công người khảo hạch.');return;}
 const c=state.cars.find(c=>c.id===id);if(!c)return;const users=activeUsers().filter(u=>u.roles.includes('examiner'));modal('HR / ĐDLĐ · Chỉ định người khảo hạch',`<p>${esc(code(c))}</p><form id="assessmentExaminerForm"><label for="assessmentExaminer">Người khảo hạch *</label><select id="assessmentExaminer" required><option value="">Chọn người khảo hạch</option>${users.map(u=>`<option value="${esc(u.id)}" ${u.id===c.examinerId?'selected':''}>${esc(u.name)} · ${esc(u.email)}</option>`).join('')}</select><p class="hint">Chỉ định của HR được lưu vào hồ sơ CAR. Đây là thao tác mô phỏng vai trò HR.</p><div class="formfoot"><button class="primary">HR lưu chỉ định & mở phiếu</button></div></form>`);$('#assessmentExaminerForm').onsubmit=e=>{e.preventDefault();const u=users.find(u=>u.id===$('#assessmentExaminer').value);if(!u)return;c.examinerId=u.id;c.examinerName=u.name;c.examinerEmail=u.email;log(c,'HR đã chỉ định người khảo hạch STC-FR-04-07');persist();assessment(id);};}
function appendAssessmentCar(host,c){
 if(!host)return;
 const section=document.createElement('section');
 section.className='assessment-car-attachment';
 section.innerHTML='<h3>Phiếu CAR đi kèm / 隨附矯正措施報告 · '+esc(code(c))+'</h3><div class="meeting-document-body"></div>';
 host.append(section);
 mountMeetingCarReport(section,c.signedReportSnapshot?{...c,report:c.signedReportSnapshot}:c,[]);
}
function assessmentEvidenceMarkup(c){return (c.assessment?.evidence||[]).map((e,i)=>`<div class="assessment-file">${assessmentEvidenceLink(e,c.id,i)}${e.purpose==='procedure'?'<small>Sửa quy trình</small>':''}</div>`).join('');}

assessment=function(id){const c=state.cars.find(c=>c.id===id);if(!c)return;const stage=assessmentWorkStage(c);if(stage==='signed'){viewCarAssessment(id);return;}if(stage==='unavailable'){modal('Phiếu đánh giá STC-FR-04-07','<p>CAR chưa được chuyển sang bước đánh giá. HR ký và gửi biên bản review có kết luận giao lập phiếu đánh giá.</p>');return;}if(stage==='supervisor'&&!assessmentExaminer(c)&&typeof carSharedActor!=='undefined'&&carSharedActor?.canSignReward&&!supervisorReadingAssessment(c)){selectAssessmentExaminer(id);return;}
 renderAssessmentWork(c,stage);
};
function renderAssessmentWork(c,stage,example=false){
 const id=c.id;
 const a=c.assessment||{},before=assessmentBaseline(c),after=a.after||{sev:'',prob:'',det:'',rpn:''},p=a.procedureEvidence||c.procedureEvidence||{},director=activeUsers().find(u=>u.roles.includes('director'));
 const supervisorName=a.signatures?.[0]?.name||c.owner;
 const hideExaminer=stage==='supervisor'||!example&&supervisorReadingAssessment(c);
 const examinerName=hideExaminer?'':assessmentExaminer(c)?.name||a.signatures?.[1]?.name||'';
 const directorName=a.signatures?.[2]?.name||director?.name||'';
 const supervisorContent=stage==='supervisor'?`<form id="assessmentWorkForm" class="assessment-work-form"><div class="formgrid"><div><label for="aw_date">Ngày lập / đánh giá *</label><input id="aw_date" name="date" type="date" required max="${today()}" value="${esc(a.date||today())}"></div><div><label for="aw_completed">Ngày hoàn thành khắc phục *</label><input id="aw_completed" name="completedDate" type="date" required min="${esc(c.report?.start||c.issued)}" max="${today()}" value="${esc(a.completedDate||String(c.actionCompletedDate||c.actionCompletedAt||'').slice(0,10))}"></div><div class="full"><label for="aw_supervisor">Nhận xét và kết quả giám sát *</label><textarea id="aw_supervisor" name="supervisorNote" required>${esc(a.supervisorNote||'')}</textarea></div>${assessmentInitialMarkup(before)}<div class="full"><label for="aw_reference">Mã hoặc tên bằng chứng / 證據編號或名稱</label><textarea id="aw_reference" name="evidenceReference" placeholder="Mỗi tham chiếu một dòng / 每行一筆"></textarea></div><div class="full"><label for="aw_links">Liên kết bằng chứng / 證據連結</label><textarea id="aw_links" name="evidenceLinks" placeholder="Mỗi dòng một liên kết https://… / 每行一個連結"></textarea></div><div class="full"><label for="aw_files">Đính kèm bằng chứng đánh giá (PDF / ảnh)</label><input id="aw_files" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" multiple><div aria-live="polite"></div></div>${c.report?.procedureRevision?`<div class="full note"><b>CAR có sửa quy trình</b><p>Bổ sung quy trình đã sửa và bằng chứng STC-FR-05-01 tại phiếu đánh giá này.</p></div><div class="full"><label for="aw_procedure">Mã / tên quy trình đã sửa *</label><input id="aw_procedure" name="procedureCode" required value="${esc(p.code||c.report.revisedProcedure||'')}"></div><div class="full"><label for="aw_proof">Bằng chứng STC-FR-05-01 — mã / tên / đường dẫn</label><textarea id="aw_proof" name="procedureReference">${esc(p.reference||c.report.revisionEvidence||'')}</textarea></div><div class="full"><label for="aw_procedure_files">Đính kèm STC-FR-05-01 (PDF / ảnh)</label><input id="aw_procedure_files" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" multiple><div aria-live="polite"></div></div>`:''}</div><h3>Bằng chứng đã lưu</h3>${assessmentEvidenceMarkup(c)||'<p class="hint">Chưa có bằng chứng được lưu.</p>'}<p class="hint">Có thể thêm ảnh nhiều lần hoặc dán liên kết, mỗi dòng một liên kết. Tối đa 10 MB/tệp. / 可分次上傳多張圖片，或每行貼上一個連結。每個檔案上限 10 MB。</p><div class="formfoot"><button type="button" onclick="saveAssessmentWork(${id},false)">Lưu nháp phiếu đánh giá</button><button class="primary">Người giám sát ký & gửi khảo hạch (giả lập)</button></div></form>`:`
  <p>${esc(a.supervisorNote)}</p>
  <p class="assessment-meta">Ngày đánh giá: ${esc(fmt(a.date))} · Hoàn thành khắc phục: ${esc(fmt(a.completedDate))}</p>
  <p class="assessment-meta">Thời gian khắc phục: ${esc(a.monitoringPeriod)}</p>
  ${a.participants?.length?'<p class="assessment-meta">Thành phần: '+esc(a.participants.join(', '))+'</p>':''}
  ${assessmentInitialMarkup(before)}
  ${a.procedureEvidence?`<p>Quy trình: ${esc(a.procedureEvidence.code)} · STC-FR-05-01: ${esc(a.procedureEvidence.reference)}</p>`:''}
  <h4>Bằng chứng đã lưu</h4>${assessmentEvidenceMarkup(c)||'<p class="hint">Chưa có bằng chứng được lưu.</p>'}`;
 const frames=[assessmentRoleFrame('1. Người giám sát',supervisorName,supervisorContent,stage==='supervisor',a.signatures?.[0])];
 if(stage!=='supervisor'){
  const reviewFields=stage==='examiner'?`<fieldset class="examiner-results"><legend>Kết quả đánh giá *</legend>${assessmentResults.map((text,i)=>`<label><input type="radio" name="resultIndex" value="${i}" required> ${esc(text)}</label>`).join('')}</fieldset>${assessmentScoreInputs(after)}<label for="aw_review_note">Căn cứ đánh giá kết quả khắc phục / 評分依據與結論 *</label><textarea id="aw_review_note" name="note" required></textarea>`:`<label for="aw_review_note">Nhận xét TỔNG GIÁM ĐỐC *</label><textarea id="aw_review_note" name="note" required></textarea>`;
  const reviewForm=`<form id="assessmentReviewForm" class="assessment-work-form">${reviewFields}<div class="formfoot"><button type="button" class="danger" data-return-assessment aria-expanded="false">Trả hồ sơ để bổ sung</button><button class="primary">${stage==='examiner'?'Người khảo hạch ký & trình lãnh đạo':'TỔNG GIÁM ĐỐC ký kết quả đánh giá'} (giả lập)</button></div></form>`;
  const examinerContent=stage==='examiner'?reviewForm:`<p><b>${esc(a.result)}</b></p><p>${esc(a.examinerNote)}</p>${assessmentRiskLine('RPN sau khắc phục',after)}`;
  frames.push(assessmentRoleFrame('2. Người khảo hạch (ĐDLĐ)',examinerName,examinerContent,stage==='examiner',a.signatures?.[1]));
  if(stage==='director')frames.push(assessmentRoleFrame('3. Tổng giám đốc',directorName,reviewForm,true,a.signatures?.[2]));
 }
 modal('Phiếu đánh giá kết quả hành động khắc phục · STC-FR-04-07',`
  <p><b>${esc(code(c))}</b> · ${esc(c.title)}</p><p class="hint">${esc(assessmentStageLabel(c))} · Phiên bản ${esc(String(a.version||1))} ${c.assessmentSupervisorDue?' · Hạn gửi người khảo hạch: '+fmt(c.assessmentSupervisorDue):''}${a.examinerDue?' · Hạn trình TỔNG GIÁM ĐỐC: '+fmt(a.examinerDue):''}</p>
  ${a.returnReason?`<div class="note">Yêu cầu bổ sung: ${esc(a.returnReason)}</div>`:''}<div class="assessment-role-list">${frames.join('')}</div>`);
 const form=$('#modalBody '+(stage==='supervisor'?'#assessmentWorkForm':'#assessmentReviewForm'));
 const actions=form.querySelector('.formfoot');
 const signerRole={supervisor:'Người giám sát',examiner:'Người khảo hạch',director:'TGĐ'}[stage];
 const signatureStatus=document.createElement('span');
 signatureStatus.className='mail-sign-status';signatureStatus.setAttribute('role','status');
 const signedNames=(a.signatures||[]).map((s,i)=>s.date?(hideExaminer&&i===1?'Người khảo hạch':s.name):'').filter(Boolean);
 signatureStatus.textContent=(signedNames.length?'Đã ký: '+signedNames.join(', ')+'. ':'')+'Chờ '+signerRole+' ký.';
 actions.prepend(signatureStatus);
 appendAssessmentCar($('#modalBody .modalbody'),c);
 if(!example&&!assessmentActorCan(c,stage)){
  for(const field of form.querySelectorAll('input, select, textarea, button'))field.disabled=true;
  return;
 }
 if(stage!=='supervisor')bindAssessmentReturn(form,c,stage,example);
 if(example){
  const sign=form.querySelector('button.primary');sign.removeAttribute('onclick');
  sign.textContent=stage==='supervisor'&&a.status==='returned'?'Ký thử và gửi lại người khảo hạch':signerRole+' ký thử';
  if(stage==='supervisor')form.querySelector('button[onclick^="saveAssessmentWork"]')?.remove();
  form.onsubmit=e=>{
   e.preventDefault();
   if(!form.reportValidity())return;
   if(stage==='supervisor'&&a.status==='returned'){
    const values=Object.fromEntries(new FormData(form));
    a.supervisorNote=values.supervisorNote;a.date=values.date;a.completedDate=values.completedDate;
    for(const name of String(values.evidenceReference||'').split(/\n/).map(s=>s.trim()).filter(Boolean))a.evidence.push({name,kind:'reference'});
    for(const file of form.querySelector('#aw_files').files)a.evidence.push({name:file.name,kind:'reference'});
    for(const link of String(values.evidenceLinks||'').split(/\n/).map(s=>s.trim()).filter(Boolean))a.evidence.push({name:link,kind:'reference'});
    a.status='examiner';a.returnReason='';a.signatures[0].date=today();resolveCarReturn(c,'assessment',new Date().toISOString());
    renderAssessmentWork(c,'examiner',true);return;
   }
   sign.disabled=true;const returnButton=form.querySelector('[data-return-assessment]');
   if(returnButton)returnButton.disabled=true;
   signatureStatus.textContent=signerRole+' đã ký thử · '+new Date().toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'});
   sign.textContent='Đã ký thử';
  };
  if(stage==='examiner')form.oninput=()=>{form.querySelector('#aw_rpn').value=assessmentScore(Object.fromEntries(new FormData(form)))?.rpn||'';};
  return;
 }
 if(stage==='supervisor'){
  bindAssessmentFiles(form.querySelector('#aw_files'));bindAssessmentFiles(form.querySelector('#aw_procedure_files'));
  form.onsubmit=e=>{e.preventDefault();saveAssessmentWork(id,true);};
 }else{
  if(stage==='examiner')form.oninput=()=>{form.querySelector('#aw_rpn').value=assessmentScore(Object.fromEntries(new FormData(form)))?.rpn||'';};
  form.onsubmit=e=>{e.preventDefault();if(form.reportValidity())signAssessmentReview(id,Object.fromEntries(new FormData(form)));};
 }
};
async function evidenceDatabase(){return new Promise((resolve,reject)=>{const request=indexedDB.open('st-car-evidence-demo',1);request.onupgradeneeded=()=>request.result.createObjectStore('files',{keyPath:'id'});request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(Error('Không mở được kho bằng chứng cục bộ.'));});}
async function storeAssessmentFiles(files,purpose,carId){if(typeof carSharedUploadFiles==='function'&&carSharedReady)return carSharedUploadFiles(files,purpose,carId);const result=[];if(!files.length)return result;const db=await evidenceDatabase();try{for(const file of files){if(file.size>10*1024*1024||!['application/pdf','image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Chọn PDF/PNG/JPEG/WebP tối đa 10 MB/tệp.');const id=crypto.randomUUID();await new Promise((resolve,reject)=>{const tx=db.transaction('files','readwrite');tx.objectStore('files').put({id,file});tx.oncomplete=resolve;tx.onerror=()=>reject(Error('Không lưu được tệp bằng chứng.'));});result.push({id,name:file.name,size:file.size,mime:file.type,kind:'local-file',purpose,description:'Tệp bằng chứng lưu trong trình duyệt demo.'});}return result;}finally{db.close();}}
function validateAssessmentValues(c,v,evidenceCount,procedureHasEvidence){const errors=[];if(!v.supervisorNote?.trim())errors.push('Nhập nhận xét người giám sát.');if(!v.date||v.date>today()||!v.completedDate||v.completedDate>v.date||v.completedDate<(c.report?.start||c.issued))errors.push('Kiểm tra ngày hoàn thành khắc phục và ngày đánh giá.');if(!evidenceCount)errors.push('Bổ sung bằng chứng đánh giá hoặc tham chiếu.');if(c.report?.procedureRevision&&(!v.procedureCode?.trim()||!procedureHasEvidence))errors.push('CAR sửa quy trình cần mã/tên quy trình và bằng chứng STC-FR-05-01.');return errors;}
async function saveAssessmentWork(id,submit){const c=state.cars.find(c=>c.id===id),form=$('#assessmentWorkForm');if(!c||assessmentWorkStage(c)!=='supervisor'||!form||!assessmentActorCan(c,'supervisor'))return;const v=Object.fromEntries(new FormData(form)),existing=c.assessment?.evidence||[],files=[...($('#aw_files').assessmentFiles||$('#aw_files').files)],procedureFiles=[...($('#aw_procedure_files')?.assessmentFiles||$('#aw_procedure_files')?.files||[])],examiner=assessmentExaminer(c);
 const links=assessmentReferences(v.evidenceLinks),refs=assessmentReferences(v.evidenceReference);
 if(links.some(link=>!validAssessmentLink(link))){toast('Nhập mỗi dòng một liên kết http:// hoặc https:// hợp lệ. / 每行請輸入一個有效連結。');return;}
 if(submit){if(!form.reportValidity())return;const errors=validateAssessmentValues(c,v,existing.length+files.length+procedureFiles.length+refs.length+links.length+(v.procedureReference?.trim()?1:0),!!v.procedureReference?.trim()||procedureFiles.length>0||existing.some(e=>e.purpose==='procedure'));if(errors.length){toast(errors[0]);return;}if(!examiner){toast('Hồ sơ đang chờ HR phân công người khảo hạch.');return;}}
 const buttons=[...form.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);try{for(const f of [...files,...procedureFiles])if(f.size>10*1024*1024||!['application/pdf','image/png','image/jpeg','image/webp'].includes(f.type))throw Error('Chọn PDF/PNG/JPEG/WebP tối đa 10 MB/tệp.');const evidence=[...existing,...await storeAssessmentFiles(files,'assessment',id),...await storeAssessmentFiles(procedureFiles,'procedure',id)];for(const name of new Set([...refs,...links]))if(!evidence.some(e=>e.purpose==='assessment'&&e.kind==='reference'&&e.name===name))evidence.push({name,description:'Tham chiếu bằng chứng đánh giá',purpose:'assessment',kind:'reference'});if(v.procedureReference?.trim()&&!evidence.some(e=>e.purpose==='procedure'&&e.name===v.procedureReference.trim()))evidence.push({name:v.procedureReference.trim(),description:'Bằng chứng sửa quy trình STC-FR-05-01',purpose:'procedure',kind:'reference'});
 const director=activeUsers().find(u=>u.roles.includes('director'));const a={...(c.assessment||{}),formCode:'STC-FR-04-07',version:c.assessment?.version||1,status:submit?'examiner':c.workflowReturn?.kind==='assessment'&&c.workflowReturn.status==='open'?'returned':'draft',date:v.date,completedDate:v.completedDate,monitoringPeriod:fmt(c.report?.start||c.issued)+' - '+(v.completedDate?fmt(v.completedDate):'Chưa ghi nhận'),supervisorNote:String(v.supervisorNote||'').trim(),before:c.assessment?.before||assessmentBaseline(c),after:c.assessment?.after||{sev:'',prob:'',det:'',rpn:''},participants:[c.owner,...(c.report?.participantIds||[]).map(id=>state.admin.users.find(u=>u.id===id)?.name).filter(Boolean)],evidence,result:'Chờ người khảo hạch kết luận',resultIndex:null,examinerNote:'',directorNote:'',returnReason:submit?'':c.assessment?.returnReason||'',signatures:[{role:'Người giám sát',name:c.owner,date:submit?today():''},{role:'Người khảo hạch / ĐDLĐ',name:examiner?.name||'',date:''},{role:'TỔNG GIÁM ĐỐC',name:director?.name||'TỔNG GIÁM ĐỐC (demo)',date:''}],disclaimer:'Dữ liệu, chữ ký và email trong phiếu này là mô phỏng; bằng chứng tệp lưu cục bộ trong trình duyệt.'};if(c.report?.procedureRevision)a.procedureEvidence={code:String(v.procedureCode||'').trim(),reference:String(v.procedureReference||'').trim()||evidence.filter(e=>e.purpose==='procedure').map(e=>e.name).join('; ')};if(submit){a.examinerReceivedAt=a.signatures[0].date;a.examinerDue=carAssessmentDue(a.examinerReceivedAt);}
 c.assessment=a;c.assessmentPending=true;if(submit&&c.workflowReturn?.kind==='assessment')resolveCarReturn(c,'assessment',new Date().toISOString());log(c,submit?'Người giám sát ký STC-FR-04-07 và gửi khảo hạch (giả lập)':'Lưu nháp phiếu STC-FR-04-07');if(submit)assessmentNotice(c,examiner.email,(a.version>1?'Mời đánh giá lại kết quả hành động khắc phục sau bổ sung':'Mời đánh giá kết quả hành động khắc phục')+' · STC-FR-04-07','Người giám sát đã ký gửi phiếu kèm bằng chứng. Vui lòng đối chiếu kết quả khắc phục với yêu cầu trong báo cáo HĐKP, chọn một trong bốn kết luận trên phiếu và chấm lại S, P, D để hệ thống tính RPN sau khắc phục. Vui lòng ký trình TỔNG GIÁM ĐỐC chậm nhất ngày '+fmt(a.examinerDue)+'.','examinerRequest');persist();await confirmAssessmentSave();render();assessment(id);toast(submit?'Đã ký và chuyển phiếu đến người khảo hạch trên web.':'Đã lưu nháp phiếu đánh giá.');}catch(e){toast(e.message);buttons.forEach(b=>b.disabled=false);}}
function assessmentNotice(c,to,subject,body,kind){state.mails.unshift({id:crypto.randomUUID(),car:c.id,to,subject:subject+' · '+code(c),body,date:new Date().toLocaleString('vi-VN'),flowKind:kind,assessmentVersion:c.assessment.version});}
async function signAssessmentReview(id,values){const c=state.cars.find(c=>c.id===id),stage=assessmentWorkStage(c),a=c?.assessment;if(!a||!assessmentActorCan(c,stage)||!String(values.note||'').trim())return;if(stage==='examiner'){const index=Number(values.resultIndex),examiner=assessmentExaminer(c);if(values.resultIndex===''||!examiner||!Number.isInteger(index)||index<0||index>3||!a.signatures[0]?.date)return;
 const score=assessmentScore(values);if(!score){toast('Nhập đủ S, P, D từ 1 đến 10. / 請輸入 1 至 10 的整數。');return;}
 a.after={...score,scoredBy:examiner.email};a.resultIndex=index;a.result=assessmentResults[index];a.examinerNote=String(values.note).trim();a.signatures[1]={role:'Người khảo hạch / ĐDLĐ',name:examiner.name,date:today()};a.status='director';const director=activeUsers().find(u=>u.roles.includes('director'));assessmentNotice(c,director?.email||'director@example.com','Trình ký kết quả đánh giá STC-FR-04-07','Người giám sát và người khảo hạch đã ký phiếu đánh giá; kính trình TỔNG GIÁM ĐỐC xem xét, nhận xét và ký.','assessmentApproval');log(c,'Người khảo hạch ký STC-FR-04-07 (giả lập)');}else if(stage==='director'&&a.signatures[0]?.date&&a.signatures[1]?.date){const director=activeUsers().find(u=>u.roles.includes('director'));a.directorNote=String(values.note).trim();a.signatures[2]={role:'TỔNG GIÁM ĐỐC',name:director?.name||'TỔNG GIÁM ĐỐC (demo)',date:today()};a.status='signed-demo';c.result=a.result;c.newRpn=a.after.rpn;c.assessmentNote=a.examinerNote;c.assessmentCompletedAt=new Date().toISOString();c.assessmentPending=false;c.monitoringClosedAt=c.monitoringClosedAt||today();c.status=7;if(a.procedureEvidence)c.procedureEvidence={...a.procedureEvidence,recordedAt:c.assessmentCompletedAt};assessmentNotice(c,state.admin.mail.hrEmail,'Đánh giá STC-FR-04-07 đã đủ chữ ký — HR tổng kết','Phiếu đánh giá đã đủ chữ ký giả lập. HR kiểm tra điều kiện và ghi nhận tổng kết, kể cả trường hợp không thưởng.','assessmentComplete');log(c,'TỔNG GIÁM ĐỐC ký kết quả STC-FR-04-07; chờ HR tổng kết (giả lập)');}else return;persist();try{await confirmAssessmentSave();}catch(error){toast(error.message);return;}render();assessment(id);toast(stage==='examiner'?'Đã ký phiếu đánh giá và gửi TỔNG GIÁM ĐỐC.':'Đã ký hoàn tất phiếu đánh giá; chuyển HR tổng kết.','success');}
function bindAssessmentReturn(form,c,stage,example){
 const trigger=form.querySelector('[data-return-assessment]'),actions=form.querySelector('.formfoot');
 const panel=document.createElement('div');panel.id='assessmentReturnPanel';panel.hidden=true;panel.className='assessment-return-panel';
 panel.innerHTML='<label for="assessmentReturnReason">Nội dung yêu cầu bổ sung</label><textarea id="assessmentReturnReason" rows="3" maxlength="5000" placeholder="Ghi rõ bằng chứng hoặc nội dung cần bổ sung"></textarea><p>Phiếu sẽ quay về người giám sát. Phiên bản gửi lại cần được khảo hạch và ký lại.</p><div class="actions"><button type="button" data-cancel>Hủy</button><button type="button" class="danger" data-confirm>Xác nhận trả hồ sơ</button></div><p role="status"></p>';
 actions.before(panel);trigger.setAttribute('aria-controls',panel.id);
 const confirm=panel.querySelector('[data-confirm]'),cancel=panel.querySelector('[data-cancel]'),reason=panel.querySelector('textarea'),status=panel.querySelector('[role=status]');
 const version=c.assessment.version;
 function toggle(open){
  panel.hidden=!open;trigger.setAttribute('aria-expanded',String(open));actions.hidden=open;
  if(open){reason.focus();panel.scrollIntoView({block:'center'});}else trigger.focus();
 }
 trigger.onclick=()=>toggle(true);cancel.onclick=()=>toggle(false);
 confirm.onclick=async()=>{
  if(confirm.disabled)return;
  if(!example&&(!assessmentActorCan(c,stage)||carSharedError||state.cars.find(row=>row.id===c.id)!==c)||assessmentWorkStage(c)!==stage||c.assessment.version!==version){
   status.textContent='Phiếu hoặc quyền xử lý đã thay đổi. Mở lại hồ sơ.';return;
  }
  confirm.disabled=cancel.disabled=true;
  try{
   const at=new Date().toISOString(),event=applyCarReturn('assessment',c,state,stage,reason.value,at,crypto.randomUUID());
   if(example){renderAssessmentWork(c,'supervisor',true);return;}
   log(c,'Trả phiếu đánh giá từ '+event.fromRole+' về người giám sát · '+(event.reason||'Không ghi lý do'));
   if(event.toEmail)state.mails.unshift({id:crypto.randomUUID(),car:c.id,to:event.toEmail,subject:'Yêu cầu bổ sung phiếu đánh giá · '+code(c),body:carReturnMessage(event),date:at,createdAt:at,flowKind:'assessmentReturn',assessmentVersion:c.assessment.version,senderName:event.fromRole,senderDepartment:event.fromRole});
   persist();await confirmAssessmentSave();
   modal('Đã trả phiếu đánh giá STC-FR-04-07','<p>Đã chuyển về người giám sát để bổ sung.</p><p><b>Nội dung yêu cầu bổ sung</b></p><p>'+esc(event.reason||'Không ghi nội dung')+'</p>');
  }catch(error){status.textContent=error.message;}
 };
}
function assessmentEvidenceLink(e,id,index,reviewId=''){if(['local-file','shared-file'].includes(e.kind))return `<span>${esc(e.name)}</span><span><button type="button" onclick="openAssessmentEvidence(${id},${index},'${reviewId}')">Mở tệp</button> <button type="button" onclick="openAssessmentEvidence(${id},${index},'${reviewId}',true)">Tải tệp</button></span>`;const reference=e.file||e.name||'';return /^(forms\/|pdfs\/|https?:\/\/[^\s]+$)/i.test(reference)?`<a href="${esc(reference)}" target="_blank" rel="noopener">${esc(e.name)}</a>`:`<span>${esc(e.name)}</span>`;}
async function openAssessmentEvidence(id,index,reviewId='',download=false){const e=assessmentViewData(id,reviewId)?.assessment?.evidence?.[index];if(!e||!['local-file','shared-file'].includes(e.kind))return;const target=download?null:window.open('about:blank','_blank');if(target){target.opener=null;target.document.body.textContent='Đang mở bằng chứng…';}try{let sharedFile=null;if(typeof carSharedReady!=='undefined'&&carSharedReady){const response=await fetch('/api/car/file?id='+encodeURIComponent(e.id),{credentials:'same-origin',cache:'no-store'});if(response.ok)sharedFile=await response.blob();else if(e.kind==='shared-file')throw Error('Chưa mở được tệp bằng chứng trên dữ liệu chung.');}let record=sharedFile?{file:sharedFile}:null;const db=sharedFile?null:await evidenceDatabase();if(db)try{record=await new Promise((resolve,reject)=>{const request=db.transaction('files').objectStore('files').get(e.id);request.onsuccess=()=>resolve(request.result);request.onerror=reject;});}finally{db.close();}if(!record)throw Error('Không tìm thấy tệp trên trình duyệt này. Cần dùng trình duyệt đã đính kèm bằng chứng.');const url=URL.createObjectURL(record.file);if(download){const link=document.createElement('a');link.href=url;link.download=e.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),20000);return;}if(target&&!target.closed)target.location.replace(url);else location.assign(url);}catch(error){if(target&&!target.closed)target.close();toast(error.message);}}
const assessmentDetailBeforeWork=detail;
detail=function(id){assessmentDetailBeforeWork(id);const c=state.cars.find(c=>c.id===id);if(c?.status===6){const b=$('#modalBody .dossier-toolbar button[onclick="assessment('+id+')"]');if(b)b.textContent=assessmentWorkStage(c)==='supervisor'?'Lập phiếu đánh giá STC-FR-04-07':'Tiếp tục xem xét / ký phiếu đánh giá';}};
const phaseBeforeAssessmentWork=carAssessmentPhaseBadge;
carAssessmentPhaseBadge=function(c){return ['examiner','director'].includes(assessmentWorkStage(c))?'<span class="badge amber">'+esc(assessmentStageLabel(c))+'</span>':phaseBeforeAssessmentWork(c);};
rulePages.push({id:'assessmentWorkEntry',title:'Lập phiếu đánh giá & đính kèm bằng chứng',summary:'Lối vào phiếu STC-FR-04-07, lưu nháp, đính kèm và luồng ký theo từng người.',body:()=>ruleTable(['Bước','Cách thực hiện'],[['Mở phiếu','Vào menu CAR & Phiếu đánh giá, tìm CAR và bấm Lập phiếu đánh giá hoặc Xem xét / ký phiếu đánh giá; hoặc mở hồ sơ CAR và bấm Lập phiếu đánh giá STC-FR-04-07. Email đánh giá mở đúng phiếu trong CAR → CAR & Phiếu đánh giá. Khi vào web trực tiếp, chọn bộ lọc Chờ tôi xử lý phiếu đánh giá rồi bấm nút ở cột Phiếu đánh giá. Người khảo hạch đánh giá kết quả và ký, TGĐ xem xét và ký, HR xét thưởng và ký tổng kết sau khi phiếu đủ chữ ký. Người giám sát nhận email giao lập STC-FR-04-07 khi HR ký và gửi biên bản. Trong 7 ngày lịch kể từ ngày tiếp theo, người giám sát phải lập, ký và gửi phiếu tới người khảo hạch.'],['Người giám sát','Điền nhận xét và ngày hoàn thành. Đối chiếu RPN ban đầu đã lưu, đính kèm nhiều ảnh/PDF hoặc nhập nhiều liên kết bằng chứng, mỗi dòng một liên kết. Có thể lưu nháp trước khi ký.'],['Sửa quy trình','Khi lập CAR STC-FR-04-05 chỉ tích Sửa quy trình. Đến phiếu đánh giá mới ghi mã/tên quy trình đã sửa và đính kèm bằng chứng STC-FR-05-01.'],['Ký và chuyển tiếp','Người giám sát ký gửi người khảo hạch HR đã chỉ định; người khảo hạch đối chiếu bằng chứng, chấm S/P/D sau khắc phục (1–10), ghi căn cứ, chọn kết quả, ký và trình TỔNG GIÁM ĐỐC; sau khi lãnh đạo ký mới ghi nhận hoàn tất đánh giá và thông báo HR tổng kết. Khi người khảo hạch hoặc TGĐ chọn Trả hồ sơ để bổ sung, có thể ghi nội dung rồi xác nhận. Người giám sát nhận yêu cầu, bổ sung bằng chứng và ký gửi lại. Bản gửi lại phải được khảo hạch lại. Hệ thống ghi thông báo trên web và xếp thư trả hoặc giao khảo hạch vào hàng chờ. Trạng thái đã gửi cần xác nhận từ Gmail. HR quản lý danh tính người khảo hạch; phiếu dành cho người giám sát chỉ hiển thị vai trò.'],['Bằng chứng','Có thể chọn ảnh/PDF nhiều lần trước khi lưu hoặc dán các liên kết HTTP(S). Mỗi tệp tối đa 10 MB. Trên dữ liệu chung, người có quyền xem phiếu mở được tệp đã tải lên. Quyền truy cập liên kết bên ngoài do nơi lưu bằng chứng quản lý.'],['Hồ sơ đi kèm / 隨附資料','Dưới phần ký của STC-FR-04-07 có phiếu CAR STC-FR-04-05. Người khảo hạch, Tổng giám đốc và HR đối chiếu cùng phiếu và bằng chứng đã lưu. / 評估表簽署區下方附有原案件報告，供考核人員、總經理及人事部核對佐證。'],['Theo dõi và lưu trữ','Phiếu đã ký lưu cùng CAR, có thể tra cứu từ kỳ review. Kết quả và việc còn thiếu tự cập nhật trên danh sách/biên bản; CAR đã đóng được HR tổng kết riêng tại mục Khen thưởng.']])});

if(location.hash.startsWith('#work/'))followEmailHash();

previewCarAssessment=async function(id,reviewId=''){const c=assessmentViewData(id,reviewId);if(!c?.assessment)return;const target=window.open('about:blank','_blank');if(target){target.opener=null;target.document.body.textContent='Đang tạo PDF phiếu đánh giá…';}try{const url=URL.createObjectURL(pdfFromRewardImages(await buildCarAssessmentImages(c)));if(target&&!target.closed)target.location.replace(url+'#toolbar=1&view=FitH');else location.assign(url+'#toolbar=1&view=FitH');}catch(e){if(target&&!target.closed)target.close();toast('Chưa mở được PDF: '+e.message);}};
