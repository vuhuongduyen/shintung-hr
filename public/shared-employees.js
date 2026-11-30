let masterEmployees=null,masterQuery='',masterBlock='all',masterSelected='';
const masterSelection=new Set();
function masterBlockName(v){return gt(v==='office'?'masterOffice':v==='production'?'masterProduction':'masterUnclassified');}
function openEmployeeMaster(id){adminTab='employees';go('admin');if(id)loadEmployeeMaster().then(()=>editMasterEmployee(id));}
async function loadEmployeeMaster({background=false}={}){try{const d=await gApi('master');if(page!=='admin'||adminTab!=='employees')return;if(background&&siteRefreshBlocked())return;const changed=JSON.stringify(masterEmployees)!==JSON.stringify(d);if(masterEmployees?.actor?.id&&masterEmployees.actor.id!==d.actor?.id)masterSelection.clear();masterEmployees=d;if(background&&$('#masterTable')){if(changed)sitePreserveView(renderMasterDirectory);siteRefreshNotice('');return;}renderMasterDirectory();}catch(e){if(page!=='admin'||adminTab!=='employees')return;if(e.message==='GOAL_FORBIDDEN'||e.message==='GOAL_AUTH'){masterEmployees=null;background=false;}if(background){siteRefreshNotice(gt('autoRefreshError'));return;}if($('#adminPanel'))$('#adminPanel').innerHTML=`<div role="alert" class="hr-error">${gt(e.message)}</div><button onclick="loadEmployeeMaster()">${gt('retry')}</button>`;}}
function selectMasterEmployee(id,checked){
 if(id){if(checked===false)masterSelection.delete(id);else masterSelection.add(id);}
 const valid=new Set(masterEmployees.employees.map(e=>e.id));
 for(const id of masterSelection)if(!valid.has(id))masterSelection.delete(id);
 masterSelected=masterSelection.size===1?[...masterSelection][0]:'';
 const person=masterEmployees.employees.find(e=>e.id===masterSelected);
 for(const row of document.querySelectorAll('#masterTable [data-master-row]')){
  const selected=masterSelection.has(row.dataset.masterRow);
  row.classList.toggle('master-selected',selected);
  row.querySelector('[name=masterPick]').checked=selected;
 }
 $('#masterPromote').disabled=!masterSelection.size;
 $('#masterEdit').disabled=!person;
 $('#masterCancel').disabled=!person||!!person.profileCancelled;
 $('#masterDelete').disabled=!person;
 $('#masterSelectionCount').textContent=gt('masterSelectedCount')+': '+masterSelection.size;
}
function confirmMasterAction(action){
 const person=masterEmployees.employees.find(e=>e.id===masterSelected);
 if(!person)return;
 const cancel=action==='cancel';
 const title=cancel?'Hủy hồ sơ nhân viên':'Xóa hồ sơ nhân viên';
 const message=cancel?'Hồ sơ sẽ ngừng sử dụng. Lịch sử của nhân viên vẫn được lưu.':'Hồ sơ sẽ bị xóa vĩnh viễn khỏi danh mục nhân viên.';
 gForm(title,`<p><strong>${esc(person.id)} · ${esc(person.name)}</strong></p><p>${message}</p>`,cancel?'Xác nhận hủy hồ sơ':'Xác nhận xóa',async()=>{
  await gApi('master-'+action,{id:person.id,name:person.name,revision:person.revision});
  masterSelection.delete(person.id);masterSelected='';hrUpdatedAt=0;
  await loadEmployeeMaster();
 });
}
function renderMasterDirectory(){$('#adminPanel').innerHTML=`<section class="panel master-directory"><div class="panelbody"><div class="master-toolbar"><input id="masterSearch" aria-label="${gt('employeeSearch')}" placeholder="${gt('employeeSearch')}" value="${esc(masterQuery)}"><select id="masterBlock" aria-label="${gt('masterBlock')}">${['all','office','production','unclassified'].map(k=>`<option value="${k}" ${k===masterBlock?'selected':''}>${k==='all'?gt('masterAll'):masterBlockName(k)}</option>`).join('')}</select><button id="masterEdit" disabled>Sửa</button><button id="masterPromote" disabled>${gt('promote')}</button><button id="masterCancel" disabled>Hủy</button><button class="danger" id="masterDelete" disabled>Xóa</button><button id="masterAdd">${gt('masterAdd')}</button><button id="masterImport">${gt('masterImport')}</button></div><div class="goal-actions"><span id="masterSelectionCount"></span></div><div id="masterTable"></div></div></section>${geExtensionSampleCard(masterEmployees.sampleReassessment)}`;$('#masterSearch').oninput=e=>{masterQuery=e.target.value;renderMasterTable();};$('#masterBlock').onchange=e=>{masterBlock=e.target.value;renderMasterTable();};$('#masterAdd').onclick=()=>editMasterEmployee();$('#masterImport').onclick=()=>importMasterEmployees();
 $('#masterPromote').onclick=masterBatchPromotion;
 $('#masterEdit').onclick=()=>editMasterEmployee(masterSelected);
 $('#masterCancel').onclick=()=>confirmMasterAction('cancel');
 $('#masterDelete').onclick=()=>confirmMasterAction('delete');
 $('#masterTable').onclick=event=>{
  const row=event.target.closest('[data-master-row]');
  if(!row)return;
  if(event.target.closest('details,label,input'))return;
  selectMasterEmployee(row.dataset.masterRow,!masterSelection.has(row.dataset.masterRow));
  if(event.target.closest('[data-master-leave]'))masterLeave(row.dataset.masterRow);
 };
 $('#masterTable').onchange=event=>{if(event.target.name==='masterPick')selectMasterEmployee(event.target.closest('[data-master-row]').dataset.masterRow,event.target.checked);};
 renderMasterTable();}
