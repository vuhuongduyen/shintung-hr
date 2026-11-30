// Local demonstration only. Never calls an API or writes employee records.
function geCycleDemoResult(row,action,date,note){
 if(row?.id!=='SAMPLE-WALK'||!row.sample||!row.cycle)throw Error('DEMO_ONLY');
 const end=row.cycle.end,next=row.cycle.nextReview||end;
 if(!['reassess','promote'].includes(action)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||!note.trim()||date<(action==='reassess'?next:end))throw Error('GOAL_DATE_INVALID');
 const future=(Number(end.slice(0,4))+2)+end.slice(4);
 return {action,date,note,start:action==='promote'?end:row.cycle.start,end:action==='promote'?future:end,next:action==='promote'?future:date,points:action==='promote'?0:Number(row.summary?.earned??row.reviewCheck?.earned??0),target:action==='promote'?10:row.reviewCheck?.target,archived:action==='promote'};
}
function geCycleDemo(action){
 if(action!=='promote')return;
 const row=geRows().find(r=>r.id==='SAMPLE-WALK'&&r.sample);if(!row?.cycle||!goalData.actor.isHr)return;
 const end=row.cycle.end,next=row.cycle.nextReview||end;
 const month=new Date(next+'T00:00:00Z');month.setUTCMonth(month.getUTCMonth()+1);
 const date=action==='promote'?end:month.toISOString().slice(0,10);
 const earned=Number(row.summary?.earned??row.reviewCheck?.earned??0);
 modal(gt('cycleDemoTitle'),`<h3 translate="no">${gText(row,row.name)}</h3><p class="note">${gt('cycleDemoNotice')}</p><div class="goal-actions"><button type="button" data-demo-mode="promote">${gt('promote')}</button></div><h4>${gt(action)}</h4><p>${gt(action==='promote'?'cycleDemoPromotion':'cycleDemoReassess')}</p><form id="cycleDemoForm" class="goal-form">${gField('date','date',date,'date')}${gArea('note','note',gt(action==='promote'?'cycleDemoDecision':'cycleDemoImprove'))}${action==='promote'?`<label><input type="checkbox" name="confirmed" required>${gt('cycleDemoConfirm')}</label>`:''}<p>${gt('cycleDemoClock')}: ${gDate(end)}</p><div role="alert" id="cycleDemoError"></div><div class="formfoot"><button type="button" id="cycleDemoClose">${gt('close')}</button><button type="submit" class="primary">${gt('cycleDemoRun')}</button></div></form><div id="cycleDemoResult" aria-live="polite"></div>`);
 $('#modalBody').querySelectorAll('[data-demo-mode]').forEach(b=>b.onclick=()=>geCycleDemo(b.dataset.demoMode));
 const dateInput=$('#cycleDemoForm').querySelector('[name=date]');dateInput.min=action==='promote'?end:next;if(action==='promote')dateInput.max=end;
 $('#cycleDemoClose').onclick=()=>$('#modal').close();
 $('#cycleDemoForm').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);try{
 if(action==='promote'&&!f.has('confirmed'))return;
 const result=geCycleDemoResult(row,action,String(f.get('date')),String(f.get('note')));
 const rows=[['cycleDemoPeriod',gDate(row.cycle.start)+' – '+gDate(end),gDate(result.start)+' – '+gDate(result.end)],['nextReview',gDate(next),gDate(result.next)],['cycleDemoPoints',gNum(earned),gNum(result.points)],['cycleDemoHistory',gt('cycleDemoCurrent'),gt(result.archived?'cycleDemoArchived':'cycleDemoRetained')]];
 $('#cycleDemoResult').innerHTML=`<h4>${gt('cycleDemoOutcome')}</h4><div class="tablewrap"><table class="ge-history"><thead><tr><th>${gt('cycleDemoItem')}</th><th>${gt('cycleDemoBefore')}</th><th>${gt('cycleDemoAfter')}</th></tr></thead><tbody>${rows.map(r=>`<tr><th>${gt(r[0])}</th><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table></div><p><b>${gt('note')}:</b> ${esc(result.note)}</p><p class="note">${gt('cycleDemoNoDecision')}</p><button type="button" id="cycleDemoReset">${gt('cycleDemoReset')}</button>`;
 $('#cycleDemoError').textContent='';$('#cycleDemoReset').onclick=()=>geCycleDemo(action);
 }catch(error){$('#cycleDemoError').textContent=gt('cycleDemoInvalid');}};
}
