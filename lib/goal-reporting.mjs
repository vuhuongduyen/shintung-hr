// Monthly reporting dates are anchored to the ORIGINAL project start day.
export const REPORT_POLICY_FROM='2026-11-26';
export const vnDay=(at=new Date().toISOString())=>new Date(new Date(at).getTime()+7*3600000).toISOString().slice(0,10);
const monthAt=(day,n)=>{const [y,m,d]=day.split('-').map(Number),first=new Date(Date.UTC(y,m-1+n,1)),last=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();first.setUTCDate(Math.min(d,last));return first.toISOString().slice(0,10);};
const shift=(day,n)=>new Date(Date.parse(day+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
export function reportPeriods(p,today=vnDay()){
 if(p.sample||!p.start||!['pending','active','changes','submitted','result-pending','completed','failed'].includes(p.status))return [];
 const finished=['completed','failed'].includes(p.status),end=finished?p.closedAt||(p.events||[]).filter(e=>e.action==='approve-result').at(-1)?.at||(p.events||[]).filter(e=>['accept','reject'].includes(e.action)).at(-1)?.at||p.updatedAt:null;
 // Closed legacy records without an end timestamp must not accrue new obligations.
 if(finished&&!end)return [];
 const stop=finished?vnDay(end):monthAt(today,1),rows=[];
 for(let n=1;n<=1200;n++){const due=monthAt(p.start,n);if(due>stop)break;if(due<REPORT_POLICY_FROM)continue;rows.push({month:due.slice(0,7),due,opens:monthAt(p.start,n-1),remindOn:shift(due,-7)});}
 return rows;
}
export function projectReporting(p,today=vnDay(),saved=[]){
 const rows=[];
 for(const period of reportPeriods(p,today))for(const m of p.members||[]){
 const report=(p.reports||[]).find(r=>r.userId===m.userId&&r.month===period.month),submitted=report?vnDay(report.at):null;
 const status=submitted?(submitted>period.due?'reportLate':'reportOnTime'):today>period.due?'reportOverdue':'reportPending';
 rows.push({...period,userId:m.userId,employeeId:m.employeeId,name:m.name,submitted,status,lateDays:Math.max(0,Math.round((Date.parse((submitted||today)+'T00:00:00Z')-Date.parse(period.due+'T00:00:00Z'))/86400000)),key:JSON.stringify([p.id,m.userId,period.due])});
 }
 // Durable observations survive late submission and project completion.
 for(const old of saved)if(old.projectId===p.id&&!rows.some(r=>r.key===old.key)){const report=(p.reports||[]).find(r=>r.userId===old.userId&&r.month===old.month);rows.push({...old,...(report?{submitted:vnDay(report.at),status:'reportLate'}:{})});}
 return rows;
}
export function reportSubmission(p,month,userId,at){
 if(p.sample)return {};
 const today=vnDay(at),n=(Number(month.slice(0,4))-Number(p.start.slice(0,4)))*12+Number(month.slice(5,7))-Number(p.start.slice(5,7)),due=n>0?monthAt(p.start,n):null;
 if(due&&due<REPORT_POLICY_FROM&&due<=today)return {reportDue:due,submittedDate:today,lateDays:0,reportPolicy:'legacy'};
 const period=reportPeriods(p,today).find(r=>r.month===month);
 if(!period||today<period.opens)throw Error('GOAL_REPORT_PERIOD');
 return {reportDue:period.due,submittedDate:today,lateDays:Math.max(0,Math.round((Date.parse(today)-Date.parse(period.due))/86400000)),reportPolicy:'start-anniversary-v1'};
}
export async function runGoalReporting(projects,people,employees,today,base,io){
 const wanted=new Map();let violations=0,missingRecipient=0;
 for(const p of projects.filter(p=>!p.sample&&!p.testMode))for(const r of projectReporting(p,today)){
  if(['reportLate','reportOverdue'].includes(r.status)){await io.recordIssue({...r,projectId:p.id,title:p.title,observedAt:today});violations++;}
  if(r.status!=='reportPending'||today<r.remindOn||today>r.due)continue;
  const employee=employees.find(e=>e.id===r.employeeId),person=people.find(u=>u.id===r.userId&&u.active);
  if(!employee||employee.status!=='Đang làm'||employee.workBlock!=='office')continue;
  if(!person?.email){missingRecipient++;continue;}
  const recipient=person.email.trim().toLowerCase(),key=r.key;
  wanted.set(key,{...r,key,recipient,projectId:p.id,subject:`[MỤC TIÊU / 目標] Nhắc báo cáo / 回報提醒 — ${r.due}`,body:[`Mục tiêu / 目標: ${p.title}`,`Người báo cáo / 回報人: ${r.name}`,`Kỳ báo cáo / 回報期: ${r.month}`,`Hạn báo cáo / 回報期限: ${r.due} (hết ngày, giờ Việt Nam / 越南時間當日結束)`,`Cập nhật: đã làm gì, khó khăn, việc tiếp theo; có thể đính kèm minh chứng. / 請填寫已完成工作、困難及下一步，可附上佐證。`,`Báo cáo trễ được ghi nhận trong kết quả mục tiêu; không tự trừ điểm. / 逾期回報將記錄於目標結果，不自動扣分。`,`Mở Mục tiêu → Báo cáo / 開啟目標 → 回報: ${base}`].join('\n')});
 }
 let created=0,sent=0,uncertain=0,skipped=0;
 for(const job of wanted.values())if(await io.insert(job))created++;
 const queued=await io.queued();for(const j of queued)if(!wanted.has(j.key)||wanted.get(j.key).recipient!==j.recipient){await io.skip(j);skipped++;}
 const ready=queued.filter(j=>wanted.has(j.key)&&wanted.get(j.key).recipient===j.recipient).slice(0,30),blocked=ready.length?await io.senderReady():null;
 if(!blocked)for(const job of ready){if(!await io.claim(job))continue;let receipt=null;try{receipt=await io.send(job);}catch{}await io.settle(job,receipt);if(receipt)sent++;else uncertain++;}
 return {checkedDate:today,created,sent,uncertain,skipped,queued:ready.length-sent-uncertain,violations,missingRecipient,blocked};
}
