import {isGoalHoliday} from './goal-working-days.mjs';
import {reportSubmission,projectReporting} from './goal-reporting.mjs';
// Pure goal workflow. Existing HR contracts and assessments are never modified.
export const POLICY='goals-2027-v1';
export const fail=(ok,code)=>{if(!ok)throw Error(code);};
const text=(v,max=5000)=>typeof v==='string'?v.trim().slice(0,max):'';
export const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')&&!Number.isNaN(Date.parse(v))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
export const isMember=(p,a)=>p.members.some(m=>m.userId===a.personId);
export const canSee=(p,a)=>a.isHr||p.ownerId===a.personId||isMember(p,a)||[p.reviewerId,p.approverId].includes(a.personId);
export const canEdit=(p,a)=>p.ownerId===a.personId||a.isHr;
export function scoreOptions(kind,mode,start,due){
 if(mode==='individual')return kind==='ai'?[1]:kind==='target'&&due>addMonths(start,3)?[2,3]:[2];
 const low=kind==='ai'?2:3,high=low+1;
 return due<=addMonths(start,6)?[low]:due>addMonths(start,12)?[high]:[low,high];
}
export function addMonths(value,n){if(!date(value))return '';const d=new Date(value+'T00:00:00Z'),day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+n);const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(day,last));return d.toISOString().slice(0,10);}
export function validatePlan(input,people,profiles){
 fail(['ai','process','target'].includes(input.kind)&&['individual','team'].includes(input.mode),'GOAL_PLAN_INVALID');
 const p={title:text(input.title,200),goal:text(input.goal),expectedResult:text(input.expectedResult),measure:text(input.measure),kind:input.kind,mode:input.mode,start:input.start,due:input.due,ownerId:input.ownerId,reviewerId:input.reviewerId,approverId:input.approverId};
 fail(p.title&&p.goal&&p.measure&&date(p.start)&&date(p.due)&&p.due>=p.start,'GOAL_PLAN_INVALID');
 if(p.mode==='individual'){const profile=profiles.find(x=>x.userId===p.ownerId);fail(profile,'GOAL_LINK_REQUIRED');const work=text(input.individualWork)||text(input.members?.find(m=>m.employeeId===profile.id)?.work)||p.goal;input={...input,members:[{employeeId:profile.id,work}]};}
 fail(Array.isArray(input.members)&&input.members.length>=1&&input.members.length<=30,'GOAL_MEMBERS_INVALID');
 p.members=input.members.map(m=>{const profile=profiles.find(x=>x.id===m.employeeId),person=people.find(x=>x.id===profile?.userId&&x.active);fail(person&&text(m.work),'GOAL_LINK_REQUIRED');return {employeeId:profile.id,userId:person.id,name:profile.name,work:text(m.work),leader:person.id===p.ownerId};});
 fail(new Set(p.members.map(m=>m.employeeId)).size===p.members.length&&new Set(p.members.map(m=>m.userId)).size===p.members.length,'GOAL_MEMBERS_INVALID');
 fail(p.members.some(m=>m.leader)&&(p.mode==='team'?p.members.length>=2:p.members.length===1),'GOAL_MEMBERS_INVALID');
 fail(people.some(u=>u.id===p.reviewerId&&u.active)&&people.some(u=>u.id===p.approverId&&u.active&&u.canApprove),'GOAL_REVIEWERS_INVALID');
 fail(!p.members.some(m=>[p.reviewerId,p.approverId].includes(m.userId)),'GOAL_SELF_APPROVAL');
 p.stages=Array.isArray(input.stages)?input.stages.map(s=>({id:text(s.id,100)||crypto.randomUUID(),name:text(s.name,200),weight:Number(s.weight)})):[];
 fail(p.stages.length<=20&&(!p.stages.length||p.stages.every(s=>s.name&&s.weight>0&&s.weight<=100)&&Math.abs(p.stages.reduce((n,s)=>n+s.weight,0)-100)<0.00001),'GOAL_STAGES_INVALID');
 fail(new Set(p.stages.map(s=>s.id)).size===p.stages.length,'GOAL_STAGES_INVALID');
 p.proposedPoints=scoreOptions(p.kind,p.mode,p.start,p.due)[0];p.policy=POLICY;return p;
}
export function responseDue(day,calendar){
 if(!date(day))return null;
 const d=new Date(day+'T00:00:00Z');let n=0;for(let i=0;i<365&&n<5;i++){d.setUTCDate(d.getUTCDate()+1);const key=d.toISOString().slice(0,10);if(d.getUTCDay()!==0&&!isGoalHoliday(key))n++;}return n===5?d.toISOString().slice(0,10):null;
}
const entry=(p,a,action,at,note='')=>({actorId:a.personId,actor:a.name,action,at,note,...(a.isOwner?{ownerAction:true}: {})});
export function evidenceInput(input,p){
 const links=text(input.links,10000).split(/\r?\n/).map(x=>x.trim()).filter(Boolean);fail(links.length<=10&&links.every(x=>{try{const u=new URL(x);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password;}catch{return false;}}),'GOAL_LINK_INVALID');
 const ids=Array.isArray(input.attachmentIds)?[...new Set(input.attachmentIds)]:[];fail(ids.every(id=>(p.attachments||[]).some(f=>f.id===id)),'GOAL_FILE_INVALID');
 return {evidence:text(input.evidence),links,attachmentIds:ids};
}
function setApprovedPoints(p,input,a,at){
 const points=Number(input.points),old=p.approvedPoints??null;
 fail(Number.isFinite(points)&&points>0&&points<=100,'GOAL_POINTS_INVALID');
 fail(points===(old??p.proposedPoints)||text(input.note),'GOAL_ADJUST_REASON');
 // Freeze already recorded stage awards before any later point adjustment.
 for(const stage of p.stages||[])if(stage.decision&&!stage.decision.pointsByEmployee){stage.decision.awardedAt=stage.decision.at>p.approvedAt?stage.decision.at:p.approvedAt;stage.decision.pointsByEmployee=Object.fromEntries(p.members.map(m=>[m.employeeId,stage.decision.passed.includes(m.employeeId)?Math.round(m.approvedPoints*stage.weight*1e6/100)/1e6:0]));}
 for(const m of p.members){const earned=(p.stages||[]).reduce((n,s)=>n+(s.decision?.pointsByEmployee?.[m.employeeId]||0),0)+(p.finalDecision?.pointsByEmployee?.[m.employeeId]||0);fail((m.leader||p.mode==='individual'?points:points/2)>=earned,'GOAL_POINTS_BELOW_EARNED');}
 p.pointHistory||=[];p.pointHistory.push({oldPoints:old,newPoints:points,note:text(input.note),actorId:a.personId,actor:a.name,at});
 p.approvedPoints=points;p.approvedAt=at;p.approvedBy=a.personId;p.pointsReason=text(input.note);
 p.members=p.members.map(m=>({...m,approvedPoints:m.leader||p.mode==='individual'?points:points/2}));
}
export function transition(original,input,a,calendar,at=new Date().toISOString()){
 const p=structuredClone(original),act=input.action,member=isMember(p,a),reviewer=p.reviewerId===a.personId||a.isOwner===true,approver=p.approverId===a.personId||a.isOwner===true;
 if(act==='submit'){fail(canEdit(p,a)&&['draft','returned'].includes(p.status),'GOAL_FORBIDDEN');p.status='pending';p.registeredAt=p.registeredAt||at;}
 else if(act==='approve'||act==='return-plan'){
 fail(approver&&!member&&(act==='return-plan'?p.status==='pending'&&!p.reports.length&&!p.submissions.length:['pending','active','changes','submitted'].includes(p.status)),'GOAL_FORBIDDEN');
 if(act==='return-plan'){fail(text(input.note),'GOAL_NOTE_REQUIRED');p.status='returned';}
 else{setApprovedPoints(p,input,a,at);if(p.status==='pending')p.status='active';}
 }
 else if(act==='report'){
 fail(member&&['pending','active','changes','submitted','result-pending'].includes(p.status),'GOAL_FORBIDDEN');fail(/^\d{4}-(0[1-9]|1[0-2])$/.test(input.month)&&text(input.done)&&text(input.next),'GOAL_REPORT_INVALID');
 fail(!(p.reports||[]).some(r=>r.month===input.month&&r.userId===a.personId),'GOAL_REPORT_DUPLICATE');
 p.reports.push({...reportSubmission(p,input.month,a.personId,at),id:crypto.randomUUID(),userId:a.personId,name:a.name,month:input.month,done:text(input.done),issues:text(input.issues),next:text(input.next),...evidenceInput(input,p),at,reviewDispatchRequired:true,responseDue:responseDue(new Date(at).toLocaleDateString('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}),calendar),feedback:null});if(p.status==='pending')p.status='active';
 }
 else if(act==='send-report-review'){
 const r=p.reports.find(r=>r.id===input.reportId);fail(r&&(r.userId===a.personId||a.isOwner)&&!r.reviewSentAt&&!r.feedback,'GOAL_FORBIDDEN');r.reviewSentAt=at;r.responseDue=responseDue(new Date(r.at).toLocaleDateString('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}));
 }
 else if(act==='request-report-evidence'){
 fail(reviewer&&!member&&['pending','active','changes','submitted','result-pending'].includes(p.status),'GOAL_FORBIDDEN');const r=p.reports.find(r=>r.id===input.reportId);fail(r&&text(input.note),'GOAL_NOTE_REQUIRED');fail(date(input.due)&&input.due>=at.slice(0,10),'GOAL_DATE_INVALID');r.supplementRequest={note:text(input.note),due:input.due,at,by:a.name};
 }
 else if(act==='supplement-report'){
 const r=p.reports.find(r=>r.id===input.reportId);fail(member&&r&&r.userId===a.personId&&['pending','active','changes','submitted','result-pending'].includes(p.status),'GOAL_FORBIDDEN');const e=evidenceInput(input,p);fail(e.evidence||e.links.length||e.attachmentIds.length,'GOAL_EVIDENCE_REQUIRED');r.supplements||=[];r.supplements.push({...e,at,by:a.name});r.evidence=[r.evidence,e.evidence].filter(Boolean).join('\n');r.links=[...new Set([...(r.links||[]),...e.links])];r.attachmentIds=[...new Set([...(r.attachmentIds||[]),...e.attachmentIds])];if(r.supplementRequest){r.supplementRequest.completedAt=at;}r.feedback=null;
 }
 else if(act==='feedback'){fail(reviewer&&!member,'GOAL_FORBIDDEN');const r=p.reports.find(r=>r.id===input.reportId);fail(r&&!r.feedback&&text(input.note),'GOAL_NOTE_REQUIRED');r.feedback={note:text(input.note),at,by:a.name};}
 else if(act==='submit-result'){
 fail(canEdit(p,a)&&['pending','active','changes'].includes(p.status),'GOAL_FORBIDDEN');fail(text(input.result),'GOAL_RESULT_REQUIRED');
 if(input.stageId)fail(p.stages.some(s=>s.id===input.stageId&&(!s.decision||s.decision.partial)),'GOAL_STAGE_INVALID');
 const memberResults=Array.isArray(input.memberResults)?input.memberResults.map(x=>({employeeId:x.employeeId,result:text(x.result),...evidenceInput(x,p)})):[];if(p.mode==='team'&&input.memberResults)fail(memberResults.length===p.members.length&&new Set(memberResults.map(x=>x.employeeId)).size===p.members.length&&p.members.every(m=>memberResults.some(x=>x.employeeId===m.employeeId&&x.result)),'GOAL_MEMBER_RESULTS_REQUIRED');
 p.submissions.push({id:crypto.randomUUID(),at,by:a.name,memberResults,result:text(input.result),...evidenceInput({...input,attachmentIds:input.attachmentIds||(p.attachments||[]).map(f=>f.id)},p),stageId:input.stageId||null});p.status='submitted';
 }
 else if(act==='accept'||act==='reject'||act==='request-evidence'){
 fail(reviewer&&!member&&p.status==='submitted','GOAL_FORBIDDEN');const submission=p.submissions.at(-1);fail(text(input.note),'GOAL_NOTE_REQUIRED');
 const memberReviews=validateMemberReviews(p,input,at);if(memberReviews){if(act==='request-evidence')fail(memberReviews.some(x=>x.outcome==='supplement'),'GOAL_SUPPLEMENT_MEMBER_REQUIRED');submission.memberReviews=memberReviews;input={...input,passed:memberReviews.filter(x=>x.outcome==='pass').map(x=>x.employeeId)};}
 if(act==='request-evidence'||act==='reject'){fail(date(input.due)&&input.due>=at.slice(0,10),'GOAL_DATE_INVALID');submission.returned={note:text(input.note),due:input.due,at,by:a.name,actorId:a.personId,reviewerAssessment:true,memberReviews};p.status='changes';}
 else{const passed=Array.isArray(input.passed)?input.passed:[];fail(act!=='accept'||passed.length>0,'GOAL_MEMBERS_INVALID');fail(passed.every(id=>p.members.some(m=>m.employeeId===id))&&new Set(passed).size===passed.length,'GOAL_MEMBERS_INVALID');
 const d={passed:act==='accept'?passed:[],memberReviews,note:text(input.note),at,by:a.name,actorId:a.personId,outcome:act==='accept'?'pass':'fail'};
 submission.evaluation=d;p.status='result-pending';p.closedAt=null;}
 }
 else if(act==='approve-result'||act==='return-result'){
 fail(approver&&!member&&p.status==='result-pending','GOAL_FORBIDDEN');
 const submission=p.submissions.at(-1);fail(submission?.evaluation&&!submission.decision,'GOAL_FORBIDDEN');fail(text(input.note),'GOAL_NOTE_REQUIRED');
 if(act==='return-result'){
 fail(['reviewer','owner'].includes(input.returnTo),'GOAL_FORBIDDEN');
 if(input.returnTo==='owner')fail(date(input.due)&&input.due>=at.slice(0,10),'GOAL_DATE_INVALID');
 submission.resultReturns||=[];submission.resultReturns.push({note:text(input.note),due:input.due||null,to:input.returnTo,by:a.name,actorId:a.personId,at,evaluation:structuredClone(submission.evaluation)});
 submission.evaluation=null;if(input.returnTo==='owner'){submission.returned={note:text(input.note),due:input.due,at,by:a.name};p.status='changes';}else p.status='submitted';
 }else{
 fail(submission.evaluation.outcome==='pass','GOAL_FORBIDDEN');setApprovedPoints(p,input,a,at);
 const d={...submission.evaluation,note:text(input.note),at,by:a.name,actorId:a.personId,resultApproved:true,pointsByEmployee:{}};
 for(const m of p.members){const previous=(p.stages||[]).reduce((n,s)=>n+(s.decision?.pointsByEmployee?.[m.employeeId]||0),0);const priorDecision=submission.stageId?p.stages.find(s=>s.id===submission.stageId)?.decision:p.finalDecision;fail(!priorDecision?.passed.includes(m.employeeId)||!d.passed.includes(m.employeeId),'GOAL_ALREADY_AWARDED');const stage=p.stages.find(s=>s.id===submission.stageId);d.pointsByEmployee[m.employeeId]=d.passed.includes(m.employeeId)?(stage?Math.round(m.approvedPoints*stage.weight*1e6/100)/1e6:Math.max(0,m.approvedPoints-previous)):0;fail(previous+d.pointsByEmployee[m.employeeId]<=m.approvedPoints+1e-6,'GOAL_POINTS_BELOW_EARNED');}
 submission.decision=d;
 if(submission.stageId){const stage=p.stages.find(s=>s.id===submission.stageId);fail(stage&&(!stage.decision||stage.decision.partial),'GOAL_STAGE_INVALID');stage.decision=mergeMemberDecision(stage.decision,d,at);p.status=stage.decision.partial?'changes':p.stages.every(s=>s.decision&&!s.decision.partial)?(p.stages.some(s=>s.decision.passed.length)?'completed':'failed'):'active';}
 else{p.finalDecision=mergeMemberDecision(p.finalDecision,d,at);p.status=p.finalDecision.partial?'changes':d.passed.length?'completed':'failed';}
 p.closedAt=['completed','failed'].includes(p.status)?at:null;
 }
 }

 else fail(false,'GOAL_ACTION_INVALID');
 p.events.push(entry(p,a,act,at,text(input.note)));p.updatedAt=at;return p;
}
export function awards(p,includeSample=false){
 if(p.sample&&!includeSample)return [];
 const rows=[];if(!p.approvedAt)return rows;
 for(const m of p.members){let earned=0;for(const s of p.stages||[]){if(s.decision?.passed.includes(m.employeeId)){const points=s.decision.pointsByEmployee?.[m.employeeId]??Math.round(m.approvedPoints*s.weight*1e6/100)/1e6;earned+=points;rows.push({projectId:p.id,employeeId:m.employeeId,title:p.title,stage:s.name,points,at:s.decision.awardedAtByEmployee?.[m.employeeId]||s.decision.awardedAt||(s.decision.resultApproved?s.decision.at:(s.decision.at>p.approvedAt?s.decision.at:p.approvedAt))});}}
 if(p.finalDecision?.passed.includes(m.employeeId)){const remainder=p.finalDecision.pointsByEmployee?.[m.employeeId]??Math.max(0,m.approvedPoints-earned);if(remainder)rows.push({projectId:p.id,employeeId:m.employeeId,title:p.title,stage:null,points:remainder,at:p.finalDecision.awardedAtByEmployee?.[m.employeeId]||(p.finalDecision.at>p.approvedAt?p.finalDecision.at:p.approvedAt)});}}
 return rows;
}
export function cycleSummary(profile,points){
 const c=profile.cycle;if(!c||!date(c.start)||!date(c.end)||c.end<=c.start)return {target:null,earned:0,missing:null,awards:[],unassigned:points};
 const inCycle=points.filter(x=>x.at.slice(0,10)>=c.start&&(!c.openedAt||x.at>=c.openedAt)&&(!c.closedAt||x.at<c.closedAt)),earned=Math.round(inCycle.reduce((n,x)=>n+x.points,0)*1e6)/1e6;
 let target=null;if(c.target!=null&&Number.isFinite(Number(c.target)))target=Number(c.target);else for(let m=1;m<=24;m++)if(addMonths(c.start,m)===c.end)target=5*m/12;
 const leave=goalLeaveAdjustment(profile,target);target=leave.adjustedTarget;return {target,earned,missing:target==null?null:Math.max(0,target-earned),awards:inCycle,unassigned:points.filter(x=>!inCycle.includes(x)),leave};
}
export function validateProfile(input,employee,people,old){
 fail(employee&&people.some(p=>p.id===input.userId&&p.active),'GOAL_LINK_REQUIRED');
 const profile={...old,id:employee.id,name:employee.name,department:employee.department,joined:employee.hire||'',userId:input.userId,history:old?.history||[]};
 if(input.cycle?.start||input.cycle?.end){const c=input.cycle;fail(date(c.start)&&date(c.end)&&(c.end>c.start||c.end===c.start&&old?.cycle?.initialDayPolicy),'GOAL_DATE_INVALID');fail(c.target==null||c.target===''||Number.isFinite(Number(c.target))&&Number(c.target)>=0,'GOAL_POINTS_INVALID');profile.cycle={...(old?.cycle?.initialDayPolicy?{initialDayPolicy:old.cycle.initialDayPolicy}:{}),start:c.start,end:c.end,target:c.target===''||c.target==null?null:Number(c.target),reason:text(c.reason),lastReview:c.lastReview||'',nextReview:c.nextReview||c.end};fail(date(profile.cycle.nextReview)&&(!c.lastReview||date(c.lastReview)),'GOAL_DATE_INVALID');const automatic=cycleSummary({...profile,leavePeriods:[],cycle:{...profile.cycle,target:null}},[]).target;if(profile.cycle.target!==null&&profile.cycle.target!==automatic)fail(profile.cycle.reason,'GOAL_ADJUST_REASON');}
 return profile;
}

// Demonstration drafts never create employee/account mappings or earned points.
export function sampleProjects(a,at=new Date().toISOString()){
 const start='2027-01-01',common={sample:true,status:'draft',policy:POLICY,ownerId:a.personId,reviewerId:'',approverId:'DG01',start,createdAt:at,updatedAt:at,reports:[],submissions:[],attachments:[],events:[{at,actor:a.name,action:'samples'}]};
 const member=(id,name,work,leader)=>({employeeId:'SAMPLE-'+id,userId:'sample:'+id,name,work,leader});
 return [{...common,id:'goal-sample-individual-2027',title:'[GIẢ LẬP / 模擬] Cá nhân – AI tổng hợp báo cáo tuần / 個人週報自動彙整',kind:'ai',mode:'individual',due:'2027-04-01',proposedPoints:1,
 goal:'MẪU GIẢ LẬP – chưa giao việc thực tế. Dùng AI hỗ trợ tổng hợp báo cáo tuần; giảm thời gian từ 120 xuống tối đa 45 phút/báo cáo, độ chính xác ít nhất 98% trên 50 mục dữ liệu, kiểm chứng 4 tuần liên tiếp.\n模擬範例：運用 AI 彙整週報，每份由 120 分鐘降至最多 45 分鐘，抽查 50 項資料正確率至少 98%，連續驗證 4 週。',
 measure:'So sánh nhật ký thời gian trước/sau; lưu 4 báo cáo thử, bảng đối chiếu 50 mục và hướng dẫn thao tác. Mỗi tháng báo cáo: đã làm, khó khăn, bước tiếp theo. Người đánh giá thực tế cần được chọn trước khi gửi duyệt.\n比較改善前後工時，保留 4 份試用報告、50 項核對表及操作說明。每月回報成果、困難與下一步；送審前指定實際評估人員。',
 members:[member('A','Nhân viên A (giả lập) / 模擬員工 A','Khảo sát báo cáo hiện tại, xây dựng mẫu AI, kiểm tra số liệu, chạy thử 4 tuần và bàn giao hướng dẫn. / 調查現況、建立 AI 範本、核對資料、試行 4 週並交付說明。',true)],stages:[]},
 {...common,id:'goal-sample-team-2027',title:'[GIẢ LẬP / 模擬] Nhóm – Rút ngắn xử lý yêu cầu mua hàng / 團隊採購申請改善',kind:'process',mode:'team',due:'2027-07-01',proposedPoints:3,
 goal:'MẪU GIẢ LẬP – chưa giao việc thực tế. Chuẩn hóa quy trình yêu cầu mua hàng: giảm thời gian xử lý trung vị từ 3 xuống tối đa 2 ngày làm việc; hồ sơ phải bổ sung không quá 5%, kiểm chứng ít nhất 30 yêu cầu trong 2 tháng cuối.\n模擬範例：標準化採購申請，處理時間中位數由 3 降至最多 2 個工作日，補件率不超過 5%，最後 2 個月驗證至少 30 件。',
 measure:'Lưu sơ đồ quy trình trước/sau, biểu mẫu chuẩn, danh sách tối thiểu 30 yêu cầu có mốc nhận/hoàn tất, bảng tính thời gian và tỷ lệ bổ sung. Trưởng nhóm tổng hợp báo cáo hằng tháng; từng thành viên nộp minh chứng phần việc. Điểm dự kiến: trưởng nhóm 3; mỗi thành viên hoàn thành 1,5, chờ TỔNG GIÁM ĐỐC duyệt.\n保留改善前後流程圖、標準表單、至少 30 件申請的收件及完成時間與統計。組長每月彙報，各成員提供工作證據。建議組長 3 分、達標成員各 1.5 分，待總經理核准。',
 members:[member('LEAD','Trưởng nhóm B (giả lập) / 模擬組長 B','Điều phối, thống nhất tiêu chí, theo dõi tiến độ, tổng hợp số liệu và trình nghiệm thu. / 協調、確認標準、追蹤進度、彙整數據及送驗。',true),member('C','Thành viên C (giả lập) / 模擬成員 C','Khảo sát yêu cầu đầu vào, chuẩn hóa biểu mẫu và hướng dẫn người sử dụng. / 調查需求、標準化表單及培訓使用者。',false),member('D','Thành viên D (giả lập) / 模擬成員 D','Theo dõi thời gian, kiểm tra 30 hồ sơ và tổng hợp tỷ lệ cần bổ sung. / 追蹤工時、核對 30 件及統計補件率。',false)],stages:[{id:'sample-stage-1',name:'Chuẩn hóa và chạy thử / 標準化與試行',weight:40},{id:'sample-stage-2',name:'Kiểm chứng và bàn giao / 驗證與交付',weight:60}]}];
}

export const SAMPLE_CALENDAR={confirmed:true,workdays:[1,2,3,4,5],holidays:[]};
export function sampleActor(p,action,memberId){
 if(['approve','approve-result','return-result','return-plan'].includes(action))return {personId:p.approverId,name:'GIẢ LẬP · Vai trò TỔNG GIÁM ĐỐC'};
 if(['feedback','accept','reject','request-evidence','request-report-evidence'].includes(action))return {personId:p.reviewerId,name:'GIẢ LẬP · Vai trò người đánh giá'};
 const m=p.members.find(m=>['report','supplement-report'].includes(action)&&memberId?m.userId===memberId:m.leader);fail(m,'GOAL_MEMBERS_INVALID');return {personId:m.userId,name:m.name};
}
export function sampleTransition(p,input){
 fail(p.sample&&p.simulationReady,'GOAL_SAMPLE_SETUP');fail(['approve','approve-result','return-result','report','send-report-review','feedback','submit-result','accept','reject','request-evidence','request-report-evidence','supplement-report'].includes(input.action),'GOAL_ACTION_INVALID');
 const at='2027-07-01T08:00:00.000Z',next=transition(p,input,sampleActor(p,input.action,input.sampleUser),SAMPLE_CALENDAR,at);next.events.at(-1).simulated=true;return next;
}
export function progressSample(original){
 fail(original.sample&&original.status==='draft'&&!original.simulationReady,'GOAL_SAMPLE_SETUP');let p=structuredClone(original);
 p.ownerId=p.members.find(m=>m.leader).userId;p.reviewerId='sample:reviewer';p.approverId='sample:director';p.simulationReady=true;
 const step=(action,day,more={})=>{p=transition(p,{action,...more},sampleActor(p,action),SAMPLE_CALENDAR,day+'T08:00:00.000Z');p.events.at(-1).simulated=true;};
 step('submit','2027-01-01');step('approve','2027-01-04',{points:p.proposedPoints,note:'Phê duyệt giả lập mục tiêu và điểm trước khi thực hiện.'});
 step('report','2027-01-29',{month:'2027-01',done:'Đã khảo sát hiện trạng và hoàn thành bản mẫu thử nghiệm.',issues:'Cần kiểm tra thêm tính đầy đủ của dữ liệu đầu vào.',next:'Chạy thử, đo thời gian và đối chiếu kết quả.'});
 step('feedback','2027-02-02',{reportId:p.reports[0].id,note:'Bổ sung bảng đo trước và sau cải tiến, giữ cùng cách lấy mẫu.'});
 if(p.mode==='individual'){
 step('submit-result','2027-03-19',{result:'Đã chạy thử 4 tuần, thời gian trung bình 42 phút/báo cáo.',evidence:'Bảng theo dõi 4 tuần và 4 báo cáo thử nghiệm (minh chứng giả lập).'});
 step('request-evidence','2027-03-22',{note:'Bổ sung bảng đối chiếu độ chính xác của 50 mục dữ liệu.',due:'2027-03-25'});
 step('submit-result','2027-03-24',{result:'Đạt 42 phút/báo cáo và chính xác 49/50 mục, tương đương 98%.',evidence:'Đã bổ sung bảng đối chiếu 50 mục, nhật ký 4 tuần và hướng dẫn thao tác (giả lập).'});
 step('accept','2027-03-26',{passed:p.members.map(m=>m.employeeId),note:'Nghiệm thu giả lập: đạt đủ tiêu chí, ghi nhận 1 điểm minh họa.'});step('approve-result','2027-03-26',{points:p.approvedPoints,note:'Phê duyệt kết quả đạt yêu cầu / 核准達標成果'});
 }else{
 step('submit-result','2027-03-29',{stageId:p.stages[0].id,result:'Đã chuẩn hóa biểu mẫu, hướng dẫn và hoàn tất chạy thử.',evidence:'Sơ đồ trước/sau, biểu mẫu và biên bản chạy thử (minh chứng giả lập).'});
 step('accept','2027-03-31',{passed:p.members.map(m=>m.employeeId),note:'Nghiệm thu giả lập giai đoạn 1: đạt 40% điểm đã duyệt của từng người.'});step('approve-result','2027-03-31',{points:p.approvedPoints,note:'Phê duyệt kết quả đạt yêu cầu / 核准達標成果'});
 step('report','2027-06-25',{month:'2027-06',done:'Đã kiểm tra 30 yêu cầu: trung vị 1,8 ngày; 1/30 hồ sơ cần bổ sung.',issues:'Cần người đánh giá đối chiếu lại mốc thời gian của hồ sơ.',next:'Nộp kết quả giai đoạn 2 và chờ nghiệm thu từng thành viên.'});
 step('submit-result','2027-06-28',{stageId:p.stages[1].id,result:'30 yêu cầu đạt trung vị 1,8 ngày; tỷ lệ bổ sung 3,33%, đạt mục tiêu đề ra.',evidence:'Danh sách 30 yêu cầu kèm thời điểm nhận/hoàn tất và bảng tính tỷ lệ bổ sung (giả lập).'});
 }
 return p;
}

export const GOAL_FLOW=[['draft','returned'],['pending'],['active'],['submitted','changes','result-pending'],['completed','failed']];
export function employeeOverview(employees,profiles,projects,asOf=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}),simulation=false){
 const eligible=projects.filter(p=>!!p.sample===simulation),allAwards=eligible.flatMap(p=>awards(p,simulation));
 return employees.map(e=>{const profile=profiles.find(p=>p.id===e.id),mine=eligible.filter(p=>p.members.some(m=>m.employeeId===e.id)),points=allAwards.filter(x=>x.employeeId===e.id),summary=cycleSummary(profile||{},points),review=profile?.cycle?.nextReview;
 let timing=null;if(date(review)&&date(asOf)){const days=Math.round((Date.parse(review)-Date.parse(asOf))/86400000);let months=0;if(days>=0){months=(Number(review.slice(0,4))-Number(asOf.slice(0,4)))*12+Number(review.slice(5,7))-Number(asOf.slice(5,7));if(addMonths(asOf,months)>review)months--;}timing={days,months,extraDays:days<0?0:Math.round((Date.parse(review)-Date.parse(addMonths(asOf,months)))/86400000)};}
 return {id:e.id,name:e.name,department:e.department||'',departmentUnlinked:!!e.departmentUnlinked,joined:e.hire||e.joined||profile?.joined||'',linked:!!profile?.userId,reviewCheck:reviewEligibility(profile,points,asOf,mine),cycle:profile?.cycle?{...profile.cycle,nextReview:review}:null,reassessment:activeReassessment(profile),followingReview:profile?.cycle?.end?addMonths(profile.cycle.end,24):null,summary,projectIds:mine.map(p=>p.id),projectPoints:Object.fromEntries(mine.map(p=>[p.id,Math.round(points.filter(x=>x.projectId===p.id).reduce((n,x)=>n+x.points,0)*1e6)/1e6])),flow:GOAL_FLOW.map(states=>mine.filter(p=>states.includes(p.status)).length),asOf,timing,sample:simulation};
 });
}
export function sampleEmployeeOverview(projects){
 const samples=projects.filter(p=>p.sample&&p.simulationReady),members=[...new Map(samples.flatMap(p=>p.members).map(m=>[m.employeeId,m])).values()];
 return employeeOverview(members.map(m=>({id:m.employeeId,name:m.name,department:'',joined:'2020-01-01'})),members.map(m=>({id:m.employeeId,userId:m.userId,cycle:{start:'2027-01-01',end:'2028-07-01',nextReview:'2028-07-01',lastReview:'',target:7.5},...(m.employeeId==='SAMPLE-WALK'?{reassessment:{plannedReview:'2028-07-01',date:'2028-09-01',deadline:'2028-08-15',at:'2028-07-01T01:00:00Z',by:'TỔNG GIÁM ĐỐC (giả lập)',note:'sampleExtensionReason'}}:{})})),samples,'2028-07-01',true);
}

// Salary-review roster is independent of contract renewals; IDs are shared.
export function validateGoalRoster(input){
 fail(date(input.programStart)&&Array.isArray(input.rows)&&input.rows.length>0&&input.rows.length<=1000,'GOAL_DATE_INVALID');
 const seen=new Set();const rows=input.rows.map(r=>{const id=text(r.id);fail(/^[A-Za-z0-9_-]{1,60}$/.test(id)&&!seen.has(id)&&text(r.name)&&date(r.hire)&&date(r.nextReview)&&r.hire<=r.nextReview,'GOAL_DATE_INVALID');seen.add(id);return {id,name:text(r.name),hire:r.hire,department:text(r.department),title:text(r.title),legacyCode:text(r.legacyCode),workBlock:['office','production'].includes(r.workBlock)?r.workBlock:'unclassified',nextReview:r.nextReview};});
 return {programStart:input.programStart,sourceName:text(input.sourceName),initialDayPolicy:input.initialDayPolicy==='exempt'?'exempt':'pending',rows};
}
export function rosterContext(employees,profiles,roster){
 if(!roster)return {employees,profiles};
 const byId=new Map(employees.map(e=>[e.id,e]));
 const merged=roster.rows.map(row=>{
  const employee=byId.get(row.id);
  return employee?.sharedMaster?{...row,...employee}:{...employee,...row};
 });
 const resolved=merged.map(e=>{const old=profiles.find(p=>p.id===e.id),identity={...(Array.isArray(e.leavePeriods)?{leavePeriods:e.leavePeriods,leaveUpdatedAt:e.leaveUpdatedAt,leaveUpdatedBy:e.leaveUpdatedBy,leaveChangeReason:e.leaveChangeReason}:{}),name:e.name,department:e.department,departmentUnlinked:!!e.departmentUnlinked,joined:e.hire,workBlock:e.workBlock,status:e.status,...(e.sharedMaster?{userId:e.masterUserId||''}:{})};
 if(old?.cycle&&!(e.salaryRuleVersion===2&&!old.cycleUpdatedAt&&!old.cycle.openedAt)){const cycle={...old.cycle};if(e.sharedMaster&&date(e.salaryNextReview)){cycle.nextReview=e.salaryNextReview;if(!old.reassessmentNote)cycle.end=e.salaryNextReview;cycle.lastReview=e.salaryLastReview||cycle.lastReview;}return {...old,...identity,cycle};}
 const next=e.salaryNextReview||e.nextReview;let cycle=null;if(date(next)){const start=[roster.programStart||'2027-01-01',e.hire,e.salaryLastReview||addMonths(next,-24)].filter(Boolean).sort().at(-1);cycle={start,end:next,nextReview:next,lastReview:e.salaryLastReview||'',target:null,reason:'',initialDayPolicy:next<=start?roster.initialDayPolicy:null};}
 return {...old,id:e.id,...identity,userId:e.sharedMaster?e.masterUserId||'':old?.userId||'',history:old?.history||[],revision:old?.revision||0,cycle,rosterSource:roster.sourceName};});
 return {employees:merged,profiles:[...resolved,...profiles.filter(p=>!merged.some(e=>e.id===p.id))]};
}

export const WALKTHROUGH_ID='goal-sample-walkthrough-2027';
export function newWalkthrough(a){
 const p=sampleProjects(a)[0];return {...p,id:WALKTHROUGH_ID,walkthrough:true,demoStep:0,simulationReady:true,ownerId:'sample:WALK',reviewerId:'sample:reviewer',approverId:'sample:director',members:[{...p.members[0],employeeId:'SAMPLE-WALK',userId:'sample:WALK',name:'Nhân viên Minh (giả lập) / 模擬員工 Minh'}],events:[]};
}
export function advanceWalkthrough(original){
 fail(original?.id===WALKTHROUGH_ID&&original.sample&&original.walkthrough&&original.demoStep<12,'GOAL_SAMPLE_SETUP');let p=structuredClone(original);const n=p.demoStep+1;
 const steps=[null,['submit','2027-01-01',{}],['return-plan','2027-01-02',{note:'Bổ sung nguồn số liệu gốc và cách đối chiếu độ chính xác trước khi duyệt.'}],['edit','2027-01-03',{}],['submit','2027-01-03',{}],['approve','2027-01-04',{points:1,note:'Đã rõ mục tiêu và cách kiểm chứng. Duyệt 1 điểm trước khi thực hiện.'}],['report','2027-01-29',{month:'2027-01',done:'Đã khảo sát hiện trạng và hoàn thành bản mẫu thử nghiệm.',issues:'Cần kiểm tra thêm tính đầy đủ của dữ liệu đầu vào.',next:'Chạy thử, đo thời gian và đối chiếu kết quả.'}],['feedback','2027-02-02',{reportId:p.reports[0]?.id,note:'Bổ sung bảng đo trước và sau cải tiến, giữ cùng cách lấy mẫu.'}],['submit-result','2027-03-19',{result:'Đã chạy thử 4 tuần, thời gian trung bình 42 phút/báo cáo.',evidence:'Bảng theo dõi 4 tuần và 4 báo cáo thử nghiệm (minh chứng giả lập).'}],['request-evidence','2027-03-22',{note:'Bổ sung bảng đối chiếu độ chính xác của 50 mục dữ liệu.',due:'2027-03-25'}],['submit-result','2027-03-24',{result:'Đạt 42 phút/báo cáo và chính xác 49/50 mục, tương đương 98%.',evidence:'Đã bổ sung bảng đối chiếu 50 mục, nhật ký 4 tuần và hướng dẫn thao tác (giả lập).'}],['accept','2027-03-26',{passed:['SAMPLE-WALK'],note:'Nghiệm thu giả lập: đạt đủ tiêu chí, ghi nhận 1 điểm minh họa.'}]];
 steps.push(['approve-result','2027-03-27',{points:p.approvedPoints,note:'Phê duyệt kết quả đạt yêu cầu / 核准達標成果'}]);const [action,day,more]=steps[n],at=day+'T08:00:00.000Z';if(action==='edit'){fail(p.status==='returned','GOAL_SAMPLE_SETUP');p.measure='Đối chiếu 50 mục với dữ liệu gốc đã xác nhận, lưu bảng đo trước/sau và 4 báo cáo thử.';p.status='draft';p.events.push({action:'edit',at,actor:p.members[0].name,note:p.measure,simulated:true});p.updatedAt=at;}else{p=transition(p,{action,...more},sampleActor(p,action),SAMPLE_CALENDAR,at);p.events.at(-1).simulated=true;}p.demoStep=n;return p;
}

export function activeReassessment(profile){
 const r=profile?.reassessment,c=profile?.cycle;
 return r&&c&&r.plannedReview===c.end&&date(r.date)&&r.date>=c.end&&(!c.openedAt||r.at>=c.openedAt)?r:null;
}
export function reviewEligibility(profile,points,asOf=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}),projects=[]){
 const c=profile?.cycle,reassessment=activeReassessment(profile),plannedReview=reassessment?.date||c?.end||c?.nextReview;
 if(!c||!date(plannedReview))return {status:'unset',deadline:null,earned:0,late:0,missing:null,target:null};
 const d=new Date(plannedReview+'T00:00:00Z');d.setUTCDate(15);d.setUTCMonth(d.getUTCMonth()-1);const deadline=d.toISOString().slice(0,10);
 if(c.initialDayPolicy==='exempt')return {status:'exempt',deadline,plannedReview,earned:0,late:0,missing:null,target:null};
 const summary=cycleSummary(profile,points),day=x=>new Date(x.at).toLocaleDateString('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}),known=summary.awards.filter(x=>day(x)<=asOf),sum=xs=>Math.round(xs.reduce((n,x)=>n+x.points,0)*1e6)/1e6;
 const earned=sum(known.filter(x=>day(x)<=deadline)),late=sum(known.filter(x=>day(x)>deadline)),target=summary.target,missing=target==null?null:Math.max(0,target-earned);
 const unreported=asOf>deadline?projects.filter(p=>!p.sample).flatMap(p=>projectReporting(p,deadline).filter(r=>r.employeeId===profile.id&&r.due>=c.start&&r.due<=deadline&&(!r.submitted||r.submitted>deadline)).map(r=>({projectId:p.id,month:r.month,due:r.due}))):[];
 return {deadline,plannedReview,originalReview:c.end,reassessment,originalCheck:reassessment?reviewEligibility({...profile,reassessment:null},points,asOf,projects):null,target,earned,late,missing,unreported,status:unreported.length?'unreported':target==null?'unset':earned+1e-7>=target?'met':asOf>deadline?'ineligible':'pending'};
}

// HR-confirmed non-working periods. Dates include both the first and last leave day.
export function validateGoalLeave(input){
 fail(Array.isArray(input.periods)&&input.periods.length<=100,'GOAL_LEAVE_INVALID');
 fail(text(input.reason),'GOAL_NOTE_REQUIRED');
 return input.periods.map(x=>{fail(['maternity','long-term'].includes(x.kind)&&date(x.start)&&date(x.end)&&x.end>=x.start,'GOAL_LEAVE_INVALID');return {kind:x.kind,start:x.start,end:x.end};});
}

export function goalLeaveAdjustment(profile,baseTarget){
 const c=profile.cycle,unit=86400000,first=Date.parse(c?.start),last=Date.parse(c?.end),cycleDays=(last-first)/unit;
 if(!Number.isFinite(cycleDays)||cycleDays<=0||baseTarget==null)return {baseTarget,adjustedTarget:baseTarget,cycleDays:0,leaveDays:0,reduction:0};
 const ranges=(profile.leavePeriods||[]).filter(x=>['maternity','long-term'].includes(x.kind)&&date(x.start)&&date(x.end)&&x.end>=x.start).map(x=>[Math.max(first,Date.parse(x.start)),Math.min(last,Date.parse(x.end)+unit)]).filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0]);
 let leaveDays=0,end=first;for(const [a,b] of ranges){leaveDays+=Math.max(0,b-Math.max(a,end))/unit;end=Math.max(end,b);}
 const adjustedTarget=leaveDays?Math.round(Math.max(0,baseTarget*(cycleDays-leaveDays)/cycleDays)*10000)/10000:baseTarget;
 return {baseTarget,adjustedTarget,cycleDays,leaveDays,reduction:Math.round((baseTarget-adjustedTarget)*10000)/10000};
}

// Read-only examples, returned only to HR and excluded from real employee awards.
export function resultDemoProjects(){
 const drafts=sampleProjects({personId:'sample:WALK',name:'Nhân viên Minh (giả lập)'},'2027-01-01T08:00:00.000Z');
 return drafts.map((draft,i)=>{draft.id='goal-result-demo-'+i;draft.members[0]={...draft.members[0],employeeId:'SAMPLE-WALK',userId:'sample:WALK',name:'Nhân viên Minh (giả lập) / 模擬員工 Minh'};const p=progressSample(draft);p.resultDemo=true;p.title=i?'[GIẢ LẬP] Nhóm – Cải tiến mua hàng (đạt giai đoạn 1)':'[GIẢ LẬP] Cá nhân – Báo cáo AI đã nghiệm thu';const ids=new Map();return JSON.parse(JSON.stringify(p).replace(/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/g,id=>{if(!ids.has(id))ids.set(id,'demo-'+i+'-'+ids.size);return ids.get(id);}));});
}

export function reviewScenarioProjects(){
 const original=resultDemoProjects()[0];
 return ['evaluate','approve'].map((mode,i)=>{
  const p=structuredClone(original);p.id='goal-review-scenario-'+mode;p.resultDemo=false;p.reviewScenario=mode;p.walkthrough=false;
  p.title=mode==='evaluate'?'[GIẢ LẬP] Đã hoàn thành — chờ đánh giá':'[GIẢ LẬP] Đã đánh giá đạt — chờ duyệt kết quả';
  delete p.finalDecision;p.closedAt=null;p.status=mode==='evaluate'?'submitted':'result-pending';
  p.members=p.members.map(m=>({...m,employeeId:'SAMPLE-REVIEW-'+i}));
  const last=p.submissions.at(-1);delete last.decision;delete last.returned;
  last.evaluation=mode==='approve'?{passed:p.members.map(m=>m.employeeId),note:'Đã đối chiếu số liệu: 42 phút/báo cáo, độ chính xác 98%; đạt yêu cầu.',by:'GIẢ LẬP · Vai trò người đánh giá',actorId:p.reviewerId,at:'2027-03-26T08:00:00.000Z',outcome:'pass'}:null;
  p.events=p.events.filter(e=>!['accept','approve-result'].includes(e.action));if(last.evaluation)p.events.push({actorId:p.reviewerId,actor:last.evaluation.by,at:last.evaluation.at,action:'accept',note:last.evaluation.note});
  return p;
 });
}

// Owner review sandbox: replay actions on a copy; callers must never persist this result.
export function reviewPreview(original,steps=[],at=new Date().toISOString()){
 fail(original?.sample&&Array.isArray(steps)&&steps.length<=30,'GOAL_SAMPLE_SETUP');
 let p=structuredClone(original);if(!p.reviewScenario){delete p.approvedAt;delete p.approvedBy;delete p.approvedPoints;delete p.finalDecision;
 p.members=p.members.map(m=>{delete m.approvedPoints;return m;});p.stages=p.stages.map(s=>{delete s.decision;return s;});
 p.submissions=p.submissions.map(s=>{delete s.decision;delete s.evaluation;delete s.resultReturns;delete s.returned;return s;});
 p.ownerId=p.members.find(m=>m.leader).userId;p.reviewerId='sample:reviewer';p.approverId='sample:director';
 p.status=p.submissions.length?'submitted':'pending';p.simulationReady=true;p.events=[];p.pointHistory=[];p.closedAt=null;}
 for(const step of steps){fail(['approve','approve-result','return-result','feedback','accept','reject','request-evidence','submit-result','report'].includes(step.action),'GOAL_ACTION_INVALID');p=transition(p,step,sampleActor(p,step.action,step.sampleUser),SAMPLE_CALENDAR,at);}
 return {...p,reviewTrial:true,reviewSteps:steps,sampleAwards:awards(p,true)};
}

export function recordReassessment(profile,project,input,actor,at=new Date().toISOString()){
 fail(actor.isOwner||actor.isDirector&&project.approverId===actor.personId,'GOAL_FORBIDDEN');
 const latest=project.submissions?.at(-1),evidence=latest?.evaluation|| (latest?.returned?.reviewerAssessment?latest.returned:null);
 fail(evidence&&project.members.some(m=>m.employeeId===profile.id),'GOAL_REASSESS_REVIEW_REQUIRED');
 fail(profile.cycle&&date(input.date)&&input.date>=profile.cycle.end&&input.date>=at.slice(0,10),'GOAL_DATE_INVALID');fail(text(input.note),'GOAL_NOTE_REQUIRED');
 const decision={date:input.date,note:text(input.note),at,by:actor.name,actorId:actor.personId,projectId:project.id,evaluationAt:evidence.at,plannedReview:profile.cycle.end};
 const d=new Date(input.date+'T00:00:00Z');d.setUTCDate(15);d.setUTCMonth(d.getUTCMonth()-1);decision.deadline=d.toISOString().slice(0,10);
 return {...profile,reassessment:decision,reassessmentHistory:[...(profile.reassessmentHistory||[]),decision]};
}

export function validateMemberReviews(p,input,at){
 if(!input.memberReviews)return null;
 const rows=input.memberReviews;fail(Array.isArray(rows)&&rows.length===p.members.length&&new Set(rows.map(x=>x.employeeId)).size===p.members.length,'GOAL_MEMBERS_INVALID');
 return p.members.map(m=>{const x=rows.find(x=>x.employeeId===m.employeeId);fail(x&&['pass','supplement','awarded'].includes(x.outcome)&&text(x.note),'GOAL_MEMBER_REVIEW_REQUIRED');const stageId=p.submissions.at(-1)?.stageId,decision=stageId?p.stages.find(s=>s.id===stageId)?.decision:p.finalDecision;fail(x.outcome==='awarded'?decision?.passed.includes(m.employeeId):!decision?.passed.includes(m.employeeId),'GOAL_ALREADY_AWARDED');if(x.outcome==='supplement')fail(date(x.due)&&x.due>=at.slice(0,10),'GOAL_DATE_INVALID');return {employeeId:m.employeeId,outcome:x.outcome,note:text(x.note),due:x.outcome==='supplement'?x.due:null};});
}

export function groupReviewScenario(){
 const p=progressSample(sampleProjects({personId:'sample:LEAD',name:'Nhóm giả lập'})[1]);p.id='goal-review-scenario-group';p.title='[GIẢ LẬP] Nhóm — đánh giá kết quả từng thành viên';p.reviewScenario='evaluate';p.resultDemo=false;p.stages=[];delete p.finalDecision;p.closedAt=null;p.status='submitted';
 p.submissions=[{id:'group-result-demo',at:'2027-06-28T08:00:00.000Z',by:p.members[0].name,stageId:null,result:'Hoàn tất cải tiến mua hàng; kết quả chi tiết theo từng người.',evidence:'Bộ hồ sơ minh họa, không phải dữ liệu thực tế.',memberResults:p.members.map((m,i)=>({employeeId:m.employeeId,result:['Điều phối hoàn tất: thời gian xử lý trung vị 1,8 ngày trên 30 yêu cầu.','Đã chuẩn hóa 3 biểu mẫu và hướng dẫn 10 người sử dụng.','Đã kiểm tra 30 hồ sơ; còn thiếu bảng đối chiếu 5 hồ sơ.'][i],evidence:['Bảng tổng hợp 30 yêu cầu và biên bản bàn giao (giả lập).','3 biểu mẫu chuẩn và danh sách hướng dẫn (giả lập).','Danh sách kiểm tra 25/30 hồ sơ (giả lập).'][i],links:[],attachmentIds:[]}))}];const ids=new Map();return JSON.parse(JSON.stringify(p).replace(/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/g,id=>{if(!ids.has(id))ids.set(id,'group-demo-'+ids.size);return ids.get(id);}));
}

function mergeMemberDecision(old,d,at){
 const passed=[...new Set([...(old?.passed||[]),...d.passed])];return {...d,passed,partial:!!d.memberReviews?.some(x=>x.outcome==='supplement'&&!passed.includes(x.employeeId)),pointsByEmployee:{...(old?.pointsByEmployee||{}),...Object.fromEntries(Object.entries(d.pointsByEmployee).filter(([id])=>d.passed.includes(id)))},awardedAtByEmployee:{...(old?.awardedAtByEmployee||Object.fromEntries((old?.passed||[]).map(id=>[id,old.at]))),...Object.fromEntries(d.passed.map(id=>[id,at]))}};
}
