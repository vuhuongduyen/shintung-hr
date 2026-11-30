// Calendar-month offsets clamp month-end dates instead of overflowing into the next month.
function reviewMonthOffset(date,months){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return '';
 const [y,m,d]=date.split('-').map(Number),x=new Date(Date.UTC(y,m-1+months,1));
 x.setUTCDate(Math.min(d,new Date(Date.UTC(x.getUTCFullYear(),x.getUTCMonth()+1,0)).getUTCDate()));
 return x.toISOString().slice(0,10);
}
function reviewDeadlineNote(c,onDate=today()){
 if(missingSubmissionAt(c,onDate))return 'Chưa lập CAR · Quá hạn nộp STC-FR-04-05: '+fmt(outstandingSubmissionDue(c))+'.';
 if(Number(c.status)<4)return '';
 if(c.monitoringClosedAt)return 'Đã kết thúc giai đoạn giám sát hiệu quả khắc phục.'+(c.successorId!=null?' Đã có CAR tiếp theo; không thực hiện lại phần hành động đã chuyển tiếp.':'');
 if(c.status===7)return '';const end=monitoringDeadline(c);if(!end)return '';
 if(onDate>end)return 'Đã quá hạn giám sát '+fmt(end)+': phải kết thúc theo dõi và đánh giá. HR chọn không mở CAR mới hoặc mở CAR tiếp theo, trình TỔNG GIÁM ĐỐC duyệt. Không gia hạn bằng lựa chọn tiếp tục theo dõi CAR cũ.';
 if(onDate>=reviewMonthOffset(end,-1))return 'Nhắc xem xét trước hạn giám sát 1 tháng: '+fmt(end)+'.';return '';
}
function reviewDeadlineMarkup(c,date){const note=reviewDeadlineNote(c,date);return note?'<div class="note">'+esc(note)+'</div>':'';}
// Scheduling and meeting results are separate. Legacy completed reviews stay unchanged.
function reviewIsFinal(r){return !r.meetingStatus||r.meetingStatus==='completed'}
function reviewRosterEditable(r){
 return !reviewIsFinal(r) && !r.approvedAt && !['members','director'].includes(r.signingStage) && r.meetingStatus!=='pendingApproval';
}
function meetingRows(r, savedRows){
 const rows=savedRows||r.rows;
 if(r.mailScoped)return rows.slice().sort(compareCarNumbers);
 if(!reviewRosterEditable(r))return rows.slice().sort(compareCarNumbers);
 const eligible=state.cars.filter(c=>carNeedsReview(c,r.date));
 const byId=new Map(eligible.map(c=>[String(c.id),c]));
 const visible=rows.filter(row=>byId.has(String(row.id))||r.handedOff?.[row.id]);
 if(savedRows)return visible.sort(compareCarNumbers);
 const selected=new Set(visible.map(row=>String(row.id)));
 return visible.concat(eligible.filter(c=>!selected.has(String(c.id))&&reviewAutoInclude(c,r.date))).sort(compareCarNumbers);
}
function reviews(){
 $('#content').innerHTML=head('Review tháng','Lập lịch và danh sách CAR trước họp. Ghi kết quả STC-FR-04-09 trong hoặc sau cuộc họp.',`<button class="primary" onclick="newReview()">＋ Tạo lịch review</button>`)+`<div class="note" style="margin-bottom:22px"><b>Trước họp:</b> thông báo thời gian, người tham gia và CAR cần xem xét. <b>Trong / sau họp:</b> ghi kết luận từng CAR rồi chốt biên bản.</div><div class="panel"><div class="panelhead"><h2>Lịch họp & kết quả review</h2><span class="hint">Mỗi kỳ giữ một biên bản riêng</span></div>${state.reviews.length?`<div class="tablewrap"><table><thead><tr><th>KỲ REVIEW</th><th>LỊCH HỌP</th><th>CAR</th><th>TRẠNG THÁI</th><th>KẾT QUẢ REVIEW ĐÃ LƯU</th><th>THAO TÁC</th></tr></thead><tbody>${state.reviews.map((r,i)=>`<tr><td>Tháng ${esc(r.month)}</td><td>${fmt(r.date)} ${esc(r.time||'')}<span class="secondary">${esc(r.location||'')}</span></td><td>${r.rows.length}</td><td><span class="badge ${reviewIsFinal(r)?'green':'blue'}">${reviewIsFinal(r)?'Đã chốt kết quả':r.meetingStatus==='pendingApproval'?'Chờ TỔNG GIÁM ĐỐC duyệt (demo)':r.resultDraft?'Đang ghi kết quả':'Đã lên lịch'}</span></td><td>${r.resultDocument?`<button onclick="viewMonthlyResult('${r.id}')">Xem kết quả STC-FR-04-09</button><span class="secondary">Phiên bản ${r.resultDocument.version}</span>`:'Chưa ghi kết quả'}</td><td><div class="actions"><button onclick="reviewDetail(${i})">${reviewIsFinal(r)?'Xem biên bản':'Xem lịch & CAR'}</button>${reviewIsFinal(r)?'':`<button class="primary" onclick="reviewResults(${i})">Vào họp / Ghi kết quả</button>`}</div></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Chưa có lịch review. Tạo lịch để chuẩn bị danh sách CAR cần xem xét.</div>'}</div>`;
}
function newReview(){
  modal('Tạo lịch review tháng',`<p class="subtitle">Chỉ lập lịch và chuẩn bị CAR cần review. Chưa nhập kết luận hoặc ngày đánh giá lại ở bước này.</p><form id="scheduleReviewForm"><div class="formgrid" style="margin-top:20px"><div><label for="reviewMonth">Kỳ review *</label><input id="reviewMonth" name="month" type="month" required value="${today().slice(0,7)}"></div><div><label for="reviewDate">Ngày họp *</label><input id="reviewDate" name="date" type="date" required value="${today()}"></div><div><label for="reviewTime">Giờ họp *</label><input id="reviewTime" name="time" type="time" required value="09:00"></div><div><label for="reviewLocation">Địa điểm / link họp</label><input id="reviewLocation" name="location" placeholder="Phòng họp hoặc link họp trực tuyến"></div><div class="full"><label for="reviewPeople">Thành phần tham gia *</label><input id="reviewPeople" name="people" required placeholder="HR / ĐDLĐ, BLĐ và các bộ phận liên quan"></div><div class="full"><label for="reviewEmails">Email nhận thông báo lịch họp</label><textarea id="reviewEmails" name="emails" placeholder="Nhập nhiều email, ngăn cách bằng dấu phẩy hoặc xuống dòng">hr@example.com, giamsat@example.com</textarea><p class="hint">Demo chỉ tạo email mô phỏng cho các địa chỉ được nhập, không gửi thư thật.</p></div><div class="full"><label for="reviewAgenda">Nội dung / lưu ý trước họp</label><textarea id="reviewAgenda" name="agenda" placeholder="Ví dụ: chuẩn bị dữ liệu và bằng chứng cập nhật cho các CAR được giao."></textarea></div></div><h3 style="margin-top:22px">CAR dự kiến đưa vào review</h3><p class="hint">Tự đưa vào lịch các CAR quá hạn chưa lập và các hồ sơ đang chờ ký duyệt. HR có thể chọn thêm CAR đang khắc phục, giám sát hoặc đánh giá.</p><div id="reviewCarChoices"></div><div class="formfoot"><button type="button" onclick="document.querySelector('#modal').close()">Hủy</button><button type="submit" class="primary">Tạo lịch & thông báo (demo)</button></div></form>`);
 const form=$('#scheduleReviewForm'), holder=$('#reviewCarChoices'), selections=new Map();
 function drawChoices(){
  const date=form.elements.date.value;
  holder.querySelectorAll('input[name="selected"]:not(:disabled)').forEach(box=>selections.set(box.value,box.checked));
  const rows=state.cars.filter(c=>carNeedsReview(c,date)).sort(compareCarNumbers);
  holder.innerHTML=rows.map(c=>{
   const missing=missingSubmissionAt(c,date),required=reviewAutoInclude(c,date);
   return `<div class="review-choice"><label class="checklabel"><input type="checkbox" name="selected" value="${esc(String(c.id))}" ${required||selections.get(String(c.id))!==false?'checked':''} ${required?'disabled':''}><span><b>${esc(code(c))}</b> · ${esc(c.title)}<span class="secondary">${esc(c.owner)} · ${missing?'Chưa lập CAR':statuses[c.status]} · Hạn ${fmt(missing?outstandingSubmissionDue(c):deadline(c))}</span></span></label>${reviewDeadlineMarkup(c,date)}</div>`;
  }).join('')||'<div class="empty">Không có CAR đủ điều kiện review.</div>';
  form.querySelector('[type="submit"]').disabled=!rows.length;
 }
 drawChoices();
 $('#reviewDate').onchange=drawChoices;
 form.onsubmit=e=>{e.preventDefault();const f=new FormData(form),ids=new Set(f.getAll('selected')),date=f.get('date');
 const chosen=state.cars.filter(c=>carNeedsReview(c,date)&&(ids.has(String(c.id))||reviewAutoInclude(c,date)));if(!chosen.length){toast('Chọn ít nhất một CAR cần review.');return}
 const recipients=[...new Set(String(f.get('emails')).split(/[\s,;]+/).map(x=>x.trim().toLowerCase()).filter(Boolean))];if(recipients.some(x=>!/^\S+@\S+\.\S+$/.test(x))){toast('Kiểm tra lại email nhận thông báo.');return}
 const r={id:crypto.randomUUID(),month:f.get('month'),date:f.get('date'),time:f.get('time'),location:f.get('location'),people:f.get('people'),agenda:f.get('agenda'),recipients,meetingStatus:'scheduled',createdAt:new Date().toLocaleString('vi-VN'),rows:chosen.map(c=>JSON.parse(JSON.stringify(c)))};
 state.reviews.unshift(r);meetingNotice(r);persist();render();reviewDetail(0);toast(recipients.length?'Đã tạo lịch và email thông báo mô phỏng.':'Đã tạo lịch. Chưa có email nhận thông báo.');};
}
function meetingNotice(r){
 for(const to of r.recipients||[])state.mails.unshift({id:crypto.randomUUID(),meetingId:r.id,car:null,to,subject:'Lịch review CAR tháng '+r.month,date:new Date().toLocaleString('vi-VN'),body:`Kính mời tham gia review CAR lúc ${r.time} ngày ${fmt(r.date)}.\nĐịa điểm / link: ${r.location||'Sẽ thông báo sau'}.\nThành phần: ${r.people}.\n\nCAR cần xem xét:\n${r.rows.map(c=>code(c)+' · '+c.title+' · '+c.owner+(reviewDeadlineNote(c,r.date)?' · '+reviewDeadlineNote(c,r.date):'')).join('\n')}\n\n${r.agenda||'Vui lòng chuẩn bị tiến độ và bằng chứng liên quan trước cuộc họp.'}`});
}
function reviewDetail(i){
 const r=state.reviews[i],final=reviewIsFinal(r);let rows=meetingRows(r);
 modal(final?'STC-FR-04-09 · Kết quả review':'Lịch họp review · Danh sách CAR',`<h2>Kỳ ${esc(r.month)}</h2><p class="hint">Ngày họp: ${fmt(r.date)} ${esc(r.time||'')}<br>${r.location?'Địa điểm / link: '+esc(r.location)+'<br>':''}Thành phần: ${esc(r.people)}</p>${!final?`<div class="note">${r.meetingStatus==='pendingApproval'?'Biên bản đang trình ký. ':''}Lịch đã được lập. Kết quả từng CAR sẽ được ghi trong hoặc sau cuộc họp.</div><p class="hint">${esc(r.agenda||'Người giám sát chuẩn bị tiến độ và bằng chứng trước họp.')}</p>`:''}<div class="tablewrap"><table><thead><tr><th>SỐ CAR / NGÀY</th><th>THỂ LOẠI / LỖI</th><th>NGƯỜI GIÁM SÁT</th><th>ĐÁNH GIÁ STC-FR-04-07</th>${final?'<th>KẾT QUẢ HỌP</th><th>NGÀY ĐÁNH GIÁ LẠI</th><th>GHI CHÚ</th>':'<th>TRẠNG THÁI HIỆN TẠI</th>'}</tr></thead><tbody>${rows.map(c=>{let live=state.cars.find(x=>x.id===c.id)||c;return `<tr><td>${code(c)}${meetingRoundMarkup(r,c)}${fmt(c.issued)}</td><td>${esc(c.type)}<br>${esc(c.title)}</td><td>${esc(c.owner)}</td><td>${typeof assessmentSummaryMarkup==='function'?assessmentSummaryMarkup(final?c:live,final?r.id:''):'Chưa có phiếu'}</td>${final?`<td>${esc(c.note||reviewLabel(c.decision))}</td><td>${c.next?fmt(c.next):'—'}</td><td>${esc(c.meetingRemark||'')}${c.successorId?`<br><button onclick="detail(${c.successorId})">Mở ${code(state.cars.find(x=>x.id===c.successorId)||{id:c.successorId})}</button>`:''}</td>`:`<td>${badge(live)}${r.meetingStatus==='pendingApproval'?`<p><b>${esc(reviewLabel(r.resultDraft?.[c.id]?.decision))}</b><br>${esc(r.resultDraft?.[c.id]?.note||'')}<br>${esc(r.resultDraft?.[c.id]?.remark||'')}</p>`:''}${reviewDeadlineMarkup(live,r.date)}</td>`}</tr>`}).join('')}</tbody></table></div><div class="formfoot">${final?'<button onclick="window.print()">In / Lưu PDF biên bản</button>':`${r.meetingStatus==='pendingApproval'?`<button class="primary" onclick="approveReviewDemo(${i})">Mô phỏng TỔNG GIÁM ĐỐC duyệt</button>`:`<button onclick="refreshMeetingCars(${i})">Cập nhật CAR chưa kết thúc</button>`}<button class="primary" onclick="reviewResults(${i})">Vào họp / Ghi kết quả STC-FR-04-09</button>`}</div>`);
}
function refreshMeetingCars(i){let r=state.reviews[i];if(!reviewRosterEditable(r))return;const current=state.cars.filter(c=>carNeedsReview(c,r.date)||r.handedOff?.[c.id]),prior=new Map(r.rows.map(c=>[c.id,c]));r.rows=current.map(c=>prior.get(c.id)||JSON.parse(JSON.stringify(c)));persist();reviewDetail(i);toast('Đã cập nhật danh sách CAR chưa kết thúc.');}
function meetingDocumentLinks(c,onlyKind){
 if(!carVisibleToAccount(c))return '';
 const step=carCurrentFlow(c,state).current, a=c.assessment;
 const button=(kind,text)=>`<button type="button" onclick="openMeetingDocument(${Number(c.id)},'${kind}')">${text}</button>`;
 const info=(label,people)=>people.length?`<div class="meeting-signers"><b>${label}</b> ${people.map(esc).join(', ')}</div>`:'';
 const lead=(kind,text)=>onlyKind?'':button(kind,text);
 const unique=names=>Array.from(new Set(names.filter(Boolean)));
 const hasReport=c.report||c.signedReportSnapshot||c.reportReady||Number(c.status)>=2;
 const links=[];
 if(hasReport&&onlyKind!=='assessment'){
  const roster=reportActiveSigners(c);
  let pending=roster.filter(p=>!p.signedAt).map(p=>p.name||p.email||'Người tham gia');
  let label='Chưa ký:';
  if(step?.key==='hr-review'){label='Chờ xem xét:';pending=[step.people||step.role];}
  else if(step?.key==='report-director'){label='Chờ ký:';pending=[step.people||step.role];}
  else if(Number(c.status)<=1){label='Chờ ký gửi:';pending=[c.owner||'Người giám sát'];}
  const draftPeople=(Number(c.status)<=1?c.report?.participantIds||[]:[]).map(id=>state.admin.users.find(u=>String(u.id)===String(id))?.name).filter(Boolean);
  links.push(lead('report','Xem phiếu CAR')+info(label,unique(pending))+info('Chưa tới lượt:',unique(draftPeople.filter(name=>!pending.includes(name)))));
 }
 if(a&&onlyKind!=='report'){
  const signatures=a.signatures||[];
  const currentIndex={draft:0,returned:0,examiner:1,director:2}[a.status];
  const person=s=>s.name||s.role;
  const active=currentIndex!=null&&!signatures[currentIndex]?.date?[person(signatures[currentIndex]||{})||step?.people||step?.role]:[];
  const later=signatures.filter((s,i)=>!s.date&&i!==currentIndex).map(person);
  links.push(lead('assessment','Xem phiếu đánh giá')+info('Chờ ký:',unique(active))+info('Chưa ký:',unique(later)));
 }
 return links.length?`<div class="meeting-documents">${links.map(link=>'<div>'+link+'</div>').join('')}</div>`:'';
}
async function openMeetingDocument(id,kind){
 const car=state.cars.find(c=>c.id===id);
 if(!carVisibleToAccount(car)){carReportAccessDenied();return;}
 if(kind==='assessment'&&!car.assessment)return;
 const dialog=document.createElement('dialog');
 dialog.className='meeting-document-viewer';
 const title=(kind==='assessment'?'Phiếu đánh giá':'Phiếu CAR')+' · '+code(car);
 dialog.innerHTML=`<div class="modalhead"><h2>${esc(title)}</h2><button type="button" aria-label="Đóng">×</button></div>${meetingDocumentLinks(car,kind)}<div class="meeting-document-body" aria-busy="true">Đang mở phiếu…</div>`;
 document.body.append(dialog);
 const body=dialog.querySelector('.meeting-document-body');
 const urls=[];
 dialog.querySelector('button').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{urls.forEach(url=>URL.revokeObjectURL(url));dialog.remove();},{once:true});
 openWorkspaceDialog(dialog);
 try{
  if(kind==='report'){mountMeetingCarReport(dialog,car,urls);return;}
  const copy=JSON.parse(JSON.stringify(car));
  const pages=await buildCarAssessmentImages(copy);
  if(!dialog.open)return;
  body.replaceChildren(...pages.map((page,index)=>{
   const url=URL.createObjectURL(new Blob([page.bytes],{type:'image/jpeg'}));urls.push(url);
   const img=document.createElement('img');img.src=url;img.alt=title+' · '+(index+1)+'/'+pages.length;img.width=page.width;img.height=page.height;return img;
  }));
 }catch(error){if(dialog.open)body.textContent='Chưa mở được phiếu: '+error.message;}finally{body.setAttribute('aria-busy','false');}
}
function meetingStatusCell(c, date, missing){
 const step=carCurrentFlow(c,state).current;
 const a=c.assessment;
 let label=statuses[c.status]||'';
 if(step?.key==='assessment-supervisor'){
  label=a?.status==='returned'?'Chờ bổ sung phiếu đánh giá':a?'Đang lập phiếu đánh giá kết quả':'Chờ lập phiếu đánh giá kết quả';
 }else if(step?.key==='assessment-examiner')label='Chờ người khảo hạch ký phiếu đánh giá';
 else if(step?.key==='assessment-director')label='Chờ TỔNG GIÁM ĐỐC ký phiếu đánh giá';
 else if(step?.key==='hr-summary')label='Đã hoàn tất đánh giá';
 if(reviewReportAwaitingApproval(c)&&step)label=step.label;
 if(missing)label='Chưa lập CAR';
 const inMonitoring=[4,5].includes(Number(c.status))&&!c.monitoringClosedAt;
 const due=missing?outstandingSubmissionDue(c):inMonitoring?monitoringDeadline(c):'';
 const late=missing||inMonitoring&&monitoringOverdue(c,date);
 const dueLabel=missing?'Quá hạn nộp CAR':late?'Quá hạn giám sát':'Hạn giám sát';
 const detail=(title,value)=>value?`<p><b>${esc(title)}</b><br>${esc(value)}</p>`:'';
 let next=step?.todo;
 if(step?.key==='assessment-supervisor')next=a?.status==='returned'?'Bổ sung phiếu theo yêu cầu, ký và gửi lại người khảo hạch.':'Lập phiếu đánh giá kết quả khắc phục, đính kèm bằng chứng, ký và gửi người khảo hạch.';
 if(step?.key==='assessment-director')next='Xem xét kết quả và ký phiếu đánh giá.';
 return `<strong>${esc(label)}</strong>
  ${due?`<div class="meeting-deadline ${late?'overdue':''}"><span>${dueLabel}</span> · ${fmt(due)}</div>`:''}
  <details><summary>Chi tiết hồ sơ</summary>
   ${c.monitoringClosedAt?detail('Bước đã hoàn tất','Đã kết thúc giai đoạn giám sát hiệu quả khắc phục.'):''}
   ${detail('Người đang xử lý',step?.people||step?.role)}
   ${detail('Việc tiếp theo',next)}
   ${a?.status==='returned'?detail('Yêu cầu bổ sung',a.returnReason):''}
   ${inMonitoring&&late?detail('Việc cần chốt tại cuộc họp','Chọn kết thúc giám sát để đánh giá kết quả và ghi rõ có cần mở CAR tiếp theo hay không.'):''}
   ${c.successorId!=null?detail('CAR tiếp theo',code(state.cars.find(item=>item.id===c.successorId)||{id:c.successorId})):''}
   ${a||c.result?detail('Kết quả đã ghi nhận',a?.result||c.result):''}
   ${a?.before?.rpn!=null&&a?.after?.rpn!=null?detail('RPN',a.before.rpn+' → '+a.after.rpn):''}
  </details>`;
}
function meetingDecisionCell(c,date,prior,id){
 const choices=carReviewChoices(c,date);
 if(choices.length===1){
  const [value,label]=choices[0];
  return `<input type="hidden" name="decision_${id}" value="${esc(value)}"><span>${esc(label)}</span>`;
 }
 const radios=choices.map(([value,label])=>`
  <label class="meeting-choice"><input type="radio" name="decision_${id}" value="${esc(value)}" required ${normalizedReviewDecision(prior)===value?'checked':''}><span>${esc(label)}</span></label>`).join('');
 return `<div role="radiogroup" aria-labelledby="meeting-decision meeting-car-${id}">${radios}</div>`;
}
function meetingResultRow(c, r){
 const live=state.cars.find(item=>item.id===c.id)||c;
 const prior=r.resultDraft?.[c.id]||{};
 const id=esc(String(c.id));
 const missing=missingSubmissionAt(live,r.date);
 return `<tr>
   <th scope="row"><strong id="meeting-car-${id}">${esc(code(c))}</strong>${meetingRoundMarkup(r,c)}<span>${esc(c.title)}</span>${meetingDocumentLinks(live)}</th>
   <td>${esc(c.owner)}</td>
   <td>${meetingStatusCell(live,r.date,missing)}</td>
   <td>${r.handedOff?.[c.id]?`<input type="hidden" name="decision_${id}" value="${esc(r.handedOff[c.id].decision)}">${esc(reviewLabel(r.handedOff[c.id].decision))} · ${fmt(r.handedOff[c.id].date)}`:meetingDecisionCell(live,r.date,prior.decision,id)}</td>
   <td><textarea id="result_${id}" name="note_${id}" aria-labelledby="meeting-note meeting-car-${id}" rows="3" placeholder="Việc cần làm và người phụ trách">${esc(prior.note||'')}</textarea></td>
   <td><input id="next_${id}" name="next_${id}" aria-labelledby="meeting-next meeting-car-${id}" type="date" min="${esc(r.date)}" value="${esc(prior.next||'')}"></td>
   <td><textarea id="remark_${id}" name="remark_${id}" aria-labelledby="meeting-remark meeting-car-${id}" rows="3">${esc(prior.remark||'')}</textarea></td>
 </tr>`;
}
function reviewResults(i){
 const r=state.reviews[i];if(reviewIsFinal(r)){reviewDetail(i);return}
 const rows=meetingRows(r);
 modal('Ghi kết quả họp · STC-FR-04-09',`<div class="meeting-period"><b>Kỳ ${esc(r.month)}</b><span>Ngày họp: ${fmt(r.date)}</span><span>${rows.length} CAR</span></div>
 <form id="meetingResultForm">
 <div class="meeting-grid-scroll" tabindex="0" aria-label="Bảng ghi kết quả họp">
 <table class="meeting-grid"><colgroup><col class="car"><col class="owner"><col class="status"><col class="decision"><col class="result"><col class="date"><col class="remark"></colgroup>
 <thead><tr><th scope="col">Số CAR / Vấn đề</th><th scope="col">Người giám sát</th><th scope="col">Tình trạng CAR</th>
 <th scope="col" id="meeting-decision">Kết luận cuộc họp</th><th scope="col" id="meeting-note">Nội dung kết quả / công việc tiếp theo</th>
 <th scope="col" id="meeting-next">Ngày đánh giá lại (nếu có)</th><th scope="col" id="meeting-remark">Ghi chú bổ sung</th></tr></thead>
 <tbody>${rows.map(c=>meetingResultRow(c,r)).join('')||'<tr><td colspan="7">Không có CAR đủ điều kiện review.</td></tr>'}</tbody></table></div>
 <details class="meeting-rules"><summary>Kết luận theo tình trạng CAR và email khi HR ký gửi</summary>${reviewHandoffMailGuide()}${meetingDecisionGuide()}</details><div class="formfoot"><button type="button" onclick="saveMeetingResult(${i},false)">Lưu kết quả nháp</button><button type="submit" class="primary" ${rows.length?'':'disabled'}>Lưu & trình TỔNG GIÁM ĐỐC (demo)</button></div></form>`);
 $('#meetingResultForm').onsubmit=e=>{e.preventDefault();saveMeetingResult(i,true)};
}
function saveMeetingResult(i,final){
 const r=state.reviews[i];if(reviewIsFinal(r))return;const form=$('#meetingResultForm');if(final&&!form.reportValidity())return;const f=new FormData(form),draft={};
 const rows=meetingRows(r);
 for(let row of rows){let id=row.id;draft[id]={decision:normalizedReviewDecision(f.get('decision_'+id)),note:f.get('note_'+id),next:f.get('next_'+id),remark:f.get('remark_'+id)};}
 if(final&&(!rows.length||rows.some(row=>{const c=state.cars.find(x=>x.id===row.id);return !c||!validMeetingDecision(r,c,draft[row.id].decision)}))){toast('CAR quá hạn phải kết thúc và đánh giá; kiểm tra lại lựa chọn theo từng CAR.');return;}
 r.rows=rows;r.resultDraft=draft;
 if(!final){r.meetingStatus='scheduled';persist();render();toast('Đã lưu nháp kết quả họp; chưa thay đổi trạng thái CAR.');return}
 r.meetingStatus='pendingApproval';persist();render();reviewDetail(i);toast('Đã lưu kết quả chờ duyệt; chưa thay đổi trạng thái CAR.');
}
// Explicit simulation only. Repeated approval cannot issue another successor.
function approveReviewDemo(i){
 const r=state.reviews[i];if(!r||r.meetingStatus!=='pendingApproval'||r.approvedAt)return;
 for(const row of r.rows){const c=state.cars.find(x=>x.id===row.id);const observed=r.resultDraft?.[row.id]?.decision;if(r.handedOff?.[row.id]?.decision===observed&&observed)continue;if((observed==='missingReport'&&missingSubmissionAt(row,r.date))||(observed==='pendingReport'&&reviewReportAwaitingApproval(row))||(observed==='assessmentFollowup'&&(Number(row.status)===6||row.monitoringClosedAt||row.assessment)))continue;if(!c||(!carNeedsReview(c,r.date)&&!(Number(c.status)===7&&row.status===7&&r.resultDraft?.[row.id]?.decision==='continue'))||!validCarReviewDecision(c,r.resultDraft?.[row.id]?.decision,r.date)){toast('CAR đã thay đổi hoặc thiếu kết luận. Kiểm tra lại trước khi duyệt.');return;}}
 r.rows=r.rows.map(row=>{
  const d=r.resultDraft[row.id],c=state.cars.find(x=>x.id===row.id);
  // Record a missed filing as a meeting observation, even if the CAR was submitted after circulation.
  if(['missingReport','pendingReport','assessmentFollowup'].includes(d.decision))return {...row,decision:d.decision,note:reviewLabel(d.decision)+(d.note?'. '+d.note:''),next:d.next,meetingRemark:d.remark};
  const applied=applyCarReviewDecision(c,d,r);
  log(c,'TỔNG GIÁM ĐỐC duyệt review (mô phỏng) '+r.month+': '+reviewLabel(d.decision)+(d.note?' — '+d.note:'')+(d.remark?' · Ghi chú: '+d.remark:''));
  return {...JSON.parse(JSON.stringify(r.handedOff?.[row.id]?row:c)),decision:applied,note:reviewLabel(applied)+(d.note?'. '+d.note:''),next:d.next,meetingRemark:d.remark};
 });
 r.meetingStatus='completed';r.approvedAt=new Date().toISOString();r.finalizedAt=new Date().toLocaleString('vi-VN');persist();render();reviewDetail(i);toast('Đã mô phỏng duyệt và áp dụng đúng phương án từng CAR.');
}

const reportMailViewer=showMail;
showMail=function(i){const m=state.mails[i];if(!m.meetingId){reportMailViewer(i);return}const index=state.reviews.findIndex(r=>r.id===m.meetingId);modal('Thông báo lịch họp · Email mô phỏng',`<span class="badge blue">Không gửi email thật</span><h2 style="margin-top:16px">${esc(m.subject)}</h2><p class="hint">Đến: ${esc(m.to)}</p><p style="white-space:pre-wrap">${esc(m.body)}</p>${index>=0?`<button class="primary" onclick="reviewDetail(${index})">Mở lịch & danh sách CAR</button>`:''}`)};