function renderMasterTable(){const rows=masterEmployees.employees.filter(e=>(masterBlock==='all'||e.workBlock===masterBlock)&&geNormalize(e.id+' '+e.name+' '+e.department).includes(geNormalize(masterQuery)));$('#masterTable').innerHTML=`<div class="tablewrap"><table class="master-profile-table"><colgroup><col class="master-col-name"><col class="master-col-block"><col class="master-col-dept"><col class="master-col-date" span="3"><col class="master-col-reassessment"><col class="master-col-points"><col class="master-col-contract"><col class="master-col-actions"></colgroup><thead><tr>${['employee','masterBlock','masterDepartment','joined','masterLast','masterNext','reassessmentColumn','profileGoalPoints','masterContract','masterActions'].map(k=>`<th>${gt(k)}${k==='profileGoalPoints'?`<small class="master-points-key"><span class="master-earned">${gt('profileEarned')}</span> / <span class="master-missing">${gt('profileMissing')}</span></small>`:''}</th>`).join('')}</tr></thead><tbody>${rows.map(e=>`<tr data-master-row="${esc(e.id)}"><td><label class="master-pick"><input type="checkbox" name="masterPick" aria-label="${esc(e.id+' · '+e.name)}"><span translate="no"><b>${esc(e.name)}</b><small>${esc(e.id)}</small></span></label>${e.profileCancelled?'<small class="badge">Đã hủy</small>':''}</td><td>${masterBlockName(e.workBlock)}</td><td>${e.departmentId?esc(e.department):gt('trackingDepartmentUnlinked')}<small>${esc(e.title||'')}</small></td><td>${gDate(e.hire)}</td><td>${gDate(e.salaryLastReview)}</td><td>${gDate(e.salaryNextReview)}</td><td>${geReassessmentCell(e.goalSummary?.reassessment)}</td><td>${masterGoalPoints(e)}</td><td>${masterContractCell(e)}</td><td><div class="master-row-actions"><button type="button" data-master-leave="${esc(e.id)}">${gt('leaveManage')}</button></div></td></tr>`).join('')||`<tr><td colspan="10">${gt('emptyEmployees')}</td></tr>`}</tbody></table></div>`;selectMasterEmployee();}
function masterAssessmentInfo(e,full=false){const p=e.assessment;if(!p)return '';if(p.error)return `<small class="hr-assessment-warning">${esc(p.error)}</small>`;if(!p.eligible)return `<small>${gt(p.reason==='Đã nghỉ'?'masterInactive':'masterNoAssessment')}</small>`;return `<small>${gt('masterAssessmentBegin')}: ${gDate(p.begin)} · ${gt('masterAssessmentEnd')}: ${gDate(p.end)}</small>${full?`<small>${gt('masterAssessmentSubmit')}: ${gDate(p.submitDue)} · ${gt('masterAssessmentHr')}: ${gDate(p.hrDue)}</small><small>${gt('masterAssessmentSaved')}</small>`:''}`;}
function masterContractCell(e){const title=esc(e.contractType)||gt('masterContractMissing');const info=masterAssessmentInfo(e);return info?`<details class="master-contract-detail"><summary><span>${title}</span><span class="master-disclosure-arrow" aria-hidden="true">▸</span></summary>${info}</details>`:title;}

