import {employeePlan} from './hr-domain.mjs';
// Shared personnel directory. Legacy inputs are preserved until HR saves a canonical row.
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
export function firstSalaryReview(hire){if(!validDate(hire))return '';const d=new Date(hire+'T00:00:00Z');return new Date(Date.UTC(d.getUTCFullYear()+2,d.getUTCMonth(),1)).toISOString().slice(0,10);}
export function previousSalaryReview(next){if(!validDate(next))return '';const d=new Date(next+'T00:00:00Z'),day=d.getUTCDate();d.setUTCDate(1);d.setUTCFullYear(d.getUTCFullYear()-2);d.setUTCDate(Math.min(day,new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()));return d.toISOString().slice(0,10);}
export const SALARY_ANCHORS_2027=new Set(['S2007002','S2007005','S2007012','S2008006','S2023007','S2007017','T2007003','S2007016']);
export function salaryReviewFromHire(hire,programStart='2027-01-01'){let next=firstSalaryReview(hire);if(!next)return '';while(next<programStart)next=String(Number(next.slice(0,4))+2)+next.slice(4);return next;}
// Only department metadata is cached. Every read checks the current directory first.
const departmentHistoryCache=new WeakMap();
export async function departmentDirectory(db){
 const row=await db.prepare("SELECT json_extract(payload,'$.admin.departments') AS departments FROM hr_records WHERE dataset='car_workspace' AND id='main'").first();
 const key=row?.departments||'[]',cached=departmentHistoryCache.get(db);
 if(cached?.key===key)return cached.departments;
 const current=JSON.parse(key);
 if(!current.length)return current;
 const history=await db.prepare("SELECT DISTINCT json_extract(after_json,'$.admin.departments') AS departments FROM hr_audit WHERE dataset='car_workspace' AND record_id='main' AND json_valid(after_json) AND json_type(after_json,'$.admin.departments')='array'").all();
 const departments=departmentNamesFromHistory(current,history.results.map(r=>JSON.parse(r.departments)));
 departmentHistoryCache.set(db,{key,departments});
 return departments;
}
// Join by stable department ID only; never infer an employee's department from similar names.
export function departmentNamesFromHistory(current,snapshots=[]){
 return current.map(department=>{
  const past=snapshots.flatMap(rows=>rows.filter(row=>row.id===department.id));
  const history=(field,list)=>[...new Set([...(department[list]||[]),...past.flatMap(row=>[row[field],...(row[list]||[])])])].filter(value=>value&&value!==department[field]);
  return {...department,previousNames:history('name','previousNames'),previousCodes:history('code','previousCodes')};
 });
}
const departmentKey=name=>String(name||'').normalize('NFC').trim().toLocaleLowerCase('vi').replace(/[\s/–—-]+/g,' ');
export function profileDepartment(record,departments){
 const name=String(record?.department||'').trim(),id=record?.departmentId;
 let match=id?departments.find(d=>d.id===id):null;
 if(!id&&name){
  const key=departmentKey(name);
  const matches=departments.filter(d=>[d.name,d.code,...(d.previousNames||[]),...(d.previousCodes||[])].some(n=>departmentKey(n)===key));
  if(matches.length===1)match=matches[0];
 }
 return {departmentId:match?.id||'',department:match?.name||name};
}
// Resolve every live department label from the current directory.
export function trackingDepartment(record,departments){
 const resolved=profileDepartment(record,departments);
 return {...resolved,department:resolved.departmentId?resolved.department:'',departmentUnlinked:!resolved.departmentId};
}
// Editors may show the imported text separately so HR can identify an unmatched record.
export function editableDepartment(record,departments){
 const current=trackingDepartment(record,departments);
 return {...current,legacyDepartment:current.departmentUnlinked?String(record?.department||'').trim():''};
}
export function selectedDepartment(input,old,departments){
 const previous=profileDepartment(old,departments);
 if(input.departmentId==='__keep__'&&old)return previous;
 const next=profileDepartment(input,departments);
 if(input.departmentId&&!next.departmentId)throw Error('MASTER_DEPARTMENT_INVALID');
 if(!next.departmentId&&next.department&&next.department!==previous.department)throw Error('MASTER_DEPARTMENT_INVALID');
 if(next.departmentId&&next.departmentId!==previous.departmentId&&!departments.find(d=>d.id===next.departmentId)?.active)throw Error('MASTER_DEPARTMENT_INVALID');
 return next;
}
export function userDepartments(people,employees,departments){
 const linked=new Map();
 for(const employee of employees){
  const id=employee.masterUserId;
  if(id)linked.set(id,linked.has(id)?null:employee);
 }
 return people.map(person=>{
  const employee=linked.get(person.id);
  return {...person,...editableDepartment(employee||person,departments),employeeCode:employee?.id||null};
 });
}
export function sharedEmployees(employees,roster,profiles=[],includeCancelled=false){
 const ids=[...new Set([...employees.map(e=>e.id),...(roster?.rows||[]).map(e=>e.id)])];
 const cancelled=new Set(employees.filter(e=>e.profileCancelled).map(e=>e.id));
 return ids.filter(id=>includeCancelled||!cancelled.has(id)).map(id=>{const raw=employees.find(e=>e.id===id),r=roster?.rows?.find(e=>e.id===id),p=profiles.find(p=>p.id===id),canonical=raw?.sharedMaster===true;
 const e=canonical?{...r,...raw}:{...raw,...r};
 const useCycle=p?.cycle && (p.cycleUpdatedAt||p.cycle.openedAt||'')>(raw?.salaryUpdatedAt||'');
 const ruleApplies=!!r||SALARY_ANCHORS_2027.has(id);
 const baseline=SALARY_ANCHORS_2027.has(id)?'2027-01-01':salaryReviewFromHire(e.hire||e.joined,roster?.programStart||'2027-01-01');
 const next=useCycle?p.cycle.nextReview:ruleApplies&&raw?.salaryRuleVersion!==2?baseline:canonical?raw.salaryNextReview||'':r?.nextReview||p?.cycle?.nextReview||'';
 const leave=Array.isArray(raw?.leavePeriods)?raw:p||{};
 const knownLast=useCycle?p.cycle.lastReview||'':raw?.salaryLastReview||p?.cycle?.lastReview||'';
 const last=knownLast||previousSalaryReview(next),lastSource=knownLast?(useCycle&&p.cycle.lastReview?'confirmed':raw?.salaryLastReviewSource||'confirmed'):'calculated';
 return {...e,leavePeriods:leave.leavePeriods||[],leaveUpdatedAt:leave.leaveUpdatedAt||null,leaveUpdatedBy:leave.leaveUpdatedBy||'',leaveChangeReason:leave.leaveChangeReason||'',...(ruleApplies?{salaryRuleVersion:2}:{}),id,revision:raw?.revision||0,sharedMaster:canonical,status:e.status||'Đang làm',workBlock:canonical?e.workBlock:(r?(r.workBlock==='production'?'production':'office'):e.workBlock||'unclassified'),masterUserId:canonical?raw.masterUserId||'':p?.userId||'',salaryNextReview:next,salaryLastReview:last,salaryLastReviewSource:lastSource,nextReview:next,contractType:raw?.contractType||'',hire:e.hire||e.joined||''};});
}
export function validateMaster(input,old,people,others){
 const err=m=>{throw Error(m);};const clean=v=>String(v||'').trim();
 const v={...old,id:clean(input.id),name:clean(input.name),hire:clean(input.hire),department:clean(input.department),title:clean(input.title),status:input.status,workBlock:input.workBlock,masterUserId:clean(input.masterUserId),salaryLastReview:clean(input.salaryLastReview),salaryNextReview:clean(input.salaryNextReview),sharedMaster:true,salaryRuleVersion:2};
 if(!v.id||v.id.length>100||!v.name||!validDate(v.hire))err('MASTER_REQUIRED');
 if(!['office','production'].includes(v.workBlock)||!['Đang làm','Đã nghỉ'].includes(v.status))err('MASTER_BLOCK');
 if(v.salaryLastReview&&!validDate(v.salaryLastReview)||v.salaryNextReview&&!validDate(v.salaryNextReview)||v.salaryLastReview&&v.salaryNextReview&&v.salaryNextReview<=v.salaryLastReview)err('GOAL_DATE_INVALID');
 if(v.masterUserId&&!people.some(p=>p.active&&p.id===v.masterUserId))err('GOAL_LINK_REQUIRED');
 if(v.masterUserId&&others.some(e=>e.id!==v.id&&e.masterUserId===v.masterUserId))err('GOAL_LINK_DUPLICATE');
 if(!v.salaryNextReview&&old?.salaryNextReview)v.salaryNextReview=old.salaryNextReview;
 if(!v.salaryNextReview&&v.salaryLastReview){const d=new Date(v.salaryLastReview+'T00:00:00Z'),day=d.getUTCDate();d.setUTCDate(1);d.setUTCFullYear(d.getUTCFullYear()+2);d.setUTCDate(Math.min(day,new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()));v.salaryNextReview=d.toISOString().slice(0,10);}
 if(!v.salaryNextReview&&!old)v.salaryNextReview=firstSalaryReview(v.hire);
 if(!v.salaryLastReview&&v.salaryNextReview){v.salaryLastReview=previousSalaryReview(v.salaryNextReview);v.salaryLastReviewSource='calculated';}else if(v.salaryLastReview!==old?.salaryLastReview)v.salaryLastReviewSource='confirmed';
 v.contractType=clean(input.contractType);for(const k of ['months','conditionalMonths']){v[k]=input[k]===''||input[k]==null?null:Number(input[k]);if(v[k]!=null&&(!Number.isFinite(v[k])||v[k]<=0))err('GOAL_DATE_INVALID');}
 v.actualIteration=input.actualIteration===undefined?old?.actualIteration??null:input.actualIteration===''||input.actualIteration===null?null:Number(input.actualIteration);if(v.actualIteration!==null&&(!Number.isInteger(v.actualIteration)||v.actualIteration<0||v.actualIteration>20))err('MASTER_CONTRACT_INVALID');
 if(v.contractType==='HĐ thử việc'&&v.actualIteration!==null&&v.actualIteration!==0||v.contractType&&v.contractType!=='HĐ thử việc'&&v.actualIteration===0)err('MASTER_CONTRACT_INVALID');
 for(const k of ['actualEffective','actualEnd']){v[k]=clean(input[k]);if(v[k]&&!validDate(v[k]))err('GOAL_DATE_INVALID');}
 if(v.actualEffective&&v.actualEffective<v.hire||v.actualEnd&&v.actualEnd<(v.actualEffective||v.hire)||v.contractType&&v.contractType!=='HĐ thử việc'&&v.months!==null&&!Number.isInteger(v.months))err('MASTER_CONTRACT_INVALID');
 if(v.contractType&&!['HĐ thử việc','HĐ 6 tháng','HĐ 36 tháng','HĐ không xác định thời hạn',old?.contractType].includes(v.contractType))err('GOAL_DATE_INVALID');
 if(v.salaryNextReview!==old?.salaryNextReview||v.salaryLastReview!==old?.salaryLastReview)v.salaryUpdatedAt=new Date().toISOString();
 return v;
}

export function contractAssessment(employee,rules){
 if(!employee.contractType)return {eligible:false,error:'Chưa thiết lập hợp đồng'};
 if(employee.status!=='Đang làm')return {eligible:false,reason:'Đã nghỉ'};
 try{if(!rules)throw Error('Chưa thiết lập quy tắc đánh giá.');const p=employeePlan(employee,rules);return {eligible:!!p.end,effective:p.effective,end:p.end,begin:p.begin,submitDue:p.submitDue,hrDue:p.hrDue,nextType:p.nextType,iteration:p.iteration};}catch(error){return {eligible:false,error:error.message};}
}
