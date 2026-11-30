function hrRewardRatioPass(inputs){
 return Number.isFinite(inputs.before)&&inputs.before>0&&Number.isFinite(inputs.after)&&inputs.after>=0&&inputs.after<=inputs.before*.5;
}
function hrRewardRows(people,shares){
 return people.map((p,i)=>`<tr><td>${esc(p.name)}</td><td>${p.role==='direct'?'Giám sát / trực tiếp':'Tham gia / hỗ trợ'}</td><td>${currency(shares[i]||0)}</td></tr>`).join('');
}
function openHrAssessmentSummary(car,example=false){
 const a=car.assessment;
 let existing=example?null:state.rewards.find(row=>row.carId===car.id);
 const sampleInputs={result:a.resultIndex,grade:'B',before:a.before.rpn,after:a.after.rpn,people:2,clear:!!car.report?.why&&!!car.report?.preventive,onTime:a.completedDate<=car.due,category:'other'};
 const proposal=example?{inputs:sampleInputs,people:a.participants.map((name,i)=>({name,role:i?'support':'direct'})),...calculateReward(sampleInputs)}:existing||createAutomaticRewardProposal(car,false);
 if(!proposal){modal('Tổng kết xét thưởng','<p>Chưa có phiếu đánh giá đã ký để lập tổng kết.</p>');return;}
 const people=proposal.people,signed=!!proposal.confirmed,editable=!signed&&(example||carSharedActor?.canSignReward);
 let revision=example?null:carSharedRevision;
 const inputs=proposal.inputs,actualCause=!!((car.report?.why||car.cause)?.trim()&&(car.report?.preventive||car.action)?.trim());
 const limit=car.initialMonitoringEnd||car.monitoringEnd||car.due;
 const systemInputs={...inputs,carId:null,clear:actualCause,onTime:!!a.completedDate&&!!limit&&a.completedDate<=limit,before:a.before?.rpn,after:a.after?.rpn,people:people.length,causePolicyVersion:0};
 const automatic=proposal.automaticReview||{inputs:systemInputs,total:calculateReward(systemInputs).total};
 const clear=signed?inputs.clear:proposal.hrReviewed?inputs.clear:systemInputs.clear;
 const onTime=signed||proposal.hrReviewed?inputs.onTime:systemInputs.onTime;
 const needsCause=!example&&Number(inputs.causePolicyVersion)===1;
 const signature=signed?esc(proposal.confirmedBy)+' · '+esc(new Date(proposal.confirmedAt||proposal.confirmedDate).toLocaleString('vi-VN')):'Chờ HR ký tổng kết';
 const note=proposal.hrReviewed||signed?proposal.note||'':proposal.adjustment?.reason||'';
 const condition=(name,label,checked,locked)=>`<label class="reward-condition"><input type="checkbox" name="${name}" ${checked?'checked':''} ${locked||!editable?'disabled':''}> ${label}</label>`;
 const hrSummary=`<form id="hrRewardDecision" class="reward-original">
  <h3>1. Điều kiện thưởng:</h3>
  ${condition('clear','CAR phải xác định rõ được nguyên nhân và hành động khắc phục',clear)}
  ${condition('onTime','Thời gian kết thúc không vượt quá thời gian ghi trong báo cáo HĐKP',onTime)}
  ${condition('ratio','RPN sau đánh giá lại ≤ 50% so với RPN ban đầu',hrRewardRatioPass(signed?inputs:systemInputs),true)}
  <small>RPN ban đầu ${esc(a.before?.rpn)} · RPN sau đánh giá lại ${esc(a.after?.rpn)}</small>
  <h3>2. Mức thưởng từng cá nhân tham gia</h3>
  <table><thead><tr><th>Họ và tên</th><th>Vai trò</th><th>Mức thưởng</th></tr></thead><tbody data-shares>${hrRewardRows(people,people.map(p=>p.amount))}</tbody></table>
  <p>Hệ thống đề xuất <b>${currency(automatic.total)}</b> · <span data-total-label>${signed?'HR đã ghi nhận':'Tổng sau xem xét'}</span> <b data-total>${currency(proposal.total)}</b></p>
  <p data-reasons aria-live="polite"></p>
  ${editable?`${needsCause?'<details><summary>HR xác minh căn cứ về nguyên nhân</summary>'+causeRewardFields(car,inputs.causeReview)+'</details>':''}
  <label class="reward-condition"><input type="checkbox" name="adjust" ${proposal.adjustment?'checked':''}> Điều chỉnh số tiền đề xuất</label>
  <label data-amount-label>Tổng tiền sau điều chỉnh (đồng)<input type="number" name="amount" min="0" step="1" value="${esc(proposal.adjustment?.amount??automatic.total)}"></label>
  <label>Ghi nhận của HR / Lý do điều chỉnh<textarea name="note" rows="2" maxlength="5000">${esc(note)}</textarea></label>`:signed?'<p>Ghi nhận của HR: '+esc(note)+'</p>':''}
  <p><b>Chữ ký HR</b> · <span data-hr-signature>${signature}</span></p>
  ${proposal.hrSignature?`<img alt="Chữ ký HR" height="60" src="/api/car/reward-signature-image?car=${encodeURIComponent(car.id)}&amp;version=${encodeURIComponent(proposal.hrSignature.assessmentVersion)}">`:''}
  </form>`;
 modal('STC-FR-04-07 · Tổng kết xét thưởng',`<section id="hrRewardDossier">${assessmentDocumentMarkup(car,car.id,'',true,hrSummary)}</section>
  <div class="mail-summary-actions"><span class="mail-sign-status" role="status">${signature}</span>${editable?`<button type="submit" form="hrRewardDecision" class="primary">${example?'HR ký thử tổng kết xét thưởng':'HR ký tổng kết xét thưởng'}</button>`:''}</div>`);
 const dossier=$('#hrRewardDossier');dossier.querySelector('.assessment-toolbar')?.remove();
 if(!example)dossier.querySelector('.document-demo')?.remove();
 appendAssessmentCar(dossier,car);
 const form=$('#hrRewardDecision'),reasons=form.querySelector('[data-reasons]');
 if(!editable){reasons.textContent=(proposal.reasons||[]).join(' · ');return;}
 const fields=form.elements,status=$('#modalBody .mail-sign-status'),button=$('#modalBody .mail-summary-actions button');
 function review(){
  const values={...inputs,clear:fields.clear.checked,onTime:fields.onTime.checked,people:people.length};
  if(needsCause){
   const evidence=readCauseRewardReview(car,form);
   evidence.reviewerId=carSharedActor.actor.id;evidence.reviewerName=carSharedActor.actor.name;
   values.causeReview=evidence;
  }
  const checked=example?values:rewardInputsFromCar(car,values);
  const base=calculateReward(checked);
  const amount=fields.adjust.checked?fields.amount.valueAsNumber:base.total;
  const adjusted=fields.adjust.checked&&amount!==base.total;
  const calc=adjusted?rewardAdjustedCalculation(base,{amount,reason:fields.note.value.trim()||'Xem trước điều chỉnh'},people.length):base;
  return {checked,base,calc,adjusted,changed:adjusted||fields.clear.checked!==automatic.inputs.clear||fields.onTime.checked!==automatic.inputs.onTime};
 }
 function preview(){
  form.querySelector('[data-amount-label]').hidden=!fields.adjust.checked;
  fields.amount.disabled=!fields.adjust.checked;fields.amount.required=fields.adjust.checked;
  try{
   const {calc,changed}=review();fields.note.required=changed;
   form.querySelector('[data-shares]').innerHTML=hrRewardRows(people,calc.shares);
   form.querySelector('[data-total]').textContent=currency(calc.total);
   reasons.textContent=calc.reasons.join(' · ');return true;
  }catch(error){form.querySelector('[data-total]').textContent='—';form.querySelector('[data-shares]').innerHTML=hrRewardRows(people,[]);reasons.textContent=error.message;return false;}
 }
 form.oninput=preview;preview();
 form.onsubmit=async event=>{
  event.preventDefault();if(button.disabled||!preview()||!form.reportValidity())return;
  const {checked,base,calc,adjusted,changed}=review(),comment=fields.note.value.trim();
  if(changed&&!comment){fields.note.focus();status.textContent='Nhập lý do điều chỉnh trước khi ký.';return;}
  button.disabled=true;
  if(example){for(const field of fields)field.disabled=true;const label='HR đã ký thử · '+currency(calc.total);status.textContent=label;form.querySelector('[data-hr-signature]').textContent=label;form.querySelector('[data-total-label]').textContent='HR đã ghi nhận (mẫu)';button.textContent='Đã ký thử';return;}
  try{
   if(carSharedRevision!==revision||carSharedChanged||carSharedPending||carSharedError)throw Error('Hồ sơ đã thay đổi hoặc chưa lưu xong. Mở lại phiếu trước khi ký.');
   const record={...proposal,...calc,inputs:checked,hrReviewed:true,automaticReview:automatic,automaticTotal:automatic.total,
    adjustment:adjusted?{amount:calc.total,reason:comment}:null,note:comment||'HR xác nhận theo kết quả xét thưởng.',people:people.map((p,i)=>({...p,amount:calc.shares[i]||0})),version:(existing?.version||0)+1};
   if(existing){state.rewardHistory.push(carCopy(existing));state.rewards[state.rewards.findIndex(r=>r.id===existing.id)]=record;}else state.rewards.push(record);
   await carSharedFlush();if(carSharedError)throw Error(carSharedError);
   if(carSharedRevision!==revision+1)throw Error('Hồ sơ đã cập nhật. Mở lại phiếu trước khi ký.');
   revision=carSharedRevision;existing=state.rewards.find(r=>r.id===record.id);
   const response=await carSharedRequest('sign-reward-summary',{car:car.id,assessmentVersion:a.version,rewardId:record.id,revision,result:calc.total>0?'award':'none',note:record.note});
   carSharedApply(response);openHrAssessmentSummary(state.cars.find(row=>row.id===car.id));
  }catch(error){status.textContent=error.message;button.disabled=false;}
 };
}