function editMasterEmployee(id){const e=masterEmployees.employees.find(x=>x.id===id)||{status:'Đang làm',workBlock:'',masterUserId:'',contractType:''};const options=[...new Set(['','HĐ thử việc','HĐ 6 tháng','HĐ 36 tháng','HĐ không xác định thời hạn',e.contractType||''])];
 gForm(id?'Sửa hồ sơ cá nhân':gt('masterAdd'),`<div class="master-profile-fields"><div class="goal-grid">${gField('id','masterId',e.id)}${gField('name','masterName',e.name)}${gField('hire','joined',e.hire,'date')}${gSelect('workBlock','masterBlock',[{id:'office',name:gt('masterOffice')},{id:'production',name:gt('masterProduction')}],e.workBlock)}${directoryDepartmentField(e,masterEmployees.departments,true)}${gField('title','masterJob',e.title,'text',false)}${gSelect('status','masterStatus',[{id:'Đang làm',name:gt('masterActive')},{id:'Đã nghỉ',name:gt('masterInactive')}],e.status)}<div>${gSelect('masterUserId','masterAccount',masterEmployees.contacts,e.masterUserId,false)}<small>${gt('masterAccountHint')}</small></div>${gField('salaryLastReview','masterLast',e.salaryLastReview,'date',false)}${gField('salaryNextReview','masterNext',e.salaryNextReview,'date',false)}</div><p class="hint">${gt('masterDatesHint')}</p>${id?`<div class="profile-goal-summary"><div class="master-points-line"><b>${gt('profileGoalPoints')}</b>${masterGoalPoints(e)}</div><p class="hint">${gt('profilePointsHint')}</p></div>`:''}<details><summary>${gt('masterContract')}</summary><div class="goal-grid">${gSelect('contractType','masterContract',options.filter(Boolean).map(x=>({id:x,name:x})),e.contractType,false)}${gField('months','masterMonths',e.months,'number',false)}${gField('conditionalMonths','masterConditional',e.conditionalMonths,'number',false)}${gField('actualEffective','masterEffective',e.actualEffective,'date',false)}${gField('actualEnd','masterEnd',e.actualEnd,'date',false)}${gField('actualIteration','masterIteration',e.actualIteration,'number',false)}</div><p>${gt('masterContractHint')}</p><p class="hint">${gt('masterIterationHint')}</p><div class="master-assessment-preview">${masterAssessmentInfo(e,true)}</div></details></div>`,'Lưu hồ sơ nhân viên',async f=>{const value=Object.fromEntries(f);await gApi('master-save',{value,revision:e.revision||0});hrUpdatedAt=0;await loadEmployeeMaster();});const form=$('#goalForm');
 if(id)form.elements.namedItem('id').readOnly=true;
 form.addEventListener('invalid',event=>{
  const section=event.target.closest('details');
  if(section)section.open=true;
 },true);
 for(const k of ['months','conditionalMonths'])$('#goalForm [name='+k+']').step='0.1';$('#goalForm [name=actualIteration]').min='0';$('#goalForm [name=actualIteration]').step='1';
 const last=$('#goalForm [name=salaryLastReview]'),next=$('#goalForm [name=salaryNextReview]'),hire=$('#goalForm [name=hire]');let manualNext=Boolean(e.salaryNextReview);next.oninput=()=>{manualNext=Boolean(next.value);};const preview=()=>{if(manualNext||id)return;if(last.value){const d=new Date(last.value+'T12:00:00Z'),day=d.getUTCDate();d.setUTCDate(1);d.setUTCFullYear(d.getUTCFullYear()+2);d.setUTCDate(Math.min(day,new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()));next.value=d.toISOString().slice(0,10);}else if(hire.value){const d=new Date(hire.value+'T00:00:00Z');next.value=new Date(Date.UTC(d.getUTCFullYear()+2,d.getUTCMonth(),1)).toISOString().slice(0,10);}else next.value='';};last.onchange=preview;hire.onchange=preview;preview();
}
function importMasterEmployees(){gForm(gt('masterImport'),`<p>${gt('masterImportHint')}</p><textarea name="rows" rows="10" required placeholder="${gt('masterImportColumns')}"></textarea><div id="masterImportProgress"></div>`,gt('masterImport'),async f=>{const lines=String(f.get('rows')).trim().split(/\r?\n/).filter(Boolean),rows=lines.map(line=>{const [id,name,hire,block,department,title,last,next]=line.split('\t');const parse=v=>{v=(v||'').trim();const a=v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);return a?a[3]+'-'+a[2].padStart(2,'0')+'-'+a[1].padStart(2,'0'):v;};const old=masterEmployees.employees.find(x=>x.id===id?.trim());return {old,value:{...old,departmentId:'',id:id?.trim(),name:name?.trim(),hire:parse(hire),workBlock:['office','Văn phòng','Khối văn phòng','辦公'].includes(block?.trim())?'office':['production','Sản xuất','Khối sản xuất','生產'].includes(block?.trim())?'production':'',department:department?.trim(),title:title?.trim(),salaryLastReview:parse(last),salaryNextReview:parse(next),status:old?.status||'Đang làm',masterUserId:old?.masterUserId||''}};});if(rows.length>500||rows.some(x=>!x.value.id||!x.value.name||!x.value.workBlock)||new Set(rows.map(x=>x.value.id)).size!==rows.length)throw Error('MASTER_REQUIRED');let count=0;for(const r of rows){try{await gApi('master-save',{value:r.value,revision:r.old?.revision||0});count++;$('#masterImportProgress').textContent=count+' / '+rows.length;}catch(e){await loadEmployeeMaster();throw Error(gt('masterImportPartial')+' '+count+'/'+rows.length+' · '+r.value.id+' · '+gt(e.message));}}hrUpdatedAt=0;await loadEmployeeMaster();});}
const adminBeforeEmployees=admin;admin=function(){if(adminTab!=='employees'){adminBeforeEmployees();return;}document.body.classList.add('hr-directory-workspace');$('#content').innerHTML=head(gt('masterTitle'),gt('masterIntro'))+`<div id="adminPanel">${gt('loading')}</div>`;const cached=goalSnapshotForAccount(masterEmployees);if(cached)renderMasterDirectory();else masterEmployees=null;loadEmployeeMaster({background:cached});};
const editHrEmployeeBeforeMaster=editHrEmployee;editHrEmployee=function(id){openEmployeeMaster(id);};
const profileBeforeMaster=gProfile;gProfile=function(id){openEmployeeMaster(id);};

