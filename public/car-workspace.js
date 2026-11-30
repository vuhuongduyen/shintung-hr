// One entry for assigned CAR reports and their completion assessments.
const unifiedCarNav=navs.find(n=>n[0]==='assigned');if(unifiedCarNav)unifiedCarNav[2]='CAR & Phiếu đánh giá';
function carWorkspaceAssessment(c){
 const stage=assessmentWorkStage(c);
 if(stage==='signed'||c.assessmentCompletedAt){
  const signed=(state.rewards||[]).some(r=>String(r.carId)===String(c.id)&&r.confirmed);
  if(c.assessmentCompletedAt&&c.assessment&&typeof carSharedActor!=='undefined'&&carSharedActor?.canSignReward){
   return {mode:signed?'view':'summary',label:signed?'Xem tổng kết đã ký':'HR xét thưởng và ký tổng kết'};
  }
  return {mode:'view',label:'Xem phiếu đánh giá'};
 }
 if(stage==='unavailable')return {mode:'future',label:'Chưa đến bước đánh giá'};
 if(!assessmentActorCan(c,stage))return {mode:'readonly',label:'Xem phiếu đánh giá',hint:assessmentStageLabel(c)};
 if(stage==='examiner')return {mode:'edit',label:'Đánh giá kết quả và ký'};
 if(stage==='director')return {mode:'edit',label:'TGĐ xem xét và ký'};
 return {mode:'edit',label:c.assessment?.status==='returned'?'Bổ sung phiếu đánh giá':c.assessment?'Tiếp tục lập phiếu':'Lập phiếu đánh giá'};
}
function openCarWorkspaceAssessment(id,refresh=true){
 if(refresh&&typeof carSharedUseLatest==='function')carSharedUseLatest();
 const car=state.cars.find(row=>String(row.id)===String(id));
 if(!car||!carVisibleToAccount(car)){carReportAccessDenied();return;}
 const action=carWorkspaceAssessment(car);
 if(action.mode==='summary'||action.mode==='view'&&car.assessmentCompletedAt&&car.assessment&&carSharedActor?.canSignReward){openHrAssessmentSummary(car);return;}
 if(action.mode==='view'){viewCarAssessment(car.id);return;}
 if(action.mode==='readonly'){renderAssessmentWork(car,assessmentWorkStage(car));return;}
 if(action.mode==='edit')directAssessmentBase(car.id);
}
let carAssignedOwner='',carAssignedMode='all',carAssignedSearch='';
assigned=function(){
 const owners=[...new Set(state.cars.filter(c=>typeof carVisibleToAccount==='function'&&carVisibleToAccount(c)).map(c=>c.owner).filter(Boolean))];
 $('#content').innerHTML=head('CAR & Phiếu đánh giá','Theo dõi báo cáo CAR và lập, xem hoặc ký phiếu đánh giá kết quả trong cùng hồ sơ.')+`<div class="filters car-workspace-filters"><input id="assignedSearch" aria-label="Tìm hồ sơ CAR được giao" placeholder="Tìm số CAR, vấn đề hoặc người giám sát…" value="${esc(carAssignedSearch)}"><select id="assignee" aria-label="Chọn người giám sát"><option value="">Tất cả người giám sát (demo)</option>${owners.map(o=>`<option value="${esc(o)}" ${carAssignedOwner===o?'selected':''}>${esc(o)}</option>`).join('')}</select><select id="workStatus" aria-label="Tiến độ hồ sơ"><option value="all">Tất cả hồ sơ được giao</option><option value="report">Cần lập / đang lập CAR</option><option value="assessment">Phiếu đang đánh giá</option><option value="mine">Chờ tôi xử lý phiếu đánh giá</option><option value="signed">Đánh giá đã đủ chữ ký</option></select></div><div class="panel" id="assignedTable"></div>`;
 $('#workStatus').value=carAssignedMode;
 function list(){carAssignedOwner=$('#assignee').value;carAssignedMode=$('#workStatus').value;carAssignedSearch=$('#assignedSearch').value;const q=carAssignedSearch.trim().toLocaleLowerCase('vi-VN'),rows=state.cars.filter(c=>(typeof carVisibleToAccount==='function'&&carVisibleToAccount(c))&&(!carAssignedOwner||c.owner===carAssignedOwner)&&(!q||(code(c)+' '+c.title+' '+c.owner).toLocaleLowerCase('vi-VN').includes(q))&&(carAssignedMode==='all'||carAssignedMode==='report'&&c.status<=1||carAssignedMode==='assessment'&&['readonly','edit'].includes(carWorkspaceAssessment(c).mode)||carAssignedMode==='mine'&&['edit','summary'].includes(carWorkspaceAssessment(c).mode)||carAssignedMode==='signed'&&['view','summary'].includes(carWorkspaceAssessment(c).mode))).sort(compareCarNumbers);
 $('#assignedTable').innerHTML=`<div class="tablewrap"><table class="car-workspace-table"><thead><tr><th>Số CAR / Vấn đề</th><th>Người giám sát / Bộ phận</th><th>Đang xử lý</th><th>Báo cáo CAR</th><th>Phiếu đánh giá</th></tr></thead><tbody>${rows.map(c=>{const a=carWorkspaceAssessment(c);return `<tr><td><button class="idlink" onclick="detail(${c.id})">${esc(code(c))}</button><span class="secondary car-workspace-title" title="${esc(c.title)}">${esc(c.title)}</span></td><td><span translate="no">${esc(c.owner)}</span><span class="secondary">${esc(c.dept)}</span></td><td>${esc(carCurrentFlow(c,state).current?.label||'Đã kết thúc hồ sơ')}</td><td><button onclick="${c.status===0?'detail':'editReport'}(${c.id})">${c.status===0?'Tiếp nhận CAR':c.status===1?'Lập / bổ sung CAR':'Xem phiếu CAR'}</button></td><td>${a.mode==='future'?`<span class="hint">${esc(a.label)}</span>`:`<button ${a.hint?`title="${esc(a.hint)}"`: ''} class=" ${['edit','summary'].includes(a.mode)?'primary':''}" onclick="openCarWorkspaceAssessment(${c.id})">${esc(a.label)}</button>`}</td></tr>`;}).join('')||'<tr><td colspan="5" class="empty">Không có CAR phù hợp.</td></tr>'}</tbody></table></div>`;
 if(typeof sitePagerSchedule==='function')sitePagerSchedule();
 }
 $('#assignee').onchange=list;$('#workStatus').onchange=list;$('#assignedSearch').oninput=list;list();
};
const goBeforeUnifiedCar=go;
go=function(target,value='all'){if(target==='assessments'){carAssignedMode='assessment';goBeforeUnifiedCar('assigned',value);}else goBeforeUnifiedCar(target,value);};
const workspaceNavBeforeUnifiedCar=renderWorkspaceNav;
renderWorkspaceNav=function(){return workspaceNavBeforeUnifiedCar().replace(/<button\b[^>]*data-nav-route="assessments"[\s\S]*?<\/button>/g,'');};
const detailBeforeUnifiedCar=detail;
detail=function(id){detailBeforeUnifiedCar(id);const c=state.cars.find(c=>c.id===id),bar=$('#modalBody .dossier-toolbar');if(!c||!bar)return;const a=carWorkspaceAssessment(c);if(a.mode==='future')return;const existing=[...bar.querySelectorAll('button')].find(b=>/^(assessment|viewCarAssessment)\(/.test(b.getAttribute('onclick')||''));if(existing){existing.textContent=a.label;existing.setAttribute('onclick',`openCarWorkspaceAssessment(${id})`);}else{const button=document.createElement('button');button.textContent=a.label;button.onclick=()=>openCarWorkspaceAssessment(id);bar.prepend(button);}};
const editReportBeforeUnifiedCar=editReport;
editReport=function(id){editReportBeforeUnifiedCar(id);const c=state.cars.find(c=>c.id===id),actions=$('#content .pagehead .actions');if(!c||!actions)return;const a=carWorkspaceAssessment(c);if(a.mode==='future')return;const b=document.createElement('button');b.type='button';b.textContent=a.label;b.onclick=()=>openCarWorkspaceAssessment(id);actions.prepend(b);};
if(page==='assessments'){page='assigned';carAssignedMode='assessment';render();}else if(page==='assigned')render();else $('#nav').innerHTML=renderWorkspaceNav();
