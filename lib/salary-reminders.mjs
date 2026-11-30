import {addMonths,date} from './goals-domain.mjs';
export function salaryReminderPlan(e,today=new Date(Date.now()+7*3600000).toISOString().slice(0,10)){
 const review=e.salaryNextReview;
 if(e.status!=='Đang làm'||e.sample||e.testMode||e.id==='SAMPLE-WALK'||(!date(review)||!review.endsWith('-01'))||review<'2027-01-01')return null;
 const first=addMonths(review,-1),d=new Date(review+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-7);const second=d.toISOString().slice(0,10);
 const round=today>=first&&today<second?1:today>=second&&today<review?2:0;
 return round?{employeeId:e.id,name:e.name,review,round,due:round===1?first:second,expires:round===1?second:review}:null;
}
export function salaryReminderMail(p,base){
 const cutoff=p.review.slice(0,7)==='2027-01'?'2026-12-15':addMonths(p.review,-1).slice(0,8)+'15';
 return {subject:`[NHÂN SỰ SHINTUNG] Nhắc xét tăng bậc lần ${p.round}/2 / 晉級提醒 ${p.round}/2 — ${p.employeeId}`,
 body:[`PHÒNG NHÂN SỰ / 人事部 — Nhắc xét tăng bậc lần ${p.round}/2 / 晉級提醒 ${p.round}/2`, `Nhân viên / 員工: ${p.employeeId} — ${p.name}`,`Ngày tăng bậc theo kế hoạch / 預定晉級日: ${p.review}`,`Hạn chốt điểm Mục tiêu (Khối văn phòng) / 目標積分截止日（辦公部門）: ${cutoff}`,
 p.review==='2027-01-01'?'Kỳ 01/01/2027 chưa áp dụng điểm Mục tiêu. / 2027/01/01 週期不適用目標積分。':'HR kiểm tra điểm đã nghiệm thu đúng hạn và các tiêu chí khác, chuẩn bị hồ sơ xét tăng bậc. / 人事請核對截止日前驗收的積分及其他標準，準備晉級審核文件。',
 'Ngày tăng bậc là kế hoạch, không tự xác nhận đã nâng bậc. / 晉級日期為計畫，不會自動確認已晉級。',`Mở Danh sách nhân viên / 開啟員工名單: ${base}`].join('\n')};
}
// One durable key per employee, planned review, round and HR recipient.
export async function runSalaryReminders(employees,recipients,today,base,io){
 const plans=employees.map(e=>salaryReminderPlan(e,today)).filter(Boolean),wanted=new Map();
 for(const p of plans)for(const recipient of [...new Set(recipients.map(x=>x.toLowerCase()))]){const key=JSON.stringify([p.employeeId,p.review,p.round,recipient]);wanted.set(key,{...p,recipient,key,...salaryReminderMail(p,base)});}
 let created=0,sent=0,uncertain=0,skipped=0;
 for(const job of wanted.values())if(await io.insert(job))created++;
 const queued=await io.queued();
 for(const job of queued)if(!wanted.has(job.key)){await io.skip(job);skipped++;}
 const ready=queued.filter(j=>wanted.has(j.key)).slice(0,30);
 const blocked=ready.length?await io.senderReady():null;
 if(!blocked)for(const job of ready){if(!await io.claim(job))continue;let receipt=null;try{receipt=await io.send(job);}catch{}await io.settle(job,receipt);if(receipt)sent++;else uncertain++;}
 return {checkedDate:today,planned:plans.length,created,sent,uncertain,skipped,queued:ready.length-sent-uncertain,blocked:blocked||(!recipients.length?'Chưa có người nhận mang vai trò HR đang hoạt động.':null)};
}

// Vietnam UTC+7: only dispatch salary reminders from 08:00 (inclusive) to 09:00 (exclusive).
export function salaryMailWindow(at=new Date()){const hour=new Date(new Date(at).getTime()+7*3600000).getUTCHours();return hour===8;}