function masterLeave(id){const e=masterEmployees.employees.find(x=>x.id===id),p=e;if(!e)return;let rows=(p?.leavePeriods||[]).map(x=>({...x,editing:false}));if(!rows.length)rows.push({kind:'maternity',start:'',end:'',editing:true});
 gForm(gt('leaveManage')+' · '+e.name,`<p>${gt('leaveIntro')}</p><div id="geLeaveRows"></div><button type="button" id="geLeaveAdd">${gt('leaveAdd')}</button>`+gArea('reason','leaveReason','')+`<p class="hint">${gt('leaveAuditHint')}</p>`,gt('saveSettings'),async f=>{await gApi('master-leave',{id,revision:p?.revision||0,periods:rows.map(({editing,...period})=>period),reason:f.get('reason')});hrUpdatedAt=0;await loadEmployeeMaster();});
 $('#goalForm').classList.add('ge-leave-form');
 const render=()=>{$('#geLeaveRows').innerHTML=rows.map((x,i)=>`<div class="ge-leave-row" data-leave-row="${i}"><label>${gt('leaveKind')}<select data-leave-field="kind" ${x.editing?'':'disabled'}><option value="maternity" ${x.kind==='maternity'?'selected':''}>${gt('leaveMaternity')}</option><option value="long-term" ${x.kind==='long-term'?'selected':''}>${gt('leaveLong')}</option></select></label><label>${gt('leaveStart')}<input required type="date" ${x.editing?'':'readonly'} value="${esc(x.start)}" data-leave-field="start"></label><label>${gt('leaveEnd')}<input required type="date" ${x.editing?'':'readonly'} value="${esc(x.end)}" min="${esc(x.start)}" data-leave-field="end"></label><div class="ge-leave-actions"><button type="button" data-leave-edit="${i}" ${x.editing?'disabled':''}>${gt(x.editing?'leaveEditing':'leaveEdit')}</button><button type="button" data-leave-remove="${i}">${gt('leaveRemove')}</button></div></div>`).join('')||`<p>${gt('leaveNone')}</p>`;};
 $('#geLeaveRows').onchange=ev=>{const field=ev.target.dataset.leaveField,index=ev.target.closest('[data-leave-row]')?.dataset.leaveRow;if(field&&index!=null){rows[Number(index)][field]=ev.target.value;if(field==='start')ev.target.closest('[data-leave-row]').querySelector('[data-leave-field="end"]').min=ev.target.value;}};
 $('#geLeaveRows').onclick=ev=>{const edit=ev.target.closest('[data-leave-edit]');if(edit){const i=Number(edit.dataset.leaveEdit);rows[i].editing=true;render();$('#geLeaveRows').querySelector('[data-leave-row="'+i+'"] [data-leave-field="end"]').focus();return;}const b=ev.target.closest('[data-leave-remove]');if(b){rows.splice(Number(b.dataset.leaveRemove),1);render();}};
 $('#geLeaveAdd').onclick=()=>{rows.push({kind:'maternity',start:'',end:'',editing:true});render();};render();
}


function masterGoalPoints(e){const s=e.goalSummary;if(!s)return masterDisclosure(gt('cycleUnset'));if(s.status==='notApplicable')return masterDisclosure(gt('profileNotApplicable'));return `<span class="master-points"><b class="master-earned" aria-label="${gt('profileEarned')}">${gNum(s.earned)}</b> / ${s.status==='ready'?`<b class="${s.missing>0?'master-missing':'master-earned'}" aria-label="${gt('profileMissing')}">${gNum(s.missing)}</b>`:`<span>—</span>${masterDisclosure(gt('profileMissing')+': '+gt(s.status==='exempt'?'initialExempt':'cycleUnset'))}`}</span>`;}


function masterDisclosure(text){return `<details class="master-disclosure"><summary aria-label="${gt('profileExplain')}" title="${gt('profileExplain')}"><span class="master-disclosure-arrow" aria-hidden="true">▸</span></summary><small>${text}</small></details>`;}

async function masterBatchPromotion(){
 try{
 const ids=[...masterSelection];if(!ids.length)return;
 const data=await gApi('bootstrap'),latest=await gApi('master');masterEmployees=latest;
 const entries=ids.map(id=>{const employee=latest.employees.find(e=>e.id===id),profile=data.profiles.find(p=>p.id===id);return {id,employee,profile,earliest:profile?.reassessment?.date||profile?.cycle?.end,done:false,error:''};});
 const invalid=entries.filter(x=>!x.profile?.cycle||!x.employee||x.employee.profileCancelled||x.employee.status!=='Đang làm');
 if(invalid.length)throw Error(gt('batchUnavailable')+': '+invalid.map(x=>x.employee?.name||x.id).join(', '));
 gForm(gt('promote')+' ('+entries.length+')',`<p>${gt('promotionMasterHelp')}</p><p>${gt('batchPromotionHelp')}</p>`+gField('date','date',gToday(),'date')+gArea('note','note')+`<div class="tablewrap"><table><thead><tr>${['employee','originalReview','nextReview','cutoffStatus','status'].map(k=>`<th>${gt(k)}</th>`).join('')}</tr></thead><tbody>${entries.map((x,i)=>`<tr><td translate="no">${esc(x.id+' · '+x.employee.name)}</td><td>${gDate(x.profile.cycle.end)}</td><td>${gDate(x.earliest)}</td><td>${geCheck(x.profile.reviewCheck)}</td><td id="batchPromotionStatus${i}">${gt('pending')}</td></tr>`).join('')}</tbody></table></div><label><input type="checkbox" name="confirmed" required>${gt('confirmPromotion')}</label>`,gt('promote'),async f=>{
 const date=String(f.get('date')),note=String(f.get('note')).trim();
 if(!date||date>gToday()||!note||!f.has('confirmed')||entries.some(x=>!x.done&&date<x.earliest))throw Error('GOAL_DATE_INVALID');
 for(const [i,x] of entries.entries()){
 if(x.done)continue;
 try{await gApi('cycle',{id:x.id,revision:x.profile.revision,action:'promote',date,note,confirmed:true,expectedReview:x.earliest});x.done=true;masterSelection.delete(x.id);x.error='';}catch(e){x.error=gt(e.message);}
 $('#batchPromotionStatus'+i).textContent=x.done?gt('saveSuccess'):x.error;
 }
 hrUpdatedAt=0;
 if(entries.some(x=>!x.done))throw Error(gt('batchPromotionPartial'));
 await loadEmployeeMaster();
 });
 }catch(e){toast(gt(e.message),'error');}
}
